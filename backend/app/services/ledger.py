"""Authoritative SQLite transactional ledger service for KaamGawah — Bolti Passbook.

All mutations execute inside `BEGIN IMMEDIATE` transactions with canonical
SHA-256 idempotency verification before version/supersession checks, optimistic
concurrency (`expected_order_version`), physical quantity conservation, exact
integer-paise bounds, and `Asia/Kolkata` (`IST`) calendar semantics via injected
`Clock`. Read and parse operations never write to ledger tables.
"""

from __future__ import annotations

import hashlib
import json
import re
import sqlite3
import uuid
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path
from typing import Any

from app.database import get_connection
from app.errors import ApiError
from app.schemas_ledger import (
    AsOfStanding,
    CandidateOrderDTO,
    ConfirmedOperation,
    ConfirmEventsRequest,
    ConfirmEventsResponse,
    CorrectEventRequest,
    CorrectEventResponse,
    DeleteEventResponse,
    DeleteOrderResponse,
    DeliveryClassifiedOp,
    DiscrepancyFlag,
    DiscrepancyNotedOp,
    ExpenseRecordedOp,
    LocalizedTextDTO,
    OrderCreatedOp,
    OrderDetailResponse,
    OrderHeader,
    OrderReconciliationSummary,
    OrdersListResponse,
    OrderWithSummary,
    PaymentReceivedOp,
    PaymentRefundedOp,
    PeriodSummary,
    PeriodWindow,
    ProgressAddedOp,
    QueryAnswerDTO,
    ReceiptFinances,
    ReceiptOptionalExpenses,
    ReceiptQuantities,
    ReceiptResponse,
    ReceiptTerms,
    UNIT_SYNONYMS,
    VoiceParseRequest,
    VoiceParseResponse,
    WarningDTO,
    WorkEventDTO,
    WorkspaceSummaryResponse,
    WorkTimeRecordedOp,
)
from app.services.clock import (
    Clock,
    format_utc_iso,
    parse_iso_date,
    parse_utc_iso,
    resolve_period_window,
    resolve_weekday_ist,
    utc_to_ist_date,
)
from app.services.money import (
    MAX_AMOUNT_PAISE,
    MAX_ORDER_TOTAL_PAISE,
    MAX_QUANTITY,
    format_inr_paise,
    parse_rupees_to_paise,
)
from app.services.reconciliation import (
    build_receipt_payload,
    compute_order_reconciliation,
    compute_workspace_summary,
)

_ALLOWED_STATUS_FILTERS = frozenset({"active", "completed", "closed", "all"})
_ALLOWED_CORRECTION_KINDS = frozenset(
    {
        "order_created",
        "delivery_classified",
        "progress_added",
        "payment_received",
        "payment_refunded",
        "expense_recorded",
        "work_time_recorded",
        "discrepancy_noted",
    }
)

_WEEKDAY_PATTERN = re.compile(
    r"\b("
    r"monday|mon|somwar|somvaar|"
    r"tuesday|tue|tues|mangalwar|mangalvaar|"
    r"wednesday|wed|budhwar|budhvaar|"
    r"thursday|thu|thur|thurs|guruwar|guruvaar|brihaspatiwar|virwar|"
    r"friday|fri|shukrawar|shukravaar|"
    r"saturday|sat|shaniwar|shanivaar|"
    r"sunday|sun|ravivar|ravivaar|itwar|itvaar"
    r")\b",
    re.IGNORECASE,
)
_SELF_CORRECTION_RE = re.compile(
    r"(\d[\d,]*(?:\.\d+)?)\s*(?:nahi|nahin|na)\s*,?\s*(\d[\d,]*(?:\.\d+)?)",
    re.IGNORECASE,
)
_UNIT_TOKEN_RE = re.compile(
    r"\b(" + "|".join(sorted(UNIT_SYNONYMS.keys(), key=len, reverse=True)) + r")\b",
    re.IGNORECASE,
)


def _new_id(prefix: str) -> str:
    """Generate a prefixed hex identifier for orders, events, bundles, or contractors."""
    return f"{prefix}_{uuid.uuid4().hex[:16]}"


def _canonical_request_hash(payload: dict[str, Any]) -> str:
    """Compute a deterministic SHA-256 hex digest over a JSON-serializable payload."""
    encoded = json.dumps(
        payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def _validation_error(
    message: str,
    *,
    field: str,
    subcode: str,
    field_message: str | None = None,
) -> ApiError:
    """Construct a standard 422 VALIDATION_ERROR ApiError with field_errors."""
    return ApiError(
        status_code=422,
        code="VALIDATION_ERROR",
        message=message,
        details={
            "field_errors": [
                {
                    "field": field,
                    "subcode": subcode,
                    "message": field_message or message,
                }
            ]
        },
    )


def _not_found(resource: str, resource_id: str, message: str | None = None) -> ApiError:
    """Construct a standard 404 NOT_FOUND ApiError."""
    return ApiError(
        status_code=404,
        code="NOT_FOUND",
        message=message or f"{resource.capitalize()} '{resource_id}' was not found.",
        details={"resource": resource, "id": resource_id},
    )


def _stale_version(order_id: str, expected_version: int, current_version: int) -> ApiError:
    """Construct a standard 409 STALE_VERSION ApiError."""
    return ApiError(
        status_code=409,
        code="STALE_VERSION",
        message=(
            "Order changed since this draft was prepared. "
            "Please review the latest values and confirm again."
        ),
        details={
            "order_id": order_id,
            "expected_version": expected_version,
            "current_version": current_version,
        },
    )


def _require_workspace(conn: sqlite3.Connection, workspace_id: str) -> dict[str, Any]:
    """Fetch a workspace row as dict or raise 404 NOT_FOUND."""
    row = conn.execute(
        "SELECT * FROM workspaces WHERE id = ?",
        (workspace_id,),
    ).fetchone()
    if row is None:
        raise _not_found("workspace", workspace_id)
    return dict(row)


def _fetch_order(
    conn: sqlite3.Connection, workspace_id: str, order_id: str
) -> dict[str, Any]:
    """Fetch a work_orders row as dict or raise 404 NOT_FOUND."""
    row = conn.execute(
        "SELECT * FROM work_orders WHERE id = ? AND workspace_id = ?",
        (order_id, workspace_id),
    ).fetchone()
    if row is None:
        raise _not_found("order", order_id)
    return dict(row)


def _fetch_order_events(
    conn: sqlite3.Connection, order_id: str, *, effective_only: bool = False
) -> list[dict[str, Any]]:
    """Load work_events for an order in chronological order."""
    if effective_only:
        rows = conn.execute(
            """
            SELECT * FROM work_events
            WHERE order_id = ? AND status = 'effective'
            ORDER BY occurred_at_utc ASC, created_at_utc ASC, id ASC
            """,
            (order_id,),
        ).fetchall()
    else:
        rows = conn.execute(
            """
            SELECT * FROM work_events
            WHERE order_id = ?
            ORDER BY occurred_at_utc ASC, created_at_utc ASC, id ASC
            """,
            (order_id,),
        ).fetchall()
    return [dict(row) for row in rows]


def _resolve_or_create_contractor(
    conn: sqlite3.Connection,
    workspace_id: str,
    contractor_alias: str | None,
    created_at_utc: str,
) -> tuple[str | None, str | None]:
    """Find an active contractor by case-insensitive alias or insert a new one."""
    if contractor_alias is None:
        return None, None
    cleaned = contractor_alias.strip()
    if not cleaned:
        return None, None

    existing = conn.execute(
        """
        SELECT id, alias FROM contractors
        WHERE workspace_id = ? AND LOWER(alias) = LOWER(?) AND deleted_at_utc IS NULL
        ORDER BY created_at_utc ASC, id ASC
        LIMIT 1
        """,
        (workspace_id, cleaned),
    ).fetchone()
    if existing is not None:
        return str(existing["id"]), str(existing["alias"])

    contractor_id = _new_id("ctr")
    conn.execute(
        """
        INSERT INTO contractors (
          id, workspace_id, alias, contact_note, created_at_utc, deleted_at_utc
        ) VALUES (?, ?, ?, ?, ?, ?)
        """,
        (contractor_id, workspace_id, cleaned, None, created_at_utc, None),
    )
    return contractor_id, cleaned


def _order_row_to_header(row: dict[str, Any]) -> OrderHeader:
    """Convert a work_orders row dictionary into an OrderHeader DTO."""
    return OrderHeader(
        id=str(row["id"]),
        workspace_id=str(row["workspace_id"]),
        contractor_id=row.get("contractor_id"),
        contractor_alias=row.get("contractor_alias_snap"),
        work_type=str(row["work_type"]),
        unit=str(row["unit"]),
        assigned_qty=int(row["assigned_qty"]),
        agreed_rate_paise=int(row["agreed_rate_paise"]),
        delivery_due_date_ist=row.get("delivery_due_date_ist"),
        payment_due_date_ist=row.get("payment_due_date_ist"),
        status=row["status"],
        is_demo_seed=bool(row.get("is_demo_seed", 0)),
        version=int(row["version"]),
        created_at_utc=str(row["created_at_utc"]),
        updated_at_utc=str(row["updated_at_utc"]),
    )


def _event_row_to_dto(row: dict[str, Any]) -> WorkEventDTO:
    """Convert a work_events row dictionary into a WorkEventDTO."""
    return WorkEventDTO(
        id=str(row["id"]),
        workspace_id=str(row["workspace_id"]),
        order_id=str(row["order_id"]),
        bundle_id=row.get("bundle_id"),
        event_kind=row["event_kind"],
        status=row["status"],
        supersedes_event_id=row.get("supersedes_event_id"),
        superseded_by_event_id=row.get("superseded_by_event_id"),
        quantity=row.get("quantity"),
        delivered_qty=row.get("delivered_qty"),
        accepted_qty=row.get("accepted_qty"),
        rework_qty=row.get("rework_qty"),
        rejected_qty=row.get("rejected_qty"),
        unaccounted_qty=row.get("unaccounted_qty"),
        amount_paise=row.get("amount_paise"),
        unit_rate_paise=row.get("unit_rate_paise"),
        payment_kind=row.get("payment_kind"),
        duration_minutes=row.get("duration_minutes"),
        source=row.get("source", "worker_reported"),
        note=row.get("note"),
        raw_transcript=row.get("raw_transcript"),
        occurred_at_utc=str(row["occurred_at_utc"]),
        occurred_date_ist=str(row["occurred_date_ist"]),
        created_at_utc=str(row["created_at_utc"]),
    )


def _build_order_summary_dto(
    order_dict: dict[str, Any],
    summary_dict: dict[str, Any],
    flag_dicts: list[dict[str, Any]],
) -> tuple[OrderReconciliationSummary, list[DiscrepancyFlag]]:
    """Map reconciliation engine output dictionaries into strict Pydantic DTOs."""
    summary_dto = OrderReconciliationSummary(
        assigned_qty=int(order_dict["assigned_qty"]),
        agreed_rate_paise=int(order_dict["agreed_rate_paise"]),
        expected_gross_paise=int(summary_dict["expected_gross_paise"]),
        completed_qty=int(summary_dict["completed_qty"]),
        remaining_to_complete_qty=int(summary_dict["remaining_to_complete_qty"]),
        delivered_qty=int(summary_dict["delivered_qty"]),
        accepted_qty=int(summary_dict["accepted_qty"]),
        rework_qty=int(summary_dict["rework_qty"]),
        rejected_qty=int(summary_dict["rejected_qty"]),
        unaccounted_qty=int(summary_dict["unaccounted_qty"]),
        accepted_gross_paise=int(summary_dict["accepted_gross_paise"]),
        gross_received_paise=int(summary_dict["gross_received_paise"]),
        total_refunded_paise=int(summary_dict["total_refunded_paise"]),
        net_received_paise=int(summary_dict["net_received_paise"]),
        outstanding_paise=int(summary_dict["outstanding_paise"]),
        advance_or_credit_paise=int(summary_dict["advance_or_credit_paise"]),
        rework_potential_paise=int(summary_dict["rework_potential_paise"]),
        unaccounted_potential_paise=int(summary_dict["unaccounted_potential_paise"]),
        expenses_paise=int(summary_dict["expenses_paise"]),
        net_earned_paise=int(summary_dict["net_earned_paise"]),
        net_cash_paise=int(summary_dict["net_cash_paise"]),
        recorded_minutes=int(summary_dict["recorded_minutes"]),
        effective_hourly_paise=summary_dict["effective_hourly_paise"],
        hourly_status=summary_dict["hourly_status"],
        is_overdue=bool(summary_dict["is_overdue"]),
        has_delivery_classified=bool(summary_dict["has_effective_delivery"]),
        discrepancy_count=len(flag_dicts),
    )
    flag_dtos = [DiscrepancyFlag(**flag) for flag in flag_dicts]
    return summary_dto, flag_dtos


def _resolve_event_timestamps(
    explicit_occurred_at_utc: str | None,
    clock: Clock,
    *,
    fallback_utc: str | None = None,
    fallback_date_ist: str | None = None,
) -> tuple[str, str, str]:
    """Return `(created_at_utc, occurred_at_utc, occurred_date_ist)` in UTC/IST."""
    now_dt = clock.now_utc()
    created_at_utc = format_utc_iso(now_dt)

    if explicit_occurred_at_utc is not None:
        occ_dt = parse_utc_iso(explicit_occurred_at_utc)
        return created_at_utc, format_utc_iso(occ_dt), utc_to_ist_date(occ_dt).isoformat()

    if fallback_utc is not None and fallback_date_ist is not None:
        return created_at_utc, fallback_utc, fallback_date_ist

    return created_at_utc, created_at_utc, clock.today_ist().isoformat()


def _base_event_row(
    *,
    event_id: str,
    workspace_id: str,
    order_id: str,
    bundle_id: str | None,
    event_kind: str,
    created_at_utc: str,
    occurred_at_utc: str,
    occurred_date_ist: str,
    note: str | None = None,
    raw_transcript: str | None = None,
    supersedes_event_id: str | None = None,
) -> dict[str, Any]:
    """Create a normalized work_events row dictionary with nullable fields defaulted."""
    return {
        "id": event_id,
        "workspace_id": workspace_id,
        "order_id": order_id,
        "bundle_id": bundle_id,
        "event_kind": event_kind,
        "status": "effective",
        "supersedes_event_id": supersedes_event_id,
        "superseded_by_event_id": None,
        "quantity": None,
        "delivered_qty": None,
        "accepted_qty": None,
        "rework_qty": None,
        "rejected_qty": None,
        "unaccounted_qty": None,
        "amount_paise": None,
        "unit_rate_paise": None,
        "payment_kind": None,
        "duration_minutes": None,
        "source": "worker_reported",
        "note": note,
        "raw_transcript": raw_transcript,
        "occurred_at_utc": occurred_at_utc,
        "occurred_date_ist": occurred_date_ist,
        "created_at_utc": created_at_utc,
    }


def _insert_work_event(conn: sqlite3.Connection, row: dict[str, Any]) -> None:
    """Insert a single work_events row inside an active transaction."""
    conn.execute(
        """
        INSERT INTO work_events (
          id, workspace_id, order_id, bundle_id, event_kind, status,
          supersedes_event_id, superseded_by_event_id,
          quantity, delivered_qty, accepted_qty, rework_qty, rejected_qty, unaccounted_qty,
          amount_paise, unit_rate_paise, payment_kind, duration_minutes,
          source, note, raw_transcript, occurred_at_utc, occurred_date_ist, created_at_utc
        ) VALUES (
          :id, :workspace_id, :order_id, :bundle_id, :event_kind, :status,
          :supersedes_event_id, :superseded_by_event_id,
          :quantity, :delivered_qty, :accepted_qty, :rework_qty, :rejected_qty, :unaccounted_qty,
          :amount_paise, :unit_rate_paise, :payment_kind, :duration_minutes,
          :source, :note, :raw_transcript, :occurred_at_utc, :occurred_date_ist, :created_at_utc
        )
        """,
        row,
    )


def _find_duplicate_payment_warning(
    projected_events: list[dict[str, Any]],
    *,
    amount_paise: int,
    payment_kind: str,
    occurred_date_ist: str,
) -> WarningDTO | None:
    """Detect same-day equal-value effective payments on an order without blocking (`F13`)."""
    matching_ids = [
        str(ev["id"])
        for ev in projected_events
        if ev.get("status", "effective") == "effective"
        and ev.get("event_kind") == "payment_received"
        and ev.get("amount_paise") == amount_paise
        and ev.get("payment_kind") == payment_kind
        and ev.get("occurred_date_ist") == occurred_date_ist
    ]
    if not matching_ids:
        return None
    return WarningDTO(
        code="POSSIBLE_DUPLICATE_PAYMENT",
        message=(
            f"Another {payment_kind} payment of {format_inr_paise(amount_paise)} "
            f"is already recorded on {occurred_date_ist}."
        ),
        matching_event_ids=matching_ids,
    )


def _validate_and_build_non_create_event(
    op: ConfirmedOperation,
    *,
    op_field_prefix: str,
    order_dict: dict[str, Any],
    projected_events: list[dict[str, Any]],
    event_id: str,
    bundle_id: str | None,
    created_at_utc: str,
    occurred_at_utc: str,
    occurred_date_ist: str,
    raw_transcript: str | None,
    supersedes_event_id: str | None = None,
    fallback_note: str | None = None,
) -> tuple[dict[str, Any], WarningDTO | None]:
    """Validate one non-create operation against projected effective events and build row."""
    assigned_qty = int(order_dict["assigned_qty"])
    agreed_rate_paise = int(order_dict["agreed_rate_paise"])
    note = getattr(op, "note", None)
    if note is None and fallback_note is not None:
        note = fallback_note

    row = _base_event_row(
        event_id=event_id,
        workspace_id=str(order_dict["workspace_id"]),
        order_id=str(order_dict["id"]),
        bundle_id=bundle_id,
        event_kind=op.kind,
        created_at_utc=created_at_utc,
        occurred_at_utc=occurred_at_utc,
        occurred_date_ist=occurred_date_ist,
        note=note,
        raw_transcript=raw_transcript,
        supersedes_event_id=supersedes_event_id,
    )
    warning: WarningDTO | None = None

    if isinstance(op, ProgressAddedOp):
        running_completed = sum(
            int(ev["quantity"])
            for ev in projected_events
            if ev.get("status", "effective") == "effective"
            and ev.get("event_kind") == "progress_added"
        )
        if op.mode == "delta":
            delta_qty = op.quantity
        else:
            delta_qty = op.quantity - running_completed
            if delta_qty < 0:
                raise _validation_error(
                    f"Cumulative progress ({op.quantity}) cannot be less than already "
                    f"completed quantity ({running_completed}).",
                    field=f"{op_field_prefix}.quantity",
                    subcode="DECREASED_CUMULATIVE_PROGRESS",
                )
            if delta_qty == 0:
                raise _validation_error(
                    f"Cumulative progress ({op.quantity}) matches already completed "
                    f"quantity ({running_completed}); delta must be at least 1.",
                    field=f"{op_field_prefix}.quantity",
                    subcode="NO_PROGRESS_CHANGE",
                )

        if running_completed + delta_qty > assigned_qty:
            raise _validation_error(
                f"Projected completed quantity ({running_completed + delta_qty}) exceeds "
                f"assigned quantity ({assigned_qty}).",
                field=f"{op_field_prefix}.quantity",
                subcode="PROGRESS_EXCEEDS_ASSIGNED",
            )
        row["quantity"] = delta_qty

    elif isinstance(op, DeliveryClassifiedOp):
        has_delivery = any(
            ev.get("status", "effective") == "effective"
            and ev.get("event_kind") == "delivery_classified"
            for ev in projected_events
        )
        if has_delivery:
            raise ApiError(
                status_code=422,
                code="UNSUPPORTED_OPERATION",
                message=(
                    "This order already has an effective delivery classification. "
                    "Use the event correction flow to update delivery counts."
                ),
                details={
                    "operation": "delivery_classified",
                    "suggestion": (
                        "Call POST /api/events/{delivery_event_id}/correct to replace "
                        "the existing delivery classification."
                    ),
                },
            )
        if op.delivered_qty > assigned_qty:
            raise _validation_error(
                f"Delivered quantity ({op.delivered_qty}) cannot exceed assigned quantity ({assigned_qty}).",
                field=f"{op_field_prefix}.delivered_qty",
                subcode="DELIVERED_EXCEEDS_ASSIGNED",
            )
        unaccounted = (
            op.unaccounted_qty
            if op.unaccounted_qty is not None
            else op.delivered_qty - op.accepted_qty - op.rework_qty - op.rejected_qty
        )
        if (
            unaccounted < 0
            or op.accepted_qty + op.rework_qty + op.rejected_qty + unaccounted
            != op.delivered_qty
        ):
            raise _validation_error(
                "Delivered quantity must equal accepted + rework + rejected + unaccounted.",
                field=op_field_prefix,
                subcode="QUANTITY_CONSERVATION_ERROR",
            )
        row["delivered_qty"] = op.delivered_qty
        row["accepted_qty"] = op.accepted_qty
        row["rework_qty"] = op.rework_qty
        row["rejected_qty"] = op.rejected_qty
        row["unaccounted_qty"] = unaccounted
        row["unit_rate_paise"] = agreed_rate_paise

    elif isinstance(op, PaymentReceivedOp):
        warning = _find_duplicate_payment_warning(
            projected_events,
            amount_paise=op.amount_paise,
            payment_kind=op.payment_kind,
            occurred_date_ist=occurred_date_ist,
        )
        row["amount_paise"] = op.amount_paise
        row["payment_kind"] = op.payment_kind

    elif isinstance(op, PaymentRefundedOp):
        gross_received = sum(
            int(ev["amount_paise"])
            for ev in projected_events
            if ev.get("status", "effective") == "effective"
            and ev.get("event_kind") == "payment_received"
        )
        total_refunded = sum(
            int(ev["amount_paise"])
            for ev in projected_events
            if ev.get("status", "effective") == "effective"
            and ev.get("event_kind") == "payment_refunded"
        )
        if total_refunded + op.amount_paise > gross_received:
            raise _validation_error(
                f"Projected total refunded ({format_inr_paise(total_refunded + op.amount_paise)}) "
                f"exceeds gross payments received ({format_inr_paise(gross_received)}).",
                field=f"{op_field_prefix}.amount_paise",
                subcode="REFUND_EXCEEDS_RECEIVED",
            )
        row["amount_paise"] = op.amount_paise
        row["payment_kind"] = "refund"

    elif isinstance(op, ExpenseRecordedOp):
        row["amount_paise"] = op.amount_paise

    elif isinstance(op, WorkTimeRecordedOp):
        row["duration_minutes"] = op.duration_minutes

    elif isinstance(op, DiscrepancyNotedOp):
        row["amount_paise"] = op.amount_paise

    else:
        raise ApiError(
            status_code=422,
            code="UNSUPPORTED_OPERATION",
            message=f"Unsupported operation kind '{op.kind}'.",
            details={"operation": op.kind, "suggestion": "Submit a supported ledger operation."},
        )

    return row, warning


def _validate_projected_order_invariants(
    order_dict: dict[str, Any],
    projected_events: list[dict[str, Any]],
    *,
    field_prefix: str,
) -> None:
    """Enforce order-wide quantity and refund invariants across all projected effective events."""
    assigned_qty = int(order_dict["assigned_qty"])
    completed_qty = 0
    gross_received = 0
    total_refunded = 0
    delivery_count = 0

    for ev in projected_events:
        if ev.get("status", "effective") != "effective":
            continue
        kind = ev.get("event_kind")
        if kind == "progress_added":
            completed_qty += int(ev["quantity"])
        elif kind == "delivery_classified":
            delivery_count += 1
            delivered = int(ev["delivered_qty"])
            accepted = int(ev["accepted_qty"])
            rework = int(ev["rework_qty"])
            rejected = int(ev["rejected_qty"])
            unaccounted = int(ev["unaccounted_qty"])
            if delivered > assigned_qty:
                raise _validation_error(
                    f"Delivered quantity ({delivered}) exceeds assigned quantity ({assigned_qty}).",
                    field=field_prefix,
                    subcode="DELIVERED_EXCEEDS_ASSIGNED",
                )
            if delivered != accepted + rework + rejected + unaccounted:
                raise _validation_error(
                    "Delivered quantity must equal accepted + rework + rejected + unaccounted.",
                    field=field_prefix,
                    subcode="QUANTITY_CONSERVATION_ERROR",
                )
        elif kind == "payment_received":
            gross_received += int(ev["amount_paise"])
        elif kind == "payment_refunded":
            total_refunded += int(ev["amount_paise"])

    if delivery_count > 1:
        raise ApiError(
            status_code=422,
            code="UNSUPPORTED_OPERATION",
            message="An order can have at most one effective delivery classification.",
            details={
                "operation": "delivery_classified",
                "suggestion": "Use the event correction flow to update delivery counts.",
            },
        )
    if completed_qty > assigned_qty:
        raise _validation_error(
            f"Total completed quantity ({completed_qty}) exceeds assigned quantity ({assigned_qty}).",
            field=field_prefix,
            subcode="PROGRESS_EXCEEDS_ASSIGNED",
        )
    if total_refunded > gross_received:
        raise _validation_error(
            f"Projected total refunded ({format_inr_paise(total_refunded)}) exceeds "
            f"gross payments received ({format_inr_paise(gross_received)}).",
            field=field_prefix,
            subcode="REFUND_EXCEEDS_RECEIVED",
        )


def _load_active_orders(conn: sqlite3.Connection, workspace_id: str) -> list[dict[str, Any]]:
    """Fetch active work orders in deterministic chronological order."""
    rows = conn.execute(
        """
        SELECT * FROM work_orders
        WHERE workspace_id = ? AND status = 'active'
        ORDER BY created_at_utc ASC, id ASC
        """,
        (workspace_id,),
    ).fetchall()
    return [dict(row) for row in rows]


def _build_candidate_orders(orders: list[dict[str, Any]]) -> list[CandidateOrderDTO]:
    """Convert order rows into CandidateOrderDTO entries for F14 disambiguation."""
    return [
        CandidateOrderDTO(
            order_id=str(row["id"]),
            work_type=str(row["work_type"]),
            contractor_alias=row.get("contractor_alias_snap"),
            unit=str(row["unit"]),
            assigned_qty=int(row["assigned_qty"]),
            agreed_rate_paise=int(row["agreed_rate_paise"]),
            version=int(row["version"]),
        )
        for row in orders
    ]


# ---------------------------------------------------------------------------
# 1. confirm_events
# ---------------------------------------------------------------------------


def confirm_events(
    db_path: str | Path,
    req: ConfirmEventsRequest,
    clock: Clock,
) -> tuple[int, ConfirmEventsResponse]:
    """Validate and atomically commit confirmed operations inside BEGIN IMMEDIATE."""
    request_hash = _canonical_request_hash(req.model_dump(mode="json"))

    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        try:
            # Step 1: Idempotency check FIRST before resource/version checks.
            existing_idem = conn.execute(
                """
                SELECT request_hash, response_status, response_body
                FROM idempotency_records
                WHERE workspace_id = ?
                  AND operation_name = 'events_confirm'
                  AND idempotency_key = ?
                """,
                (req.workspace_id, req.idempotency_key),
            ).fetchone()
            if existing_idem is not None:
                if existing_idem["request_hash"] != request_hash:
                    raise ApiError(
                        status_code=409,
                        code="IDEMPOTENCY_CONFLICT",
                        message=(
                            "This idempotency_key was already used with a different "
                            "confirmation payload."
                        ),
                        details={"idempotency_key": req.idempotency_key},
                    )
                replayed = ConfirmEventsResponse.model_validate_json(
                    existing_idem["response_body"]
                ).model_copy(update={"replayed": True})
                conn.rollback()
                return int(existing_idem["response_status"]), replayed

            # Step 2: Workspace check & new-order vs existing-order resolution.
            _require_workspace(conn, req.workspace_id)

            has_order_created = any(op.kind == "order_created" for op in req.operations)
            if has_order_created:
                if len(req.operations) != 1:
                    raise _validation_error(
                        "order_created must be confirmed alone without mixing other operations.",
                        field="operations",
                        subcode="MIXED_ORDER_CREATED",
                    )
                if req.order_id is not None:
                    raise _validation_error(
                        "order_id must be omitted when creating a new work order.",
                        field="order_id",
                        subcode="ORDER_ID_NOT_ALLOWED_ON_CREATE",
                    )

                op = req.operations[0]
                assert isinstance(op, OrderCreatedOp)
                if op.quantity * op.unit_rate_paise > MAX_ORDER_TOTAL_PAISE:
                    raise _validation_error(
                        f"Order expected total exceeds maximum {MAX_ORDER_TOTAL_PAISE} paise.",
                        field="operations.0",
                        subcode="ORDER_TOTAL_EXCEEDS_MAX",
                    )

                created_at_utc, occurred_at_utc, occurred_date_ist = _resolve_event_timestamps(
                    op.occurred_at_utc, clock
                )
                stored_transcript = req.raw_transcript if req.save_transcript else None

                contractor_id, contractor_alias_snap = _resolve_or_create_contractor(
                    conn, req.workspace_id, op.contractor_alias, created_at_utc
                )

                order_id = _new_id("ord")
                order_dict: dict[str, Any] = {
                    "id": order_id,
                    "workspace_id": req.workspace_id,
                    "contractor_id": contractor_id,
                    "contractor_alias_snap": contractor_alias_snap,
                    "work_type": op.work_type,
                    "unit": op.unit,
                    "assigned_qty": op.quantity,
                    "agreed_rate_paise": op.unit_rate_paise,
                    "delivery_due_date_ist": op.delivery_due_date_ist,
                    "payment_due_date_ist": op.payment_due_date_ist,
                    "status": "active",
                    "is_demo_seed": 0,
                    "version": 1,
                    "created_at_utc": created_at_utc,
                    "updated_at_utc": created_at_utc,
                }

                event_row = _base_event_row(
                    event_id=_new_id("evt"),
                    workspace_id=req.workspace_id,
                    order_id=order_id,
                    bundle_id=None,
                    event_kind="order_created",
                    created_at_utc=created_at_utc,
                    occurred_at_utc=occurred_at_utc,
                    occurred_date_ist=occurred_date_ist,
                    note=op.note,
                    raw_transcript=stored_transcript,
                )
                event_row["quantity"] = op.quantity
                event_row["unit_rate_paise"] = op.unit_rate_paise

                summary_dict, flag_dicts = compute_order_reconciliation(
                    order_dict, [event_row], clock.today_ist()
                )
                order_dict["status"] = summary_dict["derived_status"]

                conn.execute(
                    """
                    INSERT INTO work_orders (
                      id, workspace_id, contractor_id, contractor_alias_snap,
                      work_type, unit, assigned_qty, agreed_rate_paise,
                      delivery_due_date_ist, payment_due_date_ist,
                      status, is_demo_seed, version, created_at_utc, updated_at_utc
                    ) VALUES (
                      :id, :workspace_id, :contractor_id, :contractor_alias_snap,
                      :work_type, :unit, :assigned_qty, :agreed_rate_paise,
                      :delivery_due_date_ist, :payment_due_date_ist,
                      :status, :is_demo_seed, :version, :created_at_utc, :updated_at_utc
                    )
                    """,
                    order_dict,
                )
                _insert_work_event(conn, event_row)

                summary_dto, _ = _build_order_summary_dto(order_dict, summary_dict, flag_dicts)
                response = ConfirmEventsResponse(
                    order=_order_row_to_header(order_dict),
                    created_events=[_event_row_to_dto(event_row)],
                    summary=summary_dto,
                    warnings=[],
                    replayed=False,
                )
                http_status = 201
            else:
                if req.order_id is not None:
                    order_dict = _fetch_order(conn, req.workspace_id, req.order_id)
                else:
                    active_orders = _load_active_orders(conn, req.workspace_id)
                    if len(active_orders) == 0:
                        raise _not_found(
                            "order",
                            "active",
                            "No active work order found in this workspace.",
                        )
                    if len(active_orders) > 1:
                        candidates = _build_candidate_orders(active_orders)
                        raise ApiError(
                            status_code=422,
                            code="AMBIGUOUS_ORDER",
                            message=(
                                "Multiple active work orders exist; "
                                "please specify which order to update."
                            ),
                            details={
                                "candidate_orders": [
                                    c.model_dump(mode="json") for c in candidates
                                ]
                            },
                        )
                    order_dict = active_orders[0]

                if req.expected_order_version is None:
                    raise _validation_error(
                        "expected_order_version is required when updating an existing order.",
                        field="expected_order_version",
                        subcode="EXPECTED_VERSION_REQUIRED",
                    )

                current_version = int(order_dict["version"])
                if req.expected_order_version != current_version:
                    raise _stale_version(
                        str(order_dict["id"]), req.expected_order_version, current_version
                    )

                projected_events = _fetch_order_events(
                    conn, str(order_dict["id"]), effective_only=True
                )
                bundle_id = _new_id("bnd") if len(req.operations) > 1 else None
                stored_transcript = req.raw_transcript if req.save_transcript else None
                new_events: list[dict[str, Any]] = []
                warnings: list[WarningDTO] = []

                for idx, op in enumerate(req.operations):
                    created_at_utc, occurred_at_utc, occurred_date_ist = _resolve_event_timestamps(
                        op.occurred_at_utc, clock
                    )
                    ev_row, warning = _validate_and_build_non_create_event(
                        op,
                        op_field_prefix=f"operations.{idx}",
                        order_dict=order_dict,
                        projected_events=projected_events,
                        event_id=_new_id("evt"),
                        bundle_id=bundle_id,
                        created_at_utc=created_at_utc,
                        occurred_at_utc=occurred_at_utc,
                        occurred_date_ist=occurred_date_ist,
                        raw_transcript=stored_transcript,
                    )
                    projected_events.append(ev_row)
                    new_events.append(ev_row)
                    if warning is not None:
                        warnings.append(warning)

                _validate_projected_order_invariants(
                    order_dict, projected_events, field_prefix="operations"
                )

                now_utc_iso = format_utc_iso(clock.now_utc())
                summary_dict, flag_dicts = compute_order_reconciliation(
                    order_dict, projected_events, clock.today_ist()
                )
                order_dict["status"] = summary_dict["derived_status"]
                order_dict["version"] = current_version + 1
                order_dict["updated_at_utc"] = now_utc_iso

                for ev_row in new_events:
                    _insert_work_event(conn, ev_row)

                conn.execute(
                    """
                    UPDATE work_orders
                    SET status = ?, version = ?, updated_at_utc = ?
                    WHERE id = ? AND workspace_id = ?
                    """,
                    (
                        order_dict["status"],
                        order_dict["version"],
                        order_dict["updated_at_utc"],
                        order_dict["id"],
                        req.workspace_id,
                    ),
                )

                summary_dto, _ = _build_order_summary_dto(order_dict, summary_dict, flag_dicts)
                response = ConfirmEventsResponse(
                    order=_order_row_to_header(order_dict),
                    created_events=[_event_row_to_dto(ev) for ev in new_events],
                    summary=summary_dto,
                    warnings=warnings,
                    replayed=False,
                )
                http_status = 200

            conn.execute(
                """
                INSERT INTO idempotency_records (
                  workspace_id, operation_name, idempotency_key, request_hash,
                  response_status, response_body, order_id, target_event_id, created_at_utc
                ) VALUES (?, 'events_confirm', ?, ?, ?, ?, ?, NULL, ?)
                """,
                (
                    req.workspace_id,
                    req.idempotency_key,
                    request_hash,
                    http_status,
                    response.model_dump_json(),
                    order_dict["id"],
                    format_utc_iso(clock.now_utc()),
                ),
            )
            conn.commit()
            return http_status, response
        except Exception:
            if conn.in_transaction:
                conn.rollback()
            raise
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# 2. correct_event
# ---------------------------------------------------------------------------


def correct_event(
    db_path: str | Path,
    event_id: str,
    req: CorrectEventRequest,
    clock: Clock,
) -> CorrectEventResponse:
    """Supersede an effective event with a validated replacement inside BEGIN IMMEDIATE."""
    request_hash = _canonical_request_hash(
        {"target_event_id": event_id, **req.model_dump(mode="json")}
    )

    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        try:
            # 1. Idempotency check FIRST.
            existing_idem = conn.execute(
                """
                SELECT request_hash, response_body
                FROM idempotency_records
                WHERE workspace_id = ?
                  AND operation_name = 'event_correct'
                  AND idempotency_key = ?
                """,
                (req.workspace_id, req.idempotency_key),
            ).fetchone()
            if existing_idem is not None:
                if existing_idem["request_hash"] != request_hash:
                    raise ApiError(
                        status_code=409,
                        code="IDEMPOTENCY_CONFLICT",
                        message=(
                            "This idempotency_key was already used with a different "
                            "correction payload."
                        ),
                        details={"idempotency_key": req.idempotency_key},
                    )
                replayed = CorrectEventResponse.model_validate_json(
                    existing_idem["response_body"]
                ).model_copy(update={"replayed": True})
                conn.rollback()
                return replayed

            # 2. Lookup workspace & target event; block already-superseded targets.
            _require_workspace(conn, req.workspace_id)
            target_row = conn.execute(
                "SELECT * FROM work_events WHERE id = ? AND workspace_id = ?",
                (event_id, req.workspace_id),
            ).fetchone()
            if target_row is None:
                raise _not_found("event", event_id)
            target = dict(target_row)

            if target["status"] == "superseded":
                raise ApiError(
                    status_code=409,
                    code="ALREADY_SUPERSEDED",
                    message=(
                        "This event has already been superseded. "
                        "Target the latest effective event to make further corrections."
                    ),
                    details={
                        "event_id": event_id,
                        "superseded_by_event_id": target.get("superseded_by_event_id"),
                    },
                )

            order_dict = _fetch_order(conn, req.workspace_id, str(target["order_id"]))

            # 3. Optimistic order version check.
            current_version = int(order_dict["version"])
            if req.expected_order_version != current_version:
                raise _stale_version(
                    str(order_dict["id"]), req.expected_order_version, current_version
                )

            # 4. Enforce same-kind replacement compatibility.
            op = req.replacement_operation
            target_kind = str(target["event_kind"])
            if target_kind not in _ALLOWED_CORRECTION_KINDS or op.kind != target_kind:
                raise ApiError(
                    status_code=422,
                    code="UNSUPPORTED_OPERATION",
                    message=(
                        f"Cannot replace '{target_kind}' with '{op.kind}'. "
                        "Corrections must keep the same event kind."
                    ),
                    details={
                        "operation": "correct_event",
                        "suggestion": f"Submit a '{target_kind}' replacement operation.",
                    },
                )

            # 5. Inherit occurred_at_utc & occurred_date_ist unless explicitly overridden.
            created_at_utc, occurred_at_utc, occurred_date_ist = _resolve_event_timestamps(
                op.occurred_at_utc,
                clock,
                fallback_utc=str(target["occurred_at_utc"]),
                fallback_date_ist=str(target["occurred_date_ist"]),
            )

            # 6. Build projected effective events (excluding target, including replacement).
            effective_events = _fetch_order_events(
                conn, str(order_dict["id"]), effective_only=True
            )
            projected_events = [ev for ev in effective_events if str(ev["id"]) != event_id]
            projected_order = dict(order_dict)
            new_event_id = _new_id("evt")
            warnings: list[WarningDTO] = []

            if isinstance(op, OrderCreatedOp):
                if op.quantity * op.unit_rate_paise > MAX_ORDER_TOTAL_PAISE:
                    raise _validation_error(
                        f"Order expected total exceeds maximum {MAX_ORDER_TOTAL_PAISE} paise.",
                        field="replacement_operation",
                        subcode="ORDER_TOTAL_EXCEEDS_MAX",
                    )

                contractor_id, contractor_alias_snap = _resolve_or_create_contractor(
                    conn, req.workspace_id, op.contractor_alias, created_at_utc
                )
                projected_order["contractor_id"] = contractor_id
                projected_order["contractor_alias_snap"] = contractor_alias_snap
                projected_order["work_type"] = op.work_type
                projected_order["unit"] = op.unit
                projected_order["assigned_qty"] = op.quantity
                projected_order["agreed_rate_paise"] = op.unit_rate_paise
                projected_order["delivery_due_date_ist"] = op.delivery_due_date_ist
                projected_order["payment_due_date_ist"] = op.payment_due_date_ist

                new_event = _base_event_row(
                    event_id=new_event_id,
                    workspace_id=req.workspace_id,
                    order_id=str(projected_order["id"]),
                    bundle_id=None,
                    event_kind="order_created",
                    created_at_utc=created_at_utc,
                    occurred_at_utc=occurred_at_utc,
                    occurred_date_ist=occurred_date_ist,
                    note=op.note if op.note is not None else req.reason_note,
                    raw_transcript=target.get("raw_transcript"),
                    supersedes_event_id=event_id,
                )
                new_event["quantity"] = op.quantity
                new_event["unit_rate_paise"] = op.unit_rate_paise
            else:
                new_event, warning = _validate_and_build_non_create_event(
                    op,
                    op_field_prefix="replacement_operation",
                    order_dict=projected_order,
                    projected_events=projected_events,
                    event_id=new_event_id,
                    bundle_id=None,
                    created_at_utc=created_at_utc,
                    occurred_at_utc=occurred_at_utc,
                    occurred_date_ist=occurred_date_ist,
                    raw_transcript=target.get("raw_transcript"),
                    supersedes_event_id=event_id,
                    fallback_note=req.reason_note,
                )
                if warning is not None:
                    warnings.append(warning)

            projected_events.append(new_event)
            _validate_projected_order_invariants(
                projected_order,
                projected_events,
                field_prefix="replacement_operation",
            )

            # 7. Mark target superseded BEFORE inserting new effective row (unique index safe).
            conn.execute(
                "UPDATE work_events SET status = 'superseded' WHERE id = ?",
                (event_id,),
            )
            _insert_work_event(conn, new_event)
            conn.execute(
                "UPDATE work_events SET superseded_by_event_id = ? WHERE id = ?",
                (new_event_id, event_id),
            )

            summary_dict, flag_dicts = compute_order_reconciliation(
                projected_order, projected_events, clock.today_ist()
            )
            projected_order["status"] = summary_dict["derived_status"]
            projected_order["version"] = current_version + 1
            projected_order["updated_at_utc"] = created_at_utc

            conn.execute(
                """
                UPDATE work_orders
                SET contractor_id = ?,
                    contractor_alias_snap = ?,
                    work_type = ?,
                    unit = ?,
                    assigned_qty = ?,
                    agreed_rate_paise = ?,
                    delivery_due_date_ist = ?,
                    payment_due_date_ist = ?,
                    status = ?,
                    version = ?,
                    updated_at_utc = ?
                WHERE id = ? AND workspace_id = ?
                """,
                (
                    projected_order["contractor_id"],
                    projected_order["contractor_alias_snap"],
                    projected_order["work_type"],
                    projected_order["unit"],
                    projected_order["assigned_qty"],
                    projected_order["agreed_rate_paise"],
                    projected_order["delivery_due_date_ist"],
                    projected_order["payment_due_date_ist"],
                    projected_order["status"],
                    projected_order["version"],
                    projected_order["updated_at_utc"],
                    projected_order["id"],
                    req.workspace_id,
                ),
            )

            summary_dto, _ = _build_order_summary_dto(projected_order, summary_dict, flag_dicts)
            response = CorrectEventResponse(
                superseded_event_id=event_id,
                new_event=_event_row_to_dto(new_event),
                order=_order_row_to_header(projected_order),
                summary=summary_dto,
                warnings=warnings,
                replayed=False,
            )

            conn.execute(
                """
                INSERT INTO idempotency_records (
                  workspace_id, operation_name, idempotency_key, request_hash,
                  response_status, response_body, order_id, target_event_id, created_at_utc
                ) VALUES (?, 'event_correct', ?, ?, 200, ?, ?, ?, ?)
                """,
                (
                    req.workspace_id,
                    req.idempotency_key,
                    request_hash,
                    response.model_dump_json(),
                    projected_order["id"],
                    event_id,
                    created_at_utc,
                ),
            )
            conn.commit()
            return response
        except Exception:
            if conn.in_transaction:
                conn.rollback()
            raise
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# 3. list_orders
# ---------------------------------------------------------------------------


def list_orders(
    db_path: str | Path,
    workspace_id: str,
    status_filter: str,
    clock: Clock,
) -> OrdersListResponse:
    """List workspace work orders with computed reconciliation summaries and flags."""
    normalized_status = status_filter.strip().lower()
    if normalized_status not in _ALLOWED_STATUS_FILTERS:
        raise _validation_error(
            f"Unsupported status filter '{status_filter}'.",
            field="status",
            subcode="INVALID_STATUS_FILTER",
        )

    conn = get_connection(db_path)
    try:
        ws_row = _require_workspace(conn, workspace_id)
        today_ist = clock.today_ist()

        if normalized_status == "all":
            order_rows = conn.execute(
                """
                SELECT * FROM work_orders
                WHERE workspace_id = ?
                ORDER BY created_at_utc DESC, id DESC
                """,
                (workspace_id,),
            ).fetchall()
        else:
            order_rows = conn.execute(
                """
                SELECT * FROM work_orders
                WHERE workspace_id = ? AND status = ?
                ORDER BY created_at_utc DESC, id DESC
                """,
                (workspace_id, normalized_status),
            ).fetchall()

        event_rows = conn.execute(
            """
            SELECT * FROM work_events
            WHERE workspace_id = ? AND status = 'effective'
            ORDER BY occurred_at_utc ASC, created_at_utc ASC, id ASC
            """,
            (workspace_id,),
        ).fetchall()
        events_by_order: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for ev_row in event_rows:
            events_by_order[str(ev_row["order_id"])].append(dict(ev_row))

        items: list[OrderWithSummary] = []
        for row in order_rows:
            order_dict = dict(row)
            eff_events = events_by_order.get(str(order_dict["id"]), [])
            summary_dict, flag_dicts = compute_order_reconciliation(
                order_dict, eff_events, today_ist
            )
            summary_dto, flag_dtos = _build_order_summary_dto(
                order_dict, summary_dict, flag_dicts
            )
            items.append(
                OrderWithSummary(
                    order=_order_row_to_header(order_dict),
                    summary=summary_dto,
                    flags=flag_dtos,
                )
            )

        return OrdersListResponse(
            workspace_id=workspace_id,
            workspace_version=int(ws_row["version"]),
            today_ist=today_ist.isoformat(),
            orders=items,
        )
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# 4. get_order_detail
# ---------------------------------------------------------------------------


def get_order_detail(
    db_path: str | Path,
    workspace_id: str,
    order_id: str,
    clock: Clock,
) -> OrderDetailResponse:
    """Return full order header, reconciliation summary, flags, and event history."""
    conn = get_connection(db_path)
    try:
        _require_workspace(conn, workspace_id)
        order_dict = _fetch_order(conn, workspace_id, order_id)
        all_events = _fetch_order_events(conn, order_id, effective_only=False)
        eff_events = [ev for ev in all_events if ev["status"] == "effective"]

        summary_dict, flag_dicts = compute_order_reconciliation(
            order_dict, eff_events, clock.today_ist()
        )
        summary_dto, flag_dtos = _build_order_summary_dto(order_dict, summary_dict, flag_dicts)
        return OrderDetailResponse(
            order=_order_row_to_header(order_dict),
            summary=summary_dto,
            flags=flag_dtos,
            events=[_event_row_to_dto(ev) for ev in all_events],
        )
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# 5. get_order_receipt
# ---------------------------------------------------------------------------


def get_order_receipt(
    db_path: str | Path,
    workspace_id: str,
    order_id: str,
    locale: str,
    include_expenses: bool,
    clock: Clock,
) -> ReceiptResponse:
    """Build a read-only shareable receipt preview excluding personal expenses by default."""
    conn = get_connection(db_path)
    try:
        _require_workspace(conn, workspace_id)
        order_dict = _fetch_order(conn, workspace_id, order_id)
        eff_events = _fetch_order_events(conn, order_id, effective_only=True)

        summary_dict, _ = compute_order_reconciliation(
            order_dict, eff_events, clock.today_ist()
        )
        now_utc_iso = format_utc_iso(clock.now_utc())
        payload = build_receipt_payload(
            order_dict,
            summary_dict,
            locale=locale,
            include_expenses=include_expenses,
            now_utc_iso=now_utc_iso,
        )

        return ReceiptResponse(
            order_id=str(order_dict["id"]),
            workspace_id=workspace_id,
            locale=str(payload["locale"]),
            receipt_version=int(payload["receipt_version"]),
            generated_at_utc=str(payload["generated_at_utc"]),
            record_source="worker_reported",
            terms=ReceiptTerms(**payload["terms"]),
            quantities=ReceiptQuantities(
                completed_qty=int(summary_dict["completed_qty"]),
                delivered_qty=int(summary_dict["delivered_qty"]),
                accepted_qty=int(summary_dict["accepted_qty"]),
                rework_qty=int(summary_dict["rework_qty"]),
                rejected_qty=int(summary_dict["rejected_qty"]),
                unaccounted_qty=int(summary_dict["unaccounted_qty"]),
            ),
            finances_for_contractor_share=ReceiptFinances(
                accepted_gross_paise=int(summary_dict["accepted_gross_paise"]),
                net_received_paise=int(summary_dict["net_received_paise"]),
                outstanding_paise=int(summary_dict["outstanding_paise"]),
                advance_or_credit_paise=int(summary_dict["advance_or_credit_paise"]),
                rework_potential_paise=int(summary_dict["rework_potential_paise"]),
                unaccounted_potential_paise=int(summary_dict["unaccounted_potential_paise"]),
            ),
            optional_personal_expenses_excluded_by_default=ReceiptOptionalExpenses(
                excluded_by_default=not include_expenses,
                included=include_expenses,
                expenses_paise=int(summary_dict["expenses_paise"])
                if include_expenses
                else None,
            ),
            rendered_text=str(payload["rendered_text"]),
        )
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# 6. get_workspace_summary
# ---------------------------------------------------------------------------


def _compute_workspace_summary_with_conn(
    conn: sqlite3.Connection,
    workspace_id: str,
    period: str,
    from_date_ist: str | None,
    to_date_ist: str | None,
    clock: Clock,
) -> WorkspaceSummaryResponse:
    """Shared read-only helper computing period flow and as-of standing on an open connection."""
    _require_workspace(conn, workspace_id)
    today_ist = clock.today_ist()

    try:
        from_obj = parse_iso_date(from_date_ist) if from_date_ist is not None else None
    except ValueError as exc:
        raise _validation_error(
            str(exc), field="from_date_ist", subcode="INVALID_IST_DATE"
        ) from exc
    try:
        to_obj = parse_iso_date(to_date_ist) if to_date_ist is not None else None
    except ValueError as exc:
        raise _validation_error(
            str(exc), field="to_date_ist", subcode="INVALID_IST_DATE"
        ) from exc

    try:
        resolved_from, resolved_to = resolve_period_window(
            period, today_ist, from_obj, to_obj
        )
    except ValueError as exc:
        raise _validation_error(
            str(exc), field="period", subcode="INVALID_PERIOD_WINDOW"
        ) from exc

    normalized_period = period.strip().lower()
    period_window = PeriodWindow(
        period=normalized_period,  # type: ignore[arg-type]
        from_date_ist=resolved_from.isoformat() if resolved_from is not None else None,
        to_date_ist=resolved_to.isoformat() if resolved_to is not None else None,
    )

    order_rows = conn.execute(
        """
        SELECT * FROM work_orders
        WHERE workspace_id = ?
        ORDER BY created_at_utc ASC, id ASC
        """,
        (workspace_id,),
    ).fetchall()
    event_rows = conn.execute(
        """
        SELECT * FROM work_events
        WHERE workspace_id = ? AND status = 'effective'
        ORDER BY occurred_at_utc ASC, created_at_utc ASC, id ASC
        """,
        (workspace_id,),
    ).fetchall()

    events_by_order: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for ev_row in event_rows:
        events_by_order[str(ev_row["order_id"])].append(dict(ev_row))

    orders_with_events: list[tuple[dict[str, Any], list[dict[str, Any]]]] = []
    active_orders_count = 0
    overdue_orders_count = 0
    for row in order_rows:
        order_dict = dict(row)
        eff_events = events_by_order.get(str(order_dict["id"]), [])
        orders_with_events.append((order_dict, eff_events))
        order_sum, _ = compute_order_reconciliation(order_dict, eff_events, today_ist)
        if order_dict["status"] == "active":
            active_orders_count += 1
        if order_sum["is_overdue"]:
            overdue_orders_count += 1

    period_summary_dict, standing_dict = compute_workspace_summary(
        orders_with_events, resolved_from, resolved_to, today_ist
    )

    return WorkspaceSummaryResponse(
        workspace_id=workspace_id,
        today_ist=today_ist.isoformat(),
        period_window=period_window,
        period_summary=PeriodSummary(**period_summary_dict),
        as_of_standing=AsOfStanding(
            total_outstanding_paise=int(standing_dict["total_outstanding_paise"]),
            total_advance_or_credit_paise=int(
                standing_dict["total_advance_or_credit_paise"]
            ),
            active_orders_count=active_orders_count,
            overdue_orders_count=overdue_orders_count,
        ),
    )


def get_workspace_summary(
    db_path: str | Path,
    workspace_id: str,
    period: str,
    from_date_ist: str | None,
    to_date_ist: str | None,
    clock: Clock,
) -> WorkspaceSummaryResponse:
    """Compute IST-period flow metrics separated from cumulative as-of receivables."""
    conn = get_connection(db_path)
    try:
        return _compute_workspace_summary_with_conn(
            conn, workspace_id, period, from_date_ist, to_date_ist, clock
        )
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# 7. delete_order
# ---------------------------------------------------------------------------


def delete_order(
    db_path: str | Path,
    workspace_id: str,
    order_id: str,
    expected_order_version: int | None,
    clock: Clock,
) -> DeleteOrderResponse:
    """Hard-delete a work order, all its events, and linked idempotency records."""
    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        try:
            ws_row = _require_workspace(conn, workspace_id)
            order_dict = _fetch_order(conn, workspace_id, order_id)

            current_version = int(order_dict["version"])
            if expected_order_version is not None and expected_order_version != current_version:
                raise _stale_version(order_id, expected_order_version, current_version)

            count_row = conn.execute(
                "SELECT COUNT(*) AS cnt FROM work_events WHERE order_id = ?",
                (order_id,),
            ).fetchone()
            deleted_events_count = int(count_row["cnt"]) if count_row is not None else 0

            conn.execute(
                """
                DELETE FROM idempotency_records
                WHERE workspace_id = ?
                  AND (
                    order_id = ?
                    OR target_event_id IN (SELECT id FROM work_events WHERE order_id = ?)
                  )
                """,
                (workspace_id, order_id, order_id),
            )
            conn.execute(
                "DELETE FROM work_orders WHERE id = ? AND workspace_id = ?",
                (order_id, workspace_id),
            )

            new_ws_version = int(ws_row["version"]) + 1
            conn.execute(
                "UPDATE workspaces SET version = ?, updated_at_utc = ? WHERE id = ?",
                (new_ws_version, format_utc_iso(clock.now_utc()), workspace_id),
            )
            conn.commit()
            return DeleteOrderResponse(
                deleted_order_id=order_id,
                deleted_events_count=deleted_events_count,
                workspace_version=new_ws_version,
            )
        except Exception:
            if conn.in_transaction:
                conn.rollback()
            raise
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# 8. delete_event
# ---------------------------------------------------------------------------


def delete_event(
    db_path: str | Path,
    workspace_id: str,
    event_id: str,
    expected_order_version: int,
    clock: Clock,
) -> DeleteEventResponse:
    """Hard-delete an effective non-create event and safely restore any superseded prior event."""
    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        try:
            _require_workspace(conn, workspace_id)
            target_row = conn.execute(
                "SELECT * FROM work_events WHERE id = ? AND workspace_id = ?",
                (event_id, workspace_id),
            ).fetchone()
            if target_row is None:
                raise _not_found("event", event_id)
            target = dict(target_row)

            if target["status"] == "superseded":
                raise ApiError(
                    status_code=409,
                    code="ALREADY_SUPERSEDED",
                    message=(
                        "Intermediate superseded events cannot be deleted individually. "
                        "Delete the latest effective event or delete the whole order."
                    ),
                    details={
                        "event_id": event_id,
                        "superseded_by_event_id": target.get("superseded_by_event_id"),
                    },
                )

            if target["event_kind"] == "order_created":
                raise ApiError(
                    status_code=422,
                    code="UNSUPPORTED_OPERATION",
                    message=(
                        "Cannot delete the initial order_created event directly. "
                        "Delete the work order instead."
                    ),
                    details={
                        "operation": "delete_event",
                        "suggestion": f"Use DELETE /api/orders/{target['order_id']} to delete the order.",
                    },
                )

            order_dict = _fetch_order(conn, workspace_id, str(target["order_id"]))
            current_version = int(order_dict["version"])
            if expected_order_version != current_version:
                raise _stale_version(
                    str(order_dict["id"]), expected_order_version, current_version
                )

            effective_events = _fetch_order_events(
                conn, str(order_dict["id"]), effective_only=True
            )
            projected_events = [ev for ev in effective_events if str(ev["id"]) != event_id]

            restored_event_id: str | None = target.get("supersedes_event_id")
            if restored_event_id is not None:
                prior_row = conn.execute(
                    "SELECT * FROM work_events WHERE id = ? AND order_id = ?",
                    (restored_event_id, order_dict["id"]),
                ).fetchone()
                if prior_row is not None:
                    prior_dict = dict(prior_row)
                    prior_dict["status"] = "effective"
                    prior_dict["superseded_by_event_id"] = None
                    projected_events.append(prior_dict)
                else:
                    restored_event_id = None

            _validate_projected_order_invariants(
                order_dict, projected_events, field_prefix="event_id"
            )

            # Delete target row and stale idempotency records BEFORE restoring prior_event
            # to avoid partial unique index collisions (idx_one_effective_delivery_per_order).
            if restored_event_id is not None:
                conn.execute(
                    """
                    DELETE FROM idempotency_records
                    WHERE workspace_id = ?
                      AND (target_event_id = ? OR target_event_id = ?)
                    """,
                    (workspace_id, event_id, restored_event_id),
                )
            else:
                conn.execute(
                    """
                    DELETE FROM idempotency_records
                    WHERE workspace_id = ? AND target_event_id = ?
                    """,
                    (workspace_id, event_id),
                )

            conn.execute(
                "DELETE FROM work_events WHERE id = ? AND workspace_id = ?",
                (event_id, workspace_id),
            )

            if restored_event_id is not None:
                conn.execute(
                    """
                    UPDATE work_events
                    SET status = 'effective', superseded_by_event_id = NULL
                    WHERE id = ? AND order_id = ?
                    """,
                    (restored_event_id, order_dict["id"]),
                )

            now_utc_iso = format_utc_iso(clock.now_utc())
            summary_dict, flag_dicts = compute_order_reconciliation(
                order_dict, projected_events, clock.today_ist()
            )
            order_dict["status"] = summary_dict["derived_status"]
            order_dict["version"] = current_version + 1
            order_dict["updated_at_utc"] = now_utc_iso

            conn.execute(
                """
                UPDATE work_orders
                SET status = ?, version = ?, updated_at_utc = ?
                WHERE id = ? AND workspace_id = ?
                """,
                (
                    order_dict["status"],
                    order_dict["version"],
                    order_dict["updated_at_utc"],
                    order_dict["id"],
                    workspace_id,
                ),
            )
            conn.commit()

            summary_dto, _ = _build_order_summary_dto(order_dict, summary_dict, flag_dicts)
            return DeleteEventResponse(
                deleted_event_id=event_id,
                restored_event_id=restored_event_id,
                order=_order_row_to_header(order_dict),
                summary=summary_dto,
            )
        except Exception:
            if conn.in_transaction:
                conn.rollback()
            raise
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# 9. parse_draft_preview (Read-only M2 canonical EN/Hinglish helper)
# ---------------------------------------------------------------------------


def _parse_int_token(token: str) -> int:
    """Parse an integer token (allowing grouping commas) within MAX_QUANTITY."""
    cleaned = token.replace(",", "").strip()
    if "." in cleaned:
        raise _validation_error(
            f"Quantity '{token}' must be a whole integer.",
            field="transcript",
            subcode="NON_INTEGER_QUANTITY",
        )
    value = int(cleaned)
    if value < 1 or value > MAX_QUANTITY:
        raise _validation_error(
            f"Quantity '{value}' must be between 1 and {MAX_QUANTITY}.",
            field="transcript",
            subcode="OUT_OF_RANGE_QUANTITY",
        )
    return value


def _parse_paise_token(token: str) -> int:
    """Parse a rupee string token into integer paise via Decimal, raising 422 on invalid."""
    try:
        return parse_rupees_to_paise(token)
    except ValueError as exc:
        raise _validation_error(
            str(exc),
            field="transcript",
            subcode="INVALID_RUPEE_AMOUNT",
        ) from exc


def _extract_unit(text: str) -> str | None:
    """Extract canonical piecework unit from text if a known unit token appears."""
    match = _UNIT_TOKEN_RE.search(text)
    if match is None:
        return None
    return UNIT_SYNONYMS[match.group(1).lower()]


def _extract_work_type(text: str) -> str:
    """Infer a concise work type from common English/Hinglish piecework keywords."""
    lowered = text.lower()
    if any(tok in lowered for tok in ("silai", "silne", "stitch", "stitching")):
        return "stitching"
    if any(tok in lowered for tok in ("embroidery", "kadhai", "kadhayi")):
        return "embroidery"
    if any(tok in lowered for tok in ("packing", "pack")):
        return "packing"
    if any(tok in lowered for tok in ("beading", "moti")):
        return "beading"
    return "piecework"


def _localized_text(locale: str, en_text: str, hi_text: str) -> LocalizedTextDTO:
    """Return a LocalizedTextDTO keeping the requested reply locale stable."""
    text = hi_text if locale.lower().startswith("hi") else en_text
    return LocalizedTextDTO(locale=locale, text=text, speech_text=text)


def _preview_projected_summary(
    order_dict: dict[str, Any],
    eff_events: list[dict[str, Any]],
    operations: list[ConfirmedOperation],
    clock: Clock,
) -> tuple[OrderReconciliationSummary | None, list[WarningDTO], str | None]:
    """Simulate operations non-destructively against effective events to compute preview."""
    projected_events = [dict(ev) for ev in eff_events]
    warnings: list[WarningDTO] = []

    for idx, op in enumerate(operations):
        created_at_utc, occurred_at_utc, occurred_date_ist = _resolve_event_timestamps(
            op.occurred_at_utc, clock
        )
        try:
            ev_row, warning = _validate_and_build_non_create_event(
                op,
                op_field_prefix=f"operations.{idx}",
                order_dict=order_dict,
                projected_events=projected_events,
                event_id=f"preview_{idx}",
                bundle_id=None,
                created_at_utc=created_at_utc,
                occurred_at_utc=occurred_at_utc,
                occurred_date_ist=occurred_date_ist,
                raw_transcript=None,
            )
        except ApiError as exc:
            if exc.code == "UNSUPPORTED_OPERATION":
                return None, warnings, exc.message
            raise
        projected_events.append(ev_row)
        if warning is not None:
            warnings.append(warning)

    _validate_projected_order_invariants(order_dict, projected_events, field_prefix="operations")
    summary_dict, flag_dicts = compute_order_reconciliation(
        order_dict, projected_events, clock.today_ist()
    )
    summary_dto, _ = _build_order_summary_dto(order_dict, summary_dict, flag_dicts)
    return summary_dto, warnings, None


def _parse_order_created_op(
    transcript: str, today_ist: date
) -> tuple[OrderCreatedOp | None, list[str], list[str], str | None]:
    """Parse an order creation utterance into OrderCreatedOp + missing/uncertain fields."""
    rate_match = re.search(
        r"(?:@|at|rate)?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*"
        r"(?:rupaye|rupees|rs\.?)?\s*(?:prati|per|/|ek)\s*([A-Za-z]+)",
        transcript,
        re.IGNORECASE,
    )
    if rate_match is None:
        rate_match = re.search(
            r"(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rs\.?)\s*(?:ke\s*hisab|rate)?",
            transcript,
            re.IGNORECASE,
        )

    qty_match = re.search(
        r"(\d[\d,]*)\s*(?:"
        + "|".join(sorted(UNIT_SYNONYMS.keys(), key=len, reverse=True))
        + r")\b",
        transcript,
        re.IGNORECASE,
    )

    quantity = _parse_int_token(qty_match.group(1)) if qty_match else None
    unit = _extract_unit(transcript) or "piece"
    unit_rate_paise = _parse_paise_token(rate_match.group(1)) if rate_match else None

    if quantity is None or unit_rate_paise is None:
        missing: list[str] = []
        if quantity is None:
            missing.append("quantity")
        if unit_rate_paise is None:
            missing.append("unit_rate_paise")
        return None, missing, [], None

    if quantity * unit_rate_paise > MAX_ORDER_TOTAL_PAISE:
        raise _validation_error(
            f"Order expected total exceeds maximum {MAX_ORDER_TOTAL_PAISE} paise.",
            field="transcript",
            subcode="ORDER_TOTAL_EXCEEDS_MAX",
        )

    delivery_due_date_ist: str | None = None
    uncertain: list[str] = []
    kal_ambiguity: str | None = None

    weekday_match = _WEEKDAY_PATTERN.search(transcript)
    if weekday_match is not None:
        delivery_due_date_ist = resolve_weekday_ist(weekday_match.group(1), today_ist).isoformat()
    elif re.search(r"\b(aaj|today)\b", transcript, re.IGNORECASE):
        delivery_due_date_ist = today_ist.isoformat()
    elif re.search(r"\btomorrow\b", transcript, re.IGNORECASE):
        delivery_due_date_ist = (today_ist + timedelta(days=1)).isoformat()
    elif re.search(r"\bkal\b", transcript, re.IGNORECASE):
        uncertain.append("delivery_due_date_ist")
        yesterday_str = (today_ist - timedelta(days=1)).isoformat()
        tomorrow_str = (today_ist + timedelta(days=1)).isoformat()
        kal_ambiguity = (
            f"Did 'kal' mean yesterday ({yesterday_str}) or tomorrow ({tomorrow_str})?"
        )

    contractor_alias: str | None = None
    contractor_match = re.search(
        r"\b(?:from|contractor|thekedar)\s+([A-Za-z][A-Za-z0-9_ -]{0,40})",
        transcript,
        re.IGNORECASE,
    )
    if contractor_match is not None:
        contractor_alias = contractor_match.group(1).strip()

    op = OrderCreatedOp(
        contractor_alias=contractor_alias,
        work_type=_extract_work_type(transcript),
        unit=unit,
        quantity=quantity,
        unit_rate_paise=unit_rate_paise,
        delivery_due_date_ist=delivery_due_date_ist,
        payment_due_date_ist=None,
    )
    missing_fields = ["payment_due_date_ist"]
    if contractor_alias is None:
        missing_fields.append("contractor_alias")
    return op, missing_fields, uncertain, kal_ambiguity


def _parse_existing_order_ops(
    transcript: str,
) -> tuple[str, list[ConfirmedOperation], list[str], str | None]:
    """Parse canonical English/Hinglish utterances targeting an existing order."""
    lowered = transcript.lower()
    operations: list[ConfirmedOperation] = []
    uncertain_fields: list[str] = []
    clarify_reason: str | None = None

    # 1. Refund
    if any(tok in lowered for tok in ("refund", "wapas kiye", "wapas diya", "return kiya")):
        amt_match = re.search(
            r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rs\.?)?",
            transcript,
            re.IGNORECASE,
        )
        if amt_match:
            return (
                "record_refund",
                [PaymentRefundedOp(amount_paise=_parse_paise_token(amt_match.group(1)))],
                [],
                None,
            )

    # 2. Delivery classification
    if any(
        tok in lowered
        for tok in ("accept", "accepted", "delivered", "de di", "de diye", "delivery", "rework", "wapas mili")
    ):
        deliv_m = re.search(
            r"(\d[\d,]*)\s*(?:"
            + "|".join(sorted(UNIT_SYNONYMS.keys(), key=len, reverse=True))
            + r")?\s*(?:de\s*di|de\s*diye|delivered|bheji|sent)",
            transcript,
            re.IGNORECASE,
        )
        if deliv_m is None:
            deliv_m = re.search(
                r"(?:delivered)\s*(\d[\d,]*)",
                transcript,
                re.IGNORECASE,
            )
        acc_m = re.search(
            r"(\d[\d,]*)\s*(?:accept(?:ed)?|pass|sahi|ok)", transcript, re.IGNORECASE
        )
        if acc_m is None:
            acc_m = re.search(r"accept(?:ed)?\s*(\d[\d,]*)", transcript, re.IGNORECASE)

        rew_m = re.search(
            r"(\d[\d,]*)\s*(?:rework|correction|sudhar)", transcript, re.IGNORECASE
        )
        if rew_m is None:
            rew_m = re.search(r"(?:rework|correction)\s*(\d[\d,]*)", transcript, re.IGNORECASE)

        rej_m = re.search(
            r"(\d[\d,]*)\s*(?:reject(?:ed)?|kharab|cancel)", transcript, re.IGNORECASE
        )
        if rej_m is None:
            rej_m = re.search(r"reject(?:ed)?\s*(\d[\d,]*)", transcript, re.IGNORECASE)

        if deliv_m and acc_m:
            delivered_qty = _parse_int_token(deliv_m.group(1))
            accepted_qty = _parse_int_token(acc_m.group(1))
            rework_qty = _parse_int_token(rew_m.group(1)) if rew_m else 0
            rejected_qty = _parse_int_token(rej_m.group(1)) if rej_m else 0
            remainder = delivered_qty - accepted_qty - rework_qty - rejected_qty
            if remainder < 0:
                return (
                    "clarify",
                    [],
                    ["delivery_quantities"],
                    (
                        f"Accepted ({accepted_qty}) + rework ({rework_qty}) + rejected ({rejected_qty}) "
                        f"exceeds delivered ({delivered_qty}). Please check the counts."
                    ),
                )
            return (
                "record_delivery",
                [
                    DeliveryClassifiedOp(
                        delivered_qty=delivered_qty,
                        accepted_qty=accepted_qty,
                        rework_qty=rework_qty,
                        rejected_qty=rejected_qty,
                        unaccounted_qty=remainder,
                    )
                ],
                [],
                None,
            )

    # 3. Payment received
    if any(tok in lowered for tok in ("mile", "mila", "mili", "received", "payment", "advance")) and not any(
        tok in lowered for tok in ("kharch", "spent", "expense", "dhaga", "thread", "complete")
    ):
        amt_match = re.search(
            r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rs\.?)?",
            transcript,
            re.IGNORECASE,
        )
        if amt_match:
            payment_kind = (
                "advance"
                if "advance" in lowered
                else ("final" if "final" in lowered else "partial")
            )
            return (
                "record_payment",
                [
                    PaymentReceivedOp(
                        amount_paise=_parse_paise_token(amt_match.group(1)),
                        payment_kind=payment_kind,  # type: ignore[arg-type]
                    )
                ],
                [],
                None,
            )

    # 4. Progress and/or Expense (supports atomic bundle)
    progress_op: ProgressAddedOp | None = None
    expense_op: ExpenseRecordedOp | None = None

    if any(tok in lowered for tok in ("complete", "completed", "bana", "banayi", "taiyar", "kiya", "ho gayi")):
        prog_match = re.search(
            r"(\d[\d,]*)\s*(?:"
            + "|".join(sorted(UNIT_SYNONYMS.keys(), key=len, reverse=True))
            + r")?\s*(?:bhi\s*)?(?:complete|completed|ho\s*gayi|taiyar)",
            transcript,
            re.IGNORECASE,
        )
        if prog_match is None:
            prog_match = re.search(
                r"(?:completed?|taiyar)\s*(\d[\d,]*)",
                transcript,
                re.IGNORECASE,
            )
        if prog_match:
            qty = _parse_int_token(prog_match.group(1))
            is_cumulative = any(
                cue in lowered for cue in ("total", "so far", "ab tak", "kul")
            )
            is_delta = any(
                cue in lowered
                for cue in ("aaj", "today", "baaki", "remaining", "aur", "more", "bhi")
            )
            if not is_cumulative and not is_delta:
                uncertain_fields.append("progress_mode")
                clarify_reason = (
                    f"Are {qty} newly completed today or your total completed so far?"
                )
            progress_op = ProgressAddedOp(
                mode="cumulative_snapshot" if is_cumulative else "delta",
                quantity=qty,
            )

    if any(tok in lowered for tok in ("kharch", "spent", "expense", "dhaga", "thread", "needle", "sui")):
        exp_match = re.search(
            r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rs\.?)?\s*(?:kharch|spent)?",
            transcript,
            re.IGNORECASE,
        )
        # Prefer amount adjacent to rupees/kharch/spent when both progress & expense exist
        exp_specific = re.search(
            r"(?:spent|kharch\s*(?:hue|kiya)?|for\s*thread|dhage\s*ke\s*liye|₹|rs\.?)\D{0,12}(\d[\d,]*(?:\.\d+)?)|"
            r"(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rs\.?)\s*(?:kharch|spent|on\s*thread)?",
            transcript,
            re.IGNORECASE,
        )
        raw_exp = None
        if exp_specific:
            raw_exp = exp_specific.group(1) or exp_specific.group(2)
        elif exp_match and progress_op is None:
            raw_exp = exp_match.group(1)
        if raw_exp:
            note = "dhaga/thread" if any(t in lowered for t in ("dhag", "thread")) else None
            expense_op = ExpenseRecordedOp(
                amount_paise=_parse_paise_token(raw_exp),
                note=note,
            )

    if progress_op is not None and expense_op is not None:
        operations.extend([progress_op, expense_op])
        return "bundle", operations, uncertain_fields, clarify_reason
    if progress_op is not None:
        return "update_progress", [progress_op], uncertain_fields, clarify_reason
    if expense_op is not None:
        return "record_expense", [expense_op], [], None

    # 5. Work time recorded
    if any(tok in lowered for tok in ("hour", "hours", "ghanta", "ghante", "minute", "minutes", "min")):
        hr_m = re.search(r"(\d[\d,]*)\s*(?:hour|hours|ghanta|ghante)", transcript, re.IGNORECASE)
        min_m = re.search(r"(\d[\d,]*)\s*(?:minute|minutes|min)", transcript, re.IGNORECASE)
        mins = 0
        if hr_m:
            mins += _parse_int_token(hr_m.group(1)) * 60
        if min_m:
            mins += _parse_int_token(min_m.group(1))
        if mins >= 1:
            return "record_work_time", [WorkTimeRecordedOp(duration_minutes=mins)], [], None

    # 6. Discrepancy noted
    if any(tok in lowered for tok in ("discrepancy", "cut", "kaat", "shortfall", "kam diye")):
        amt_m = re.search(r"(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rs\.?)?", transcript, re.IGNORECASE)
        amt = _parse_paise_token(amt_m.group(1)) if amt_m else None
        return "note_discrepancy", [DiscrepancyNotedOp(amount_paise=amt, note=transcript.strip())], [], None

    return "clarify", [], [], "Could not understand the work or payment details. Please rephrase or use touch entry."


def parse_draft_preview(
    db_path: str | Path,
    req: VoiceParseRequest,
    clock: Clock,
) -> VoiceParseResponse:
    """Parse an English/Hinglish utterance into a non-mutating draft or query response."""
    transcript = req.transcript.strip()
    lowered = transcript.lower()
    locale = req.locale

    conn = get_connection(db_path)
    try:
        _require_workspace(conn, req.workspace_id)
        today_ist = clock.today_ist()
        active_orders = _load_active_orders(conn, req.workspace_id)

        explicit_order: dict[str, Any] | None = None
        if req.active_order_id is not None:
            explicit_order = _fetch_order(conn, req.workspace_id, req.active_order_id)

        # Cancel / confirm commands
        if lowered in {"cancel", "band karo", "mat save karo", "chhodo", "hatao", "ruko"}:
            return VoiceParseResponse(
                intent="cancel",
                locale=locale,
                requires_confirmation=False,
            )
        if lowered in {"haan", "haan sahi hai", "sahi hai", "confirm", "yes", "save karo", "theek hai"}:
            return VoiceParseResponse(
                intent="confirm",
                locale=locale,
                requires_confirmation=False,
            )

        # Self-correction on an open draft (`F11`: replace field, never sum)
        corr_match = _SELF_CORRECTION_RE.search(transcript)
        if corr_match is not None and req.current_draft and req.current_draft.get("operations"):
            replacement_raw = corr_match.group(2)
            draft_ops = [dict(op) for op in req.current_draft["operations"]]
            first_op = dict(draft_ops[0])
            kind = first_op.get("kind")
            if kind in {"order_created", "progress_added"} and "quantity" in first_op:
                first_op["quantity"] = _parse_int_token(replacement_raw)
            elif kind in {"payment_received", "payment_refunded", "expense_recorded"}:
                first_op["amount_paise"] = _parse_paise_token(replacement_raw)
            elif kind == "delivery_classified":
                first_op["delivered_qty"] = _parse_int_token(replacement_raw)
            draft_ops[0] = first_op

            projected_summary: dict[str, Any] | None = None
            if kind == "order_created" and first_op.get("quantity") and first_op.get("unit_rate_paise"):
                qty = int(first_op["quantity"])
                rate = int(first_op["unit_rate_paise"])
                if qty * rate > MAX_ORDER_TOTAL_PAISE:
                    raise _validation_error(
                        f"Order expected total exceeds maximum {MAX_ORDER_TOTAL_PAISE} paise.",
                        field="transcript",
                        subcode="ORDER_TOTAL_EXCEEDS_MAX",
                    )
                projected_summary = {
                    "assigned_qty": qty,
                    "agreed_rate_paise": rate,
                    "expected_gross_paise": qty * rate,
                }

            return VoiceParseResponse(
                intent="correct_draft",
                locale=locale,
                resolved_order_id=req.active_order_id,
                operations=draft_ops,
                projected_summary=projected_summary,
                requires_confirmation=True,
            )

        # Query summary
        if any(
            phrase in lowered
            for phrase in ("kitna kamaya", "kamayi", "kamai", "how much did i earn", "earnings", "summary")
        ):
            if any(tok in lowered for tok in ("aaj", "today")):
                period = "today"
            elif any(tok in lowered for tok in ("mahine", "month")):
                period = "this_month"
            else:
                period = "all"
            ws_summary = _compute_workspace_summary_with_conn(
                conn, req.workspace_id, period, None, None, clock
            )
            ps = ws_summary.period_summary
            hourly_en = (
                f"Effective hourly: {format_inr_paise(ps.effective_hourly_paise)}/hr."
                if ps.effective_hourly_paise is not None
                else "Working hours not recorded."
            )
            hourly_hi = (
                f"प्रति घंटा कमाई: {format_inr_paise(ps.effective_hourly_paise)}/घंटा।"
                if ps.effective_hourly_paise is not None
                else "काम के घंटे दर्ज नहीं हैं।"
            )
            answer_text = _localized_text(
                locale,
                (
                    f"Accepted gross: {format_inr_paise(ps.accepted_gross_paise)}, "
                    f"Expenses: {format_inr_paise(ps.expenses_paise)}, "
                    f"Net earned: {format_inr_paise(ps.net_earned_paise)}, "
                    f"Net cash: {format_inr_paise(ps.net_cash_paise)}. "
                    f"Total outstanding: {format_inr_paise(ws_summary.as_of_standing.total_outstanding_paise)}. "
                    f"{hourly_en}"
                ),
                (
                    f"स्वीकृत काम: {format_inr_paise(ps.accepted_gross_paise)}, "
                    f"खर्च: {format_inr_paise(ps.expenses_paise)}, "
                    f"शुद्ध कमाई: {format_inr_paise(ps.net_earned_paise)}, "
                    f"शुद्ध नकद: {format_inr_paise(ps.net_cash_paise)}। "
                    f"कुल बकाया: {format_inr_paise(ws_summary.as_of_standing.total_outstanding_paise)}। "
                    f"{hourly_hi}"
                ),
            )
            return VoiceParseResponse(
                intent="query_summary",
                locale=locale,
                query_answer=QueryAnswerDTO(
                    query_kind="query_summary",
                    localized_text=answer_text,
                    workspace_summary=ws_summary,
                ),
                requires_confirmation=False,
            )

        # Query balance
        if any(
            phrase in lowered
            for phrase in ("paisa baaki", "kitna baaki", "balance", "pending", "kitna lena")
        ) and not any(tok in lowered for tok in ("complete", "ho gayi")):
            target_order = explicit_order
            if target_order is None:
                if len(active_orders) == 1:
                    target_order = active_orders[0]
                elif len(active_orders) > 1:
                    return VoiceParseResponse(
                        intent="clarify",
                        locale=locale,
                        candidate_orders=_build_candidate_orders(active_orders),
                        missing_fields=["order_id"],
                        clarification_prompt=_localized_text(
                            locale,
                            "Multiple active orders exist. Which order do you want to check?",
                            "एक से ज़्यादा चालू ऑर्डर हैं। आप किस ऑर्डर का हिसाब देखना चाहते हैं?",
                        ),
                        requires_confirmation=False,
                    )
                else:
                    return VoiceParseResponse(
                        intent="clarify",
                        locale=locale,
                        missing_fields=["order_id"],
                        clarification_prompt=_localized_text(
                            locale,
                            "No active order found in this passbook yet.",
                            "इस पासबुक में अभी कोई चालू ऑर्डर नहीं है।",
                        ),
                        requires_confirmation=False,
                    )

            eff_events = _fetch_order_events(conn, str(target_order["id"]), effective_only=True)
            summary_dict, flag_dicts = compute_order_reconciliation(
                target_order, eff_events, today_ist
            )
            summary_dto, flag_dtos = _build_order_summary_dto(
                target_order, summary_dict, flag_dicts
            )
            answer_text = _localized_text(
                locale,
                (
                    f"According to your records: accepted gross {format_inr_paise(summary_dto.accepted_gross_paise)}, "
                    f"received {format_inr_paise(summary_dto.net_received_paise)}, "
                    f"outstanding balance {format_inr_paise(summary_dto.outstanding_paise)}."
                ),
                (
                    f"आपके रिकॉर्ड के अनुसार: स्वीकृत काम {format_inr_paise(summary_dto.accepted_gross_paise)}, "
                    f"प्राप्त {format_inr_paise(summary_dto.net_received_paise)}, "
                    f"बकाया {format_inr_paise(summary_dto.outstanding_paise)}।"
                ),
            )
            return VoiceParseResponse(
                intent="query_balance",
                locale=locale,
                resolved_order_id=str(target_order["id"]),
                expected_order_version=int(target_order["version"]),
                query_answer=QueryAnswerDTO(
                    query_kind="query_balance",
                    order_id=str(target_order["id"]),
                    localized_text=answer_text,
                    order_summary=summary_dto,
                    flags=flag_dtos,
                ),
                requires_confirmation=False,
            )

        # Unsupported explicit split-rate / multi-rate amendment
        if any(tok in lowered for tok in ("rate change", "new rate", "alag rate", "rate badal")):
            return VoiceParseResponse(
                intent="unsupported",
                locale=locale,
                clarification_prompt=_localized_text(
                    locale,
                    "Mid-order rate splits are not supported; please create a new batch order for a new rate.",
                    "चलते ऑर्डर में दर बदलना समर्थित नहीं है; नई दर के लिए नया ऑर्डर बनाएँ।",
                ),
                requires_confirmation=False,
            )

        # Order creation detection
        if any(
            tok in lowered
            for tok in ("mili", "mila", "new order", "order", "prati", "per pair", "per piece")
        ) and any(tok in lowered for tok in ("rupaye", "rupees", "rs", "₹", "at ", "@")):
            create_op, missing_fields, uncertain_fields, kal_msg = _parse_order_created_op(
                transcript, today_ist
            )
            if create_op is None:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    missing_fields=missing_fields,
                    clarification_prompt=_localized_text(
                        locale,
                        f"Please provide the missing order details: {', '.join(missing_fields)}.",
                        "कृपया ऑर्डर की मात्रा और प्रति पीस दर स्पष्ट बताएँ।",
                    ),
                    requires_confirmation=True,
                )

            synthetic_order = {
                "assigned_qty": create_op.quantity,
                "agreed_rate_paise": create_op.unit_rate_paise,
                "unit": create_op.unit,
                "status": "active",
                "payment_due_date_ist": create_op.payment_due_date_ist,
            }
            sum_dict, _ = compute_order_reconciliation(synthetic_order, [], today_ist)
            preview_summary, _ = _build_order_summary_dto(synthetic_order, sum_dict, [])

            return VoiceParseResponse(
                intent="clarify" if uncertain_fields else "create_order",
                locale=locale,
                resolved_order_id=None,
                expected_order_version=None,
                operations=[create_op],
                projected_summary=preview_summary,
                missing_fields=missing_fields,
                uncertain_fields=uncertain_fields,
                clarification_prompt=(
                    _localized_text(locale, kal_msg, kal_msg) if kal_msg else None
                ),
                requires_confirmation=True,
            )

        # Existing-order operations
        intent, operations, uncertain_fields, clarify_reason = _parse_existing_order_ops(
            transcript
        )
        if not operations:
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                uncertain_fields=uncertain_fields,
                clarification_prompt=_localized_text(
                    locale,
                    clarify_reason or "Please clarify the piece count or rupee amount.",
                    clarify_reason or "कृपया पीस की संख्या या रुपये स्पष्ट बताएँ।",
                ),
                requires_confirmation=True,
            )

        # Resolve target active order (F14 disambiguation)
        target_order = explicit_order
        if target_order is None:
            if len(active_orders) == 1:
                target_order = active_orders[0]
            elif len(active_orders) > 1:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    resolved_order_id=None,
                    expected_order_version=None,
                    candidate_orders=_build_candidate_orders(active_orders),
                    operations=operations,
                    missing_fields=["order_id"],
                    clarification_prompt=_localized_text(
                        locale,
                        "Multiple active orders match. Please choose which order to update.",
                        "एक से ज़्यादा चालू ऑर्डर हैं। कृपया चुनें कि किस ऑर्डर में जोड़ना है।",
                    ),
                    requires_confirmation=True,
                )
            else:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    operations=operations,
                    missing_fields=["order_id"],
                    clarification_prompt=_localized_text(
                        locale,
                        "No active order exists yet. Please create an order first.",
                        "अभी कोई चालू ऑर्डर नहीं है। कृपया पहले नया ऑर्डर बनाएँ।",
                    ),
                    requires_confirmation=True,
                )

        # Guard explicit unit mismatch without silent conversion (`ADR-004`)
        spoken_unit = _extract_unit(transcript)
        order_unit = str(target_order["unit"])
        if spoken_unit is not None and spoken_unit != order_unit:
            return VoiceParseResponse(
                intent="unsupported",
                locale=locale,
                resolved_order_id=str(target_order["id"]),
                expected_order_version=int(target_order["version"]),
                operations=operations,
                clarification_prompt=_localized_text(
                    locale,
                    (
                        f"Unit mismatch: order uses '{order_unit}' but utterance used "
                        f"'{spoken_unit}'. Automatic conversion is disabled."
                    ),
                    (
                        f"इकाई अलग है: ऑर्डर '{order_unit}' में है, आपने '{spoken_unit}' बोला। "
                        "अपने आप बदलाव नहीं किया जाएगा।"
                    ),
                ),
                requires_confirmation=False,
            )

        eff_events = _fetch_order_events(conn, str(target_order["id"]), effective_only=True)
        if uncertain_fields:
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                resolved_order_id=str(target_order["id"]),
                expected_order_version=int(target_order["version"]),
                operations=operations,
                uncertain_fields=uncertain_fields,
                clarification_prompt=_localized_text(
                    locale,
                    clarify_reason or "Please clarify whether this is today's delta or cumulative total.",
                    clarify_reason or "कृपया स्पष्ट करें कि यह आज का काम है या अब तक का कुल काम।",
                ),
                requires_confirmation=True,
            )

        projected_summary, warnings, unsupported_msg = _preview_projected_summary(
            target_order, eff_events, operations, clock
        )
        if unsupported_msg is not None:
            return VoiceParseResponse(
                intent="unsupported",
                locale=locale,
                resolved_order_id=str(target_order["id"]),
                expected_order_version=int(target_order["version"]),
                operations=operations,
                warnings=warnings,
                clarification_prompt=_localized_text(
                    locale, unsupported_msg, unsupported_msg
                ),
                requires_confirmation=False,
            )

        return VoiceParseResponse(
            intent=intent,  # type: ignore[arg-type]
            locale=locale,
            resolved_order_id=str(target_order["id"]),
            expected_order_version=int(target_order["version"]),
            operations=operations,
            projected_summary=projected_summary,
            warnings=warnings,
            requires_confirmation=True,
        )
    finally:
        conn.close()


__all__ = [
    "confirm_events",
    "correct_event",
    "delete_event",
    "delete_order",
    "get_order_detail",
    "get_order_receipt",
    "get_workspace_summary",
    "list_orders",
    "parse_draft_preview",
]
