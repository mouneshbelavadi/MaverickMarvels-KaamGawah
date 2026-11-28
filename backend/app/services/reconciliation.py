"""Pure, stateless, deterministic reconciliation engine for KaamGawah — Bolti Passbook.

This module implements the single authoritative financial and quantity calculator
in integer paise (and ``decimal.Decimal`` with ``ROUND_HALF_UP`` strictly for
effective hourly rate division). It contains zero SQL, zero I/O, zero clocks,
and zero IEEE-754 floating-point arithmetic.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from datetime import UTC, date, datetime
from decimal import Decimal, ROUND_HALF_UP
from typing import Any
from zoneinfo import ZoneInfo

IST_ZONE = ZoneInfo("Asia/Kolkata")

HOURLY_STATUS_COMPUTED = "computed"
HOURLY_STATUS_NOT_RECORDED = "working_hours_not_recorded"


def _row_get(row: Mapping[str, Any], key: str, default: Any = None) -> Any:
    """Safely read a field from either a Mapping/dict or a sqlite3.Row."""
    if hasattr(row, "get"):
        return row.get(key, default)
    try:
        return row[key]
    except (KeyError, IndexError):
        return default


def _require_int(value: Any, field_name: str) -> int:
    """Validate that a numeric field is an exact Python int (never bool or float)."""
    if isinstance(value, (bool, float)) or not isinstance(value, int):
        raise ValueError(f"Expected integer for '{field_name}', got {type(value).__name__}.")
    return value


def _optional_int(value: Any, field_name: str) -> int | None:
    """Validate an optional integer field (never bool or float)."""
    if value is None:
        return None
    return _require_int(value, field_name)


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
    raise ValueError(f"Unsupported date value: {value!r}")


def _date_to_str(value: date | str | None) -> str | None:
    """Normalize a date or ISO date string into 'YYYY-MM-DD' or None."""
    parsed = _parse_date(value)
    return parsed.isoformat() if parsed is not None else None


def _event_date_ist(event: Mapping[str, Any]) -> date | None:
    """Resolve an event's Asia/Kolkata calendar date from occurred_date_ist or occurred_at_utc."""
    raw_date = _row_get(event, "occurred_date_ist")
    if raw_date is not None and (not isinstance(raw_date, str) or raw_date.strip()):
        return _parse_date(raw_date)

    raw_utc = _row_get(event, "occurred_at_utc")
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
        dt = datetime.fromisoformat(dt_str)
    else:
        raise ValueError(f"Unsupported occurred_at_utc value: {raw_utc!r}")

    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    return dt.astimezone(IST_ZONE).date()


def format_inr_paise(paise: int) -> str:
    """Format integer paise into Indian Rupee notation without floats (e.g. ₹1,440)."""
    amount = _require_int(paise, "paise")
    sign = "-" if amount < 0 else ""
    abs_paise = abs(amount)
    rupees = abs_paise // 100
    rem_paise = abs_paise % 100

    rupees_str = str(rupees)
    if len(rupees_str) <= 3:
        grouped = rupees_str
    else:
        last_three = rupees_str[-3:]
        prefix = rupees_str[:-3]
        groups: list[str] = []
        while len(prefix) > 2:
            groups.append(prefix[-2:])
            prefix = prefix[:-2]
        if prefix:
            groups.append(prefix)
        groups.reverse()
        grouped = f"{','.join(groups)},{last_three}"

    if rem_paise == 0:
        return f"{sign}₹{grouped}"
    return f"{sign}₹{grouped}.{rem_paise:02d}"


def _compute_hourly(net_earned_paise: int, recorded_minutes: int) -> tuple[int | None, str]:
    """Compute effective hourly paise using exact Decimal ROUND_HALF_UP only if minutes > 0."""
    if recorded_minutes <= 0:
        return None, HOURLY_STATUS_NOT_RECORDED
    hourly_decimal = (Decimal(net_earned_paise * 60) / Decimal(recorded_minutes)).quantize(
        Decimal("1"),
        rounding=ROUND_HALF_UP,
    )
    return int(hourly_decimal), HOURLY_STATUS_COMPUTED


def _build_discrepancy_flags(
    *,
    unit: str,
    is_overdue: bool,
    outstanding_paise: int,
    payment_due_date_str: str | None,
    unaccounted_qty: int,
    unaccounted_potential_paise: int,
    rework_qty: int,
    rework_potential_paise: int,
    discrepancy_events: Sequence[Mapping[str, Any]],
) -> list[dict[str, Any]]:
    """Build neutral, non-accusatory passbook DiscrepancyFlag entries."""
    flags: list[dict[str, Any]] = []

    if is_overdue and payment_due_date_str is not None:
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
        flags.append(
            {
                "code": "UNACCOUNTED_PIECES",
                "severity": "caution",
                "message": (
                    f"According to your records, {unaccounted_qty} {unit} remain "
                    f"unaccounted from delivery (conditional value "
                    f"{format_inr_paise(unaccounted_potential_paise)}, not included in earned income)."
                ),
                "amount_paise": unaccounted_potential_paise,
                "quantity": unaccounted_qty,
                "agreed_due_date_ist": None,
            }
        )

    if rework_qty > 0:
        flags.append(
            {
                "code": "REWORK_PENDING",
                "severity": "info",
                "message": (
                    f"According to your records, {rework_qty} {unit} were returned "
                    f"for rework (conditional value {format_inr_paise(rework_potential_paise)}, "
                    f"pending acceptance)."
                ),
                "amount_paise": rework_potential_paise,
                "quantity": rework_qty,
                "agreed_due_date_ist": None,
            }
        )

    for ev in discrepancy_events:
        ev_amount = _optional_int(_row_get(ev, "amount_paise"), "amount_paise")
        ev_qty = _optional_int(_row_get(ev, "quantity"), "quantity")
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


def compute_order_reconciliation(
    order: Mapping[str, Any],
    effective_events: Sequence[Mapping[str, Any]],
    today_ist: date,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Compute exact per-order reconciliation metrics and neutral discrepancy flags.

    Only events with ``status == 'effective'`` (or omitted status in unit fixtures)
    are aggregated; superseded rows are ignored.
    """
    assigned_qty = _require_int(_row_get(order, "assigned_qty"), "assigned_qty")
    agreed_rate_paise = _require_int(_row_get(order, "agreed_rate_paise"), "agreed_rate_paise")
    unit = str(_row_get(order, "unit") or "piece")
    order_status = str(_row_get(order, "status") or "active")
    payment_due_date = _parse_date(_row_get(order, "payment_due_date_ist"))
    today_date = _parse_date(today_ist)
    if today_date is None:
        raise ValueError("today_ist is required.")

    expected_gross_paise = assigned_qty * agreed_rate_paise

    completed_qty = 0
    has_effective_delivery = False
    delivered_qty = 0
    accepted_qty = 0
    rework_qty = 0
    rejected_qty = 0
    unaccounted_qty = 0
    delivery_rate_paise = agreed_rate_paise

    gross_received_paise = 0
    total_refunded_paise = 0
    expenses_paise = 0
    recorded_minutes = 0
    discrepancy_events: list[Mapping[str, Any]] = []

    for ev in effective_events:
        status = _row_get(ev, "status", "effective")
        if status != "effective":
            continue

        kind = _row_get(ev, "event_kind")
        if kind == "progress_added":
            qty = _require_int(_row_get(ev, "quantity"), "quantity")
            if qty <= 0:
                raise ValueError("progress_added quantity must be positive.")
            completed_qty += qty
        elif kind == "delivery_classified":
            if has_effective_delivery:
                raise ValueError(
                    "Multiple effective delivery_classified events found for a single order."
                )
            has_effective_delivery = True
            delivered_qty = _require_int(_row_get(ev, "delivered_qty"), "delivered_qty")
            accepted_qty = _require_int(_row_get(ev, "accepted_qty"), "accepted_qty")
            rework_qty = _require_int(_row_get(ev, "rework_qty"), "rework_qty")
            rejected_qty = _require_int(_row_get(ev, "rejected_qty"), "rejected_qty")
            unaccounted_qty = _require_int(_row_get(ev, "unaccounted_qty"), "unaccounted_qty")

            if (
                delivered_qty <= 0
                or accepted_qty < 0
                or rework_qty < 0
                or rejected_qty < 0
                or unaccounted_qty < 0
                or delivered_qty != accepted_qty + rework_qty + rejected_qty + unaccounted_qty
            ):
                raise ValueError("Delivery quantities fail physical conservation invariant.")

            ev_rate = _optional_int(_row_get(ev, "unit_rate_paise"), "unit_rate_paise")
            delivery_rate_paise = ev_rate if ev_rate is not None else agreed_rate_paise
        elif kind == "payment_received":
            amt = _require_int(_row_get(ev, "amount_paise"), "amount_paise")
            if amt <= 0:
                raise ValueError("payment_received amount_paise must be positive.")
            gross_received_paise += amt
        elif kind == "payment_refunded":
            amt = _require_int(_row_get(ev, "amount_paise"), "amount_paise")
            if amt <= 0:
                raise ValueError("payment_refunded amount_paise must be positive.")
            total_refunded_paise += amt
        elif kind == "expense_recorded":
            amt = _require_int(_row_get(ev, "amount_paise"), "amount_paise")
            if amt <= 0:
                raise ValueError("expense_recorded amount_paise must be positive.")
            expenses_paise += amt
        elif kind == "work_time_recorded":
            mins = _require_int(_row_get(ev, "duration_minutes"), "duration_minutes")
            if mins <= 0:
                raise ValueError("work_time_recorded duration_minutes must be positive.")
            recorded_minutes += mins
        elif kind == "discrepancy_noted":
            discrepancy_events.append(ev)

    remaining_to_complete_qty = max(assigned_qty - completed_qty, 0)

    if has_effective_delivery:
        accepted_gross_paise = accepted_qty * delivery_rate_paise
        rework_potential_paise = rework_qty * delivery_rate_paise
        unaccounted_potential_paise = unaccounted_qty * delivery_rate_paise
    else:
        accepted_gross_paise = 0
        rework_potential_paise = 0
        unaccounted_potential_paise = 0

    net_received_paise = gross_received_paise - total_refunded_paise
    raw_balance_paise = accepted_gross_paise - net_received_paise
    outstanding_paise = max(raw_balance_paise, 0)
    advance_or_credit_paise = max(-raw_balance_paise, 0)

    net_earned_paise = accepted_gross_paise - expenses_paise
    net_cash_paise = net_received_paise - expenses_paise

    is_overdue = (
        payment_due_date is not None
        and today_date > payment_due_date
        and outstanding_paise > 0
    )

    effective_hourly_paise, hourly_status = _compute_hourly(net_earned_paise, recorded_minutes)

    if order_status == "closed":
        derived_status = "closed"
    elif (
        has_effective_delivery
        and delivered_qty == assigned_qty
        and rework_qty == 0
        and unaccounted_qty == 0
        and outstanding_paise == 0
    ):
        derived_status = "completed"
    else:
        derived_status = "active"

    summary = {
        "expected_gross_paise": expected_gross_paise,
        "completed_qty": completed_qty,
        "remaining_to_complete_qty": remaining_to_complete_qty,
        "delivered_qty": delivered_qty,
        "accepted_qty": accepted_qty,
        "rework_qty": rework_qty,
        "rejected_qty": rejected_qty,
        "unaccounted_qty": unaccounted_qty,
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
        "derived_status": derived_status,
    }

    flags = _build_discrepancy_flags(
        unit=unit,
        is_overdue=is_overdue,
        outstanding_paise=outstanding_paise,
        payment_due_date_str=payment_due_date.isoformat() if payment_due_date else None,
        unaccounted_qty=unaccounted_qty,
        unaccounted_potential_paise=unaccounted_potential_paise,
        rework_qty=rework_qty,
        rework_potential_paise=rework_potential_paise,
        discrepancy_events=discrepancy_events,
    )

    return summary, flags


def compute_workspace_summary(
    orders_with_events: Sequence[tuple[Mapping[str, Any], Sequence[Mapping[str, Any]]]],
    from_date_ist: date | None,
    to_date_ist: date | None,
    today_ist: date,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Compute IST-period flow summary strictly separated from cumulative as-of standing.

    ``period_summary`` aggregates effective events filtered by each event's
    ``occurred_date_ist`` within ``[from_date_ist, to_date_ist]``.
    ``as_of_standing`` sums per-order ``outstanding_paise`` and
    ``advance_or_credit_paise`` independently across all orders as of ``today_ist``,
    never netting an advance on one order against an unpaid balance on another.
    """
    from_date = _parse_date(from_date_ist)
    to_date = _parse_date(to_date_ist)
    today_date = _parse_date(today_ist)
    if today_date is None:
        raise ValueError("today_ist is required.")
    if from_date is not None and to_date is not None and from_date > to_date:
        raise ValueError("from_date_ist must not be after to_date_ist.")

    period_accepted_gross_paise = 0
    period_received_paise = 0
    period_refunded_paise = 0
    period_expenses_paise = 0
    period_recorded_minutes = 0

    total_outstanding_paise = 0
    total_advance_or_credit_paise = 0

    for order, events in orders_with_events:
        order_summary, _ = compute_order_reconciliation(order, events, today_date)
        total_outstanding_paise += order_summary["outstanding_paise"]
        total_advance_or_credit_paise += order_summary["advance_or_credit_paise"]

        agreed_rate_paise = _require_int(_row_get(order, "agreed_rate_paise"), "agreed_rate_paise")

        for ev in events:
            if _row_get(ev, "status", "effective") != "effective":
                continue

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
                acc_qty = _require_int(_row_get(ev, "accepted_qty"), "accepted_qty")
                ev_rate = _optional_int(_row_get(ev, "unit_rate_paise"), "unit_rate_paise")
                effective_rate = ev_rate if ev_rate is not None else agreed_rate_paise
                period_accepted_gross_paise += acc_qty * effective_rate
            elif kind == "payment_received":
                period_received_paise += _require_int(_row_get(ev, "amount_paise"), "amount_paise")
            elif kind == "payment_refunded":
                period_refunded_paise += _require_int(_row_get(ev, "amount_paise"), "amount_paise")
            elif kind == "expense_recorded":
                period_expenses_paise += _require_int(_row_get(ev, "amount_paise"), "amount_paise")
            elif kind == "work_time_recorded":
                period_recorded_minutes += _require_int(
                    _row_get(ev, "duration_minutes"), "duration_minutes"
                )

    period_net_received_paise = period_received_paise - period_refunded_paise
    period_net_earned_paise = period_accepted_gross_paise - period_expenses_paise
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
    }

    return period_summary, as_of_standing


def _normalize_receipt_locale(locale: str | None) -> str:
    """Normalize a locale string to a supported receipt rendering locale."""
    if not locale:
        return "en-IN"
    cleaned = locale.strip()
    lowered = cleaned.lower()
    if lowered.startswith("hi"):
        return "hi-IN"
    if lowered.startswith("ta"):
        return "ta-IN"
    if lowered.startswith("kn"):
        return "kn-IN"
    if lowered.startswith("en"):
        return "en-IN"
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
) -> str:
    """Render a minimal, non-accusatory, worker-reported receipt summary string."""
    work_type = str(terms["work_type"])
    unit = str(terms["unit"])
    contractor = terms["contractor_alias"]
    assigned_qty = terms["assigned_qty"]
    rate_str = format_inr_paise(terms["agreed_rate_paise"])
    expected_str = format_inr_paise(terms["expected_gross_paise"])

    delivered = quantities["delivered_qty"]
    accepted = quantities["accepted_qty"]
    rework = quantities["rework_qty"]
    rejected = quantities["rejected_qty"]
    unaccounted = quantities["unaccounted_qty"]

    accepted_gross_str = format_inr_paise(finances["accepted_gross_paise"])
    net_received_str = format_inr_paise(finances["net_received_paise"])
    outstanding_str = format_inr_paise(finances["outstanding_paise"])
    advance_str = format_inr_paise(finances["advance_or_credit_paise"])
    rework_pot_str = format_inr_paise(finances["rework_potential_paise"])
    unaccounted_pot_str = format_inr_paise(finances["unaccounted_potential_paise"])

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
        if finances["total_refunded_paise"] > 0:
            lines.append(
                f"  (कुल प्राप्त {format_inr_paise(finances['gross_received_paise'])}, "
                f"वापसी {format_inr_paise(finances['total_refunded_paise'])})"
            )
        lines.append(f"स्वीकृत बकाया: {outstanding_str}")
        if finances["advance_or_credit_paise"] > 0:
            lines.append(f"अग्रिम / क्रेडिट: {advance_str}")
        if rework > 0 or unaccounted > 0:
            lines.append(
                f"अतिरिक्त संभावित (बकाया में शामिल नहीं): सुधार {rework_pot_str}, बिना हिसाब {unaccounted_pot_str}"
            )
        if expenses_section["included"]:
            lines.extend(
                [
                    f"व्यक्तिगत खर्च: {format_inr_paise(expenses_section['expenses_paise'])}",
                    f"शुद्ध कमाई: {format_inr_paise(expenses_section['net_earned_paise'])}",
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
        if finances["total_refunded_paise"] > 0:
            lines.append(
                f"  (மொத்தம் பெற்றது {format_inr_paise(finances['gross_received_paise'])}, "
                f"திருப்பி அளித்தது {format_inr_paise(finances['total_refunded_paise'])})"
            )
        lines.append(f"ஏற்கப்பட்ட நிலுவை: {outstanding_str}")
        if finances["advance_or_credit_paise"] > 0:
            lines.append(f"முன்பணம் / கடன்: {advance_str}")
        if rework > 0 or unaccounted > 0:
            lines.append(
                f"நிலுவையில் சேராத நிபந்தனை மதிப்பு: திருத்தம் {rework_pot_str}, கணக்கில் வராதது {unaccounted_pot_str}"
            )
        if expenses_section["included"]:
            lines.extend(
                [
                    f"தனிப்பட்ட செலவுகள்: {format_inr_paise(expenses_section['expenses_paise'])}",
                    f"நிகர வருமானம்: {format_inr_paise(expenses_section['net_earned_paise'])}",
                    f"நிகர கையிருப்பு: {format_inr_paise(expenses_section['net_cash_paise'])}",
                ]
            )
        else:
            lines.append("தனிப்பட்ட தொழிலாளர் செலவுகள்: இந்தச் சுருக்கத்தில் சேர்க்கப்படவில்லை")
        lines.append("குறிப்பு: இது தொழிலாளர் பதிவு செய்த சுருக்கம் மட்டுமே; சட்ட ரசீது அல்ல.")
        return "\n".join(lines)

    # Default / en-IN (also used for kn-IN fallback until dedicated Kannada templates are reviewed)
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
    if finances["total_refunded_paise"] > 0:
        lines.append(
            f"  (Gross received {format_inr_paise(finances['gross_received_paise'])}, "
            f"refunded {format_inr_paise(finances['total_refunded_paise'])})"
        )
    lines.append(f"Outstanding accepted balance: {outstanding_str}")
    if finances["advance_or_credit_paise"] > 0:
        lines.append(f"Advance / credit: {advance_str}")
    if rework > 0 or unaccounted > 0:
        lines.append(
            f"Conditional value (excluded from due balance): "
            f"rework {rework_pot_str}, unaccounted {unaccounted_pot_str}"
        )
    if expenses_section["included"]:
        lines.extend(
            [
                f"Personal worker expenses: {format_inr_paise(expenses_section['expenses_paise'])}",
                f"Net earned: {format_inr_paise(expenses_section['net_earned_paise'])}",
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
    receipt_version = _require_int(_row_get(order, "version", 1), "version")
    contractor_alias = _row_get(order, "contractor_alias_snap")
    if contractor_alias is None:
        contractor_alias = _row_get(order, "contractor_alias")

    terms = {
        "work_type": str(_row_get(order, "work_type") or ""),
        "contractor_alias": contractor_alias,
        "unit": str(_row_get(order, "unit") or "piece"),
        "assigned_qty": _require_int(_row_get(order, "assigned_qty"), "assigned_qty"),
        "agreed_rate_paise": _require_int(_row_get(order, "agreed_rate_paise"), "agreed_rate_paise"),
        "expected_gross_paise": _require_int(
            _row_get(summary, "expected_gross_paise"), "expected_gross_paise"
        ),
        "delivery_due_date_ist": _date_to_str(_row_get(order, "delivery_due_date_ist")),
        "payment_due_date_ist": _date_to_str(_row_get(order, "payment_due_date_ist")),
    }

    quantities = {
        "delivered_qty": _require_int(_row_get(summary, "delivered_qty"), "delivered_qty"),
        "accepted_qty": _require_int(_row_get(summary, "accepted_qty"), "accepted_qty"),
        "rework_qty": _require_int(_row_get(summary, "rework_qty"), "rework_qty"),
        "rejected_qty": _require_int(_row_get(summary, "rejected_qty"), "rejected_qty"),
        "unaccounted_qty": _require_int(_row_get(summary, "unaccounted_qty"), "unaccounted_qty"),
        "has_effective_delivery": bool(_row_get(summary, "has_effective_delivery", False)),
    }

    finances_for_contractor_share = {
        "accepted_gross_paise": _require_int(
            _row_get(summary, "accepted_gross_paise"), "accepted_gross_paise"
        ),
        "gross_received_paise": _require_int(
            _row_get(summary, "gross_received_paise"), "gross_received_paise"
        ),
        "total_refunded_paise": _require_int(
            _row_get(summary, "total_refunded_paise"), "total_refunded_paise"
        ),
        "net_received_paise": _require_int(
            _row_get(summary, "net_received_paise"), "net_received_paise"
        ),
        "outstanding_paise": _require_int(
            _row_get(summary, "outstanding_paise"), "outstanding_paise"
        ),
        "advance_or_credit_paise": _require_int(
            _row_get(summary, "advance_or_credit_paise"), "advance_or_credit_paise"
        ),
        "rework_potential_paise": _require_int(
            _row_get(summary, "rework_potential_paise"), "rework_potential_paise"
        ),
        "unaccounted_potential_paise": _require_int(
            _row_get(summary, "unaccounted_potential_paise"), "unaccounted_potential_paise"
        ),
    }

    if include_expenses:
        optional_personal_expenses: dict[str, Any] = {
            "included": True,
            "expenses_paise": _require_int(_row_get(summary, "expenses_paise"), "expenses_paise"),
            "net_earned_paise": _require_int(
                _row_get(summary, "net_earned_paise"), "net_earned_paise"
            ),
            "net_cash_paise": _require_int(_row_get(summary, "net_cash_paise"), "net_cash_paise"),
        }
    else:
        optional_personal_expenses = {
            "included": False,
            "expenses_paise": None,
            "net_earned_paise": None,
            "net_cash_paise": None,
        }

    rendered_text = _render_receipt_text(
        locale=normalized_locale,
        receipt_version=receipt_version,
        generated_at_utc=now_utc_iso,
        terms=terms,
        quantities=quantities,
        finances=finances_for_contractor_share,
        expenses_section=optional_personal_expenses,
    )

    return {
        "order_id": _row_get(order, "id"),
        "receipt_version": receipt_version,
        "generated_at_utc": now_utc_iso,
        "locale": normalized_locale,
        "record_source": "worker_reported",
        "terms": terms,
        "quantities": quantities,
        "finances_for_contractor_share": finances_for_contractor_share,
        "optional_personal_expenses_excluded_by_default": optional_personal_expenses,
        "rendered_text": rendered_text,
    }
