"""Pure, stateless, deterministic reconciliation engine for KaamGawah — Bolti Passbook.

This module implements the authoritative quantity and financial reconciliation
rules in integer paise (and ``decimal.Decimal`` with ``ROUND_HALF_UP`` strictly
for effective hourly rate division). It is independent of UI, speech, LLMs,
and database access.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from datetime import UTC, date, datetime
from decimal import Decimal, ROUND_HALF_UP
from typing import Any
from zoneinfo import ZoneInfo

from app.domain.errors import DomainValidationError
from app.domain.events import (
    AMBIGUOUS_RETURNED_TERMS,
    CLOSURE_KINDS,
    CLOSURE_STATES,
    EVENT_VALUE_SEMANTICS,
    SETTLEMENT_STATUSES,
    UNRESOLVED_REASON_CODES,
    WORK_STATUSES,
    classify_returned_term,
)
from app.domain.money import (
    MAX_AMOUNT_PAISE,
    MAX_DURATION_MINUTES,
    MAX_ORDER_TOTAL_PAISE,
    MAX_QUANTITY,
    MAX_RATE_PAISE,
    format_inr_paise,
    format_optional_inr_paise,
    normalize_unit,
    optional_exact_int,
    require_exact_int,
    validate_compatible_unit,
    validate_non_negative_int,
    validate_positive_int,
)

IST_ZONE = ZoneInfo("Asia/Kolkata")

HOURLY_STATUS_COMPUTED = "computed"
HOURLY_STATUS_NOT_RECORDED = "working_hours_not_recorded"
HOURLY_STATUS_RATE_UNKNOWN = "rate_unknown"

_MIN_UTC = datetime(1, 1, 1, 0, 0, 0, tzinfo=UTC)

_EVENT_CAUSAL_PRIORITY: dict[str, int] = {
    "order_created": 0,
    "order_amended": 1,
    "progress_added": 2,
    "delivery_classified": 3,
    "rework_resolved": 4,
    "payment_received": 5,
    "payment_refunded": 6,
    "expense_recorded": 7,
    "work_time_recorded": 8,
    "discrepancy_noted": 9,
    "order_closed": 10,
    "order_reopened": 10,
}


def _row_get(row: Mapping[str, Any], key: str, default: Any = None) -> Any:
    """Safely read a field from either a Mapping/dict or a sqlite3.Row."""
    if hasattr(row, "get"):
        return row.get(key, default)
    try:
        return row[key]
    except (KeyError, IndexError):
        return default


def _row_has_key(row: Mapping[str, Any], key: str) -> bool:
    """Check whether a mapping or sqlite3.Row defines a key."""
    if hasattr(row, "keys"):
        return key in row.keys()
    return key in row


def _optional_stripped_str(value: Any) -> str | None:
    """Return stripped non-empty text or None."""
    if value is None:
        return None
    if isinstance(value, str):
        stripped = value.strip()
        return stripped or None
    return str(value).strip() or None


def _parse_date(value: date | str | None) -> date | None:
    """Parse an ISO YYYY-MM-DD string or date object into a calendar date."""
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        stripped = value.strip()
        if not stripped:
            return None
        return date.fromisoformat(stripped)
    raise DomainValidationError(
        f"Unsupported date value: {value!r}",
        code="INVALID_DATE",
        subcode="UNSUPPORTED_DATE_VALUE",
    )


def _date_to_str(value: date | str | None) -> str | None:
    """Normalize a date or ISO date string into 'YYYY-MM-DD' or None."""
    parsed = _parse_date(value)
    return parsed.isoformat() if parsed is not None else None


def _resolve_today_ist(today_ist: date | str | None) -> date:
    """Resolve an explicit IST date or fall back to the current Asia/Kolkata date."""
    parsed = _parse_date(today_ist)
    if parsed is not None:
        return parsed
    return datetime.now(UTC).astimezone(IST_ZONE).date()


def _parse_optional_utc_datetime(
    raw_utc: Any,
    field_name: str = "occurred_at_utc",
) -> datetime | None:
    """Parse an optional ISO-8601 timestamp or datetime into a UTC-aware datetime."""
    if raw_utc is None:
        return None
    if isinstance(raw_utc, datetime):
        dt = raw_utc
    elif isinstance(raw_utc, str):
        dt_str = raw_utc.strip()
        if not dt_str:
            return None
        if dt_str.endswith("Z"):
            dt_str = f"{dt_str[:-1]}+00:00"
        try:
            dt = datetime.fromisoformat(dt_str)
        except ValueError as exc:
            raise DomainValidationError(
                f"Invalid {field_name} value: {raw_utc!r}",
                code="INVALID_DATE",
                subcode="INVALID_UTC_TIMESTAMP",
                field=field_name,
            ) from exc
    else:
        raise DomainValidationError(
            f"Unsupported {field_name} value: {raw_utc!r}",
            code="INVALID_DATE",
            subcode="UNSUPPORTED_UTC_TIMESTAMP",
            field=field_name,
        )

    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def _event_date_ist(event: Mapping[str, Any]) -> date | None:
    """Resolve an event's Asia/Kolkata calendar date from occurred_date_ist or occurred_at_utc."""
    raw_date = _row_get(event, "occurred_date_ist")
    if raw_date is not None and (not isinstance(raw_date, str) or raw_date.strip()):
        return _parse_date(raw_date)

    dt = _parse_optional_utc_datetime(_row_get(event, "occurred_at_utc"), "occurred_at_utc")
    if dt is None:
        return None
    return dt.astimezone(IST_ZONE).date()


def _order_events_chronologically(
    events: Sequence[Mapping[str, Any]],
) -> list[Mapping[str, Any]]:
    """Return effective events sorted chronologically while preserving timestamp-less fixtures.

    Timestamped events across ``work_events`` and ``work_lifecycle_events`` are merged
    deterministically by IST date, UTC timestamp, causal priority (so same-instant
    delivery precedes rework resolution), creation time, and original index. Events
    without any timestamp stay anchored relative to the immediately preceding event so
    unit fixtures without dates behave deterministically.
    """
    keyed: list[tuple[tuple[Any, ...], Mapping[str, Any]]] = []
    prev_has_ts = False
    prev_date = date.min
    prev_ts = _MIN_UTC

    for idx, ev in enumerate(events):
        if _row_get(ev, "status", "effective") != "effective":
            continue

        kind = str(_row_get(ev, "event_kind") or "")
        ev_utc = _parse_optional_utc_datetime(_row_get(ev, "occurred_at_utc"), "occurred_at_utc")
        ev_date = _event_date_ist(ev)
        created_utc = _parse_optional_utc_datetime(_row_get(ev, "created_at_utc"), "created_at_utc")

        if ev_utc is not None or ev_date is not None:
            resolved_date = ev_date if ev_date is not None else ev_utc.astimezone(IST_ZONE).date()  # type: ignore[union-attr]
            if ev_utc is not None:
                resolved_ts = ev_utc
            elif prev_has_ts and prev_date == resolved_date:
                resolved_ts = prev_ts
            else:
                resolved_ts = datetime(
                    resolved_date.year,
                    resolved_date.month,
                    resolved_date.day,
                    0,
                    0,
                    0,
                    tzinfo=IST_ZONE,
                ).astimezone(UTC)

            causal_rank = _EVENT_CAUSAL_PRIORITY.get(kind, 50)
            prev_has_ts = True
            prev_date = resolved_date
            prev_ts = resolved_ts
            sort_key: tuple[Any, ...] = (
                1,
                resolved_date,
                resolved_ts,
                causal_rank,
                created_utc or resolved_ts,
                idx,
            )
        elif prev_has_ts:
            sort_key = (
                1,
                prev_date,
                prev_ts,
                99,
                created_utc or prev_ts,
                idx,
            )
        else:
            sort_key = (
                0,
                date.min,
                _MIN_UTC,
                0,
                created_utc or _MIN_UTC,
                idx,
            )

        keyed.append((sort_key, ev))

    keyed.sort(key=lambda item: item[0])
    return [item[1] for item in keyed]


def _validate_event_ambiguous_returned(ev: Mapping[str, Any]) -> None:
    """Reject ambiguous bare 'returned' status annotations unless explicitly clarified."""
    kind = _row_get(ev, "event_kind")
    if isinstance(kind, str) and kind.strip().lower() in AMBIGUOUS_RETURNED_TERMS:
        classify_returned_term(kind, clarification=_row_get(ev, "clarified_as"))

    for key in ("raw_status", "return_status", "delivery_status", "ambiguous_term"):
        val = _row_get(ev, key)
        if isinstance(val, str) and val.strip():
            classify_returned_term(val, clarification=_row_get(ev, "clarified_as"))


def _validate_order_rate(raw_rate: Any, field_name: str, *, allow_none: bool) -> int | None:
    """Validate rate integer paise; reject zero/negative, preserve None when unknown."""
    rate = optional_exact_int(raw_rate, field_name)
    if rate is None:
        if allow_none:
            return None
        raise DomainValidationError(
            f"{field_name} is required.",
            code="MISSING_RATE",
            subcode="RATE_REQUIRED",
            field=field_name,
            clarification_needed=True,
        )
    if rate < 0:
        raise DomainValidationError(
            f"{field_name} cannot be negative.",
            code="INVALID_RATE",
            subcode="NEGATIVE_INPUT",
            field=field_name,
        )
    if rate == 0:
        raise DomainValidationError(
            f"{field_name} cannot be zero; omit rate (None) if rate is not yet agreed.",
            code="INVALID_RATE",
            subcode="ZERO_RATE_NOT_ALLOWED",
            field=field_name,
            clarification_needed=True,
        )
    if rate > MAX_RATE_PAISE:
        raise DomainValidationError(
            f"{field_name} exceeds maximum {MAX_RATE_PAISE} paise.",
            code="INVALID_RATE",
            subcode="RATE_OUT_OF_RANGE",
            field=field_name,
        )
    return rate


def _compute_hourly(
    net_earned_paise: int | None,
    recorded_minutes: int,
) -> tuple[int | None, str]:
    """Compute effective hourly paise using exact Decimal ROUND_HALF_UP when deterministic."""
    if recorded_minutes <= 0:
        return None, HOURLY_STATUS_NOT_RECORDED
    if net_earned_paise is None:
        return None, HOURLY_STATUS_RATE_UNKNOWN
    hourly_decimal = (Decimal(net_earned_paise * 60) / Decimal(recorded_minutes)).quantize(
        Decimal("1"),
        rounding=ROUND_HALF_UP,
    )
    return int(hourly_decimal), HOURLY_STATUS_COMPUTED


def _build_discrepancy_flags(
    *,
    unit: str,
    agreed_rate_paise: int | None,
    is_overdue: bool,
    outstanding_paise: int | None,
    advance_or_credit_paise: int | None,
    payment_due_date_str: str | None,
    undelivered_qty: int,
    unaccounted_qty: int,
    unaccounted_potential_paise: int | None,
    rework_qty: int,
    rework_potential_paise: int | None,
    closure_state: str,
    closure_reason: str | None,
    discrepancy_events: Sequence[Mapping[str, Any]],
) -> list[dict[str, Any]]:
    """Build neutral, non-accusatory passbook DiscrepancyFlag entries."""
    flags: list[dict[str, Any]] = []

    if agreed_rate_paise is None:
        flags.append(
            {
                "code": "MISSING_RATE",
                "severity": "caution",
                "message": (
                    "According to your records, the agreed piece rate is still missing "
                    "and must be confirmed before earnings can be calculated."
                ),
                "amount_paise": None,
                "quantity": None,
                "agreed_due_date_ist": None,
            }
        )

    if is_overdue and payment_due_date_str is not None and outstanding_paise is not None:
        flags.append(
            {
                "code": "OVERDUE_BALANCE",
                "severity": "caution",
                "message": (
                    f"According to your records, {format_inr_paise(outstanding_paise)} "
                    f"remains outstanding past the noted payment date ({payment_due_date_str})."
                ),
                "amount_paise": outstanding_paise,
                "quantity": None,
                "agreed_due_date_ist": payment_due_date_str,
            }
        )

    if unaccounted_qty > 0:
        val_note = (
            f"conditional value {format_inr_paise(unaccounted_potential_paise)}"
            if unaccounted_potential_paise is not None
            else "rate pending"
        )
        flags.append(
            {
                "code": "UNACCOUNTED_PIECES",
                "severity": "caution",
                "message": (
                    f"According to your records, {unaccounted_qty} {unit} remain "
                    f"unaccounted from delivery ({val_note}, not included in earned income)."
                ),
                "amount_paise": unaccounted_potential_paise,
                "quantity": unaccounted_qty,
                "agreed_due_date_ist": None,
            }
        )

    if rework_qty > 0:
        val_note = (
            f"conditional value {format_inr_paise(rework_potential_paise)}"
            if rework_potential_paise is not None
            else "rate pending"
        )
        flags.append(
            {
                "code": "REWORK_PENDING",
                "severity": "info",
                "message": (
                    f"According to your records, {rework_qty} {unit} were returned "
                    f"for rework ({val_note}, pending acceptance)."
                ),
                "amount_paise": rework_potential_paise,
                "quantity": rework_qty,
                "agreed_due_date_ist": None,
            }
        )

    if closure_state == "closed_unresolved":
        unresolved_parts: list[str] = []
        if outstanding_paise is not None and outstanding_paise > 0:
            unresolved_parts.append(f"{format_inr_paise(outstanding_paise)} outstanding")
        if advance_or_credit_paise is not None and advance_or_credit_paise > 0:
            unresolved_parts.append(
                f"{format_inr_paise(advance_or_credit_paise)} unapplied advance"
            )
        if undelivered_qty > 0:
            unresolved_parts.append(f"{undelivered_qty} {unit} undelivered")
        if rework_qty > 0:
            unresolved_parts.append(f"{rework_qty} {unit} pending rework")
        if unaccounted_qty > 0:
            unresolved_parts.append(f"{unaccounted_qty} {unit} unaccounted")
        if agreed_rate_paise is None:
            unresolved_parts.append("piece rate missing")

        summary_part = ", ".join(unresolved_parts) if unresolved_parts else "unresolved items noted"
        reason_part = f" Reason noted: {closure_reason}." if closure_reason else ""
        unresolved_qty_total = undelivered_qty + rework_qty + unaccounted_qty
        flags.append(
            {
                "code": "CLOSED_UNRESOLVED",
                "severity": "caution",
                "message": (
                    f"According to your records, this batch was closed with unresolved items "
                    f"({summary_part}).{reason_part}"
                ),
                "amount_paise": outstanding_paise
                if outstanding_paise is not None and outstanding_paise > 0
                else None,
                "quantity": unresolved_qty_total if unresolved_qty_total > 0 else None,
                "agreed_due_date_ist": None,
            }
        )

    for ev in discrepancy_events:
        ev_amount = optional_exact_int(_row_get(ev, "amount_paise"), "amount_paise")
        ev_qty = optional_exact_int(_row_get(ev, "quantity"), "quantity")
        raw_note = _row_get(ev, "note")
        note = raw_note.strip() if isinstance(raw_note, str) and raw_note.strip() else None

        if ev_amount is not None and note is not None:
            message = (
                f"According to your records, a discrepancy of "
                f"{format_inr_paise(ev_amount)} was noted ({note})."
            )
        elif note is not None:
            message = f"According to your records, a discrepancy was noted: {note}."
        elif ev_amount is not None:
            message = (
                f"According to your records, a discrepancy of "
                f"{format_inr_paise(ev_amount)} was noted."
            )
        elif ev_qty is not None:
            message = (
                f"According to your records, a discrepancy involving "
                f"{ev_qty} {unit} was noted."
            )
        else:
            message = "According to your records, a discrepancy was noted for review."

        flags.append(
            {
                "code": "DISCREPANCY_NOTED",
                "severity": "caution",
                "message": message,
                "amount_paise": ev_amount,
                "quantity": ev_qty,
                "agreed_due_date_ist": None,
            }
        )

    return flags


def _apply_order_amended(
    *,
    ev: Mapping[str, Any],
    unit: str,
    assigned_qty: int,
    agreed_rate_paise: int | None,
    delivery_rate_paise: int | None,
    payment_due_date: date | None,
    completed_qty: int,
    has_effective_delivery: bool,
    delivered_qty: int,
    unit_conversion_rules: Mapping[tuple[str, str], int] | None,
) -> tuple[int, int | None, int | None, date | None]:
    """Apply an explicit order_amended event while preserving historical delivered rates."""
    _, factor = validate_compatible_unit(
        unit,
        _row_get(ev, "unit"),
        conversion_rule=unit_conversion_rules,
    )

    raw_qty = _row_get(ev, "assigned_qty")
    if raw_qty is None:
        raw_qty = _row_get(ev, "quantity")

    new_assigned_qty = assigned_qty
    if raw_qty is not None:
        amended_qty = (
            validate_positive_int(require_exact_int(raw_qty, "quantity"), "quantity") * factor
        )
        raw_mode = _row_get(ev, "mode")
        new_assigned_qty = (assigned_qty + amended_qty) if raw_mode == "delta" else amended_qty
        if new_assigned_qty > MAX_QUANTITY:
            raise DomainValidationError(
                f"quantity exceeds maximum {MAX_QUANTITY}.",
                code="INVALID_QUANTITY",
                subcode="VALUE_OUT_OF_RANGE",
                field="quantity",
            )
        if new_assigned_qty < completed_qty:
            raise DomainValidationError(
                (
                    f"Amended assigned quantity ({new_assigned_qty}) cannot be less than "
                    f"already completed quantity ({completed_qty})."
                ),
                code="INCONSISTENT_QUANTITIES",
                subcode="AMENDED_BELOW_COMPLETED",
                field="quantity",
                clarification_needed=True,
            )
        if has_effective_delivery and new_assigned_qty < delivered_qty:
            raise DomainValidationError(
                (
                    f"Amended assigned quantity ({new_assigned_qty}) cannot be less than "
                    f"already delivered quantity ({delivered_qty})."
                ),
                code="INCONSISTENT_QUANTITIES",
                subcode="AMENDED_BELOW_DELIVERED",
                field="quantity",
                clarification_needed=True,
            )

    raw_rate = _row_get(ev, "agreed_rate_paise")
    if raw_rate is None:
        raw_rate = _row_get(ev, "unit_rate_paise")

    new_agreed_rate = agreed_rate_paise
    new_delivery_rate = delivery_rate_paise
    if raw_rate is not None:
        amended_rate = _validate_order_rate(raw_rate, "unit_rate_paise", allow_none=False)
        if has_effective_delivery and delivery_rate_paise is not None and amended_rate != delivery_rate_paise:
            raise DomainValidationError(
                "Cannot change agreed piece rate mid-order after delivery classification.",
                code="UNSUPPORTED_OPERATION",
                subcode="SPLIT_RATE_AMENDMENT_UNSUPPORTED",
                field="unit_rate_paise",
            )
        new_agreed_rate = amended_rate
        if not has_effective_delivery or new_delivery_rate is None:
            new_delivery_rate = amended_rate

    if new_agreed_rate is not None and new_assigned_qty * new_agreed_rate > MAX_ORDER_TOTAL_PAISE:
        raise DomainValidationError(
            f"Order expected total exceeds maximum {MAX_ORDER_TOTAL_PAISE} paise.",
            code="ORDER_VALUE_EXCEEDED",
            subcode="ORDER_TOTAL_EXCEEDS_MAX",
        )

    new_payment_due = payment_due_date
    if _row_has_key(ev, "payment_due_date_ist"):
        new_payment_due = _parse_date(_row_get(ev, "payment_due_date_ist"))

    return new_assigned_qty, new_agreed_rate, new_delivery_rate, new_payment_due


def _apply_progress_event(
    *,
    ev: Mapping[str, Any],
    unit: str,
    assigned_qty: int,
    completed_qty: int,
    unit_conversion_rules: Mapping[tuple[str, str], int] | None,
) -> int:
    """Apply delta or idempotent cumulative_snapshot progress without double-counting."""
    _, factor = validate_compatible_unit(
        unit,
        _row_get(ev, "unit"),
        conversion_rule=unit_conversion_rules,
    )
    raw_mode = _row_get(ev, "mode") or "delta"
    if raw_mode not in EVENT_VALUE_SEMANTICS["progress_added"]:
        raise DomainValidationError(
            f"Unsupported progress mode: {raw_mode!r}",
            code="INVALID_EVENT_MODE",
            subcode="UNSUPPORTED_PROGRESS_MODE",
            field="mode",
        )

    qty_raw = require_exact_int(_row_get(ev, "quantity"), "quantity")
    if qty_raw < 0:
        raise DomainValidationError(
            "progress_added quantity cannot be negative.",
            code="INVALID_QUANTITY",
            subcode="NEGATIVE_INPUT",
            field="quantity",
        )
    if raw_mode == "delta" and qty_raw == 0:
        raise DomainValidationError(
            "progress_added quantity in delta mode must be positive.",
            code="INVALID_QUANTITY",
            subcode="NON_POSITIVE_DELTA",
            field="quantity",
        )
    qty = qty_raw * factor
    if qty > MAX_QUANTITY:
        raise DomainValidationError(
            f"quantity exceeds maximum {MAX_QUANTITY}.",
            code="INVALID_QUANTITY",
            subcode="VALUE_OUT_OF_RANGE",
            field="quantity",
        )

    if raw_mode == "cumulative_snapshot":
        if qty < completed_qty:
            raise DomainValidationError(
                (
                    f"Cumulative completed quantity ({qty}) cannot be less than "
                    f"already completed quantity ({completed_qty})."
                ),
                code="INCONSISTENT_QUANTITIES",
                subcode="DECREASED_CUMULATIVE_PROGRESS",
                field="quantity",
                clarification_needed=True,
                details={"cumulative_qty": qty, "previous_completed_qty": completed_qty},
            )
        new_completed = qty
    else:
        new_completed = completed_qty + qty

    if new_completed > assigned_qty:
        raise DomainValidationError(
            f"Total completed quantity ({new_completed}) exceeds assigned quantity ({assigned_qty}).",
            code="INCONSISTENT_QUANTITIES",
            subcode="PROGRESS_EXCEEDS_ASSIGNED",
            field="quantity",
            clarification_needed=True,
            details={"projected_completed": new_completed, "assigned_qty": assigned_qty},
        )
    return new_completed


def _apply_rework_resolved(
    *,
    ev: Mapping[str, Any],
    unit: str,
    has_effective_delivery: bool,
    rework_qty: int,
    accepted_qty: int,
    rejected_qty: int,
    unaccounted_qty: int,
    rework_resolved_qty: int,
    unit_conversion_rules: Mapping[tuple[str, str], int] | None,
) -> tuple[int, int, int, int, int, int]:
    """Transfer resolved rework pieces without re-adding to delivered or assigned counts.

    Returns ``(new_rework, new_accepted, new_rejected, new_unaccounted, new_resolved_total, acc_delta)``.
    """
    if not has_effective_delivery:
        raise DomainValidationError(
            "Cannot resolve rework before delivery classification has been recorded.",
            code="INCONSISTENT_QUANTITIES",
            subcode="REWORK_WITHOUT_DELIVERY",
            field="rework_resolved",
        )

    _, factor = validate_compatible_unit(
        unit,
        _row_get(ev, "unit"),
        conversion_rule=unit_conversion_rules,
    )

    raw_acc = _row_get(ev, "accepted_qty")
    raw_rej = _row_get(ev, "rejected_qty")
    raw_unacc = _row_get(ev, "unaccounted_qty")

    acc_delta = validate_non_negative_int(0 if raw_acc is None else raw_acc, "accepted_qty") * factor
    rej_delta = validate_non_negative_int(0 if raw_rej is None else raw_rej, "rejected_qty") * factor
    unacc_delta = (
        validate_non_negative_int(0 if raw_unacc is None else raw_unacc, "unaccounted_qty") * factor
    )

    resolved_delta = acc_delta + rej_delta + unacc_delta
    if resolved_delta <= 0:
        raise DomainValidationError(
            "rework_resolved must resolve at least 1 piece.",
            code="INVALID_QUANTITY",
            subcode="ZERO_REWORK_RESOLUTION",
            field="rework_resolved",
        )
    if resolved_delta > rework_qty:
        raise DomainValidationError(
            f"Resolved rework quantity ({resolved_delta}) exceeds pending rework ({rework_qty}).",
            code="REWORK_OVERFLOW",
            subcode="REWORK_RESOLUTION_EXCEEDS_PENDING",
            field="rework_resolved",
            clarification_needed=True,
            details={"resolved_qty": resolved_delta, "pending_rework_qty": rework_qty},
        )

    return (
        rework_qty - resolved_delta,
        accepted_qty + acc_delta,
        rejected_qty + rej_delta,
        unaccounted_qty + unacc_delta,
        rework_resolved_qty + resolved_delta,
        acc_delta,
    )


def _compute_work_status(
    *,
    has_effective_delivery: bool,
    assigned_qty: int,
    delivered_qty: int,
    rework_qty: int,
    unaccounted_qty: int,
) -> str:
    """Compute physical work status strictly from delivery and piece-classification state."""
    if not has_effective_delivery or delivered_qty < assigned_qty:
        return "in_progress"
    if rework_qty > 0:
        return "delivered_with_rework"
    if unaccounted_qty > 0:
        return "delivered_with_unaccounted"
    return "work_completed"


def _compute_settlement_status(
    *,
    delivery_rate_paise: int | None,
    accepted_gross_paise: int | None,
    net_received_paise: int,
    outstanding_paise: int | None,
    advance_or_credit_paise: int | None,
) -> str:
    """Compute payment settlement status separately from physical work status and closure."""
    if delivery_rate_paise is None or accepted_gross_paise is None:
        return "rate_pending"
    if advance_or_credit_paise is not None and advance_or_credit_paise > 0:
        return "advance_credit"
    if accepted_gross_paise > 0 and outstanding_paise == 0 and advance_or_credit_paise == 0:
        return "settled"
    if net_received_paise > 0 and outstanding_paise is not None and outstanding_paise > 0:
        return "partial_paid"
    if accepted_gross_paise > 0 and net_received_paise == 0:
        return "unpaid"
    return "no_earnings_yet"


def _compute_unresolved_reasons(
    *,
    delivery_rate_paise: int | None,
    undelivered_qty: int,
    rework_qty: int,
    unaccounted_qty: int,
    outstanding_paise: int | None,
    advance_or_credit_paise: int | None,
) -> list[str]:
    """Compute ordered unresolved reason codes blocking clean batch closure."""
    reasons: list[str] = []
    if delivery_rate_paise is None:
        reasons.append("MISSING_RATE")
    if undelivered_qty > 0:
        reasons.append("UNDELIVERED_WORK")
    if rework_qty > 0:
        reasons.append("UNRESOLVED_REWORK")
    if unaccounted_qty > 0:
        reasons.append("UNACCOUNTED_PIECES")
    if outstanding_paise is not None and outstanding_paise > 0:
        reasons.append("UNPAID_BALANCE")
    if advance_or_credit_paise is not None and advance_or_credit_paise > 0:
        reasons.append("UNAPPLIED_ADVANCE")
    return reasons


def _resolve_closure_state(
    *,
    order: Mapping[str, Any],
    order_status: str,
    active_closure_event: Mapping[str, Any] | None,
    explicitly_reopened: bool,
    allow_unresolved_closure: bool | None,
    unresolved_reasons: list[str],
    can_close_cleanly: bool,
    outstanding_paise: int | None,
    advance_or_credit_paise: int | None,
    undelivered_qty: int,
    rework_qty: int,
    unaccounted_qty: int,
    delivery_rate_paise: int | None,
) -> tuple[str, str | None, str | None, str | None, str]:
    """Validate and resolve explicit closure state without ever auto-closing batches."""
    if active_closure_event is not None:
        raw_kind = _optional_stripped_str(_row_get(active_closure_event, "closure_kind"))
        if raw_kind is not None and raw_kind not in CLOSURE_KINDS:
            raise DomainValidationError(
                f"Unsupported closure_kind: {raw_kind!r}",
                code="INVALID_CLOSURE_KIND",
                subcode="INVALID_CLOSURE_KIND",
                field="closure_kind",
            )

        ev_allow = _row_get(active_closure_event, "allow_unresolved_closure")
        if ev_allow is not None:
            if not isinstance(ev_allow, bool):
                raise DomainValidationError(
                    "allow_unresolved_closure must be a boolean.",
                    code="VALIDATION_ERROR",
                    subcode="INVALID_BOOLEAN",
                    field="allow_unresolved_closure",
                )
            effective_allow = ev_allow
        elif allow_unresolved_closure is not None:
            effective_allow = bool(allow_unresolved_closure)
        else:
            effective_allow = (
                _optional_stripped_str(_row_get(active_closure_event, "unresolved_snapshot_json"))
                is not None
            ) or (
                order_status == "closed"
                and _optional_stripped_str(_row_get(order, "closure_kind")) == "unresolved"
                and _row_get(active_closure_event, "id") is not None
            )

        closure_reason = _optional_stripped_str(_row_get(active_closure_event, "closure_reason"))

        if unresolved_reasons and (raw_kind != "unresolved" or not effective_allow):
            raise DomainValidationError(
                (
                    "Batch still has unresolved work or payment items and requires explicit "
                    "confirmation to close as unresolved."
                ),
                code="UNRESOLVED_CLOSURE_CONFIRMATION_REQUIRED",
                subcode="UNRESOLVED_CLOSURE_CONFIRMATION_REQUIRED",
                field="closure_kind",
                clarification_needed=True,
                clarification_options=("unresolved",),
                details={
                    "unresolved_reasons": list(unresolved_reasons),
                    "outstanding_paise": outstanding_paise,
                    "advance_or_credit_paise": advance_or_credit_paise,
                    "undelivered_qty": undelivered_qty,
                    "rework_qty": rework_qty,
                    "unaccounted_qty": unaccounted_qty,
                    "agreed_rate_paise": delivery_rate_paise,
                },
            )

        resolved_kind = raw_kind or ("clean" if not unresolved_reasons else "unresolved")
        if resolved_kind == "unresolved" and not closure_reason:
            raise DomainValidationError(
                "A closure_reason is required when closing a batch with unresolved items.",
                code="CLOSURE_REASON_REQUIRED",
                subcode="CLOSURE_REASON_REQUIRED",
                field="closure_reason",
                clarification_needed=True,
                details={
                    "unresolved_reasons": list(unresolved_reasons),
                    "closure_kind": resolved_kind,
                },
            )

        closure_state = "closed_clean" if resolved_kind == "clean" else "closed_unresolved"
        closed_at_utc = (
            _optional_stripped_str(_row_get(active_closure_event, "occurred_at_utc"))
            or _optional_stripped_str(_row_get(active_closure_event, "created_at_utc"))
            or _optional_stripped_str(_row_get(order, "closed_at_utc"))
        )
        return closure_state, resolved_kind, closure_reason, closed_at_utc, "closed"

    if explicitly_reopened:
        derived_status = "completed" if can_close_cleanly else "active"
        return "open", None, None, None, derived_status

    if order_status == "closed":
        raw_order_kind = _optional_stripped_str(_row_get(order, "closure_kind"))
        if raw_order_kind in CLOSURE_KINDS:
            resolved_kind = raw_order_kind
        else:
            resolved_kind = "clean" if can_close_cleanly else "unresolved"
        closure_state = "closed_clean" if resolved_kind == "clean" else "closed_unresolved"
        closure_reason = _optional_stripped_str(_row_get(order, "closure_reason"))
        closed_at_utc = _optional_stripped_str(_row_get(order, "closed_at_utc"))
        return closure_state, resolved_kind, closure_reason, closed_at_utc, "closed"

    derived_status = "completed" if can_close_cleanly else "active"
    return "open", None, None, None, derived_status


def compute_order_reconciliation(
    order: Mapping[str, Any],
    effective_events: Sequence[Mapping[str, Any]],
    today_ist: date,
    *,
    unit_conversion_rules: Mapping[tuple[str, str], int] | None = None,
    allow_unresolved_closure: bool | None = None,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Compute exact per-order reconciliation metrics and neutral discrepancy flags.

    Only events with ``status == 'effective'`` (or omitted status in unit
    fixtures) are aggregated; superseded rows are ignored. Batches never
    auto-close without an active ``order_closed`` lifecycle event or explicit
    ``status == 'closed'`` order header.
    """
    assigned_qty = validate_positive_int(
        require_exact_int(_row_get(order, "assigned_qty"), "assigned_qty"),
        "assigned_qty",
    )
    agreed_rate_paise = _validate_order_rate(
        _row_get(order, "agreed_rate_paise"),
        "agreed_rate_paise",
        allow_none=True,
    )
    unit = normalize_unit(str(_row_get(order, "unit") or "piece"))
    order_status = str(_row_get(order, "status") or "active")
    payment_due_date = _parse_date(_row_get(order, "payment_due_date_ist"))
    today_date = _parse_date(today_ist)
    if today_date is None:
        raise DomainValidationError("today_ist is required.", code="INVALID_DATE", subcode="DATE_REQUIRED")

    if agreed_rate_paise is not None and assigned_qty * agreed_rate_paise > MAX_ORDER_TOTAL_PAISE:
        raise DomainValidationError(
            f"Order expected total exceeds maximum {MAX_ORDER_TOTAL_PAISE} paise.",
            code="ORDER_VALUE_EXCEEDED",
            subcode="ORDER_TOTAL_EXCEEDS_MAX",
        )

    completed_qty = 0
    has_effective_delivery = False
    delivered_qty = 0
    accepted_qty = 0
    rework_qty = 0
    rejected_qty = 0
    unaccounted_qty = 0
    rework_resolved_qty = 0
    delivery_rate_paise: int | None = agreed_rate_paise

    gross_received_paise = 0
    total_refunded_paise = 0
    expenses_paise = 0
    recorded_minutes = 0
    discrepancy_events: list[Mapping[str, Any]] = []
    active_closure_event: Mapping[str, Any] | None = None
    explicitly_reopened = False

    ordered_events = _order_events_chronologically(effective_events)

    for ev in ordered_events:
        _validate_event_ambiguous_returned(ev)
        kind = _row_get(ev, "event_kind")

        if kind == "order_created":
            validate_compatible_unit(
                unit,
                _row_get(ev, "unit"),
                conversion_rule=unit_conversion_rules,
            )
        elif kind == "order_amended":
            assigned_qty, agreed_rate_paise, delivery_rate_paise, payment_due_date = (
                _apply_order_amended(
                    ev=ev,
                    unit=unit,
                    assigned_qty=assigned_qty,
                    agreed_rate_paise=agreed_rate_paise,
                    delivery_rate_paise=delivery_rate_paise,
                    payment_due_date=payment_due_date,
                    completed_qty=completed_qty,
                    has_effective_delivery=has_effective_delivery,
                    delivered_qty=delivered_qty,
                    unit_conversion_rules=unit_conversion_rules,
                )
            )
        elif kind == "progress_added":
            completed_qty = _apply_progress_event(
                ev=ev,
                unit=unit,
                assigned_qty=assigned_qty,
                completed_qty=completed_qty,
                unit_conversion_rules=unit_conversion_rules,
            )
        elif kind == "delivery_classified":
            if has_effective_delivery:
                raise DomainValidationError(
                    "Multiple effective delivery_classified events found for a single order.",
                    code="DUPLICATE_DELIVERY",
                    subcode="DUPLICATE_DELIVERY",
                )
            _, factor = validate_compatible_unit(
                unit,
                _row_get(ev, "unit"),
                conversion_rule=unit_conversion_rules,
            )
            has_effective_delivery = True
            delivered_qty = validate_positive_int(
                _row_get(ev, "delivered_qty"), "delivered_qty", minimum=1
            ) * factor
            accepted_qty = validate_non_negative_int(_row_get(ev, "accepted_qty"), "accepted_qty") * factor
            rework_qty = validate_non_negative_int(_row_get(ev, "rework_qty"), "rework_qty") * factor
            rejected_qty = validate_non_negative_int(_row_get(ev, "rejected_qty"), "rejected_qty") * factor
            unaccounted_qty = (
                validate_non_negative_int(_row_get(ev, "unaccounted_qty"), "unaccounted_qty") * factor
            )

            if delivered_qty > assigned_qty:
                raise DomainValidationError(
                    f"Delivered quantity ({delivered_qty}) exceeds assigned quantity ({assigned_qty}).",
                    code="INCONSISTENT_QUANTITIES",
                    subcode="DELIVERED_EXCEEDS_ASSIGNED",
                    field="delivered_qty",
                    clarification_needed=True,
                )
            if delivered_qty != accepted_qty + rework_qty + rejected_qty + unaccounted_qty:
                raise DomainValidationError(
                    "Delivery quantities fail physical conservation invariant.",
                    code="INCONSISTENT_QUANTITIES",
                    subcode="QUANTITY_CONSERVATION_ERROR",
                    clarification_needed=True,
                )

            ev_rate = _validate_order_rate(
                _row_get(ev, "unit_rate_paise"),
                "unit_rate_paise",
                allow_none=True,
            )
            delivery_rate_paise = ev_rate if ev_rate is not None else agreed_rate_paise
        elif kind == "rework_resolved":
            (
                rework_qty,
                accepted_qty,
                rejected_qty,
                unaccounted_qty,
                rework_resolved_qty,
                _,
            ) = _apply_rework_resolved(
                ev=ev,
                unit=unit,
                has_effective_delivery=has_effective_delivery,
                rework_qty=rework_qty,
                accepted_qty=accepted_qty,
                rejected_qty=rejected_qty,
                unaccounted_qty=unaccounted_qty,
                rework_resolved_qty=rework_resolved_qty,
                unit_conversion_rules=unit_conversion_rules,
            )
        elif kind == "payment_received":
            amt = validate_positive_int(
                _row_get(ev, "amount_paise"), "amount_paise", minimum=1, maximum=MAX_AMOUNT_PAISE
            )
            gross_received_paise += amt
        elif kind == "payment_refunded":
            amt = validate_positive_int(
                _row_get(ev, "amount_paise"), "amount_paise", minimum=1, maximum=MAX_AMOUNT_PAISE
            )
            total_refunded_paise += amt
        elif kind == "expense_recorded":
            amt = validate_positive_int(
                _row_get(ev, "amount_paise"), "amount_paise", minimum=1, maximum=MAX_AMOUNT_PAISE
            )
            expenses_paise += amt
        elif kind == "work_time_recorded":
            mins = validate_positive_int(
                _row_get(ev, "duration_minutes"),
                "duration_minutes",
                minimum=1,
                maximum=MAX_DURATION_MINUTES,
            )
            recorded_minutes += mins
        elif kind == "discrepancy_noted":
            discrepancy_events.append(ev)
        elif kind == "order_closed":
            active_closure_event = ev
            explicitly_reopened = False
        elif kind == "order_reopened":
            active_closure_event = None
            explicitly_reopened = True

    if total_refunded_paise > gross_received_paise:
        raise DomainValidationError(
            "Total refunded amount cannot exceed gross payments received.",
            code="INCONSISTENT_QUANTITIES",
            subcode="REFUND_EXCEEDS_RECEIVED",
            field="amount_paise",
            clarification_needed=True,
        )

    expected_gross_paise: int | None = (
        assigned_qty * agreed_rate_paise if agreed_rate_paise is not None else None
    )
    remaining_to_complete_qty = max(assigned_qty - completed_qty, 0)
    undelivered_qty = max(assigned_qty - delivered_qty, 0)
    net_received_paise = gross_received_paise - total_refunded_paise
    net_cash_paise = net_received_paise - expenses_paise

    if delivery_rate_paise is None:
        accepted_gross_paise: int | None = None
        rework_potential_paise: int | None = None
        unaccounted_potential_paise: int | None = None
        raw_balance_paise: int | None = None
        outstanding_paise: int | None = None
        advance_or_credit_paise: int | None = None
        net_earned_paise: int | None = None
    else:
        if has_effective_delivery:
            accepted_gross_paise = accepted_qty * delivery_rate_paise
            rework_potential_paise = rework_qty * delivery_rate_paise
            unaccounted_potential_paise = unaccounted_qty * delivery_rate_paise
        else:
            accepted_gross_paise = 0
            rework_potential_paise = 0
            unaccounted_potential_paise = 0

        raw_balance_paise = accepted_gross_paise - net_received_paise
        outstanding_paise = max(raw_balance_paise, 0)
        advance_or_credit_paise = max(-raw_balance_paise, 0)
        net_earned_paise = accepted_gross_paise - expenses_paise

    is_overdue = (
        payment_due_date is not None
        and today_date > payment_due_date
        and outstanding_paise is not None
        and outstanding_paise > 0
    )

    effective_hourly_paise, hourly_status = _compute_hourly(net_earned_paise, recorded_minutes)

    work_status = _compute_work_status(
        has_effective_delivery=has_effective_delivery,
        assigned_qty=assigned_qty,
        delivered_qty=delivered_qty,
        rework_qty=rework_qty,
        unaccounted_qty=unaccounted_qty,
    )
    settlement_status = _compute_settlement_status(
        delivery_rate_paise=delivery_rate_paise,
        accepted_gross_paise=accepted_gross_paise,
        net_received_paise=net_received_paise,
        outstanding_paise=outstanding_paise,
        advance_or_credit_paise=advance_or_credit_paise,
    )
    unresolved_reasons = _compute_unresolved_reasons(
        delivery_rate_paise=delivery_rate_paise,
        undelivered_qty=undelivered_qty,
        rework_qty=rework_qty,
        unaccounted_qty=unaccounted_qty,
        outstanding_paise=outstanding_paise,
        advance_or_credit_paise=advance_or_credit_paise,
    )
    can_close_cleanly = len(unresolved_reasons) == 0

    closure_state, closure_kind, closure_reason, closed_at_utc, derived_status = (
        _resolve_closure_state(
            order=order,
            order_status=order_status,
            active_closure_event=active_closure_event,
            explicitly_reopened=explicitly_reopened,
            allow_unresolved_closure=allow_unresolved_closure,
            unresolved_reasons=unresolved_reasons,
            can_close_cleanly=can_close_cleanly,
            outstanding_paise=outstanding_paise,
            advance_or_credit_paise=advance_or_credit_paise,
            undelivered_qty=undelivered_qty,
            rework_qty=rework_qty,
            unaccounted_qty=unaccounted_qty,
            delivery_rate_paise=delivery_rate_paise,
        )
    )

    rate_status = "known" if delivery_rate_paise is not None else "unknown"

    summary: dict[str, Any] = {
        "assigned_qty": assigned_qty,
        "unit": unit,
        "agreed_rate_paise": agreed_rate_paise,
        "effective_rate_paise": delivery_rate_paise,
        "rate_status": rate_status,
        "expected_gross_paise": expected_gross_paise,
        "conditional_order_value_paise": expected_gross_paise,
        "completed_qty": completed_qty,
        "remaining_to_complete_qty": remaining_to_complete_qty,
        "delivered_qty": delivered_qty,
        "undelivered_qty": undelivered_qty,
        "accepted_qty": accepted_qty,
        "rework_qty": rework_qty,
        "rejected_qty": rejected_qty,
        "unaccounted_qty": unaccounted_qty,
        "rework_resolved_qty": rework_resolved_qty,
        "accepted_gross_paise": accepted_gross_paise,
        "rework_potential_paise": rework_potential_paise,
        "unaccounted_potential_paise": unaccounted_potential_paise,
        "gross_received_paise": gross_received_paise,
        "total_refunded_paise": total_refunded_paise,
        "net_received_paise": net_received_paise,
        "raw_balance_paise": raw_balance_paise,
        "outstanding_paise": outstanding_paise,
        "advance_or_credit_paise": advance_or_credit_paise,
        "expenses_paise": expenses_paise,
        "net_earned_paise": net_earned_paise,
        "net_cash_paise": net_cash_paise,
        "is_overdue": is_overdue,
        "recorded_minutes": recorded_minutes,
        "effective_hourly_paise": effective_hourly_paise,
        "hourly_status": hourly_status,
        "has_effective_delivery": has_effective_delivery,
        "work_status": work_status,
        "settlement_status": settlement_status,
        "unresolved_reasons": unresolved_reasons,
        "can_close_cleanly": can_close_cleanly,
        "closure_state": closure_state,
        "closure_kind": closure_kind,
        "closure_reason": closure_reason,
        "closed_at_utc": closed_at_utc,
        "derived_status": derived_status,
    }

    flags = _build_discrepancy_flags(
        unit=unit,
        agreed_rate_paise=delivery_rate_paise,
        is_overdue=is_overdue,
        outstanding_paise=outstanding_paise,
        advance_or_credit_paise=advance_or_credit_paise,
        payment_due_date_str=payment_due_date.isoformat() if payment_due_date else None,
        undelivered_qty=undelivered_qty,
        unaccounted_qty=unaccounted_qty,
        unaccounted_potential_paise=unaccounted_potential_paise,
        rework_qty=rework_qty,
        rework_potential_paise=rework_potential_paise,
        closure_state=closure_state,
        closure_reason=closure_reason,
        discrepancy_events=discrepancy_events,
    )

    return summary, flags


def compute_workspace_summary(
    orders_with_events: Sequence[tuple[Mapping[str, Any], Sequence[Mapping[str, Any]]]],
    from_date_ist: date | None,
    to_date_ist: date | None,
    today_ist: date,
    *,
    unit_conversion_rules: Mapping[tuple[str, str], int] | None = None,
    allow_unresolved_closure: bool | None = None,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Compute IST-period flow summary strictly separated from cumulative as-of standing.

    ``period_summary`` aggregates effective events filtered by each event's
    ``occurred_date_ist`` within ``[from_date_ist, to_date_ist]``.
    ``as_of_standing`` sums per-order ``outstanding_paise`` and
    ``advance_or_credit_paise`` independently across all orders as of ``today_ist``,
    never netting an advance on one order against an unpaid balance on another,
    while separately reporting closed-clean and closed-unresolved standing.
    """
    from_date = _parse_date(from_date_ist)
    to_date = _parse_date(to_date_ist)
    today_date = _parse_date(today_ist)
    if today_date is None:
        raise DomainValidationError("today_ist is required.", code="INVALID_DATE", subcode="DATE_REQUIRED")
    if from_date is not None and to_date is not None and from_date > to_date:
        raise DomainValidationError(
            "from_date_ist must not be after to_date_ist.",
            code="INVALID_DATE",
            subcode="INVALID_DATE_RANGE",
        )

    period_accepted_gross_paise: int | None = 0
    period_received_paise = 0
    period_refunded_paise = 0
    period_expenses_paise = 0
    period_recorded_minutes = 0

    total_outstanding_paise: int | None = 0
    total_advance_or_credit_paise: int | None = 0
    closed_unresolved_orders_count = 0
    closed_unresolved_outstanding_paise = 0
    closed_clean_orders_count = 0

    for order, events in orders_with_events:
        order_summary, _ = compute_order_reconciliation(
            order,
            events,
            today_date,
            unit_conversion_rules=unit_conversion_rules,
            allow_unresolved_closure=allow_unresolved_closure,
        )
        if order_summary["outstanding_paise"] is None:
            total_outstanding_paise = None
        elif total_outstanding_paise is not None:
            total_outstanding_paise += order_summary["outstanding_paise"]

        if order_summary["advance_or_credit_paise"] is None:
            total_advance_or_credit_paise = None
        elif total_advance_or_credit_paise is not None:
            total_advance_or_credit_paise += order_summary["advance_or_credit_paise"]

        if order_summary["closure_state"] == "closed_unresolved":
            closed_unresolved_orders_count += 1
            if order_summary["outstanding_paise"] is not None:
                closed_unresolved_outstanding_paise += order_summary["outstanding_paise"]
        elif order_summary["closure_state"] == "closed_clean":
            closed_clean_orders_count += 1

        unit = str(order_summary["unit"])
        order_delivery_rate: int | None = order_summary["effective_rate_paise"]

        for ev in _order_events_chronologically(events):
            if from_date is not None or to_date is not None:
                ev_date = _event_date_ist(ev)
                if ev_date is None:
                    continue
                if from_date is not None and ev_date < from_date:
                    continue
                if to_date is not None and ev_date > to_date:
                    continue

            kind = _row_get(ev, "event_kind")
            if kind == "delivery_classified":
                _, factor = validate_compatible_unit(
                    unit, _row_get(ev, "unit"), conversion_rule=unit_conversion_rules
                )
                acc_qty = validate_non_negative_int(_row_get(ev, "accepted_qty"), "accepted_qty") * factor
                if order_delivery_rate is None:
                    period_accepted_gross_paise = None
                elif period_accepted_gross_paise is not None:
                    period_accepted_gross_paise += acc_qty * order_delivery_rate
            elif kind == "rework_resolved":
                _, factor = validate_compatible_unit(
                    unit, _row_get(ev, "unit"), conversion_rule=unit_conversion_rules
                )
                raw_acc = _row_get(ev, "accepted_qty")
                acc_delta = (
                    validate_non_negative_int(0 if raw_acc is None else raw_acc, "accepted_qty")
                    * factor
                )
                if order_delivery_rate is None:
                    period_accepted_gross_paise = None
                elif period_accepted_gross_paise is not None:
                    period_accepted_gross_paise += acc_delta * order_delivery_rate
            elif kind == "payment_received":
                period_received_paise += require_exact_int(_row_get(ev, "amount_paise"), "amount_paise")
            elif kind == "payment_refunded":
                period_refunded_paise += require_exact_int(_row_get(ev, "amount_paise"), "amount_paise")
            elif kind == "expense_recorded":
                period_expenses_paise += require_exact_int(_row_get(ev, "amount_paise"), "amount_paise")
            elif kind == "work_time_recorded":
                period_recorded_minutes += require_exact_int(
                    _row_get(ev, "duration_minutes"), "duration_minutes"
                )

    period_net_received_paise = period_received_paise - period_refunded_paise
    period_net_earned_paise = (
        period_accepted_gross_paise - period_expenses_paise
        if period_accepted_gross_paise is not None
        else None
    )
    period_net_cash_paise = period_net_received_paise - period_expenses_paise
    effective_hourly_paise, hourly_status = _compute_hourly(
        period_net_earned_paise, period_recorded_minutes
    )

    period_summary = {
        "accepted_gross_paise": period_accepted_gross_paise,
        "received_paise": period_received_paise,
        "refunded_paise": period_refunded_paise,
        "net_received_paise": period_net_received_paise,
        "expenses_paise": period_expenses_paise,
        "net_earned_paise": period_net_earned_paise,
        "net_cash_paise": period_net_cash_paise,
        "recorded_minutes": period_recorded_minutes,
        "effective_hourly_paise": effective_hourly_paise,
        "hourly_status": hourly_status,
    }

    as_of_standing = {
        "total_outstanding_paise": total_outstanding_paise,
        "total_advance_or_credit_paise": total_advance_or_credit_paise,
        "closed_unresolved_orders_count": closed_unresolved_orders_count,
        "closed_unresolved_outstanding_paise": closed_unresolved_outstanding_paise,
        "closed_clean_orders_count": closed_clean_orders_count,
    }

    return period_summary, as_of_standing


def _unpack_order_bundle(
    bundle: tuple[Mapping[str, Any], Sequence[Mapping[str, Any]]] | Mapping[str, Any],
) -> tuple[Mapping[str, Any], Sequence[Mapping[str, Any]]]:
    """Normalize an ``(order, events)`` tuple or ``{'order': ..., 'events': ...}`` bundle."""
    if isinstance(bundle, Mapping):
        order = _row_get(bundle, "order")
        if order is None:
            return bundle, _row_get(bundle, "events") or ()
        return order, _row_get(bundle, "events") or ()
    if isinstance(bundle, (tuple, list)) and len(bundle) == 2:
        return bundle[0], bundle[1]
    raise DomainValidationError(
        "Each order bundle must be an (order, events) tuple or mapping with 'order' and 'events'.",
        code="INVALID_ORDER_BUNDLE",
        subcode="INVALID_ORDER_BUNDLE",
    )


def _extract_contractor_identity(order: Mapping[str, Any]) -> tuple[tuple[str, str], str | None, str | None]:
    """Extract deterministic grouping key, contractor_id, and contractor_alias from an order."""
    contractor_id = _optional_stripped_str(_row_get(order, "contractor_id"))
    alias = _optional_stripped_str(_row_get(order, "contractor_alias_snap"))
    if alias is None:
        alias = _optional_stripped_str(_row_get(order, "contractor_alias"))
    if alias is not None:
        return ("alias", alias.casefold()), contractor_id, alias
    if contractor_id is not None:
        return ("id", contractor_id), contractor_id, None
    return ("unassigned", ""), None, None


def query_contractor_standings(
    order_bundles: Sequence[tuple[Mapping[str, Any], Sequence[Mapping[str, Any]]] | Mapping[str, Any]],
    today_ist: date | str | None = None,
    *,
    unit_conversion_rules: Mapping[tuple[str, str], int] | None = None,
) -> dict[str, Any]:
    """Aggregate deterministic per-contractor piece counts, financials, and closure counts.

    Preserves non-netted per-order ``outstanding_paise`` and ``advance_or_credit_paise``
    so an advance on one batch never masks unpaid accepted earnings on another.
    """
    today_date = _resolve_today_ist(today_ist)
    grouped: dict[tuple[str, str], dict[str, Any]] = {}
    total_outstanding_paise = 0
    total_advance_or_credit_paise = 0

    for bundle in order_bundles:
        order, events = _unpack_order_bundle(bundle)
        summary, _ = compute_order_reconciliation(
            order,
            events,
            today_date,
            unit_conversion_rules=unit_conversion_rules,
        )
        group_key, contractor_id, contractor_alias = _extract_contractor_identity(order)

        if group_key not in grouped:
            grouped[group_key] = {
                "contractor_id": contractor_id,
                "contractor_alias": contractor_alias,
                "assigned_qty": 0,
                "completed_qty": 0,
                "delivered_qty": 0,
                "undelivered_qty": 0,
                "accepted_qty": 0,
                "rework_qty": 0,
                "rejected_qty": 0,
                "unaccounted_qty": 0,
                "rework_resolved_qty": 0,
                "by_unit": {},
                "accepted_gross_paise": 0,
                "gross_received_paise": 0,
                "total_refunded_paise": 0,
                "net_received_paise": 0,
                "outstanding_paise": 0,
                "advance_or_credit_paise": 0,
                "rework_potential_paise": 0,
                "unaccounted_potential_paise": 0,
                "order_count": 0,
                "open_orders_count": 0,
                "closed_unresolved_orders_count": 0,
                "closed_clean_orders_count": 0,
                "overdue_orders_count": 0,
                "missing_rate_orders_count": 0,
                "order_ids": [],
            }

        entry = grouped[group_key]
        if entry["contractor_id"] is None and contractor_id is not None:
            entry["contractor_id"] = contractor_id
        if entry["contractor_alias"] is None and contractor_alias is not None:
            entry["contractor_alias"] = contractor_alias

        for qty_field in (
            "assigned_qty",
            "completed_qty",
            "delivered_qty",
            "undelivered_qty",
            "accepted_qty",
            "rework_qty",
            "rejected_qty",
            "unaccounted_qty",
            "rework_resolved_qty",
        ):
            entry[qty_field] += int(summary[qty_field])

        unit_key = str(summary["unit"])
        unit_bucket = entry["by_unit"].setdefault(
            unit_key,
            {
                "assigned_qty": 0,
                "completed_qty": 0,
                "delivered_qty": 0,
                "undelivered_qty": 0,
                "accepted_qty": 0,
                "rework_qty": 0,
                "rejected_qty": 0,
                "unaccounted_qty": 0,
                "rework_resolved_qty": 0,
            },
        )
        for qty_field in unit_bucket:
            unit_bucket[qty_field] += int(summary[qty_field])

        if summary["accepted_gross_paise"] is not None:
            entry["accepted_gross_paise"] += int(summary["accepted_gross_paise"])
        else:
            entry["missing_rate_orders_count"] += 1

        entry["gross_received_paise"] += int(summary["gross_received_paise"])
        entry["total_refunded_paise"] += int(summary["total_refunded_paise"])
        entry["net_received_paise"] += int(summary["net_received_paise"])

        if summary["outstanding_paise"] is not None:
            entry["outstanding_paise"] += int(summary["outstanding_paise"])
            total_outstanding_paise += int(summary["outstanding_paise"])
        if summary["advance_or_credit_paise"] is not None:
            entry["advance_or_credit_paise"] += int(summary["advance_or_credit_paise"])
            total_advance_or_credit_paise += int(summary["advance_or_credit_paise"])
        if summary["rework_potential_paise"] is not None:
            entry["rework_potential_paise"] += int(summary["rework_potential_paise"])
        if summary["unaccounted_potential_paise"] is not None:
            entry["unaccounted_potential_paise"] += int(summary["unaccounted_potential_paise"])

        entry["order_count"] += 1
        if summary["closure_state"] == "open":
            entry["open_orders_count"] += 1
        elif summary["closure_state"] == "closed_unresolved":
            entry["closed_unresolved_orders_count"] += 1
        elif summary["closure_state"] == "closed_clean":
            entry["closed_clean_orders_count"] += 1

        if summary["is_overdue"]:
            entry["overdue_orders_count"] += 1

        order_id = _optional_stripped_str(_row_get(order, "id"))
        if order_id is not None:
            entry["order_ids"].append(order_id)

    contractors = list(grouped.values())
    for item in contractors:
        item["by_unit"] = {k: item["by_unit"][k] for k in sorted(item["by_unit"])}
        item["order_ids"].sort()

    contractors.sort(
        key=lambda item: (
            -item["outstanding_paise"],
            -item["advance_or_credit_paise"],
            item["contractor_alias"] is None,
            (item["contractor_alias"] or "").casefold(),
            item["contractor_id"] or "",
        )
    )

    return {
        "today_ist": today_date.isoformat(),
        "contractor_count": len(contractors),
        "total_outstanding_paise": total_outstanding_paise,
        "total_advance_or_credit_paise": total_advance_or_credit_paise,
        "contractors": contractors,
    }


def query_payment_summary(
    order_bundles: Sequence[tuple[Mapping[str, Any], Sequence[Mapping[str, Any]]] | Mapping[str, Any]],
    from_date_ist: date | str | None = None,
    to_date_ist: date | str | None = None,
    *,
    today_ist: date | str | None = None,
    unit_conversion_rules: Mapping[tuple[str, str], int] | None = None,
) -> dict[str, Any]:
    """Compute IST-windowed receipts/refunds alongside matching order balances."""
    from_date = _parse_date(from_date_ist)
    to_date = _parse_date(to_date_ist)
    if from_date is not None and to_date is not None and from_date > to_date:
        raise DomainValidationError(
            "from_date_ist must not be after to_date_ist.",
            code="INVALID_DATE",
            subcode="INVALID_DATE_RANGE",
        )
    today_date = _resolve_today_ist(today_ist)

    total_gross_received_paise = 0
    total_refunded_paise = 0
    total_payment_count = 0
    total_refund_count = 0
    matching_orders: list[dict[str, Any]] = []
    matching_outstanding_paise = 0
    matching_advance_or_credit_paise = 0
    total_outstanding_paise = 0
    total_advance_or_credit_paise = 0

    for bundle in order_bundles:
        order, events = _unpack_order_bundle(bundle)
        summary, _ = compute_order_reconciliation(
            order,
            events,
            today_date,
            unit_conversion_rules=unit_conversion_rules,
        )
        if summary["outstanding_paise"] is not None:
            total_outstanding_paise += int(summary["outstanding_paise"])
        if summary["advance_or_credit_paise"] is not None:
            total_advance_or_credit_paise += int(summary["advance_or_credit_paise"])

        order_gross_received = 0
        order_refunded = 0
        order_payment_count = 0
        order_refund_count = 0

        for ev in _order_events_chronologically(events):
            if from_date is not None or to_date is not None:
                ev_date = _event_date_ist(ev)
                if ev_date is None:
                    continue
                if from_date is not None and ev_date < from_date:
                    continue
                if to_date is not None and ev_date > to_date:
                    continue

            kind = _row_get(ev, "event_kind")
            if kind == "payment_received":
                amt = validate_positive_int(
                    _row_get(ev, "amount_paise"),
                    "amount_paise",
                    minimum=1,
                    maximum=MAX_AMOUNT_PAISE,
                )
                order_gross_received += amt
                order_payment_count += 1
            elif kind == "payment_refunded":
                amt = validate_positive_int(
                    _row_get(ev, "amount_paise"),
                    "amount_paise",
                    minimum=1,
                    maximum=MAX_AMOUNT_PAISE,
                )
                order_refunded += amt
                order_refund_count += 1

        total_gross_received_paise += order_gross_received
        total_refunded_paise += order_refunded
        total_payment_count += order_payment_count
        total_refund_count += order_refund_count

        if order_payment_count > 0 or order_refund_count > 0:
            _, contractor_id, contractor_alias = _extract_contractor_identity(order)
            if summary["outstanding_paise"] is not None:
                matching_outstanding_paise += int(summary["outstanding_paise"])
            if summary["advance_or_credit_paise"] is not None:
                matching_advance_or_credit_paise += int(summary["advance_or_credit_paise"])

            matching_orders.append(
                {
                    "order_id": _optional_stripped_str(_row_get(order, "id")),
                    "work_type": str(_row_get(order, "work_type") or ""),
                    "contractor_id": contractor_id,
                    "contractor_alias": contractor_alias,
                    "unit": summary["unit"],
                    "gross_received_paise": order_gross_received,
                    "total_refunded_paise": order_refunded,
                    "net_received_paise": order_gross_received - order_refunded,
                    "payment_count": order_payment_count,
                    "refund_count": order_refund_count,
                    "order_net_received_paise": summary["net_received_paise"],
                    "accepted_gross_paise": summary["accepted_gross_paise"],
                    "outstanding_paise": summary["outstanding_paise"],
                    "advance_or_credit_paise": summary["advance_or_credit_paise"],
                    "settlement_status": summary["settlement_status"],
                    "closure_state": summary["closure_state"],
                }
            )

    matching_orders.sort(
        key=lambda item: (
            -item["net_received_paise"],
            -(item["outstanding_paise"] or 0),
            item["order_id"] or "",
        )
    )

    return {
        "from_date_ist": from_date.isoformat() if from_date is not None else None,
        "to_date_ist": to_date.isoformat() if to_date is not None else None,
        "gross_received_paise": total_gross_received_paise,
        "total_refunded_paise": total_refunded_paise,
        "net_received_paise": total_gross_received_paise - total_refunded_paise,
        "payment_count": total_payment_count,
        "refund_count": total_refund_count,
        "matching_outstanding_paise": matching_outstanding_paise,
        "matching_advance_or_credit_paise": matching_advance_or_credit_paise,
        "total_outstanding_paise": total_outstanding_paise,
        "total_advance_or_credit_paise": total_advance_or_credit_paise,
        "order_count": len(matching_orders),
        "orders": matching_orders,
    }


def query_rework_summary(
    order_bundles: Sequence[tuple[Mapping[str, Any], Sequence[Mapping[str, Any]]] | Mapping[str, Any]],
    today_ist: date | str | None = None,
    *,
    unit_conversion_rules: Mapping[tuple[str, str], int] | None = None,
) -> dict[str, Any]:
    """Summarize pending rework by unit and potential value, separating open vs closed_unresolved."""
    today_date = _resolve_today_ist(today_ist)

    total_rework_qty = 0
    open_rework_qty = 0
    closed_unresolved_rework_qty = 0
    total_rework_resolved_qty = 0

    by_unit: dict[str, int] = {}
    open_by_unit: dict[str, int] = {}
    closed_unresolved_by_unit: dict[str, int] = {}

    rework_potential_paise = 0
    open_rework_potential_paise = 0
    closed_unresolved_rework_potential_paise = 0

    open_orders: list[dict[str, Any]] = []
    closed_unresolved_orders: list[dict[str, Any]] = []

    for bundle in order_bundles:
        order, events = _unpack_order_bundle(bundle)
        summary, _ = compute_order_reconciliation(
            order,
            events,
            today_date,
            unit_conversion_rules=unit_conversion_rules,
        )
        total_rework_resolved_qty += int(summary["rework_resolved_qty"])

        rework_qty = int(summary["rework_qty"])
        if rework_qty <= 0:
            continue

        unit = str(summary["unit"])
        pot = int(summary["rework_potential_paise"] or 0)
        closure_state = str(summary["closure_state"])
        _, contractor_id, contractor_alias = _extract_contractor_identity(order)

        batch_item = {
            "order_id": _optional_stripped_str(_row_get(order, "id")),
            "work_type": str(_row_get(order, "work_type") or ""),
            "contractor_id": contractor_id,
            "contractor_alias": contractor_alias,
            "unit": unit,
            "rework_qty": rework_qty,
            "rework_resolved_qty": int(summary["rework_resolved_qty"]),
            "agreed_rate_paise": summary["effective_rate_paise"],
            "rework_potential_paise": summary["rework_potential_paise"],
            "work_status": summary["work_status"],
            "closure_state": closure_state,
            "closure_kind": summary["closure_kind"],
            "closure_reason": summary["closure_reason"],
            "derived_status": summary["derived_status"],
        }

        total_rework_qty += rework_qty
        by_unit[unit] = by_unit.get(unit, 0) + rework_qty
        rework_potential_paise += pot

        if closure_state == "closed_unresolved":
            closed_unresolved_rework_qty += rework_qty
            closed_unresolved_by_unit[unit] = closed_unresolved_by_unit.get(unit, 0) + rework_qty
            closed_unresolved_rework_potential_paise += pot
            closed_unresolved_orders.append(batch_item)
        else:
            open_rework_qty += rework_qty
            open_by_unit[unit] = open_by_unit.get(unit, 0) + rework_qty
            open_rework_potential_paise += pot
            open_orders.append(batch_item)

    sort_key = lambda item: (-item["rework_qty"], -(item["rework_potential_paise"] or 0), item["order_id"] or "")
    open_orders.sort(key=sort_key)
    closed_unresolved_orders.sort(key=sort_key)
    all_orders = [*open_orders, *closed_unresolved_orders]

    return {
        "today_ist": today_date.isoformat(),
        "total_rework_qty": total_rework_qty,
        "open_rework_qty": open_rework_qty,
        "closed_unresolved_rework_qty": closed_unresolved_rework_qty,
        "total_rework_resolved_qty": total_rework_resolved_qty,
        "by_unit": {k: by_unit[k] for k in sorted(by_unit)},
        "open_by_unit": {k: open_by_unit[k] for k in sorted(open_by_unit)},
        "closed_unresolved_by_unit": {
            k: closed_unresolved_by_unit[k] for k in sorted(closed_unresolved_by_unit)
        },
        "rework_potential_paise": rework_potential_paise,
        "open_rework_potential_paise": open_rework_potential_paise,
        "closed_unresolved_rework_potential_paise": closed_unresolved_rework_potential_paise,
        "order_count": len(all_orders),
        "open_orders_count": len(open_orders),
        "closed_unresolved_orders_count": len(closed_unresolved_orders),
        "open_orders": open_orders,
        "closed_unresolved_orders": closed_unresolved_orders,
        "orders": all_orders,
    }


def query_unpaid_accepted_work(
    order_bundles: Sequence[tuple[Mapping[str, Any], Sequence[Mapping[str, Any]]] | Mapping[str, Any]],
    today_ist: date | str | None = None,
    *,
    unit_conversion_rules: Mapping[tuple[str, str], int] | None = None,
) -> dict[str, Any]:
    """Return deterministic list of batches with unpaid accepted work plus total outstanding."""
    today_date = _resolve_today_ist(today_ist)
    matching: list[dict[str, Any]] = []
    total_outstanding_paise = 0
    open_outstanding_paise = 0
    closed_unresolved_outstanding_paise = 0

    for bundle in order_bundles:
        order, events = _unpack_order_bundle(bundle)
        summary, _ = compute_order_reconciliation(
            order,
            events,
            today_date,
            unit_conversion_rules=unit_conversion_rules,
        )
        accepted_gross = summary["accepted_gross_paise"]
        outstanding = summary["outstanding_paise"]
        if accepted_gross is None or outstanding is None:
            continue
        if accepted_gross <= 0 or outstanding <= 0:
            continue

        _, contractor_id, contractor_alias = _extract_contractor_identity(order)
        total_outstanding_paise += int(outstanding)
        if summary["closure_state"] == "closed_unresolved":
            closed_unresolved_outstanding_paise += int(outstanding)
        else:
            open_outstanding_paise += int(outstanding)

        matching.append(
            {
                "order_id": _optional_stripped_str(_row_get(order, "id")),
                "work_type": str(_row_get(order, "work_type") or ""),
                "contractor_id": contractor_id,
                "contractor_alias": contractor_alias,
                "unit": summary["unit"],
                "accepted_qty": summary["accepted_qty"],
                "accepted_gross_paise": accepted_gross,
                "net_received_paise": summary["net_received_paise"],
                "outstanding_paise": outstanding,
                "is_overdue": summary["is_overdue"],
                "payment_due_date_ist": _date_to_str(_row_get(order, "payment_due_date_ist")),
                "work_status": summary["work_status"],
                "settlement_status": summary["settlement_status"],
                "closure_state": summary["closure_state"],
                "closure_kind": summary["closure_kind"],
                "closure_reason": summary["closure_reason"],
                "derived_status": summary["derived_status"],
            }
        )

    matching.sort(
        key=lambda item: (
            not bool(item["is_overdue"]),
            item["closure_state"] != "open",
            -int(item["outstanding_paise"]),
            item["payment_due_date_ist"] or "9999-12-31",
            item["order_id"] or "",
        )
    )

    return {
        "today_ist": today_date.isoformat(),
        "total_outstanding_paise": total_outstanding_paise,
        "open_outstanding_paise": open_outstanding_paise,
        "closed_unresolved_outstanding_paise": closed_unresolved_outstanding_paise,
        "order_count": len(matching),
        "orders": matching,
    }


def _normalize_receipt_locale(locale: str | None) -> str:
    """Normalize a locale string to a supported receipt rendering locale."""
    if not locale:
        return "en-IN"
    lowered = locale.strip().lower()
    if lowered.startswith("hi"):
        return "hi-IN"
    if lowered.startswith("ta"):
        return "ta-IN"
    if lowered.startswith("kn"):
        return "kn-IN"
    return "en-IN"


def _render_receipt_text(
    *,
    locale: str,
    receipt_version: int,
    generated_at_utc: str,
    terms: Mapping[str, Any],
    quantities: Mapping[str, Any],
    finances: Mapping[str, Any],
    expenses_section: Mapping[str, Any],
    closure_state: str = "open",
    closure_reason: str | None = None,
) -> str:
    """Render a minimal, non-accusatory, worker-reported receipt summary string."""
    work_type = str(terms["work_type"])
    unit = str(terms["unit"])
    contractor = terms["contractor_alias"]
    assigned_qty = terms["assigned_qty"]
    rate_str = format_optional_inr_paise(terms["agreed_rate_paise"])
    expected_str = format_optional_inr_paise(terms["expected_gross_paise"])

    delivered = quantities["delivered_qty"]
    accepted = quantities["accepted_qty"]
    rework = quantities["rework_qty"]
    rejected = quantities["rejected_qty"]
    unaccounted = quantities["unaccounted_qty"]
    rework_resolved = int(quantities.get("rework_resolved_qty", 0))

    accepted_gross_str = format_optional_inr_paise(finances["accepted_gross_paise"])
    net_received_str = format_inr_paise(finances["net_received_paise"])
    outstanding_str = format_optional_inr_paise(finances["outstanding_paise"])
    advance_val = finances["advance_or_credit_paise"]
    advance_str = format_optional_inr_paise(advance_val)
    rework_pot_str = format_optional_inr_paise(finances["rework_potential_paise"])
    unaccounted_pot_str = format_optional_inr_paise(finances["unaccounted_potential_paise"])

    if locale == "hi-IN":
        lines = [
            f"KaamGawah — कामगार द्वारा दर्ज हिसाब (worker_reported, v{receipt_version})",
            f"समय (UTC): {generated_at_utc}",
            f"काम: {work_type} | मात्रा: {assigned_qty} {unit} @ {rate_str}/{unit} (अपेक्षित: {expected_str})",
        ]
        if contractor:
            lines.append(f"ठेकेदार नाम: {contractor}")
        lines.extend(
            [
                (
                    f"पीस विवरण: कुल दिए {delivered} {unit} "
                    f"(स्वीकृत {accepted} / सुधार {rework} / अस्वीकृत {rejected} / बिना हिसाब {unaccounted})"
                ),
                f"स्वीकृत काम मूल्य: {accepted_gross_str}",
                f"प्राप्त राशि (शुद्ध): {net_received_str}",
            ]
        )
        if rework_resolved > 0:
            lines.append(f"सुधार पूरा: {rework_resolved} {unit}")
        if finances["total_refunded_paise"] > 0:
            lines.append(
                f"  (कुल प्राप्त {format_inr_paise(finances['gross_received_paise'])}, "
                f"वापसी {format_inr_paise(finances['total_refunded_paise'])})"
            )
        lines.append(f"स्वीकृत बकाया: {outstanding_str}")
        if advance_val is not None and advance_val > 0:
            lines.append(f"अग्रिम / क्रेडिट: {advance_str}")
        if rework > 0 or unaccounted > 0:
            lines.append(
                f"अतिरिक्त संभावित (बकाया में शामिल नहीं): सुधार {rework_pot_str}, बिना हिसाब {unaccounted_pot_str}"
            )
        if closure_state == "closed_unresolved":
            reason_note = f" ({closure_reason})" if closure_reason else ""
            lines.append(f"बैच स्थिति: अनसुलझे मदों के साथ बंद{reason_note}")
        elif closure_state == "closed_clean":
            lines.append("बैच स्थिति: साफ तौर पर बंद")
        if expenses_section["included"]:
            lines.extend(
                [
                    f"व्यक्तिगत खर्च: {format_inr_paise(expenses_section['expenses_paise'])}",
                    f"शुद्ध कमाई: {format_optional_inr_paise(expenses_section['net_earned_paise'])}",
                    f"शुद्ध नकद: {format_inr_paise(expenses_section['net_cash_paise'])}",
                ]
            )
        else:
            lines.append("व्यक्तिगत कामगार खर्च: साझा सारांश में शामिल नहीं")
        lines.append("नोट: यह कामगार के रिकॉर्ड पर आधारित सारांश है, कोई कानूनी बिल नहीं।")
        return "\n".join(lines)

    if locale == "ta-IN":
        lines = [
            f"KaamGawah — தொழிலாளர் பதிவு செய்த கணக்கு (worker_reported, v{receipt_version})",
            f"நேரம் (UTC): {generated_at_utc}",
            f"வேலை: {work_type} | அளவு: {assigned_qty} {unit} @ {rate_str}/{unit} (எதிர்பார்ப்பு: {expected_str})",
        ]
        if contractor:
            lines.append(f"ஒப்பந்ததாரர் பெயர்: {contractor}")
        lines.extend(
            [
                (
                    f"எண்ணிக்கை விவரம்: வழங்கியது {delivered} {unit} "
                    f"(ஏற்றது {accepted} / திருத்தம் {rework} / நிராகரிப்பு {rejected} / கணக்கில் வராதது {unaccounted})"
                ),
                f"ஏற்கப்பட்ட வேலை மதிப்பு: {accepted_gross_str}",
                f"பெற்ற தொகை (நிகர): {net_received_str}",
            ]
        )
        if rework_resolved > 0:
            lines.append(f"திருத்தம் தீர்க்கப்பட்டது: {rework_resolved} {unit}")
        if finances["total_refunded_paise"] > 0:
            lines.append(
                f"  (மொத்தம் பெற்றது {format_inr_paise(finances['gross_received_paise'])}, "
                f"திருப்பி அளித்தது {format_inr_paise(finances['total_refunded_paise'])})"
            )
        lines.append(f"ஏற்கப்பட்ட நிலுவை: {outstanding_str}")
        if advance_val is not None and advance_val > 0:
            lines.append(f"முன்பணம் / கடன்: {advance_str}")
        if rework > 0 or unaccounted > 0:
            lines.append(
                f"நிலுவையில் சேராத நிபந்தனை மதிப்பு: திருத்தம் {rework_pot_str}, கணக்கில் வராதது {unaccounted_pot_str}"
            )
        if closure_state == "closed_unresolved":
            reason_note = f" ({closure_reason})" if closure_reason else ""
            lines.append(f"தொகுதி நிலை: தீர்க்கப்படாத விவரங்களுடன் மூடப்பட்டது{reason_note}")
        elif closure_state == "closed_clean":
            lines.append("தொகுதி நிலை: முழுமையாக மூடப்பட்டது")
        if expenses_section["included"]:
            lines.extend(
                [
                    f"தனிப்பட்ட செலவுகள்: {format_inr_paise(expenses_section['expenses_paise'])}",
                    f"நிகர வருமானம்: {format_optional_inr_paise(expenses_section['net_earned_paise'])}",
                    f"நிகர கையிருப்பு: {format_inr_paise(expenses_section['net_cash_paise'])}",
                ]
            )
        else:
            lines.append("தனிப்பட்ட தொழிலாளர் செலவுகள்: இந்தச் சுருக்கத்தில் சேர்க்கப்படவில்லை")
        lines.append("குறிப்பு: இது தொழிலாளர் பதிவு செய்த சுருக்கம் மட்டுமே; சட்ட ரசீது அல்ல.")
        return "\n".join(lines)

    lines = [
        f"KaamGawah — Worker-reported summary (worker_reported, v{receipt_version})",
        f"Generated (UTC): {generated_at_utc}",
        f"Work: {work_type} | Assigned: {assigned_qty} {unit} @ {rate_str}/{unit} (Expected: {expected_str})",
    ]
    if contractor:
        lines.append(f"Contractor: {contractor}")
    lines.extend(
        [
            (
                f"Quantities: Delivered {delivered} {unit} "
                f"({accepted} accepted / {rework} rework / {rejected} rejected / {unaccounted} unaccounted)"
            ),
            f"Accepted gross: {accepted_gross_str}",
            f"Net received: {net_received_str}",
        ]
    )
    if rework_resolved > 0:
        lines.append(f"Rework resolved: {rework_resolved} {unit}")
    if finances["total_refunded_paise"] > 0:
        lines.append(
            f"  (Gross received {format_inr_paise(finances['gross_received_paise'])}, "
            f"refunded {format_inr_paise(finances['total_refunded_paise'])})"
        )
    lines.append(f"Outstanding accepted balance: {outstanding_str}")
    if advance_val is not None and advance_val > 0:
        lines.append(f"Advance / credit: {advance_str}")
    if rework > 0 or unaccounted > 0:
        lines.append(
            f"Conditional value (excluded from due balance): "
            f"rework {rework_pot_str}, unaccounted {unaccounted_pot_str}"
        )
    if closure_state == "closed_unresolved":
        reason_note = f" ({closure_reason})" if closure_reason else ""
        lines.append(f"Batch status: Closed with unresolved items{reason_note}")
    elif closure_state == "closed_clean":
        lines.append("Batch status: Closed cleanly")
    if expenses_section["included"]:
        lines.extend(
            [
                f"Personal worker expenses: {format_inr_paise(expenses_section['expenses_paise'])}",
                f"Net earned: {format_optional_inr_paise(expenses_section['net_earned_paise'])}",
                f"Net cash: {format_inr_paise(expenses_section['net_cash_paise'])}",
            ]
        )
    else:
        lines.append("Personal worker expenses: excluded")
    lines.append("Note: Worker-reported passbook summary; not a formal invoice or legal claim.")
    return "\n".join(lines)


def build_receipt_payload(
    order: Mapping[str, Any],
    summary: Mapping[str, Any],
    locale: str,
    include_expenses: bool,
    now_utc_iso: str,
) -> dict[str, Any]:
    """Build a minimal worker-reported receipt payload excluding personal expenses by default."""
    normalized_locale = _normalize_receipt_locale(locale)
    receipt_version = require_exact_int(_row_get(order, "version", 1), "version")
    contractor_alias = _row_get(order, "contractor_alias_snap")
    if contractor_alias is None:
        contractor_alias = _row_get(order, "contractor_alias")

    terms = {
        "work_type": str(_row_get(order, "work_type") or ""),
        "contractor_alias": contractor_alias,
        "unit": normalize_unit(str(_row_get(order, "unit") or "piece")),
        "assigned_qty": require_exact_int(_row_get(order, "assigned_qty"), "assigned_qty"),
        "agreed_rate_paise": optional_exact_int(_row_get(order, "agreed_rate_paise"), "agreed_rate_paise"),
        "expected_gross_paise": optional_exact_int(
            _row_get(summary, "expected_gross_paise"), "expected_gross_paise"
        ),
        "delivery_due_date_ist": _date_to_str(_row_get(order, "delivery_due_date_ist")),
        "payment_due_date_ist": _date_to_str(_row_get(order, "payment_due_date_ist")),
    }

    quantities = {
        "delivered_qty": require_exact_int(_row_get(summary, "delivered_qty"), "delivered_qty"),
        "accepted_qty": require_exact_int(_row_get(summary, "accepted_qty"), "accepted_qty"),
        "rework_qty": require_exact_int(_row_get(summary, "rework_qty"), "rework_qty"),
        "rejected_qty": require_exact_int(_row_get(summary, "rejected_qty"), "rejected_qty"),
        "unaccounted_qty": require_exact_int(_row_get(summary, "unaccounted_qty"), "unaccounted_qty"),
        "rework_resolved_qty": require_exact_int(
            _row_get(summary, "rework_resolved_qty", 0), "rework_resolved_qty"
        ),
        "has_effective_delivery": bool(_row_get(summary, "has_effective_delivery", False)),
    }

    finances_for_contractor_share = {
        "accepted_gross_paise": optional_exact_int(
            _row_get(summary, "accepted_gross_paise"), "accepted_gross_paise"
        ),
        "gross_received_paise": require_exact_int(
            _row_get(summary, "gross_received_paise"), "gross_received_paise"
        ),
        "total_refunded_paise": require_exact_int(
            _row_get(summary, "total_refunded_paise"), "total_refunded_paise"
        ),
        "net_received_paise": require_exact_int(
            _row_get(summary, "net_received_paise"), "net_received_paise"
        ),
        "outstanding_paise": optional_exact_int(
            _row_get(summary, "outstanding_paise"), "outstanding_paise"
        ),
        "advance_or_credit_paise": optional_exact_int(
            _row_get(summary, "advance_or_credit_paise"), "advance_or_credit_paise"
        ),
        "rework_potential_paise": optional_exact_int(
            _row_get(summary, "rework_potential_paise"), "rework_potential_paise"
        ),
        "unaccounted_potential_paise": optional_exact_int(
            _row_get(summary, "unaccounted_potential_paise"), "unaccounted_potential_paise"
        ),
    }

    if include_expenses:
        optional_personal_expenses: dict[str, Any] = {
            "included": True,
            "expenses_paise": require_exact_int(_row_get(summary, "expenses_paise"), "expenses_paise"),
            "net_earned_paise": optional_exact_int(
                _row_get(summary, "net_earned_paise"), "net_earned_paise"
            ),
            "net_cash_paise": require_exact_int(_row_get(summary, "net_cash_paise"), "net_cash_paise"),
        }
    else:
        optional_personal_expenses = {
            "included": False,
            "expenses_paise": None,
            "net_earned_paise": None,
            "net_cash_paise": None,
        }

    closure_state = str(_row_get(summary, "closure_state") or "open")
    closure_kind = _row_get(summary, "closure_kind")
    closure_reason = _optional_stripped_str(_row_get(summary, "closure_reason"))

    rendered_text = _render_receipt_text(
        locale=normalized_locale,
        receipt_version=receipt_version,
        generated_at_utc=now_utc_iso,
        terms=terms,
        quantities=quantities,
        finances=finances_for_contractor_share,
        expenses_section=optional_personal_expenses,
        closure_state=closure_state,
        closure_reason=closure_reason,
    )

    return {
        "order_id": _row_get(order, "id"),
        "receipt_version": receipt_version,
        "generated_at_utc": now_utc_iso,
        "locale": normalized_locale,
        "record_source": "worker_reported",
        "closure_state": closure_state,
        "closure_kind": closure_kind,
        "closure_reason": closure_reason,
        "terms": terms,
        "quantities": quantities,
        "finances_for_contractor_share": finances_for_contractor_share,
        "optional_personal_expenses_excluded_by_default": optional_personal_expenses,
        "rendered_text": rendered_text,
    }


__all__ = [
    "CLOSURE_KINDS",
    "CLOSURE_STATES",
    "HOURLY_STATUS_COMPUTED",
    "HOURLY_STATUS_NOT_RECORDED",
    "HOURLY_STATUS_RATE_UNKNOWN",
    "IST_ZONE",
    "SETTLEMENT_STATUSES",
    "UNRESOLVED_REASON_CODES",
    "WORK_STATUSES",
    "build_receipt_payload",
    "compute_order_reconciliation",
    "compute_workspace_summary",
    "query_contractor_standings",
    "query_payment_summary",
    "query_rework_summary",
    "query_unpaid_accepted_work",
]
