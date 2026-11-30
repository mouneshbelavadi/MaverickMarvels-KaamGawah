"""Phase 1 pure domain unit tests covering deterministic reconciliation invariants.

Tests execute strictly against ``app.domain`` with zero FastAPI, Pydantic,
SQLite, UI, speech, or LLM dependencies. Covers all 10 required scenarios plus
delta/cumulative idempotency, ambiguous 'returned' clarification, and AST import
isolation.
"""

from __future__ import annotations

import ast
from datetime import date
from decimal import Decimal
from pathlib import Path

import pytest

from app.domain import (
    EVENT_VALUE_SEMANTICS,
    HOURLY_STATUS_NOT_RECORDED,
    HOURLY_STATUS_RATE_UNKNOWN,
    DomainValidationError,
    classify_returned_term,
    compute_order_reconciliation,
    compute_workspace_summary,
    format_inr_paise,
    parse_rate_to_paise,
    parse_rupees_to_paise,
    validate_compatible_unit,
)

TODAY = date(2026, 11, 28)


def _base_order(**overrides: object) -> dict[str, object]:
    """Return canonical 100 pairs @ ₹18 order fixture with optional overrides."""
    order: dict[str, object] = {
        "id": "ord_phase1",
        "assigned_qty": 100,
        "agreed_rate_paise": 1800,
        "unit": "pair",
        "status": "active",
    }
    order.update(overrides)
    return order


def test_1_assigned_100_pairs_at_18_conditional_order_value_1800() -> None:
    """Req Test 1: Assigned 100 pairs at ₹18 -> conditional order value ₹1,800."""
    order = _base_order(assigned_qty=100, agreed_rate_paise=1800, unit="pair")
    summary, flags = compute_order_reconciliation(
        order,
        [{"event_kind": "order_created", "status": "effective", "unit": "pair"}],
        TODAY,
    )

    assert summary["assigned_qty"] == 100
    assert summary["unit"] == "pair"
    assert summary["conditional_order_value_paise"] == 180000
    assert summary["expected_gross_paise"] == 180000
    assert format_inr_paise(summary["conditional_order_value_paise"]) == "₹1,800"
    assert summary["accepted_gross_paise"] == 0
    assert summary["outstanding_paise"] == 0
    assert summary["advance_or_credit_paise"] == 0
    assert summary["completed_qty"] == 0
    assert summary["remaining_to_complete_qty"] == 100
    assert flags == []


def test_2_and_3_delivered_split_payment_and_worker_expense_invariants() -> None:
    """Req Tests 2 & 3: Delivery split 80/15/0/5, ₹1,000 paid, then +₹40 worker expense."""
    order = _base_order()
    events_test_2 = [
        {
            "event_kind": "delivery_classified",
            "status": "effective",
            "delivered_qty": 100,
            "accepted_qty": 80,
            "rework_qty": 15,
            "rejected_qty": 0,
            "unaccounted_qty": 5,
            "unit_rate_paise": 1800,
            "occurred_date_ist": "2026-11-28",
        },
        {
            "event_kind": "payment_received",
            "status": "effective",
            "amount_paise": 100000,
            "occurred_date_ist": "2026-11-28",
        },
    ]

    s2, flags2 = compute_order_reconciliation(order, events_test_2, TODAY)
    assert s2["delivered_qty"] == 100
    assert s2["accepted_qty"] == 80
    assert s2["rework_qty"] == 15
    assert s2["rejected_qty"] == 0
    assert s2["unaccounted_qty"] == 5
    assert s2["accepted_gross_paise"] == 144000
    assert s2["outstanding_paise"] == 44000
    assert s2["advance_or_credit_paise"] == 0
    assert s2["expenses_paise"] == 0
    assert s2["net_earned_paise"] == 144000
    assert s2["net_cash_paise"] == 100000
    assert format_inr_paise(s2["accepted_gross_paise"]) == "₹1,440"
    assert format_inr_paise(s2["outstanding_paise"]) == "₹440"

    # Req Test 3: Add ₹40 worker expense -> outstanding stays ₹440; net earned ₹1,400; net cash ₹960
    events_test_3 = [
        *events_test_2,
        {
            "event_kind": "expense_recorded",
            "status": "effective",
            "amount_paise": 4000,
            "occurred_date_ist": "2026-11-28",
        },
    ]
    s3, _ = compute_order_reconciliation(order, events_test_3, TODAY)
    assert s3["expenses_paise"] == 4000
    assert s3["outstanding_paise"] == 44000
    assert s3["net_earned_paise"] == 140000
    assert s3["net_cash_paise"] == 96000
    assert format_inr_paise(s3["net_earned_paise"]) == "₹1,400"
    assert format_inr_paise(s3["net_cash_paise"]) == "₹960"
    assert len(flags2) == 2


def test_4_rework_rejected_and_unaccounted_do_not_inflate_accepted_earnings() -> None:
    """Req Test 4: Only accepted quantities produce accepted earnings."""
    order = _base_order()
    events = [
        {
            "event_kind": "delivery_classified",
            "status": "effective",
            "delivered_qty": 100,
            "accepted_qty": 0,
            "rework_qty": 60,
            "rejected_qty": 25,
            "unaccounted_qty": 15,
            "unit_rate_paise": 1800,
        }
    ]
    summary, flags = compute_order_reconciliation(order, events, TODAY)

    assert summary["accepted_gross_paise"] == 0
    assert summary["outstanding_paise"] == 0
    assert summary["rework_potential_paise"] == 60 * 1800
    assert summary["unaccounted_potential_paise"] == 15 * 1800
    assert summary["net_earned_paise"] == 0
    assert {f["code"] for f in flags} == {"REWORK_PENDING", "UNACCOUNTED_PIECES"}


def test_5_partial_payments_and_multiple_payments_reconcile() -> None:
    """Req Test 5: Multiple partial payments and a partial refund reconcile cleanly."""
    order = _base_order()
    events = [
        {
            "event_kind": "delivery_classified",
            "status": "effective",
            "delivered_qty": 100,
            "accepted_qty": 80,
            "rework_qty": 0,
            "rejected_qty": 20,
            "unaccounted_qty": 0,
        },
        {"event_kind": "payment_received", "status": "effective", "amount_paise": 30000},
        {"event_kind": "payment_received", "status": "effective", "amount_paise": 45000},
        {"event_kind": "payment_received", "status": "effective", "amount_paise": 25000},
        {"event_kind": "payment_refunded", "status": "effective", "amount_paise": 10000},
    ]
    summary, _ = compute_order_reconciliation(order, events, TODAY)

    assert summary["accepted_gross_paise"] == 144000
    assert summary["gross_received_paise"] == 100000
    assert summary["total_refunded_paise"] == 10000
    assert summary["net_received_paise"] == 90000
    assert summary["outstanding_paise"] == 54000
    assert summary["advance_or_credit_paise"] == 0


def test_6_overpayment_advance_and_negative_net_without_blanket_clamping() -> None:
    """Req Test 6: Overpayment produces explicit advance/credit; valid negative nets stay negative."""
    order = _base_order(assigned_qty=50, agreed_rate_paise=1000)

    # Pre-acceptance expense without payment produces negative net_earned and negative net_cash
    s_neg, _ = compute_order_reconciliation(
        order,
        [{"event_kind": "expense_recorded", "status": "effective", "amount_paise": 7500}],
        TODAY,
    )
    assert s_neg["accepted_gross_paise"] == 0
    assert s_neg["outstanding_paise"] == 0
    assert s_neg["net_earned_paise"] == -7500
    assert s_neg["net_cash_paise"] == -7500

    # Overpayment (₹800 paid vs ₹500 accepted) yields ₹300 advance/credit and 0 outstanding
    s_adv, _ = compute_order_reconciliation(
        order,
        [
            {
                "event_kind": "delivery_classified",
                "status": "effective",
                "delivered_qty": 50,
                "accepted_qty": 50,
                "rework_qty": 0,
                "rejected_qty": 0,
                "unaccounted_qty": 0,
            },
            {"event_kind": "payment_received", "status": "effective", "amount_paise": 80000},
            {"event_kind": "expense_recorded", "status": "effective", "amount_paise": 60000},
        ],
        TODAY,
    )
    assert s_adv["outstanding_paise"] == 0
    assert s_adv["advance_or_credit_paise"] == 30000
    assert s_adv["raw_balance_paise"] == -30000
    assert s_adv["net_earned_paise"] == -10000


def test_7_decimal_currency_parses_exactly_and_rejects_floats() -> None:
    """Req Test 7: Exact Decimal parsing in paise without IEEE-754 float inaccuracy."""
    assert parse_rupees_to_paise("18") == 1800
    assert parse_rupees_to_paise("19.99") == 1999
    assert parse_rupees_to_paise("0.30") == 30
    assert parse_rupees_to_paise("₹1,440.50") == 144050
    assert parse_rupees_to_paise(Decimal("123.45")) == 12345
    assert parse_rupees_to_paise("0", allow_zero=True) == 0

    for bad in (19.99, 0.1 + 0.2, "18.125", "1e2", "NaN", True, "-5", "0"):
        with pytest.raises(DomainValidationError) as exc_info:
            parse_rupees_to_paise(bad)  # type: ignore[arg-type]
        assert exc_info.value.code == "INVALID_CURRENCY"


def test_8_rejects_negatives_inconsistent_quantities_incompatible_units_and_ambiguous_returned() -> None:
    """Req Test 8: Structured errors for negatives, conservation/bounds, units, and 'returned'."""
    order = _base_order(assigned_qty=100, unit="pair")

    # Negative quantity / payment / expense / rate rejected
    with pytest.raises(DomainValidationError) as exc_neg_q:
        compute_order_reconciliation(
            order, [{"event_kind": "progress_added", "quantity": -5, "mode": "delta"}], TODAY
        )
    assert exc_neg_q.value.subcode == "NEGATIVE_INPUT"

    with pytest.raises(DomainValidationError) as exc_neg_pay:
        compute_order_reconciliation(
            order, [{"event_kind": "payment_received", "amount_paise": -100}], TODAY
        )
    assert exc_neg_pay.value.subcode == "NEGATIVE_INPUT"

    with pytest.raises(DomainValidationError) as exc_neg_rate:
        compute_order_reconciliation(_base_order(agreed_rate_paise=-1800), [], TODAY)
    assert exc_neg_rate.value.subcode == "NEGATIVE_INPUT"

    # Physical conservation error
    with pytest.raises(DomainValidationError) as exc_cons:
        compute_order_reconciliation(
            order,
            [
                {
                    "event_kind": "delivery_classified",
                    "delivered_qty": 100,
                    "accepted_qty": 80,
                    "rework_qty": 10,
                    "rejected_qty": 0,
                    "unaccounted_qty": 5,
                }
            ],
            TODAY,
        )
    assert exc_cons.value.subcode == "QUANTITY_CONSERVATION_ERROR"
    assert exc_cons.value.clarification_needed is True

    # Delivered > assigned & completed > assigned rejected
    with pytest.raises(DomainValidationError) as exc_del_over:
        compute_order_reconciliation(
            order,
            [
                {
                    "event_kind": "delivery_classified",
                    "delivered_qty": 105,
                    "accepted_qty": 105,
                    "rework_qty": 0,
                    "rejected_qty": 0,
                    "unaccounted_qty": 0,
                }
            ],
            TODAY,
        )
    assert exc_del_over.value.subcode == "DELIVERED_EXCEEDS_ASSIGNED"

    with pytest.raises(DomainValidationError) as exc_prog_over:
        compute_order_reconciliation(
            order,
            [
                {"event_kind": "progress_added", "quantity": 70, "mode": "delta"},
                {"event_kind": "progress_added", "quantity": 40, "mode": "delta"},
            ],
            TODAY,
        )
    assert exc_prog_over.value.subcode == "PROGRESS_EXCEEDS_ASSIGNED"

    # Decreased cumulative snapshot rejected
    with pytest.raises(DomainValidationError) as exc_decr:
        compute_order_reconciliation(
            order,
            [
                {"event_kind": "progress_added", "quantity": 50, "mode": "cumulative_snapshot"},
                {"event_kind": "progress_added", "quantity": 40, "mode": "cumulative_snapshot"},
            ],
            TODAY,
        )
    assert exc_decr.value.subcode == "DECREASED_CUMULATIVE_PROGRESS"

    # Refund exceeding received rejected
    with pytest.raises(DomainValidationError) as exc_ref:
        compute_order_reconciliation(
            order,
            [
                {"event_kind": "payment_received", "amount_paise": 5000},
                {"event_kind": "payment_refunded", "amount_paise": 6000},
            ],
            TODAY,
        )
    assert exc_ref.value.subcode == "REFUND_EXCEEDS_RECEIVED"

    # Incompatible units (piece vs pair) rejected unless conversion rule supplied
    with pytest.raises(DomainValidationError) as exc_unit:
        compute_order_reconciliation(
            order,
            [{"event_kind": "progress_added", "quantity": 10, "unit": "piece", "mode": "delta"}],
            TODAY,
        )
    assert exc_unit.value.code == "UNIT_MISMATCH"
    assert exc_unit.value.clarification_needed is True
    assert exc_unit.value.to_dict()["clarification_options"] == ["pair", "piece"]

    assert validate_compatible_unit("piece", "dozen", conversion_rule={("dozen", "piece"): 12}) == (
        "piece",
        12,
    )

    # Ambiguous bare 'returned' treated as ambiguous until clarified
    assert classify_returned_term("returned", clarification="rework") == "rework"
    assert classify_returned_term("wapas", clarification="rejected") == "rejected"
    assert classify_returned_term("returned", clarification="delivery_return") == "delivery_return"
    with pytest.raises(DomainValidationError) as exc_ret:
        classify_returned_term("returned")
    assert exc_ret.value.code == "AMBIGUOUS_RETURNED_STATUS"
    assert exc_ret.value.clarification_needed is True
    assert exc_ret.value.clarification_options == ("rework", "rejected", "delivery_return")

    with pytest.raises(DomainValidationError) as exc_ev_ret:
        compute_order_reconciliation(
            order,
            [{"event_kind": "discrepancy_noted", "raw_status": "returned"}],
            TODAY,
        )
    assert exc_ev_ret.value.code == "AMBIGUOUS_RETURNED_STATUS"


def test_9_rework_acceptance_and_repeated_cumulative_snapshot_prevent_double_counting() -> None:
    """Req Test 9: Rework resolution transfers pending rework without double-counting work."""
    assert EVENT_VALUE_SEMANTICS["progress_added"] == ("delta", "cumulative_snapshot")
    assert EVENT_VALUE_SEMANTICS["rework_resolved"] == ("transfer_delta",)

    order = _base_order(assigned_qty=100, agreed_rate_paise=1800, unit="pair")
    events = [
        {"event_kind": "progress_added", "quantity": 35, "mode": "delta"},
        {"event_kind": "progress_added", "quantity": 60, "mode": "cumulative_snapshot"},
        # Repeated identical cumulative snapshot must be idempotent (never 60 + 60)
        {"event_kind": "progress_added", "quantity": 60, "mode": "cumulative_snapshot"},
        {"event_kind": "progress_added", "quantity": 40, "mode": "delta"},
        {
            "event_kind": "delivery_classified",
            "status": "effective",
            "delivered_qty": 100,
            "accepted_qty": 80,
            "rework_qty": 15,
            "rejected_qty": 0,
            "unaccounted_qty": 5,
            "unit_rate_paise": 1800,
            "occurred_date_ist": "2026-10-29",
        },
        # Later rework resolution: 10 accepted, 2 rejected -> 3 remain pending rework
        {
            "event_kind": "rework_resolved",
            "status": "effective",
            "accepted_qty": 10,
            "rejected_qty": 2,
            "unaccounted_qty": 0,
            "occurred_date_ist": "2026-11-10",
        },
        {"event_kind": "payment_received", "amount_paise": 100000, "occurred_date_ist": "2026-11-12"},
    ]

    summary, _ = compute_order_reconciliation(order, events, TODAY)
    assert summary["completed_qty"] == 100
    assert summary["delivered_qty"] == 100
    assert summary["accepted_qty"] == 90
    assert summary["rework_qty"] == 3
    assert summary["rejected_qty"] == 2
    assert summary["unaccounted_qty"] == 5
    assert summary["rework_resolved_qty"] == 12
    assert (
        summary["accepted_qty"]
        + summary["rework_qty"]
        + summary["rejected_qty"]
        + summary["unaccounted_qty"]
        == summary["delivered_qty"]
    )
    assert summary["accepted_gross_paise"] == 90 * 1800
    assert summary["outstanding_paise"] == 90 * 1800 - 100000
    assert summary["rework_potential_paise"] == 3 * 1800

    # November period flow counts ONLY the incremental +10 rework accepted on 2026-11-10
    nov_flow, standing = compute_workspace_summary(
        [(order, events)],
        date(2026, 11, 1),
        date(2026, 11, 30),
        TODAY,
    )
    assert nov_flow["accepted_gross_paise"] == 10 * 1800
    assert nov_flow["received_paise"] == 100000
    assert standing["total_outstanding_paise"] == 62000

    # Resolving more than remaining pending rework (3) fails cleanly
    with pytest.raises(DomainValidationError) as exc_overflow:
        compute_order_reconciliation(
            order,
            [*events, {"event_kind": "rework_resolved", "accepted_qty": 4}],
            TODAY,
        )
    assert exc_overflow.value.code == "REWORK_OVERFLOW"


def test_10_missing_rate_and_zero_values_remain_semantically_distinct() -> None:
    """Req Test 10: Missing rate stays unknown (None); valid zeros stay integer 0; 0 rate rejected."""
    unknown_rate_order = _base_order(agreed_rate_paise=None)
    events = [
        {
            "event_kind": "delivery_classified",
            "status": "effective",
            "delivered_qty": 40,
            "accepted_qty": 40,
            "rework_qty": 0,
            "rejected_qty": 0,
            "unaccounted_qty": 0,
            "occurred_date_ist": "2026-11-28",
        },
        {
            "event_kind": "payment_received",
            "status": "effective",
            "amount_paise": 20000,
            "occurred_date_ist": "2026-11-28",
        },
        {
            "event_kind": "expense_recorded",
            "status": "effective",
            "amount_paise": 5000,
            "occurred_date_ist": "2026-11-28",
        },
        {
            "event_kind": "work_time_recorded",
            "status": "effective",
            "duration_minutes": 120,
            "occurred_date_ist": "2026-11-28",
        },
    ]

    s_unknown, flags_unknown = compute_order_reconciliation(unknown_rate_order, events, TODAY)
    assert s_unknown["rate_status"] == "unknown"
    assert s_unknown["agreed_rate_paise"] is None
    assert s_unknown["expected_gross_paise"] is None
    assert s_unknown["accepted_gross_paise"] is None
    assert s_unknown["outstanding_paise"] is None
    assert s_unknown["advance_or_credit_paise"] is None
    assert s_unknown["net_earned_paise"] is None
    assert s_unknown["hourly_status"] == HOURLY_STATUS_RATE_UNKNOWN
    # Cash metrics remain exact integers even while piece rate is unknown
    assert s_unknown["net_received_paise"] == 20000
    assert s_unknown["expenses_paise"] == 5000
    assert s_unknown["net_cash_paise"] == 15000
    assert any(flag["code"] == "MISSING_RATE" for flag in flags_unknown)

    # Known rate with legitimate zero accepted / zero payments / zero expenses produces exact 0 ints
    zero_work_order = _base_order(agreed_rate_paise=1800)
    s_zeros, _ = compute_order_reconciliation(zero_work_order, [], TODAY)
    assert s_zeros["rate_status"] == "known"
    assert s_zeros["expected_gross_paise"] == 180000
    assert s_zeros["accepted_gross_paise"] == 0
    assert s_zeros["outstanding_paise"] == 0
    assert s_zeros["net_earned_paise"] == 0
    assert s_zeros["net_cash_paise"] == 0
    assert s_zeros["hourly_status"] == HOURLY_STATUS_NOT_RECORDED

    # Explicit zero rate is semantically distinct from missing rate and rejected
    assert parse_rate_to_paise(None, allow_unknown=True) is None
    with pytest.raises(DomainValidationError) as exc_zero_rate:
        parse_rate_to_paise("0", allow_unknown=True)
    assert exc_zero_rate.value.subcode == "ZERO_RATE_NOT_ALLOWED"

    with pytest.raises(DomainValidationError) as exc_order_zero:
        compute_order_reconciliation(_base_order(agreed_rate_paise=0), [], TODAY)
    assert exc_order_zero.value.subcode == "ZERO_RATE_NOT_ALLOWED"


def test_pure_domain_has_zero_framework_db_ui_or_llm_imports() -> None:
    """Ensure app.domain remains strictly independent of UI, speech, LLMs, FastAPI, Pydantic, DB."""
    domain_dir = Path(__file__).resolve().parents[1] / "app" / "domain"
    forbidden_prefixes = (
        "fastapi",
        "pydantic",
        "sqlite3",
        "httpx",
        "starlette",
        "app.database",
        "app.routes",
        "app.errors",
        "app.services",
        "app.schemas",
    )

    for py_file in domain_dir.glob("*.py"):
        tree = ast.parse(py_file.read_text(encoding="utf-8"), filename=str(py_file))
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    assert not alias.name.startswith(forbidden_prefixes), (
                        f"{py_file.name} must not import {alias.name}"
                    )
            elif isinstance(node, ast.ImportFrom) and node.module:
                assert not node.module.startswith(forbidden_prefixes), (
                    f"{py_file.name} must not import from {node.module}"
                )
