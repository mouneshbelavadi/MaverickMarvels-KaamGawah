"""Deterministic unit and oracle verification tests for clock, money, and reconciliation.

Covers:
1. Canonical Steps 3-7 Lakshmi numeric oracle in exact integer paise.
2. Exact Decimal rupee parsing (`parse_rupees_to_paise`), bounds, and INR formatting.
3. Piecework unit synonym normalization (`normalize_unit`).
4. `FixedClock`, UTC <-> Asia/Kolkata (IST) boundary transitions, weekday resolution,
   and strict IST midnight overdue transitions.
5. Overpayments/advances, refunds, negative pre-acceptance net earned/cash, multi-order
   workspace aggregation without cross-netting, IST-period flow vs cumulative standing,
   and `ROUND_HALF_UP` effective hourly rate calculation.
"""

from __future__ import annotations

from datetime import UTC, date, datetime
from decimal import Decimal

import pytest

from app.services.clock import (
    FixedClock,
    format_utc_iso,
    parse_iso_date,
    parse_utc_iso,
    resolve_period_window,
    resolve_weekday_ist,
    utc_to_ist_date,
)
from app.services.money import (
    format_inr_paise as money_format_inr_paise,
    normalize_unit,
    parse_rupees_to_paise,
    validate_positive_int,
)
from app.services.reconciliation import (
    HOURLY_STATUS_COMPUTED,
    HOURLY_STATUS_NOT_RECORDED,
    build_receipt_payload,
    compute_order_reconciliation,
    compute_workspace_summary,
    format_inr_paise,
)


def _lakshmi_order() -> dict[str, object]:
    """Return the canonical Lakshmi synthetic order header (100 pairs @ ₹18/pair)."""
    return {
        "id": "ord_lakshmi_demo",
        "workspace_id": "ws_demo_default",
        "contractor_alias_snap": "Ramesh",
        "work_type": "stitching",
        "unit": "pair",
        "assigned_qty": 100,
        "agreed_rate_paise": 1800,
        "delivery_due_date_ist": "2026-12-04",
        "payment_due_date_ist": None,
        "status": "active",
        "version": 1,
    }


def _lakshmi_events() -> dict[str, dict[str, object]]:
    """Return canonical Lakshmi step events with IST dates inside 2026-11."""
    return {
        "order_created": {
            "id": "ev_step3_order",
            "event_kind": "order_created",
            "status": "effective",
            "quantity": 100,
            "unit_rate_paise": 1800,
            "occurred_at_utc": "2026-11-28T04:30:00Z",
            "occurred_date_ist": "2026-11-28",
        },
        "progress_35": {
            "id": "ev_step4_prog",
            "event_kind": "progress_added",
            "status": "effective",
            "quantity": 35,
            "occurred_at_utc": "2026-11-28T06:00:00Z",
            "occurred_date_ist": "2026-11-28",
        },
        "expense_40": {
            "id": "ev_step4_exp",
            "event_kind": "expense_recorded",
            "status": "effective",
            "amount_paise": 4000,
            "note": "dhaga/thread",
            "occurred_at_utc": "2026-11-28T06:00:00Z",
            "occurred_date_ist": "2026-11-28",
        },
        "progress_65": {
            "id": "ev_step5_prog",
            "event_kind": "progress_added",
            "status": "effective",
            "quantity": 65,
            "occurred_at_utc": "2026-11-28T09:00:00Z",
            "occurred_date_ist": "2026-11-28",
        },
        "delivery": {
            "id": "ev_step6_deliv",
            "event_kind": "delivery_classified",
            "status": "effective",
            "delivered_qty": 100,
            "accepted_qty": 80,
            "rework_qty": 15,
            "rejected_qty": 0,
            "unaccounted_qty": 5,
            "unit_rate_paise": 1800,
            "occurred_at_utc": "2026-11-28T11:00:00Z",
            "occurred_date_ist": "2026-11-28",
        },
        "payment_1000": {
            "id": "ev_step7_pay",
            "event_kind": "payment_received",
            "status": "effective",
            "amount_paise": 100000,
            "payment_kind": "partial",
            "occurred_at_utc": "2026-11-28T12:00:00Z",
            "occurred_date_ist": "2026-11-28",
        },
    }


def test_lakshmi_canonical_oracle_steps_3_to_7() -> None:
    """Verify every canonical Lakshmi Step 3-7 integer-paise metric and flag."""
    clock = FixedClock(datetime(2026, 11, 28, 12, 0, tzinfo=UTC))
    today = clock.today_ist()
    assert today == date(2026, 11, 28)

    order = _lakshmi_order()
    evs = _lakshmi_events()

    # Step 3: Order created (expected 180000, all realized/cash metrics 0)
    s3, f3 = compute_order_reconciliation(order, [evs["order_created"]], today)
    assert s3["expected_gross_paise"] == 180000
    assert s3["completed_qty"] == 0
    assert s3["remaining_to_complete_qty"] == 100
    assert s3["delivered_qty"] == 0
    assert s3["accepted_qty"] == 0
    assert s3["rework_qty"] == 0
    assert s3["rejected_qty"] == 0
    assert s3["unaccounted_qty"] == 0
    assert s3["accepted_gross_paise"] == 0
    assert s3["net_received_paise"] == 0
    assert s3["outstanding_paise"] == 0
    assert s3["advance_or_credit_paise"] == 0
    assert s3["rework_potential_paise"] == 0
    assert s3["unaccounted_potential_paise"] == 0
    assert s3["expenses_paise"] == 0
    assert s3["net_earned_paise"] == 0
    assert s3["net_cash_paise"] == 0
    assert s3["is_overdue"] is False
    assert s3["recorded_minutes"] == 0
    assert s3["effective_hourly_paise"] is None
    assert s3["hourly_status"] == HOURLY_STATUS_NOT_RECORDED
    assert s3["derived_status"] == "active"
    assert f3 == []

    # Step 4: +35 completed & ₹40 (4000 paise) thread expense
    s4, f4 = compute_order_reconciliation(
        order, [evs["order_created"], evs["progress_35"], evs["expense_40"]], today
    )
    assert s4["expected_gross_paise"] == 180000
    assert s4["completed_qty"] == 35
    assert s4["remaining_to_complete_qty"] == 65
    assert s4["accepted_gross_paise"] == 0
    assert s4["net_received_paise"] == 0
    assert s4["outstanding_paise"] == 0
    assert s4["expenses_paise"] == 4000
    assert s4["net_earned_paise"] == -4000
    assert s4["net_cash_paise"] == -4000
    assert s4["is_overdue"] is False
    assert s4["recorded_minutes"] == 0
    assert s4["effective_hourly_paise"] is None
    assert s4["hourly_status"] == HOURLY_STATUS_NOT_RECORDED
    assert f4 == []

    # Step 5: +65 progress -> 100 completed, 0 remaining
    step5_events = [
        evs["order_created"],
        evs["progress_35"],
        evs["expense_40"],
        evs["progress_65"],
    ]
    s5, _ = compute_order_reconciliation(order, step5_events, today)
    assert s5["expected_gross_paise"] == 180000
    assert s5["completed_qty"] == 100
    assert s5["remaining_to_complete_qty"] == 0
    assert s5["expenses_paise"] == 4000
    assert s5["net_earned_paise"] == -4000
    assert s5["net_cash_paise"] == -4000
    assert s5["outstanding_paise"] == 0

    # Step 6: Delivery 100 = 80 accepted + 15 rework + 0 rejected + 5 unaccounted
    step6_events = [*step5_events, evs["delivery"]]
    s6, f6 = compute_order_reconciliation(order, step6_events, today)
    assert s6["delivered_qty"] == 100
    assert s6["accepted_qty"] == 80
    assert s6["rework_qty"] == 15
    assert s6["rejected_qty"] == 0
    assert s6["unaccounted_qty"] == 5
    assert s6["accepted_gross_paise"] == 144000
    assert s6["net_received_paise"] == 0
    assert s6["outstanding_paise"] == 144000
    assert s6["advance_or_credit_paise"] == 0
    assert s6["rework_potential_paise"] == 27000
    assert s6["unaccounted_potential_paise"] == 9000
    assert s6["expenses_paise"] == 4000
    assert s6["net_earned_paise"] == 140000
    assert s6["net_cash_paise"] == -4000
    assert s6["is_overdue"] is False
    assert s6["recorded_minutes"] == 0
    assert s6["effective_hourly_paise"] is None
    assert s6["hourly_status"] == HOURLY_STATUS_NOT_RECORDED
    assert {flag["code"] for flag in f6} == {"UNACCOUNTED_PIECES", "REWORK_PENDING"}

    # Step 7: Payment received ₹1,000 (100000 paise)
    step7_events = [*step6_events, evs["payment_1000"]]
    s7, f7 = compute_order_reconciliation(order, step7_events, today)
    assert s7["expected_gross_paise"] == 180000
    assert s7["accepted_gross_paise"] == 144000
    assert s7["gross_received_paise"] == 100000
    assert s7["total_refunded_paise"] == 0
    assert s7["net_received_paise"] == 100000
    assert s7["outstanding_paise"] == 44000
    assert s7["advance_or_credit_paise"] == 0
    assert s7["rework_potential_paise"] == 27000
    assert s7["unaccounted_potential_paise"] == 9000
    assert s7["expenses_paise"] == 4000
    assert s7["net_earned_paise"] == 140000
    assert s7["net_cash_paise"] == 96000
    assert s7["is_overdue"] is False
    assert s7["recorded_minutes"] == 0
    assert s7["effective_hourly_paise"] is None
    assert s7["hourly_status"] == HOURLY_STATUS_NOT_RECORDED
    assert s7["derived_status"] == "active"

    flag_by_code = {flag["code"]: flag for flag in f7}
    assert flag_by_code["UNACCOUNTED_PIECES"]["amount_paise"] == 9000
    assert flag_by_code["UNACCOUNTED_PIECES"]["quantity"] == 5
    assert flag_by_code["REWORK_PENDING"]["amount_paise"] == 27000
    assert flag_by_code["REWORK_PENDING"]["quantity"] == 15

    # Step 9 equivalent: Workspace summary for this_month matches Step 7 flow & standing
    from_date, to_date = resolve_period_window("this_month", today)
    period_summary, as_of_standing = compute_workspace_summary(
        [(order, step7_events)], from_date, to_date, today
    )
    assert period_summary == {
        "accepted_gross_paise": 144000,
        "received_paise": 100000,
        "refunded_paise": 0,
        "net_received_paise": 100000,
        "expenses_paise": 4000,
        "net_earned_paise": 140000,
        "net_cash_paise": 96000,
        "recorded_minutes": 0,
        "effective_hourly_paise": None,
        "hourly_status": HOURLY_STATUS_NOT_RECORDED,
    }
    assert as_of_standing == {
        "total_outstanding_paise": 44000,
        "total_advance_or_credit_paise": 0,
        "closed_clean_orders_count": 0,
        "closed_unresolved_orders_count": 0,
        "closed_unresolved_outstanding_paise": 0,
    }

    # Receipt preview excludes personal expenses by default
    receipt_default = build_receipt_payload(
        order, s7, locale="en-IN", include_expenses=False, now_utc_iso="2026-11-28T12:05:00Z"
    )
    assert receipt_default["record_source"] == "worker_reported"
    assert receipt_default["finances_for_contractor_share"]["outstanding_paise"] == 44000
    assert receipt_default["optional_personal_expenses_excluded_by_default"] == {
        "included": False,
        "expenses_paise": None,
        "net_earned_paise": None,
        "net_cash_paise": None,
    }


def test_parse_rupees_to_paise_valid_and_invalid() -> None:
    """Verify exact Decimal rupee-to-paise parsing and strict rejection of bad inputs."""
    assert parse_rupees_to_paise("18") == 1800
    assert parse_rupees_to_paise("18.5") == 1850
    assert parse_rupees_to_paise("18.50") == 1850
    assert parse_rupees_to_paise("₹1,00,000") == 10_000_000
    assert parse_rupees_to_paise(18) == 1800
    assert parse_rupees_to_paise(Decimal("18.50")) == 1850
    assert parse_rupees_to_paise("1000000") == 100_000_000

    invalid_inputs: list[object] = [
        18.5,
        True,
        False,
        "18.125",
        "NaN",
        "Infinity",
        "-Infinity",
        "1e3",
        "1E3",
        "0",
        "-10",
        "100000001",
        "1000000.01",
        "",
        "   ",
        "₹",
        "1,0000",
        Decimal("NaN"),
        Decimal("Infinity"),
    ]
    for bad in invalid_inputs:
        with pytest.raises(ValueError):
            parse_rupees_to_paise(bad)  # type: ignore[arg-type]


def test_format_inr_paise_and_validate_positive_int() -> None:
    """Verify Indian digit grouping in INR formatting and integer bounds helper."""
    expected_pairs = [
        (0, "₹0"),
        (1800, "₹18"),
        (1850, "₹18.50"),
        (-4000, "-₹40"),
        (144000, "₹1,440"),
        (10000000, "₹1,00,000"),
        (-10000050, "-₹1,00,000.50"),
    ]
    for paise, formatted in expected_pairs:
        assert format_inr_paise(paise) == formatted
        assert money_format_inr_paise(paise) == formatted

    assert validate_positive_int(100, "assigned_qty") == 100
    with pytest.raises(ValueError):
        validate_positive_int(True, "assigned_qty")  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        validate_positive_int(0, "assigned_qty")


@pytest.mark.parametrize(
    ("raw_unit", "canonical"),
    [
        ("jodi", "pair"),
        ("jode", "pair"),
        ("pair", "pair"),
        ("pairs", "pair"),
        ("  JODI ", "pair"),
        ("nag", "piece"),
        ("pcs", "piece"),
        ("pc", "piece"),
        ("piece", "piece"),
        ("pieces", "piece"),
        ("darjan", "dozen"),
        ("dozen", "dozen"),
        ("dozens", "dozen"),
        ("bundle", "bundle"),
        ("bundles", "bundle"),
    ],
)
def test_normalize_unit_supported(raw_unit: str, canonical: str) -> None:
    """Verify supported unit aliases normalize to canonical strings."""
    assert normalize_unit(raw_unit) == canonical


@pytest.mark.parametrize("bad_unit", ["meter", "kg", "", "   ", 123])
def test_normalize_unit_rejects_unknown(bad_unit: object) -> None:
    """Verify unknown or non-string units raise ValueError."""
    with pytest.raises(ValueError):
        normalize_unit(bad_unit)  # type: ignore[arg-type]


def test_fixed_clock_ist_boundaries_and_weekday_resolution() -> None:
    """Verify FixedClock, UTC->IST date crossings, weekday resolution, and period windows."""
    # Saturday 2026-11-28 -> Friday is 2026-12-04
    sat_clock = FixedClock(datetime(2026, 11, 28, 8, 55, tzinfo=UTC))
    assert sat_clock.today_ist() == date(2026, 11, 28)
    assert format_utc_iso(sat_clock.now_utc()) == "2026-11-28T08:55:00Z"
    assert resolve_weekday_ist("Friday", sat_clock.today_ist()) == date(2026, 12, 4)
    assert resolve_weekday_ist("shukrawar", sat_clock.today_ist()) == date(2026, 12, 4)
    assert resolve_weekday_ist("Saturday", sat_clock.today_ist()) == date(2026, 11, 28)

    # UTC 2026-10-31T19:30:00Z == 2026-11-01 01:00:00 IST (month rollover)
    utc_after_ist_midnight = parse_utc_iso("2026-10-31T19:30:00Z")
    rollover_clock = FixedClock(utc_after_ist_midnight)
    assert utc_to_ist_date(utc_after_ist_midnight) == date(2026, 11, 1)
    assert rollover_clock.today_ist() == date(2026, 11, 1)

    # UTC 2026-10-31T18:29:59Z == 2026-10-31 23:59:59 IST (still October)
    before_midnight = parse_utc_iso("2026-10-31T18:29:59Z")
    assert utc_to_ist_date(before_midnight) == date(2026, 10, 31)

    assert resolve_period_window("this_month", date(2026, 11, 1)) == (
        date(2026, 11, 1),
        date(2026, 11, 1),
    )
    assert resolve_period_window("today", date(2026, 11, 28)) == (
        date(2026, 11, 28),
        date(2026, 11, 28),
    )
    assert resolve_period_window("all", date(2026, 11, 28)) == (None, None)
    assert parse_iso_date("2026-12-04") == date(2026, 12, 4)


def test_overdue_strict_ist_boundaries() -> None:
    """Verify overdue is strictly `payment_due is not None and today_ist > due and outstanding > 0`."""
    delivery_event = {
        "event_kind": "delivery_classified",
        "status": "effective",
        "delivered_qty": 10,
        "accepted_qty": 10,
        "rework_qty": 0,
        "rejected_qty": 0,
        "unaccounted_qty": 0,
        "unit_rate_paise": 1000,
    }
    full_payment_event = {
        "event_kind": "payment_received",
        "status": "effective",
        "amount_paise": 10000,
    }

    base_order = {
        "assigned_qty": 10,
        "agreed_rate_paise": 1000,
        "unit": "piece",
        "status": "active",
    }

    # 1. payment_due_date_ist is None -> False even with outstanding balance
    s_none, f_none = compute_order_reconciliation(
        {**base_order, "payment_due_date_ist": None},
        [delivery_event],
        date(2026, 12, 10),
    )
    assert s_none["outstanding_paise"] == 10000
    assert s_none["is_overdue"] is False
    assert all(flag["code"] != "OVERDUE_BALANCE" for flag in f_none)

    # 2. today_ist == payment_due_date_ist -> False (not yet past IST midnight)
    s_eq, f_eq = compute_order_reconciliation(
        {**base_order, "payment_due_date_ist": "2026-12-04"},
        [delivery_event],
        date(2026, 12, 4),
    )
    assert s_eq["outstanding_paise"] == 10000
    assert s_eq["is_overdue"] is False
    assert all(flag["code"] != "OVERDUE_BALANCE" for flag in f_eq)

    # 3. today_ist > payment_due_date_ist but outstanding_paise == 0 -> False
    s_paid, f_paid = compute_order_reconciliation(
        {**base_order, "payment_due_date_ist": "2026-12-04"},
        [delivery_event, full_payment_event],
        date(2026, 12, 5),
    )
    assert s_paid["outstanding_paise"] == 0
    assert s_paid["is_overdue"] is False
    assert s_paid["derived_status"] == "completed"
    assert all(flag["code"] != "OVERDUE_BALANCE" for flag in f_paid)

    # 4. today_ist > payment_due_date_ist and outstanding_paise > 0 -> True
    s_late, f_late = compute_order_reconciliation(
        {**base_order, "payment_due_date_ist": "2026-12-04"},
        [delivery_event],
        date(2026, 12, 5),
    )
    assert s_late["outstanding_paise"] == 10000
    assert s_late["is_overdue"] is True
    assert any(flag["code"] == "OVERDUE_BALANCE" for flag in f_late)


def test_overpayment_credit_refunds_and_negative_net_metrics() -> None:
    """Verify advance/credit (F08), refunds reducing net_received, and negative net metrics."""
    order = {
        "assigned_qty": 100,
        "agreed_rate_paise": 1000,
        "unit": "piece",
        "payment_due_date_ist": None,
        "status": "active",
    }

    # Pre-acceptance expense + advance: negative net_earned, positive advance_or_credit
    pre_events = [
        {"event_kind": "expense_recorded", "status": "effective", "amount_paise": 6000},
        {"event_kind": "payment_received", "status": "effective", "amount_paise": 25000},
    ]
    s_pre, _ = compute_order_reconciliation(order, pre_events, date(2026, 11, 28))
    assert s_pre["accepted_gross_paise"] == 0
    assert s_pre["net_received_paise"] == 25000
    assert s_pre["raw_balance_paise"] == -25000
    assert s_pre["outstanding_paise"] == 0
    assert s_pre["advance_or_credit_paise"] == 25000
    assert s_pre["net_earned_paise"] == -6000
    assert s_pre["net_cash_paise"] == 19000

    # Delivery accepted = 50000; received = 80000; refunded = 15000 -> net_received = 65000
    # Overpayment credit = 15000; expense = 60000 -> net_earned = -10000; net_cash = 5000
    events = [
        {
            "event_kind": "delivery_classified",
            "status": "effective",
            "delivered_qty": 50,
            "accepted_qty": 50,
            "rework_qty": 0,
            "rejected_qty": 0,
            "unaccounted_qty": 0,
            "unit_rate_paise": 1000,
        },
        {"event_kind": "payment_received", "status": "effective", "amount_paise": 80000},
        {"event_kind": "payment_refunded", "status": "effective", "amount_paise": 15000},
        {"event_kind": "expense_recorded", "status": "effective", "amount_paise": 60000},
        # Superseded rows must be completely ignored
        {"event_kind": "payment_received", "status": "superseded", "amount_paise": 999999},
    ]
    s, _ = compute_order_reconciliation(order, events, date(2026, 11, 28))
    assert s["accepted_gross_paise"] == 50000
    assert s["gross_received_paise"] == 80000
    assert s["total_refunded_paise"] == 15000
    assert s["net_received_paise"] == 65000
    assert s["raw_balance_paise"] == -15000
    assert s["outstanding_paise"] == 0
    assert s["advance_or_credit_paise"] == 15000
    assert s["expenses_paise"] == 60000
    assert s["net_earned_paise"] == -10000
    assert s["net_cash_paise"] == 5000


def test_workspace_summary_no_cross_netting_and_ist_period_separation() -> None:
    """Verify per-order outstanding/advance sums do not cross-net and IST dates govern period flow."""
    order_a = {
        "id": "ord_a",
        "assigned_qty": 100,
        "agreed_rate_paise": 1800,
        "unit": "pair",
        "status": "active",
    }
    events_a = [
        {
            "event_kind": "delivery_classified",
            "status": "effective",
            "delivered_qty": 100,
            "accepted_qty": 80,
            "rework_qty": 15,
            "rejected_qty": 0,
            "unaccounted_qty": 5,
            "unit_rate_paise": 1800,
            # 2026-10-31T19:30:00Z resolves to 2026-11-01 IST (November)
            "occurred_at_utc": "2026-10-31T19:30:00Z",
        },
        {
            "event_kind": "payment_received",
            "status": "effective",
            "amount_paise": 100000,
            # October IST event: excluded from Nov period flow, included in cumulative standing
            "occurred_date_ist": "2026-10-31",
            "occurred_at_utc": "2026-10-31T12:00:00Z",
        },
    ]

    order_b = {
        "id": "ord_b",
        "assigned_qty": 50,
        "agreed_rate_paise": 1000,
        "unit": "piece",
        "status": "active",
    }
    events_b = [
        {
            "event_kind": "delivery_classified",
            "status": "effective",
            "delivered_qty": 50,
            "accepted_qty": 50,
            "rework_qty": 0,
            "rejected_qty": 0,
            "unaccounted_qty": 0,
            "unit_rate_paise": 1000,
            "occurred_date_ist": "2026-11-05",
        },
        {
            "event_kind": "payment_received",
            "status": "effective",
            "amount_paise": 80000,
            "occurred_date_ist": "2026-11-06",
        },
        {
            "event_kind": "expense_recorded",
            "status": "effective",
            "amount_paise": 2000,
            "occurred_date_ist": "2026-11-06",
        },
        {
            "event_kind": "payment_refunded",
            "status": "effective",
            "amount_paise": 10000,
            "occurred_date_ist": "2026-11-07",
        },
        # Superseded event in November must be ignored in both period and standing
        {
            "event_kind": "expense_recorded",
            "status": "superseded",
            "amount_paise": 50000,
            "occurred_date_ist": "2026-11-08",
        },
    ]

    today = date(2026, 11, 28)
    period_summary, as_of_standing = compute_workspace_summary(
        [(order_a, events_a), (order_b, events_b)],
        date(2026, 11, 1),
        date(2026, 11, 30),
        today,
    )

    # Order A standing: accepted 144000 - net_received 100000 => outstanding 44000, advance 0
    # Order B standing: accepted 50000 - net_received (80000 - 10000 = 70000) => outstanding 0, advance 20000
    # Standing MUST sum independently without netting 44000 against 20000!
    assert as_of_standing == {
        "total_outstanding_paise": 44000,
        "total_advance_or_credit_paise": 20000,
        "closed_clean_orders_count": 0,
        "closed_unresolved_orders_count": 0,
        "closed_unresolved_outstanding_paise": 0,
    }

    # November IST period flow:
    # accepted_gross = 144000 (Nov 1 IST from 19:30Z) + 50000 (Nov 5) = 194000
    # received = 80000 (Oct 31 payment excluded!), refunded = 10000, net_received = 70000
    # expenses = 2000, net_earned = 192000, net_cash = 68000
    assert period_summary == {
        "accepted_gross_paise": 194000,
        "received_paise": 80000,
        "refunded_paise": 10000,
        "net_received_paise": 70000,
        "expenses_paise": 2000,
        "net_earned_paise": 192000,
        "net_cash_paise": 68000,
        "recorded_minutes": 0,
        "effective_hourly_paise": None,
        "hourly_status": HOURLY_STATUS_NOT_RECORDED,
    }


def test_effective_hourly_rate_round_half_up() -> None:
    """Verify exact Decimal ROUND_HALF_UP hourly calculation when recorded_minutes > 0."""
    # Case 1: net_earned_paise = 5, recorded_minutes = 120 -> (5 * 60) / 120 = 2.5 -> 3 (ROUND_HALF_UP, not 2)
    order_tie_even = {"assigned_qty": 1, "agreed_rate_paise": 5, "unit": "piece"}
    events_tie_even = [
        {
            "event_kind": "delivery_classified",
            "status": "effective",
            "delivered_qty": 1,
            "accepted_qty": 1,
            "rework_qty": 0,
            "rejected_qty": 0,
            "unaccounted_qty": 0,
            "unit_rate_paise": 5,
            "occurred_date_ist": "2026-11-28",
        },
        {
            "event_kind": "work_time_recorded",
            "status": "effective",
            "duration_minutes": 120,
            "occurred_date_ist": "2026-11-28",
        },
    ]
    s_even, _ = compute_order_reconciliation(order_tie_even, events_tie_even, date(2026, 11, 28))
    assert s_even["net_earned_paise"] == 5
    assert s_even["recorded_minutes"] == 120
    assert s_even["effective_hourly_paise"] == 3
    assert s_even["hourly_status"] == HOURLY_STATUS_COMPUTED

    # Case 2: negative net_earned_paise = -5, recorded_minutes = 120 -> -2.5 -> -3 (ROUND_HALF_UP)
    order_neg = {"assigned_qty": 1, "agreed_rate_paise": 1000, "unit": "piece"}
    events_neg = [
        {
            "event_kind": "expense_recorded",
            "status": "effective",
            "amount_paise": 5,
            "occurred_date_ist": "2026-11-28",
        },
        {
            "event_kind": "work_time_recorded",
            "status": "effective",
            "duration_minutes": 120,
            "occurred_date_ist": "2026-11-28",
        },
    ]
    s_neg, _ = compute_order_reconciliation(order_neg, events_neg, date(2026, 11, 28))
    assert s_neg["net_earned_paise"] == -5
    assert s_neg["effective_hourly_paise"] == -3
    assert s_neg["hourly_status"] == HOURLY_STATUS_COMPUTED

    # Case 3: workspace period summary also computes ROUND_HALF_UP hourly rate
    period_summary, _ = compute_workspace_summary(
        [(order_tie_even, events_tie_even)],
        date(2026, 11, 1),
        date(2026, 11, 30),
        date(2026, 11, 28),
    )
    assert period_summary["recorded_minutes"] == 120
    assert period_summary["effective_hourly_paise"] == 3
    assert period_summary["hourly_status"] == HOURLY_STATUS_COMPUTED
