"""Pure domain event semantics, delta vs cumulative specs, and clarification rules."""

from __future__ import annotations

from typing import Literal

from app.domain.errors import DomainValidationError

EventValueMode = Literal[
    "initial_assignment",
    "amendment",
    "delta",
    "cumulative_snapshot",
    "classification_snapshot",
    "transfer_delta",
    "closure",
    "reopen",
    "note",
]

EVENT_VALUE_SEMANTICS: dict[str, tuple[EventValueMode, ...]] = {
    "order_created": ("initial_assignment",),
    "order_amended": ("amendment",),
    "progress_added": ("delta", "cumulative_snapshot"),
    "delivery_classified": ("classification_snapshot",),
    "rework_resolved": ("transfer_delta",),
    "order_closed": ("closure",),
    "order_reopened": ("reopen",),
    "payment_received": ("delta",),
    "payment_refunded": ("delta",),
    "expense_recorded": ("delta",),
    "work_time_recorded": ("delta",),
    "discrepancy_noted": ("note",),
}

LIFECYCLE_EVENT_KINDS = frozenset({"rework_resolved", "order_closed", "order_reopened"})
CLOSURE_KINDS = frozenset({"clean", "unresolved"})
CLOSURE_STATES = frozenset({"open", "closed_clean", "closed_unresolved"})
WORK_STATUSES = frozenset(
    {
        "in_progress",
        "delivered_with_rework",
        "delivered_with_unaccounted",
        "work_completed",
    }
)
SETTLEMENT_STATUSES = frozenset(
    {
        "rate_pending",
        "advance_credit",
        "settled",
        "partial_paid",
        "unpaid",
        "no_earnings_yet",
    }
)
UNRESOLVED_REASON_CODES: tuple[str, ...] = (
    "MISSING_RATE",
    "UNDELIVERED_WORK",
    "UNRESOLVED_REWORK",
    "UNACCOUNTED_PIECES",
    "UNPAID_BALANCE",
    "UNAPPLIED_ADVANCE",
)

CLARIFIED_RETURNED_BUCKETS = frozenset({"rework", "rejected", "delivery_return"})
AMBIGUOUS_RETURNED_TERMS = frozenset(
    {
        "returned",
        "return",
        "returned back",
        "wapas",
        "wapasi",
        "vaapas",
    }
)


def classify_returned_term(
    raw_term: str | None,
    *,
    clarification: str | None = None,
) -> str | None:
    """Treat ambiguous 'returned' terms as unresolved until clarified explicitly.

    Returns ``None`` when ``raw_term`` is empty/None; returns normalized
    status when unambiguous or validly clarified; raises structured
    ``DomainValidationError`` when ambiguous and unclarified.
    """
    if raw_term is None:
        return None
    normalized = " ".join(raw_term.strip().lower().split())
    if not normalized:
        return None

    if normalized in CLARIFIED_RETURNED_BUCKETS:
        return normalized
    if normalized in {"returned for rework", "for rework", "rework"}:
        return "rework"
    if normalized in {"rejected", "permanently rejected"}:
        return "rejected"

    if normalized in AMBIGUOUS_RETURNED_TERMS:
        if clarification is not None:
            clarified_norm = " ".join(clarification.strip().lower().split())
            if clarified_norm in CLARIFIED_RETURNED_BUCKETS:
                return clarified_norm
        raise DomainValidationError(
            (
                f"Term {raw_term!r} is ambiguous: clarify whether items were returned "
                "for rework, permanently rejected, or returned unaccepted at delivery."
            ),
            code="AMBIGUOUS_RETURNED_STATUS",
            subcode="RETURNED_NEEDS_CLARIFICATION",
            field="status",
            clarification_needed=True,
            clarification_options=("rework", "rejected", "delivery_return"),
            details={"ambiguous_term": raw_term},
        )

    return normalized
