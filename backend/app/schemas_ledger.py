"""Strict Pydantic v2 ledger, reconciliation, receipt, and voice-parse schemas.

All domain models enforce `ConfigDict(extra="forbid")`, exact integer paise
representation, bounded quantities/amounts, physical delivery conservation,
and IST (`YYYY-MM-DD`) / UTC (`...Z`) timestamp formats per `docs/architecture.md`.
"""

from __future__ import annotations

import re
from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Annotated, Any, Literal

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    Strict,
    field_validator,
    model_validator,
)

DEFAULT_WORKSPACE_ID = "ws_demo_default"

MAX_QTY = 1_000_000
MAX_UNIT_RATE_PAISE = 10_000_000
MAX_AMOUNT_PAISE = 100_000_000
MAX_ORDER_EXPECTED_PAISE = 100_000_000
MAX_DURATION_MINUTES = 100_000

_IST_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

UNIT_SYNONYMS: dict[str, str] = {
    "jodi": "pair",
    "jode": "pair",
    "pair": "pair",
    "pairs": "pair",
    "piece": "piece",
    "pieces": "piece",
    "pcs": "piece",
    "pc": "piece",
    "nag": "piece",
    "dozen": "dozen",
    "dozens": "dozen",
    "darjan": "dozen",
    "bundle": "bundle",
    "bundles": "bundle",
}


def _reject_bool_and_float(value: object) -> object:
    """Reject booleans, floats, and Decimals before integer validation."""
    if isinstance(value, (bool, float, Decimal)):
        raise ValueError("Expected an exact integer, not a boolean or floating-point value.")
    return value


def _strip_required_text(value: object) -> str:
    """Strip text and reject blank values."""
    if not isinstance(value, str):
        raise ValueError("Expected a non-empty string.")
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Field cannot be empty or whitespace.")
    return cleaned


def _strip_optional_text(value: object) -> str | None:
    """Normalize optional strings by stripping whitespace and turning empty into None."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Expected a string or null.")
    cleaned = value.strip()
    return cleaned or None


def _normalize_unit(value: object) -> str:
    """Normalize canonical piecework unit synonyms without silent factor conversion."""
    cleaned = _strip_required_text(value).lower()
    return UNIT_SYNONYMS.get(cleaned, cleaned)


def _validate_ist_date(value: object) -> str | None:
    """Validate optional `YYYY-MM-DD` Asia/Kolkata calendar dates."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Date must be a YYYY-MM-DD string.")
    cleaned = value.strip()
    if not _IST_DATE_RE.fullmatch(cleaned):
        raise ValueError("Date must use YYYY-MM-DD format.")
    date.fromisoformat(cleaned)
    return cleaned


def _validate_required_ist_date(value: object) -> str:
    """Validate required `YYYY-MM-DD` Asia/Kolkata calendar dates."""
    parsed = _validate_ist_date(value)
    if parsed is None:
        raise ValueError("Date is required in YYYY-MM-DD format.")
    return parsed


def _validate_utc_timestamp(value: object) -> str | None:
    """Validate optional ISO-8601 UTC timestamp and normalize to `...Z` notation."""
    if value is None:
        return None
    if isinstance(value, datetime):
        if value.tzinfo is None:
            raise ValueError("UTC timestamp must include explicit timezone information.")
        return value.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    if not isinstance(value, str):
        raise ValueError("Timestamp must be an ISO-8601 UTC string.")
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Timestamp cannot be empty.")
    parsed = datetime.fromisoformat(cleaned)
    if parsed.tzinfo is None:
        raise ValueError("Timestamp must include a timezone offset or trailing 'Z'.")
    return parsed.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def _validate_required_utc_timestamp(value: object) -> str:
    """Validate required ISO-8601 UTC timestamp and normalize to `...Z` notation."""
    parsed = _validate_utc_timestamp(value)
    if parsed is None:
        raise ValueError("UTC timestamp is required.")
    return parsed


def _default_workspace_id(value: object) -> str:
    """Default omitted or blank workspace_id to `ws_demo_default`."""
    if value is None:
        return DEFAULT_WORKSPACE_ID
    if not isinstance(value, str):
        raise ValueError("workspace_id must be a string.")
    cleaned = value.strip()
    return cleaned or DEFAULT_WORKSPACE_ID


StrictExactInt = Annotated[int, BeforeValidator(_reject_bool_and_float), Strict()]
LedgerInt = Annotated[int, BeforeValidator(_reject_bool_and_float)]

PositiveQty = Annotated[
    int, BeforeValidator(_reject_bool_and_float), Strict(), Field(ge=1, le=MAX_QTY)
]
NonNegativeQty = Annotated[
    int, BeforeValidator(_reject_bool_and_float), Strict(), Field(ge=0, le=MAX_QTY)
]
UnitRatePaise = Annotated[
    int,
    BeforeValidator(_reject_bool_and_float),
    Strict(),
    Field(ge=1, le=MAX_UNIT_RATE_PAISE),
]
AmountPaise = Annotated[
    int, BeforeValidator(_reject_bool_and_float), Strict(), Field(ge=1, le=MAX_AMOUNT_PAISE)
]
DurationMinutes = Annotated[
    int,
    BeforeValidator(_reject_bool_and_float),
    Strict(),
    Field(ge=1, le=MAX_DURATION_MINUTES),
]


class StrictSchema(BaseModel):
    """Base Pydantic v2 model forbidding unknown fields across all ledger DTOs."""

    model_config = ConfigDict(extra="forbid")


WorkStatus = Literal[
    "in_progress",
    "delivered_with_rework",
    "delivered_with_unaccounted",
    "work_completed",
]
SettlementStatus = Literal[
    "rate_pending",
    "no_earnings_yet",
    "unpaid",
    "partial_paid",
    "settled",
    "advance_credit",
]
ClosureState = Literal["open", "closed_clean", "closed_unresolved"]
ClosureKind = Literal["clean", "unresolved"]
UnresolvedReasonCode = Literal[
    "MISSING_RATE",
    "UNDELIVERED_WORK",
    "UNRESOLVED_REWORK",
    "UNACCOUNTED_PIECES",
    "UNPAID_BALANCE",
    "UNAPPLIED_ADVANCE",
]


# ---------------------------------------------------------------------------
# Confirmed Ledger Operations (Discriminated Union)
# ---------------------------------------------------------------------------


class OrderCreatedOp(StrictSchema):
    """Operation payload for creating a new piece-rate work order."""

    kind: Literal["order_created"] = "order_created"
    contractor_alias: str | None = None
    work_type: str = Field(..., min_length=1, max_length=120)
    unit: str = Field(..., min_length=1, max_length=40)
    quantity: PositiveQty
    unit_rate_paise: UnitRatePaise
    delivery_due_date_ist: str | None = None
    payment_due_date_ist: str | None = None
    occurred_at_utc: str | None = None
    note: str | None = None

    _normalize_contractor = field_validator("contractor_alias", "note", mode="before")(
        _strip_optional_text
    )
    _normalize_work_type = field_validator("work_type", mode="before")(_strip_required_text)
    _normalize_order_unit = field_validator("unit", mode="before")(_normalize_unit)
    _check_dates = field_validator(
        "delivery_due_date_ist", "payment_due_date_ist", mode="before"
    )(_validate_ist_date)
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )

    @model_validator(mode="after")
    def _validate_order_total_ceiling(self) -> OrderCreatedOp:
        """Ensure `quantity * unit_rate_paise` fits within the prototype ceiling."""
        if self.quantity * self.unit_rate_paise > MAX_ORDER_EXPECTED_PAISE:
            raise ValueError(
                f"Order expected total exceeds maximum allowed {MAX_ORDER_EXPECTED_PAISE} paise."
            )
        return self


class ProgressAddedOp(StrictSchema):
    """Operation payload for incremental or cumulative piecework progress."""

    kind: Literal["progress_added"] = "progress_added"
    mode: Literal["delta", "cumulative_snapshot"] = "delta"
    quantity: PositiveQty
    occurred_at_utc: str | None = None
    note: str | None = None
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_opt = field_validator("note", "follow_up_to_event_id", mode="before")(
        _strip_optional_text
    )
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )


class DeliveryClassifiedOp(StrictSchema):
    """Operation payload for single-delivery piece classification with conservation."""

    kind: Literal["delivery_classified"] = "delivery_classified"
    delivered_qty: PositiveQty
    accepted_qty: NonNegativeQty
    rework_qty: NonNegativeQty = 0
    rejected_qty: NonNegativeQty = 0
    unaccounted_qty: NonNegativeQty | None = None
    occurred_at_utc: str | None = None
    note: str | None = None
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_opt = field_validator("note", "follow_up_to_event_id", mode="before")(
        _strip_optional_text
    )
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )

    @model_validator(mode="after")
    def _validate_quantity_conservation(self) -> DeliveryClassifiedOp:
        """Enforce `delivered_qty == accepted + rework + rejected + unaccounted`."""
        accounted = self.accepted_qty + self.rework_qty + self.rejected_qty
        if self.unaccounted_qty is None:
            remainder = self.delivered_qty - accounted
            if remainder < 0:
                raise ValueError(
                    "QUANTITY_CONSERVATION_ERROR: accepted_qty + rework_qty + rejected_qty "
                    "cannot exceed delivered_qty."
                )
            self.unaccounted_qty = remainder
        elif accounted + self.unaccounted_qty != self.delivered_qty:
            raise ValueError(
                "QUANTITY_CONSERVATION_ERROR: delivered_qty must equal "
                "accepted_qty + rework_qty + rejected_qty + unaccounted_qty."
            )
        return self


class ReworkResolvedOp(StrictSchema):
    """Operation payload for resolving pending rework pieces without double-counting."""

    kind: Literal["rework_resolved"] = "rework_resolved"
    accepted_qty: NonNegativeQty
    rejected_qty: NonNegativeQty = 0
    unaccounted_qty: NonNegativeQty = 0
    occurred_at_utc: str | None = None
    note: str | None = Field(default=None, max_length=300)
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_opt = field_validator("note", "follow_up_to_event_id", mode="before")(
        _strip_optional_text
    )
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )

    @model_validator(mode="after")
    def _validate_rework_resolution_total(self) -> ReworkResolvedOp:
        """Ensure resolved rework piece sum is between 1 and `MAX_QTY`."""
        total = self.accepted_qty + self.rejected_qty + self.unaccounted_qty
        if total < 1 or total > MAX_QTY:
            raise ValueError(
                f"accepted_qty + rejected_qty + unaccounted_qty must be between 1 and {MAX_QTY}."
            )
        return self


class OrderAmendedOp(StrictSchema):
    """Operation payload for explicit, auditable order term or schedule amendments."""

    kind: Literal["order_amended"] = "order_amended"
    assigned_qty: PositiveQty | None = None
    unit_rate_paise: UnitRatePaise | None = None
    delivery_due_date_ist: str | None = None
    payment_due_date_ist: str | None = None
    contractor_alias: str | None = Field(default=None, max_length=80)
    occurred_at_utc: str | None = None
    note: str | None = Field(default=None, max_length=300)
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_opt = field_validator(
        "contractor_alias", "note", "follow_up_to_event_id", mode="before"
    )(_strip_optional_text)
    _check_dates = field_validator(
        "delivery_due_date_ist", "payment_due_date_ist", mode="before"
    )(_validate_ist_date)
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )

    @model_validator(mode="after")
    def _validate_amendment_fields(self) -> OrderAmendedOp:
        """Require at least one amended order term/date field and enforce order total cap."""
        if (
            self.assigned_qty is None
            and self.unit_rate_paise is None
            and self.delivery_due_date_ist is None
            and self.payment_due_date_ist is None
            and self.contractor_alias is None
        ):
            raise ValueError(
                "order_amended requires at least one amended field "
                "(assigned_qty, unit_rate_paise, delivery_due_date_ist, "
                "payment_due_date_ist, or contractor_alias)."
            )
        if (
            self.assigned_qty is not None
            and self.unit_rate_paise is not None
            and self.assigned_qty * self.unit_rate_paise > MAX_ORDER_EXPECTED_PAISE
        ):
            raise ValueError(
                f"Order expected total exceeds maximum allowed {MAX_ORDER_EXPECTED_PAISE} paise."
            )
        return self


class PaymentReceivedOp(StrictSchema):
    """Operation payload for cash/advance/partial/final payment received."""

    kind: Literal["payment_received"] = "payment_received"
    amount_paise: AmountPaise
    payment_kind: Literal["advance", "partial", "final"] = "partial"
    occurred_at_utc: str | None = None
    note: str | None = None
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_opt = field_validator("note", "follow_up_to_event_id", mode="before")(
        _strip_optional_text
    )
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )


class PaymentRefundedOp(StrictSchema):
    """Operation payload for explicit cash refunded back to a contractor."""

    kind: Literal["payment_refunded"] = "payment_refunded"
    amount_paise: AmountPaise
    payment_kind: Literal["refund"] = "refund"
    occurred_at_utc: str | None = None
    note: str | None = None
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_opt = field_validator("note", "follow_up_to_event_id", mode="before")(
        _strip_optional_text
    )
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )


class ExpenseRecordedOp(StrictSchema):
    """Operation payload for worker-borne material or work expenses."""

    kind: Literal["expense_recorded"] = "expense_recorded"
    amount_paise: AmountPaise
    occurred_at_utc: str | None = None
    note: str | None = None
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_opt = field_validator("note", "follow_up_to_event_id", mode="before")(
        _strip_optional_text
    )
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )


class WorkTimeRecordedOp(StrictSchema):
    """Operation payload for optional worker-logged working duration in minutes."""

    kind: Literal["work_time_recorded"] = "work_time_recorded"
    duration_minutes: DurationMinutes
    occurred_at_utc: str | None = None
    note: str | None = None
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_opt = field_validator("note", "follow_up_to_event_id", mode="before")(
        _strip_optional_text
    )
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )


class DiscrepancyNotedOp(StrictSchema):
    """Operation payload for neutral worker-noted contractor pay discrepancies."""

    kind: Literal["discrepancy_noted"] = "discrepancy_noted"
    amount_paise: AmountPaise | None = None
    quantity: PositiveQty | None = None
    note: str = Field(..., min_length=1, max_length=500)
    occurred_at_utc: str | None = None
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_note = field_validator("note", mode="before")(_strip_required_text)
    _normalize_follow_up = field_validator("follow_up_to_event_id", mode="before")(
        _strip_optional_text
    )
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )


class OrderClosedOp(StrictSchema):
    """Operation payload for explicit clean or unresolved batch closure."""

    kind: Literal["order_closed"] = "order_closed"
    closure_kind: ClosureKind = "clean"
    allow_unresolved_closure: bool = False
    closure_reason: str | None = Field(default=None, max_length=300)
    occurred_at_utc: str | None = None
    note: str | None = Field(default=None, max_length=300)
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_opt = field_validator(
        "closure_reason", "note", "follow_up_to_event_id", mode="before"
    )(_strip_optional_text)
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )


class OrderReopenedOp(StrictSchema):
    """Operation payload for explicitly reopening a previously closed batch."""

    kind: Literal["order_reopened"] = "order_reopened"
    reason: str | None = Field(default=None, max_length=300)
    occurred_at_utc: str | None = None
    note: str | None = Field(default=None, max_length=300)
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)

    _normalize_opt = field_validator(
        "reason", "note", "follow_up_to_event_id", mode="before"
    )(_strip_optional_text)
    _check_occurred_at = field_validator("occurred_at_utc", mode="before")(
        _validate_utc_timestamp
    )


ConfirmedOperation = Annotated[
    OrderCreatedOp
    | OrderAmendedOp
    | ProgressAddedOp
    | DeliveryClassifiedOp
    | ReworkResolvedOp
    | PaymentReceivedOp
    | PaymentRefundedOp
    | ExpenseRecordedOp
    | WorkTimeRecordedOp
    | DiscrepancyNotedOp
    | OrderClosedOp
    | OrderReopenedOp,
    Field(discriminator="kind"),
]


# ---------------------------------------------------------------------------
# Order, Event & Reconciliation DTOs
# ---------------------------------------------------------------------------


class DiscrepancyFlag(StrictSchema):
    """Neutral recorded-fact passbook alert (`F10`) without accusatory framing."""

    code: Literal[
        "OVERDUE_BALANCE",
        "UNACCOUNTED_PIECES",
        "REWORK_PENDING",
        "DISCREPANCY_NOTED",
        "CLOSED_UNRESOLVED",
        "MISSING_RATE",
    ]
    severity: Literal["info", "caution"]
    message: str = Field(..., min_length=1)
    amount_paise: LedgerInt | None = None
    quantity: LedgerInt | None = None
    agreed_due_date_ist: str | None = None

    _check_due_date = field_validator("agreed_due_date_ist", mode="before")(_validate_ist_date)


class WarningDTO(StrictSchema):
    """Non-blocking review warning such as same-day equal payment alert (`F13`)."""

    code: str = Field(..., min_length=1)
    message: str = Field(..., min_length=1)
    matching_event_ids: list[str] = Field(default_factory=list)


class OrderHeader(StrictSchema):
    """Synchronized work order header and optimistic concurrency version."""

    id: str = Field(..., min_length=1)
    workspace_id: str = Field(..., min_length=1)
    contractor_id: str | None = None
    contractor_alias: str | None = None
    work_type: str = Field(..., min_length=1)
    unit: str = Field(..., min_length=1)
    assigned_qty: LedgerInt = Field(..., ge=1, le=MAX_QTY)
    agreed_rate_paise: LedgerInt = Field(..., ge=1, le=MAX_UNIT_RATE_PAISE)
    delivery_due_date_ist: str | None = None
    payment_due_date_ist: str | None = None
    status: Literal["active", "completed", "closed"] = "active"
    closure_kind: ClosureKind | None = None
    closure_reason: str | None = None
    closed_at_utc: str | None = None
    is_demo_seed: bool = False
    version: LedgerInt = Field(..., ge=1)
    created_at_utc: str
    updated_at_utc: str

    _normalize_closure_reason = field_validator("closure_reason", mode="before")(
        _strip_optional_text
    )
    _check_dates = field_validator(
        "delivery_due_date_ist", "payment_due_date_ist", mode="before"
    )(_validate_ist_date)
    _check_closed_at = field_validator("closed_at_utc", mode="before")(_validate_utc_timestamp)
    _check_timestamps = field_validator("created_at_utc", "updated_at_utc", mode="before")(
        _validate_required_utc_timestamp
    )


class OrderReconciliationSummary(StrictSchema):
    """Deterministic server-calculated quantity and integer-paise summary per order."""

    assigned_qty: LedgerInt = Field(..., ge=1)
    agreed_rate_paise: LedgerInt = Field(..., ge=1)
    expected_gross_paise: LedgerInt = Field(..., ge=0)
    completed_qty: LedgerInt = Field(..., ge=0)
    remaining_to_complete_qty: LedgerInt = Field(..., ge=0)
    delivered_qty: LedgerInt = Field(..., ge=0)
    undelivered_qty: LedgerInt = Field(default=0, ge=0)
    accepted_qty: LedgerInt = Field(..., ge=0)
    rework_qty: LedgerInt = Field(..., ge=0)
    rejected_qty: LedgerInt = Field(..., ge=0)
    unaccounted_qty: LedgerInt = Field(..., ge=0)
    rework_resolved_qty: LedgerInt = Field(default=0, ge=0)
    accepted_gross_paise: LedgerInt = Field(..., ge=0)
    gross_received_paise: LedgerInt = Field(..., ge=0)
    total_refunded_paise: LedgerInt = Field(..., ge=0)
    net_received_paise: LedgerInt = Field(..., ge=0)
    outstanding_paise: LedgerInt = Field(..., ge=0)
    advance_or_credit_paise: LedgerInt = Field(..., ge=0)
    rework_potential_paise: LedgerInt = Field(..., ge=0)
    unaccounted_potential_paise: LedgerInt = Field(..., ge=0)
    expenses_paise: LedgerInt = Field(..., ge=0)
    net_earned_paise: LedgerInt
    net_cash_paise: LedgerInt
    recorded_minutes: LedgerInt = Field(default=0, ge=0)
    effective_hourly_paise: LedgerInt | None = None
    hourly_status: Literal["computed", "working_hours_not_recorded"] = (
        "working_hours_not_recorded"
    )
    is_overdue: bool = False
    has_delivery_classified: bool = False
    discrepancy_count: LedgerInt = Field(default=0, ge=0)
    work_status: WorkStatus = "in_progress"
    settlement_status: SettlementStatus = "no_earnings_yet"
    closure_state: ClosureState = "open"
    closure_kind: ClosureKind | None = None
    closure_reason: str | None = None
    closed_at_utc: str | None = None
    unresolved_reasons: list[UnresolvedReasonCode] = Field(default_factory=list)
    can_close_cleanly: bool = False

    _normalize_closure_reason = field_validator("closure_reason", mode="before")(
        _strip_optional_text
    )
    _check_closed_at = field_validator("closed_at_utc", mode="before")(_validate_utc_timestamp)


class WorkEventDTO(StrictSchema):
    """Serialized authoritative `work_events` ledger record."""

    id: str = Field(..., min_length=1)
    workspace_id: str = Field(..., min_length=1)
    order_id: str = Field(..., min_length=1)
    bundle_id: str | None = None
    event_kind: Literal[
        "order_created",
        "order_amended",
        "progress_added",
        "delivery_classified",
        "rework_resolved",
        "payment_received",
        "payment_refunded",
        "expense_recorded",
        "work_time_recorded",
        "discrepancy_noted",
        "order_closed",
        "order_reopened",
    ]
    status: Literal["effective", "superseded"] = "effective"
    supersedes_event_id: str | None = None
    superseded_by_event_id: str | None = None
    follow_up_to_event_id: str | None = None
    quantity: LedgerInt | None = None
    delivered_qty: LedgerInt | None = None
    accepted_qty: LedgerInt | None = None
    rework_qty: LedgerInt | None = None
    rejected_qty: LedgerInt | None = None
    unaccounted_qty: LedgerInt | None = None
    amount_paise: LedgerInt | None = None
    unit_rate_paise: LedgerInt | None = None
    payment_kind: Literal["advance", "partial", "final", "refund"] | None = None
    duration_minutes: LedgerInt | None = None
    closure_kind: ClosureKind | None = None
    closure_reason: str | None = None
    source: Literal["worker_reported", "contractor_acknowledged"] = "worker_reported"
    note: str | None = None
    raw_transcript: str | None = None
    occurred_at_utc: str
    occurred_date_ist: str
    created_at_utc: str

    _check_ist_date = field_validator("occurred_date_ist", mode="before")(
        _validate_required_ist_date
    )
    _check_timestamps = field_validator("occurred_at_utc", "created_at_utc", mode="before")(
        _validate_required_utc_timestamp
    )


class OrderWithSummary(StrictSchema):
    """Order header paired with its computed summary and neutral discrepancy flags."""

    order: OrderHeader
    summary: OrderReconciliationSummary
    flags: list[DiscrepancyFlag] = Field(default_factory=list)


class OrdersListResponse(StrictSchema):
    """Response payload for `GET /api/orders`."""

    workspace_id: str = Field(..., min_length=1)
    workspace_version: LedgerInt = Field(..., ge=1)
    today_ist: str
    orders: list[OrderWithSummary] = Field(default_factory=list)

    _check_today_ist = field_validator("today_ist", mode="before")(_validate_required_ist_date)


class OrderDetailResponse(StrictSchema):
    """Response payload for `GET /api/orders/{id}`."""

    order: OrderHeader
    summary: OrderReconciliationSummary
    flags: list[DiscrepancyFlag] = Field(default_factory=list)
    events: list[WorkEventDTO] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Confirmation & Correction Mutation DTOs
# ---------------------------------------------------------------------------


class ConfirmEventsRequest(StrictSchema):
    """Transactional confirmation request for `POST /api/events/confirm`."""

    idempotency_key: str = Field(..., min_length=1, max_length=128)
    workspace_id: str = Field(default=DEFAULT_WORKSPACE_ID, min_length=1)
    order_id: str | None = None
    expected_order_version: Annotated[
        int, BeforeValidator(_reject_bool_and_float), Strict(), Field(ge=1)
    ] | None = None
    operations: list[ConfirmedOperation] = Field(..., min_length=1, max_length=20)
    confirmed_by_user: Literal[True]
    save_transcript: bool = False
    raw_transcript: str | None = None

    _normalize_key = field_validator("idempotency_key", mode="before")(_strip_required_text)
    _normalize_ws = field_validator("workspace_id", mode="before")(_default_workspace_id)
    _normalize_opt = field_validator("order_id", "raw_transcript", mode="before")(
        _strip_optional_text
    )


class ConfirmEventsResponse(StrictSchema):
    """Response payload for `POST /api/events/confirm`."""

    order: OrderHeader
    created_events: list[WorkEventDTO] = Field(..., min_length=1)
    summary: OrderReconciliationSummary
    warnings: list[WarningDTO] = Field(default_factory=list)
    replayed: bool = False


class CorrectEventRequest(StrictSchema):
    """Superseding event correction request for `POST /api/events/{id}/correct`."""

    idempotency_key: str = Field(..., min_length=1, max_length=128)
    workspace_id: str = Field(default=DEFAULT_WORKSPACE_ID, min_length=1)
    expected_order_version: Annotated[
        int, BeforeValidator(_reject_bool_and_float), Strict(), Field(ge=1)
    ]
    replacement_operation: ConfirmedOperation
    reason_note: str | None = None
    confirmed_by_user: Literal[True]

    _normalize_key = field_validator("idempotency_key", mode="before")(_strip_required_text)
    _normalize_ws = field_validator("workspace_id", mode="before")(_default_workspace_id)
    _normalize_reason = field_validator("reason_note", mode="before")(_strip_optional_text)


class CorrectEventResponse(StrictSchema):
    """Response payload for `POST /api/events/{id}/correct`."""

    superseded_event_id: str = Field(..., min_length=1)
    new_event: WorkEventDTO
    order: OrderHeader
    summary: OrderReconciliationSummary
    warnings: list[WarningDTO] = Field(default_factory=list)
    replayed: bool = False


class CloseOrderRequest(StrictSchema):
    """Explicit batch closure request for `POST /api/orders/{id}/close`."""

    idempotency_key: str = Field(..., min_length=1, max_length=128)
    workspace_id: str = Field(default=DEFAULT_WORKSPACE_ID, min_length=1)
    expected_order_version: Annotated[
        int, BeforeValidator(_reject_bool_and_float), Strict(), Field(ge=1)
    ]
    closure_kind: ClosureKind = "clean"
    allow_unresolved_closure: bool = False
    closure_reason: str | None = Field(default=None, max_length=300)
    note: str | None = Field(default=None, max_length=300)
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)
    confirmed_by_user: Literal[True] = True
    save_transcript: bool = False
    raw_transcript: str | None = None

    _normalize_key = field_validator("idempotency_key", mode="before")(_strip_required_text)
    _normalize_ws = field_validator("workspace_id", mode="before")(_default_workspace_id)
    _normalize_opt = field_validator(
        "closure_reason",
        "note",
        "follow_up_to_event_id",
        "raw_transcript",
        mode="before",
    )(_strip_optional_text)


class ReopenOrderRequest(StrictSchema):
    """Explicit batch reopen request for `POST /api/orders/{id}/reopen`."""

    idempotency_key: str = Field(..., min_length=1, max_length=128)
    workspace_id: str = Field(default=DEFAULT_WORKSPACE_ID, min_length=1)
    expected_order_version: Annotated[
        int, BeforeValidator(_reject_bool_and_float), Strict(), Field(ge=1)
    ]
    reason: str | None = Field(default=None, max_length=300)
    note: str | None = Field(default=None, max_length=300)
    follow_up_to_event_id: str | None = Field(default=None, max_length=120)
    confirmed_by_user: Literal[True] = True
    save_transcript: bool = False
    raw_transcript: str | None = None

    _normalize_key = field_validator("idempotency_key", mode="before")(_strip_required_text)
    _normalize_ws = field_validator("workspace_id", mode="before")(_default_workspace_id)
    _normalize_opt = field_validator(
        "reason",
        "note",
        "follow_up_to_event_id",
        "raw_transcript",
        mode="before",
    )(_strip_optional_text)


# ---------------------------------------------------------------------------
# Workspace Summary & Receipt DTOs
# ---------------------------------------------------------------------------


class PeriodWindow(StrictSchema):
    """Resolved IST calendar window for `GET /api/summary`."""

    period: Literal["all", "today", "this_month", "custom"]
    from_date_ist: str | None = None
    to_date_ist: str | None = None

    _check_dates = field_validator("from_date_ist", "to_date_ist", mode="before")(
        _validate_ist_date
    )

    @model_validator(mode="after")
    def _validate_date_order(self) -> PeriodWindow:
        """Ensure `from_date_ist <= to_date_ist` when both boundaries are present."""
        if (
            self.from_date_ist is not None
            and self.to_date_ist is not None
            and self.from_date_ist > self.to_date_ist
        ):
            raise ValueError("from_date_ist must be less than or equal to to_date_ist.")
        return self


class PeriodSummary(StrictSchema):
    """Event-date flow metrics within the selected IST period."""

    accepted_gross_paise: LedgerInt = Field(..., ge=0)
    received_paise: LedgerInt = Field(..., ge=0)
    refunded_paise: LedgerInt = Field(..., ge=0)
    net_received_paise: LedgerInt = Field(..., ge=0)
    expenses_paise: LedgerInt = Field(..., ge=0)
    net_earned_paise: LedgerInt
    net_cash_paise: LedgerInt
    recorded_minutes: LedgerInt = Field(..., ge=0)
    effective_hourly_paise: LedgerInt | None = None
    hourly_status: Literal["computed", "working_hours_not_recorded"] = (
        "working_hours_not_recorded"
    )


class AsOfStanding(StrictSchema):
    """Cumulative per-order receivables and advance credits as of `today_ist`."""

    total_outstanding_paise: LedgerInt = Field(..., ge=0)
    total_advance_or_credit_paise: LedgerInt = Field(..., ge=0)
    active_orders_count: LedgerInt = Field(default=0, ge=0)
    overdue_orders_count: LedgerInt = Field(default=0, ge=0)
    closed_unresolved_orders_count: LedgerInt = Field(default=0, ge=0)
    closed_unresolved_outstanding_paise: LedgerInt = Field(default=0, ge=0)
    closed_clean_orders_count: LedgerInt = Field(default=0, ge=0)


WorkspaceAsOfStanding = AsOfStanding


class WorkspaceSummaryResponse(StrictSchema):
    """Response payload for `GET /api/summary`."""

    workspace_id: str = Field(..., min_length=1)
    today_ist: str
    period_window: PeriodWindow
    period_summary: PeriodSummary
    as_of_standing: AsOfStanding

    _check_today_ist = field_validator("today_ist", mode="before")(_validate_required_ist_date)


class ReceiptTerms(StrictSchema):
    """Agreed order terms block inside `ReceiptResponse`."""

    contractor_alias: str | None = None
    work_type: str = Field(..., min_length=1)
    unit: str = Field(..., min_length=1)
    assigned_qty: LedgerInt = Field(..., ge=1)
    agreed_rate_paise: LedgerInt = Field(..., ge=1)
    expected_gross_paise: LedgerInt = Field(..., ge=0)
    delivery_due_date_ist: str | None = None
    payment_due_date_ist: str | None = None

    _check_dates = field_validator(
        "delivery_due_date_ist", "payment_due_date_ist", mode="before"
    )(_validate_ist_date)


class ReceiptQuantities(StrictSchema):
    """Physical piece quantities block inside `ReceiptResponse`."""

    completed_qty: LedgerInt = Field(..., ge=0)
    delivered_qty: LedgerInt = Field(..., ge=0)
    accepted_qty: LedgerInt = Field(..., ge=0)
    rework_qty: LedgerInt = Field(..., ge=0)
    rejected_qty: LedgerInt = Field(..., ge=0)
    unaccounted_qty: LedgerInt = Field(..., ge=0)
    rework_resolved_qty: LedgerInt = Field(default=0, ge=0)


class ReceiptFinances(StrictSchema):
    """Contractor-shareable financial reconciliation block inside `ReceiptResponse`."""

    accepted_gross_paise: LedgerInt = Field(..., ge=0)
    net_received_paise: LedgerInt = Field(..., ge=0)
    outstanding_paise: LedgerInt = Field(..., ge=0)
    advance_or_credit_paise: LedgerInt = Field(..., ge=0)
    rework_potential_paise: LedgerInt = Field(..., ge=0)
    unaccounted_potential_paise: LedgerInt = Field(..., ge=0)


class ReceiptOptionalExpenses(StrictSchema):
    """Privacy-preserving personal expenses disclosure inside `ReceiptResponse`."""

    excluded_by_default: bool = True
    included: bool = False
    expenses_paise: LedgerInt | None = None


class ReceiptResponse(StrictSchema):
    """Read-only shareable receipt preview for `GET /api/orders/{id}/receipt`."""

    order_id: str = Field(..., min_length=1)
    workspace_id: str = Field(..., min_length=1)
    locale: str = Field(..., min_length=2)
    receipt_version: LedgerInt = Field(..., ge=1)
    generated_at_utc: str
    record_source: Literal["worker_reported"] = "worker_reported"
    closure_state: ClosureState = "open"
    closure_kind: ClosureKind | None = None
    closure_reason: str | None = None
    terms: ReceiptTerms
    quantities: ReceiptQuantities
    finances_for_contractor_share: ReceiptFinances
    optional_personal_expenses_excluded_by_default: ReceiptOptionalExpenses = Field(
        default_factory=ReceiptOptionalExpenses
    )
    rendered_text: str = Field(..., min_length=1)
    share_disclaimer: str = (
        "Worker-reported personal record; review before sharing manually."
    )

    _normalize_closure_reason = field_validator("closure_reason", mode="before")(
        _strip_optional_text
    )
    _check_generated_at = field_validator("generated_at_utc", mode="before")(
        _validate_required_utc_timestamp
    )


ReceiptPayload = ReceiptResponse


# ---------------------------------------------------------------------------
# Demo Reset & Worker Deletion DTOs
# ---------------------------------------------------------------------------


class DemoResetRequest(StrictSchema):
    """Explicit synthetic demo workspace reset request for `POST /api/demo/reset`."""

    workspace_id: str = Field(default=DEFAULT_WORKSPACE_ID, min_length=1)
    seed_mode: Literal["empty", "canonical_demo"] = "empty"

    _normalize_ws = field_validator("workspace_id", mode="before")(_default_workspace_id)


class DemoResetResponse(StrictSchema):
    """Response payload for `POST /api/demo/reset`."""

    workspace_id: str = Field(..., min_length=1)
    workspace_version: LedgerInt = Field(..., ge=1)
    seed_mode: Literal["empty", "canonical_demo"]
    seeded_order_id: str | None = None


class DeleteOrderResponse(StrictSchema):
    """Response payload for `DELETE /api/orders/{id}`."""

    deleted_order_id: str = Field(..., min_length=1)
    deleted_events_count: LedgerInt = Field(..., ge=0)
    workspace_version: LedgerInt = Field(..., ge=1)


class DeleteEventResponse(StrictSchema):
    """Response payload for `DELETE /api/events/{id}`."""

    deleted_event_id: str = Field(..., min_length=1)
    restored_event_id: str | None = None
    order: OrderHeader
    summary: OrderReconciliationSummary


# ---------------------------------------------------------------------------
# Non-Mutating Voice Parse DTOs
# ---------------------------------------------------------------------------


class CandidateOrderDTO(StrictSchema):
    """Candidate active order returned when voice input needs disambiguation (`F14`)."""

    order_id: str = Field(..., min_length=1)
    work_type: str = Field(..., min_length=1)
    contractor_alias: str | None = None
    unit: str | None = None
    assigned_qty: LedgerInt | None = None
    agreed_rate_paise: LedgerInt | None = None
    version: LedgerInt | None = None


class LocalizedTextDTO(StrictSchema):
    """Localized display and optional TTS-friendly spoken text."""

    locale: str = Field(..., min_length=2)
    text: str = Field(..., min_length=1)
    speech_text: str | None = None


class QueryResultItemDTO(StrictSchema):
    """Per-batch item inside structured payment, rework, or unpaid-work query answers."""

    order_id: str | None = None
    work_type: str | None = None
    contractor_id: str | None = None
    contractor_alias: str | None = None
    unit: str | None = None
    assigned_qty: LedgerInt | None = None
    accepted_qty: LedgerInt | None = None
    rework_qty: LedgerInt | None = None
    rework_resolved_qty: LedgerInt | None = None
    agreed_rate_paise: LedgerInt | None = None
    amount_paise: LedgerInt | None = None
    accepted_gross_paise: LedgerInt | None = None
    gross_received_paise: LedgerInt | None = None
    total_refunded_paise: LedgerInt | None = None
    net_received_paise: LedgerInt | None = None
    order_net_received_paise: LedgerInt | None = None
    outstanding_paise: LedgerInt | None = None
    advance_or_credit_paise: LedgerInt | None = None
    rework_potential_paise: LedgerInt | None = None
    payment_count: LedgerInt | None = None
    refund_count: LedgerInt | None = None
    is_overdue: bool = False
    payment_due_date_ist: str | None = None
    occurred_date_ist: str | None = None
    work_status: WorkStatus | None = None
    settlement_status: SettlementStatus | None = None
    closure_state: ClosureState | None = None
    closure_kind: ClosureKind | None = None
    closure_reason: str | None = None
    derived_status: str | None = None

    _check_dates = field_validator(
        "payment_due_date_ist", "occurred_date_ist", mode="before"
    )(_validate_ist_date)


class QueryAnswerDTO(StrictSchema):
    """Non-mutating balance or period summary answer derived from server ledger."""

    query_kind: Literal[
        "query_balance",
        "query_summary",
        "query_payments",
        "query_rework",
        "query_unpaid_work",
    ]
    order_id: str | None = None
    contractor_alias: str | None = None
    period_label: str | None = None
    localized_text: LocalizedTextDTO
    order_summary: OrderReconciliationSummary | None = None
    workspace_summary: WorkspaceSummaryResponse | None = None
    items: list[QueryResultItemDTO] = Field(default_factory=list)
    total_amount_paise: LedgerInt | None = None
    total_rework_qty: LedgerInt | None = None
    flags: list[DiscrepancyFlag] = Field(default_factory=list)


class VoiceParseRequest(StrictSchema):
    """Non-mutating parse request payload for `POST /api/voice/parse`."""

    transcript: str = Field(..., min_length=1, max_length=2000)
    locale: str = Field(default="hi-IN", min_length=2, max_length=20)
    workspace_id: str = Field(default=DEFAULT_WORKSPACE_ID, min_length=1)
    active_order_id: str | None = None
    current_draft: dict[str, Any] | None = None
    conversation_context: dict[str, Any] | None = None

    _normalize_transcript = field_validator("transcript", mode="before")(_strip_required_text)
    _normalize_locale = field_validator("locale", mode="before")(_strip_required_text)
    _normalize_ws = field_validator("workspace_id", mode="before")(_default_workspace_id)
    _normalize_order_id = field_validator("active_order_id", mode="before")(
        _strip_optional_text
    )


class ClarificationOptionDTO(StrictSchema):
    """Structured clickable/audible option for single-question clarification."""

    id: str = Field(..., min_length=1, max_length=64)
    label: str = Field(..., min_length=1, max_length=160)
    reply_text: str = Field(..., min_length=1, max_length=160)


class VoiceParseResponse(StrictSchema):
    """Non-mutating structured draft/query response for `POST /api/voice/parse`."""

    intent: Literal[
        "create_order",
        "update_progress",
        "record_delivery",
        "resolve_rework",
        "amend_order",
        "record_payment",
        "record_refund",
        "record_expense",
        "record_work_time",
        "note_discrepancy",
        "close_batch",
        "reopen_batch",
        "correct_event",
        "bundle",
        "query_balance",
        "query_summary",
        "query_payments",
        "query_rework",
        "query_unpaid_work",
        "clarify",
        "correct_draft",
        "confirm",
        "cancel",
        "navigate",
        "unsupported",
    ]
    locale: str = Field(..., min_length=2)
    workflow_stage: Literal[
        "captured",
        "needs_clarification",
        "ready_for_read_back",
        "awaiting_confirmation",
        "confirmed",
        "validation_failed",
        "unsupported",
        "cancelled",
    ] | None = None
    resolved_order_id: str | None = None
    target_event_id: str | None = None
    expected_order_version: LedgerInt | None = None
    candidate_orders: list[CandidateOrderDTO] = Field(default_factory=list)
    operations: list[ConfirmedOperation | dict[str, Any]] = Field(default_factory=list)
    projected_summary: OrderReconciliationSummary | dict[str, Any] | None = None
    query_answer: QueryAnswerDTO | None = None
    missing_fields: list[str] = Field(default_factory=list)
    uncertain_fields: list[str] = Field(default_factory=list)
    clarification_prompt: LocalizedTextDTO | None = None
    clarification_context: dict[str, Any] | None = None
    clarification_options: list[ClarificationOptionDTO] = Field(default_factory=list)
    read_back_facts: dict[str, Any] | None = None
    draft_signature: str | None = None
    warnings: list[WarningDTO] = Field(default_factory=list)
    requires_confirmation: bool = True
    navigation_target: Literal["speak", "work", "earnings", "settings", "login"] | None = None
    target_locale: str | None = None
    preference_applied: bool = False
    suggested_quick_replies: list[str] = Field(default_factory=list)
    source: Literal["worker_reported"] = "worker_reported"


__all__ = [
    "AmountPaise",
    "AsOfStanding",
    "CandidateOrderDTO",
    "ClarificationOptionDTO",
    "CloseOrderRequest",
    "ClosureKind",
    "ClosureState",
    "ConfirmEventsRequest",
    "ConfirmEventsResponse",
    "ConfirmedOperation",
    "CorrectEventRequest",
    "CorrectEventResponse",
    "DEFAULT_WORKSPACE_ID",
    "DeleteEventResponse",
    "DeleteOrderResponse",
    "DeliveryClassifiedOp",
    "DemoResetRequest",
    "DemoResetResponse",
    "DiscrepancyFlag",
    "DiscrepancyNotedOp",
    "DurationMinutes",
    "ExpenseRecordedOp",
    "LedgerInt",
    "LocalizedTextDTO",
    "MAX_AMOUNT_PAISE",
    "MAX_DURATION_MINUTES",
    "MAX_ORDER_EXPECTED_PAISE",
    "MAX_QTY",
    "MAX_UNIT_RATE_PAISE",
    "NonNegativeQty",
    "OrderAmendedOp",
    "OrderClosedOp",
    "OrderCreatedOp",
    "OrderDetailResponse",
    "OrderHeader",
    "OrderReconciliationSummary",
    "OrderReopenedOp",
    "OrderWithSummary",
    "OrdersListResponse",
    "PaymentReceivedOp",
    "PaymentRefundedOp",
    "PeriodSummary",
    "PeriodWindow",
    "PositiveQty",
    "ProgressAddedOp",
    "QueryAnswerDTO",
    "QueryResultItemDTO",
    "ReceiptFinances",
    "ReceiptOptionalExpenses",
    "ReceiptPayload",
    "ReceiptQuantities",
    "ReceiptResponse",
    "ReceiptTerms",
    "ReopenOrderRequest",
    "ReworkResolvedOp",
    "SettlementStatus",
    "StrictExactInt",
    "StrictSchema",
    "UNIT_SYNONYMS",
    "UnitRatePaise",
    "UnresolvedReasonCode",
    "VoiceParseRequest",
    "VoiceParseResponse",
    "WarningDTO",
    "WorkEventDTO",
    "WorkStatus",
    "WorkTimeRecordedOp",
    "WorkspaceAsOfStanding",
    "WorkspaceSummaryResponse",
]
