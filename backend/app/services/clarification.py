"""Deterministic clarification, ambiguity resolution, and read-back facts builder.

Uses Phase 1 pure domain rules (`app.domain`) to validate currency, units, and
quantities and builds non-mutating single-question clarification prompts plus
human- and audio-friendly read-back facts for explicit user confirmation.
"""

from __future__ import annotations

import hashlib
import json
import re
from collections.abc import Mapping, Sequence
from datetime import date
from typing import Any

from app.domain import (
    MAX_RATE_PAISE,
    DomainValidationError,
    classify_returned_term,
    format_inr_paise,
    format_optional_inr_paise,
    normalize_unit,
    parse_rupees_to_paise,
)
from app.schemas_ledger import (
    CandidateOrderDTO,
    ClarificationOptionDTO,
    DeliveryClassifiedOp,
    LocalizedTextDTO,
    OrderCreatedOp,
    OrderReconciliationSummary,
    PaymentReceivedOp,
    VoiceParseResponse,
)

_UNIT_WORDS_PATTERN = (
    r"(?:jodi|jode|pair|pairs|piece|pieces|pcs|pc|nag|dozen|dozens|darjan|bundle|bundles)"
)

_GOT_WORDS_RE = re.compile(
    r"\b(?:i\s+got|got|received|mile|mila|mili|vaanginen|vandhadhu)\b", re.IGNORECASE
)
_PER_UNIT_EXPLICIT_RE = re.compile(
    rf"(?:\b(?:per|prati|each|oru|ek|@)\s*{_UNIT_WORDS_PATTERN}\b|/{_UNIT_WORDS_PATTERN}\b|"
    rf"\brate\s*(?:is|hai)\b|\bke\s*hisab\b|\bke\s*bhaav\b)",
    re.IGNORECASE,
)
_EXPLICIT_ORDER_TOTAL_RE = re.compile(
    r"\b(?:new\s+order|puthu\s+order|order\b.*\btotal|for\s+total|kul\s+\d|motham\s+\d)\b",
    re.IGNORECASE,
)
_RETURNED_WORD_RE = re.compile(
    r"\b(?:returned\s+back|returned|return|wapas|wapasi|vaapas)\b", re.IGNORECASE
)
_AMBIGUOUS_UNIT_RE = re.compile(
    r"\b\d[\d,]*(?:\.\d+)?\s*(units?|items?|boxes?|packets?|kg|kgs|meters?|metres?|ltr|liters?)\b",
    re.IGNORECASE,
)


def localized_copy(
    locale: str,
    *,
    en: str,
    hi: str,
    ta: str | None = None,
    kn: str | None = None,
    te: str | None = None,
    ml: str | None = None,
) -> LocalizedTextDTO:
    """Create a LocalizedTextDTO preserving reply language across active locales."""
    low = locale.lower()
    if low.startswith("hi"):
        text = hi
    elif low.startswith("ta"):
        text = ta or en
    elif low.startswith("kn"):
        text = kn or en
    elif low.startswith("te"):
        text = te or en
    elif low.startswith("ml"):
        text = ml or en
    else:
        text = en
    return LocalizedTextDTO(locale=locale, text=text, speech_text=text)


def compute_draft_signature(
    operations: Sequence[Any],
    resolved_order_id: str | None = None,
    expected_order_version: int | None = None,
) -> str:
    """Compute a deterministic canonical SHA-256 signature for exact draft confirmation."""
    serialized_ops: list[Any] = []
    for op in operations:
        if hasattr(op, "model_dump"):
            serialized_ops.append(op.model_dump(mode="json"))
        elif isinstance(op, Mapping):
            serialized_ops.append(dict(op))
        else:
            serialized_ops.append(str(op))

    payload = {
        "operations": serialized_ops,
        "resolved_order_id": resolved_order_id,
        "expected_order_version": expected_order_version,
    }
    encoded = json.dumps(payload, sort_keys=True, ensure_ascii=True, separators=(",", ":"))
    digest = hashlib.sha256(encoded.encode("utf-8")).hexdigest()[:16]
    return f"draft_{digest}"


def _summary_get(summary: OrderReconciliationSummary | Mapping[str, Any] | None, key: str) -> Any:
    if summary is None:
        return None
    if isinstance(summary, Mapping):
        return summary.get(key)
    return getattr(summary, key, None)


def build_read_back_facts(
    *,
    locale: str,
    operations: Sequence[Any],
    target_order: Mapping[str, Any] | None,
    projected_summary: OrderReconciliationSummary | Mapping[str, Any] | None,
    draft_signature: str | None = None,
) -> dict[str, Any]:
    """Assemble explicit facts (amounts, rate, unit, person, batch, balance) for read-back."""
    op_dicts: list[dict[str, Any]] = []
    for op in operations:
        if hasattr(op, "model_dump"):
            op_dicts.append(op.model_dump(mode="json"))
        elif isinstance(op, Mapping):
            op_dicts.append(dict(op))

    first_op = op_dicts[0] if op_dicts else {}
    contractor_alias: str | None = None
    work_type: str | None = None
    unit: str | None = None
    rate_paise: int | None = None
    order_id: str | None = None

    if first_op.get("kind") == "order_created":
        contractor_alias = first_op.get("contractor_alias")
        work_type = str(first_op.get("work_type") or "piecework")
        unit = str(first_op.get("unit") or "piece")
        rate_paise = first_op.get("unit_rate_paise")
    elif target_order is not None:
        order_id = str(target_order.get("id")) if target_order.get("id") else None
        contractor_alias = target_order.get("contractor_alias_snap") or target_order.get(
            "contractor_alias"
        )
        work_type = str(target_order.get("work_type") or "piecework")
        unit = str(target_order.get("unit") or "piece")
        rate_paise = target_order.get("agreed_rate_paise")

    action_bits: list[str] = []
    for op in op_dicts:
        kind = op.get("kind")
        if kind == "order_created":
            qty = op.get("quantity")
            u = op.get("unit") or "piece"
            r = op.get("unit_rate_paise")
            rate_part = f" @ {format_optional_inr_paise(r)}/{u}" if r is not None else ""
            action_bits.append(f"New batch: {qty} {u}{rate_part}")
        elif kind == "progress_added":
            mode_tag = "total" if op.get("mode") == "cumulative_snapshot" else "added"
            action_bits.append(f"Completed ({mode_tag}): {op.get('quantity')} {unit or 'piece'}")
        elif kind == "delivery_classified":
            action_bits.append(
                f"Delivered {op.get('delivered_qty')} ({op.get('accepted_qty')} accepted, "
                f"{op.get('rework_qty', 0)} rework, {op.get('rejected_qty', 0)} rejected, "
                f"{op.get('unaccounted_qty', 0)} unaccounted)"
            )
        elif kind == "payment_received":
            action_bits.append(
                f"Payment received ({op.get('payment_kind', 'partial')}): {format_inr_paise(int(op['amount_paise']))}"
            )
        elif kind == "payment_refunded":
            action_bits.append(f"Payment refunded: {format_inr_paise(int(op['amount_paise']))}")
        elif kind == "expense_recorded":
            action_bits.append(f"Worker expense: {format_inr_paise(int(op['amount_paise']))}")
        elif kind == "work_time_recorded":
            action_bits.append(f"Work time: {op.get('duration_minutes')} min")
        elif kind == "discrepancy_noted":
            amt = op.get("amount_paise")
            amt_txt = format_inr_paise(int(amt)) if amt is not None else ""
            action_bits.append(f"Note: {amt_txt} {op.get('note') or ''}".strip())

    outstanding_paise = _summary_get(projected_summary, "outstanding_paise")
    advance_paise = _summary_get(projected_summary, "advance_or_credit_paise")
    expected_gross_paise = _summary_get(projected_summary, "expected_gross_paise")
    accepted_gross_paise = _summary_get(projected_summary, "accepted_gross_paise")
    net_earned_paise = _summary_get(projected_summary, "net_earned_paise")
    net_cash_paise = _summary_get(projected_summary, "net_cash_paise")

    person_label = str(contractor_alias) if contractor_alias else "Not set"
    batch_label = (
        f"{work_type or 'piecework'}"
        + (f" ({person_label})" if contractor_alias else "")
        + (f" [{order_id[:10]}]" if order_id else " [New batch]")
    )
    rate_display = (
        f"{format_inr_paise(int(rate_paise))}/{unit or 'piece'}"
        if isinstance(rate_paise, int)
        else "Rate pending"
    )

    if first_op.get("kind") == "order_created" and isinstance(expected_gross_paise, int):
        balance_display = (
            f"Conditional batch value {format_inr_paise(expected_gross_paise)} "
            f"(Outstanding {format_inr_paise(int(outstanding_paise or 0))})"
        )
    elif isinstance(advance_paise, int) and advance_paise > 0:
        balance_display = f"Advance / credit {format_inr_paise(advance_paise)}"
    elif isinstance(outstanding_paise, int):
        balance_display = f"Outstanding {format_inr_paise(outstanding_paise)}"
    elif isinstance(expected_gross_paise, int):
        balance_display = f"Conditional batch value {format_inr_paise(expected_gross_paise)}"
    else:
        balance_display = "Balance pending"

    action_summary = "; ".join(action_bits)
    if locale.lower().startswith("hi"):
        read_back_text = (
            f"व्यक्ति: {person_label}। बैच: {batch_label}। विवरण: {action_summary}। "
            f"दर: {rate_display}। नया हिसाब: {balance_display}।"
        )
    elif locale.lower().startswith("ta"):
        read_back_text = (
            f"நபர்: {person_label}. தொகுதி: {batch_label}. விவரம்: {action_summary}. "
            f"விலை: {rate_display}. புதிய மீதி: {balance_display}."
        )
    elif locale.lower().startswith("kn"):
        read_back_text = (
            f"ವ್ಯಕ್ತಿ: {person_label}. ಬ್ಯಾಚ್: {batch_label}. ವಿವರ: {action_summary}. "
            f"ದರ: {rate_display}. ಹೊಸ ಬಾಕಿ: {balance_display}."
        )
    else:
        read_back_text = (
            f"Person: {person_label}. Batch: {batch_label}. Entry: {action_summary}. "
            f"Rate: {rate_display}. Resulting balance: {balance_display}."
        )

    return {
        "order_id": order_id,
        "contractor_alias": contractor_alias,
        "work_type": work_type,
        "unit": unit,
        "rate_paise": rate_paise,
        "rate_display": rate_display,
        "batch_label": batch_label,
        "action_summary": action_summary,
        "conditional_order_value_paise": expected_gross_paise,
        "accepted_gross_paise": accepted_gross_paise,
        "resulting_outstanding_paise": outstanding_paise,
        "resulting_advance_or_credit_paise": advance_paise,
        "resulting_net_earned_paise": net_earned_paise,
        "resulting_net_cash_paise": net_cash_paise,
        "resulting_balance_display": balance_display,
        "read_back_text": read_back_text,
        "read_back_speech_text": read_back_text,
        "draft_signature": draft_signature,
    }


def _resolve_contractor_alias(
    original_text: str,
    canonical_text: str,
    extract_contractor_fn: Any,
    active_orders: Sequence[Mapping[str, Any]],
) -> str | None:
    """Resolve contractor alias from grammar cues or existing active batch names."""
    direct = extract_contractor_fn(original_text) or extract_contractor_fn(canonical_text)
    if direct:
        return str(direct)
    combined = f"{original_text} {canonical_text}".lower()
    for order in active_orders:
        alias = order.get("contractor_alias_snap") or order.get("contractor_alias")
        if alias and re.search(rf"\b{re.escape(str(alias).strip().lower())}\b", combined):
            return str(alias)
    return None


def detect_ambiguous_initial_intent(
    *,
    canonical_text: str,
    original_text: str,
    locale: str,
    extract_unit_fn: Any,
    extract_contractor_fn: Any,
    extract_work_type_fn: Any,
    active_orders: Sequence[Mapping[str, Any]] = (),
) -> VoiceParseResponse | None:
    """Detect required ambiguous utterances before heuristics pick a meaning prematurely."""
    lowered = canonical_text.lower()

    # 1. Mixed conflicting units inside a single utterance (e.g. "10 pairs and 5 pieces")
    found_units = {normalize_unit(m.group(0)) for m in re.finditer(rf"\b{_UNIT_WORDS_PATTERN}\b", lowered)}
    if len(found_units) > 1 and not _PER_UNIT_EXPLICIT_RE.search(canonical_text):
        sorted_units = sorted(found_units)
        options = [
            ClarificationOptionDTO(id=u, label=u.title(), reply_text=u) for u in sorted_units
        ]
        return VoiceParseResponse(
            intent="clarify",
            locale=locale,
            workflow_stage="needs_clarification",
            missing_fields=["unit"],
            uncertain_fields=["unit"],
            clarification_prompt=localized_copy(
                locale,
                en=f"You mentioned multiple units ({', '.join(sorted_units)}). Which single unit should be recorded?",
                hi=f"आपने अलग-अलग इकाइयाँ ({', '.join(sorted_units)}) बोलीं। कृपया एक सही इकाई चुनें।",
                ta=f"நீங்கள் வெவ்வேறு அலகுகளை ({', '.join(sorted_units)}) கூறினீர்கள். சரியான அலகைத் தேர்ந்தெடுக்கவும்.",
            ),
            clarification_context={
                "ambiguity_kind": "unclear_unit",
                "original_text": original_text,
                "candidate_units": sorted_units,
            },
            clarification_options=options,
            suggested_quick_replies=[opt.label for opt in options],
            requires_confirmation=True,
        )

    # 2. Unclear / unknown non-standard unit (e.g. "50 boxes", "10 kg", "20 units")
    ambig_unit_m = _AMBIGUOUS_UNIT_RE.search(canonical_text)
    if ambig_unit_m and not found_units:
        raw_u = ambig_unit_m.group(1)
        options = [
            ClarificationOptionDTO(id=u, label=u.title(), reply_text=u)
            for u in ("pair", "piece", "dozen", "bundle")
        ]
        return VoiceParseResponse(
            intent="clarify",
            locale=locale,
            workflow_stage="needs_clarification",
            missing_fields=["unit"],
            uncertain_fields=["unit"],
            clarification_prompt=localized_copy(
                locale,
                en=f"Unit '{raw_u}' is unclear. Is this measured in pair, piece, dozen, or bundle?",
                hi=f"इकाई '{raw_u}' स्पष्ट नहीं है। क्या यह जोड़ी, पीस, दर्जन, या बंडल में है?",
                ta=f"அலகு '{raw_u}' தெளிவாக இல்லை. இது ஜோடி, பீஸ், டஜன் அல்லது கட்டு எதில் உள்ளது?",
            ),
            clarification_context={
                "ambiguity_kind": "unclear_unit",
                "original_text": original_text,
                "unknown_unit": raw_u,
            },
            clarification_options=options,
            suggested_quick_replies=[opt.label for opt in options],
            requires_confirmation=True,
        )

    # 3. "I got 30,000 for 10 pairs" -> received payment vs agreed total vs another meaning
    if (
        _GOT_WORDS_RE.search(canonical_text)
        and not _PER_UNIT_EXPLICIT_RE.search(canonical_text)
        and not _EXPLICIT_ORDER_TOTAL_RE.search(canonical_text)
        and not any(
            tok in lowered
            for tok in ("accepted", "rework", "rejected", "unaccounted", "delivered", "spent", "kharch")
        )
    ):
        qty_m = re.search(rf"(\d[\d,]*(?:\.\d+)?)\s*({_UNIT_WORDS_PATTERN})\b", canonical_text, re.I)
        if qty_m is not None:
            # Find the non-unit monetary number (e.g. "30,000" outside the quantity+unit span)
            stripped_qty = f"{canonical_text[:qty_m.start()]} {canonical_text[qty_m.end():]}"
            amt_m = re.search(
                r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:rupaye|rupees|rupee|rs\.?|rubai)?",
                stripped_qty,
                re.IGNORECASE,
            )
            if amt_m is not None:
                try:
                    amount_paise = parse_rupees_to_paise(amt_m.group(1), field_name="amount_rupees")
                except DomainValidationError:
                    amount_paise = None
                qty_raw = qty_m.group(1).replace(",", "")
                if amount_paise is not None and qty_raw.isdigit() and int(qty_raw) >= 1:
                    qty = int(qty_raw)
                    unit = normalize_unit(qty_m.group(2))
                    contractor = _resolve_contractor_alias(
                        original_text, canonical_text, extract_contractor_fn, active_orders
                    )
                    work_type = extract_work_type_fn(canonical_text)
                    amt_fmt = format_inr_paise(amount_paise)
                    options = [
                        ClarificationOptionDTO(
                            id="received_payment",
                            label="Received payment",
                            reply_text="Received payment",
                        ),
                        ClarificationOptionDTO(
                            id="agreed_total",
                            label="Agreed total for batch",
                            reply_text="Agreed total",
                        ),
                        ClarificationOptionDTO(
                            id="other_meaning",
                            label="Other meaning (edit form)",
                            reply_text="Other meaning",
                        ),
                    ]
                    return VoiceParseResponse(
                        intent="clarify",
                        locale=locale,
                        workflow_stage="needs_clarification",
                        uncertain_fields=["intent_meaning", "amount_meaning"],
                        clarification_prompt=localized_copy(
                            locale,
                            en=f"You mentioned {amt_fmt} for {qty} {unit}s — is {amt_fmt} a received payment, the agreed total for a batch, or another meaning?",
                            hi=f"आपने {qty} {unit} के लिए {amt_fmt} बताया — क्या यह मिला हुआ भुगतान है, पूरे बैच का तय कुल है, या कोई और बात है?",
                            ta=f"{qty} {unit}-க்கு {amt_fmt} கூறினீர்கள் — இது பெற்ற பணமா, மொத்த ஒப்பந்தத் தொகையா, அல்லது வேறு பொருளா?",
                        ),
                        clarification_context={
                            "ambiguity_kind": "payment_vs_agreed_total",
                            "amount_paise": amount_paise,
                            "quantity": qty,
                            "unit": unit,
                            "contractor_alias": contractor,
                            "work_type": work_type,
                            "original_text": original_text,
                        },
                        clarification_options=options,
                        suggested_quick_replies=[o.label for o in options],
                        requires_confirmation=True,
                    )

    # 4. "15 returned" -> returned for rework, permanently rejected, or another meaning
    has_cash_refund_verb = any(
        tok in lowered for tok in ("refund", "wapas kiye", "wapas diya", "return kiya", "paise wapas")
    )
    has_clarified_bucket = any(
        tok in lowered for tok in ("rework", "sudhar", "thirutham", "reject", "rejected", "kharab")
    )
    if _RETURNED_WORD_RE.search(canonical_text) and not has_cash_refund_verb and not has_clarified_bucket:
        ret_term_m = _RETURNED_WORD_RE.search(canonical_text)
        raw_ret = ret_term_m.group(0) if ret_term_m else "returned"
        try:
            classify_returned_term(raw_ret)
        except DomainValidationError:
            qty_m = re.search(r"(\d[\d,]*)", canonical_text)
            qty = int(qty_m.group(1).replace(",", "")) if qty_m else None
            unit = extract_unit_fn(canonical_text)
            contractor = _resolve_contractor_alias(
                original_text, canonical_text, extract_contractor_fn, active_orders
            )
            work_type = extract_work_type_fn(canonical_text)
            count_txt = f"{qty} {unit}s" if (qty and unit) else (f"{qty}" if qty else "these pieces")
            options = [
                ClarificationOptionDTO(
                    id="rework",
                    label="Returned for rework",
                    reply_text="Returned for rework",
                ),
                ClarificationOptionDTO(
                    id="rejected",
                    label="Permanently rejected",
                    reply_text="Permanently rejected",
                ),
                ClarificationOptionDTO(
                    id="other_meaning",
                    label="Another meaning (e.g. refund)",
                    reply_text="Other meaning",
                ),
            ]
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                uncertain_fields=["returned_status"],
                clarification_prompt=localized_copy(
                    locale,
                    en=f"Were {count_txt} returned for rework, permanently rejected, or another meaning?",
                    hi=f"क्या {count_txt} सुधार (रीवर्क) के लिए वापस आए हैं, पक्के रिजेक्ट हुए हैं, या कोई और बात है?",
                    ta=f"{count_txt} திருத்தத்திற்குத் திருப்பப்பட்டதா, நிரந்தரமாக நிராகரிக்கப்பட்டதா, அல்லது வேறு காரணமா?",
                ),
                clarification_context={
                    "ambiguity_kind": "returned_meaning",
                    "quantity": qty,
                    "unit": unit,
                    "contractor_alias": contractor,
                    "work_type": work_type,
                    "original_text": original_text,
                },
                clarification_options=options,
                suggested_quick_replies=[o.label for o in options],
                requires_confirmation=True,
            )

    return None


def detect_accepted_only_ambiguity(
    *,
    canonical_text: str,
    original_text: str,
    locale: str,
    accepted_qty: int,
    unit: str | None,
    contractor_alias: str | None,
    work_type: str,
    resolved_order: Mapping[str, Any] | None,
) -> VoiceParseResponse:
    """Clarify `'80 accepted'` as total out of delivery vs additional acceptance."""
    options = [
        ClarificationOptionDTO(
            id="total_accepted",
            label="Total accepted out of delivery",
            reply_text="Total accepted",
        ),
        ClarificationOptionDTO(
            id="additional_accepted",
            label="Additional acceptance",
            reply_text="Additional acceptance",
        ),
        ClarificationOptionDTO(
            id="other_meaning",
            label="Other meaning (edit form)",
            reply_text="Other meaning",
        ),
    ]
    ctx: dict[str, Any] = {
        "ambiguity_kind": "accepted_delta_vs_total",
        "quantity": accepted_qty,
        "unit": unit or (str(resolved_order["unit"]) if resolved_order else None),
        "contractor_alias": contractor_alias
        or (resolved_order.get("contractor_alias_snap") if resolved_order else None),
        "work_type": work_type if work_type != "piecework" else (resolved_order.get("work_type") if resolved_order else "piecework"),
        "original_text": original_text,
    }
    return VoiceParseResponse(
        intent="clarify",
        locale=locale,
        workflow_stage="needs_clarification",
        resolved_order_id=str(resolved_order["id"]) if resolved_order else None,
        expected_order_version=int(resolved_order["version"]) if resolved_order else None,
        uncertain_fields=["accepted_mode", "delivered_qty"],
        clarification_prompt=localized_copy(
            locale,
            en=f"Does {accepted_qty} accepted mean a total accepted count out of a delivery, or {accepted_qty} additional accepted?",
            hi=f"क्या {accepted_qty} स्वीकार होने का मतलब डिलीवरी में से कुल स्वीकार संख्या है, या {accepted_qty} और अतिरिक्त स्वीकार हुए हैं?",
            ta=f"{accepted_qty} ஏற்றுக்கொண்டது என்பது டெலிவரியில் மொத்த ஏற்ற எண்ணிக்கையா, அல்லது கூடுதலாக {accepted_qty} ஏற்றுக்கொள்ளப்பட்டதா?",
        ),
        clarification_context=ctx,
        clarification_options=options,
        suggested_quick_replies=[o.label for o in options],
        requires_confirmation=True,
    )


def resolve_clarification_reply(
    *,
    conn: Any,
    workspace_id: str,
    clarification_ctx: Mapping[str, Any],
    reply_text: str,
    locale: str,
    active_orders: Sequence[Mapping[str, Any]],
    active_order_id: str | None,
    today_ist: date,
    preview_fn: Any,
    build_order_summary_fn: Any,
    build_candidates_fn: Any,
    clock_wrapper: Any,
    fetch_order_events_fn: Any,
) -> VoiceParseResponse | None:
    """Resolve one turn of clarification while keeping prior confirmed batch/person context."""
    kind = str(clarification_ctx.get("ambiguity_kind") or "")
    low = reply_text.strip().lower()

    if any(tok in low for tok in ("other meaning", "another", "something else", "edit form")):
        return VoiceParseResponse(
            intent="unsupported",
            locale=locale,
            workflow_stage="validation_failed",
            resolved_order_id=active_order_id,
            clarification_prompt=localized_copy(
                locale,
                en="No guess was made. Please use the structured touch/text form to choose the exact entry type.",
                hi="कोई अनुमान नहीं लगाया गया। सही प्रकार चुनने के लिए कृपया टच/टेक्स्ट फ़ॉर्म खोलें।",
                ta="எந்த யூகமும் செய்யப்படவில்லை. சரியான பதிவைத் தேர்ந்தெடுக்க படிவத்தைப் பயன்படுத்தவும்.",
            ),
            requires_confirmation=False,
        )

    if kind == "batch_selection" and isinstance(clarification_ctx.get("pending_operation"), Mapping):
        pending_op_dict = dict(clarification_ctx["pending_operation"])
        if "split" in low or "allocat" in low:
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                operations=[pending_op_dict],
                candidate_orders=build_candidates_fn(active_orders),
                missing_fields=["order_id"],
                clarification_prompt=localized_copy(
                    locale,
                    en="Please choose one batch to credit this payment to, or open the payment form to split by batch.",
                    hi="कृपया चुनें कि यह भुगतान किस बैच में जोड़ना है, या फ़ॉर्म खोलें।",
                    ta="இந்தப் பணத்தை எந்தத் தொகுதியில் சேர்க்க வேண்டும் எனத் தேர்ந்தெடுக்கவும்.",
                ),
                clarification_context=dict(clarification_ctx),
                requires_confirmation=True,
            )

        matched_orders = [
            o
            for o in active_orders
            if (
                (o.get("contractor_alias_snap") and str(o["contractor_alias_snap"]).lower() in low)
                or (o.get("work_type") and str(o["work_type"]).lower() in low)
                or str(o.get("id") or "").lower() in low
            )
        ]
        if len(matched_orders) == 1:
            target = dict(matched_orders[0])
            op_obj = PaymentReceivedOp.model_validate(pending_op_dict)
            eff = fetch_order_events_fn(conn, str(target["id"]), effective_only=True)
            proj, warns, unsupported_msg = preview_fn(target, eff, [op_obj], clock_wrapper)
            if unsupported_msg:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="validation_failed",
                    resolved_order_id=str(target["id"]),
                    clarification_prompt=localized_copy(locale, en=unsupported_msg, hi=unsupported_msg),
                    requires_confirmation=True,
                )
            sig = compute_draft_signature([op_obj], str(target["id"]), int(target["version"]))
            facts = build_read_back_facts(
                locale=locale,
                operations=[op_obj],
                target_order=target,
                projected_summary=proj,
                draft_signature=sig,
            )
            return VoiceParseResponse(
                intent="record_payment",
                locale=locale,
                workflow_stage="ready_for_read_back",
                resolved_order_id=str(target["id"]),
                expected_order_version=int(target["version"]),
                operations=[op_obj],
                projected_summary=proj,
                clarification_prompt=LocalizedTextDTO(
                    locale=locale,
                    text=facts["read_back_text"],
                    speech_text=facts["read_back_speech_text"],
                ),
                read_back_facts=facts,
                draft_signature=sig,
                warnings=warns,
                requires_confirmation=True,
            )

    if kind == "unclear_unit":
        matched_unit: str | None = None
        for token in low.split():
            try:
                matched_unit = normalize_unit(token)
                break
            except DomainValidationError:
                continue
        if matched_unit and clarification_ctx.get("original_text"):
            return None  # Signal caller to re-run parse with clarified unit appended
        options = [
            ClarificationOptionDTO(id=u, label=u.title(), reply_text=u)
            for u in ("pair", "piece", "dozen", "bundle")
        ]
        return VoiceParseResponse(
            intent="clarify",
            locale=locale,
            workflow_stage="needs_clarification",
            missing_fields=["unit"],
            uncertain_fields=["unit"],
            clarification_prompt=localized_copy(
                locale,
                en="Please choose one unit: pair, piece, dozen, or bundle.",
                hi="कृपया एक इकाई चुनें: pair, piece, dozen, या bundle।",
                ta="ஒரு அலகைத் தேர்ந்தெடுக்கவும்: pair, piece, dozen, அல்லது bundle.",
            ),
            clarification_context=dict(clarification_ctx),
            clarification_options=options,
            suggested_quick_replies=[o.label for o in options],
            requires_confirmation=True,
        )

    if kind == "payment_vs_agreed_total":
        amount_paise = int(clarification_ctx["amount_paise"])
        qty = int(clarification_ctx["quantity"])
        unit = str(clarification_ctx["unit"])
        contractor_alias = clarification_ctx.get("contractor_alias")
        work_type = str(clarification_ctx.get("work_type") or "piecework")

        if any(tok in low for tok in ("payment", "received", "mila", "mile", "bhugtan", "பணம்")):
            op = PaymentReceivedOp(amount_paise=amount_paise, payment_kind="partial")
            matching = list(active_orders)
            if contractor_alias:
                by_ctr = [
                    o
                    for o in matching
                    if str(o.get("contractor_alias_snap") or "").lower()
                    == str(contractor_alias).lower()
                ]
                if by_ctr:
                    matching = by_ctr
            if len(matching) == 1:
                order_dict = dict(matching[0])
                eff = fetch_order_events_fn(conn, str(order_dict["id"]), effective_only=True)
                proj, warns, unsupported_msg = preview_fn(order_dict, eff, [op], clock_wrapper)
                if unsupported_msg:
                    return VoiceParseResponse(
                        intent="clarify",
                        locale=locale,
                        workflow_stage="validation_failed",
                        resolved_order_id=str(order_dict["id"]),
                        clarification_prompt=localized_copy(locale, en=unsupported_msg, hi=unsupported_msg),
                        requires_confirmation=True,
                    )
                sig = compute_draft_signature([op], str(order_dict["id"]), int(order_dict["version"]))
                facts = build_read_back_facts(
                    locale=locale,
                    operations=[op],
                    target_order=order_dict,
                    projected_summary=proj,
                    draft_signature=sig,
                )
                return VoiceParseResponse(
                    intent="record_payment",
                    locale=locale,
                    workflow_stage="ready_for_read_back",
                    resolved_order_id=str(order_dict["id"]),
                    expected_order_version=int(order_dict["version"]),
                    operations=[op],
                    projected_summary=proj,
                    clarification_prompt=LocalizedTextDTO(
                        locale=locale,
                        text=facts["read_back_text"],
                        speech_text=facts["read_back_speech_text"],
                    ),
                    read_back_facts=facts,
                    draft_signature=sig,
                    warnings=warns,
                    requires_confirmation=True,
                )
            if len(matching) > 1:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="needs_clarification",
                    candidate_orders=build_candidates_fn(matching),
                    operations=[op],
                    missing_fields=["order_id"],
                    clarification_prompt=localized_copy(
                        locale,
                        en=f"Got {format_inr_paise(amount_paise)} payment — which batch should this payment be allocated to?",
                        hi=f"{format_inr_paise(amount_paise)} भुगतान किस बैच के लिए है?",
                        ta=f"{format_inr_paise(amount_paise)} பணம் எந்தத் தொகுதிக்கானது?",
                    ),
                    clarification_context={
                        "ambiguity_kind": "batch_selection",
                        "pending_operation": op.model_dump(mode="json"),
                    },
                    requires_confirmation=True,
                )
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                missing_fields=["order_id"],
                operations=[op],
                clarification_prompt=localized_copy(
                    locale,
                    en="No active work batch exists to allocate this payment to. Create a batch first.",
                    hi="इस भुगतान को जोड़ने के लिए अभी कोई सक्रिय बैच नहीं है। पहले बैच बनाएँ।",
                    ta="இந்தப் பணத்தை இணைக்க செயலில் உள்ள தொகுதி இல்லை. முதலில் தொகுதி உருவாக்கவும்.",
                ),
                requires_confirmation=True,
            )

        if any(tok in low for tok in ("total", "agreed", "batch", "order", "कुल", "மொத்த")):
            if amount_paise % qty != 0:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="validation_failed",
                    uncertain_fields=["unit_rate_paise"],
                    clarification_prompt=localized_copy(
                        locale,
                        en=f"{format_inr_paise(amount_paise)} cannot divide evenly across {qty} {unit}s. Please specify the exact rate per {unit}.",
                        hi=f"{format_inr_paise(amount_paise)} राशि {qty} {unit} में बराबर पैसों में नहीं बँटती। कृपया प्रति {unit} दर बताएँ।",
                        ta=f"{format_inr_paise(amount_paise)} என்பது {qty} {unit}-க்கு சரியாகப் பிரிக்க முடியாது. ஒரு {unit} விலையைச் சொல்லவும்.",
                    ),
                    requires_confirmation=True,
                )
            unit_rate_paise = amount_paise // qty
            if unit_rate_paise < 1 or unit_rate_paise > MAX_RATE_PAISE:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="validation_failed",
                    uncertain_fields=["unit_rate_paise"],
                    clarification_prompt=localized_copy(
                        locale,
                        en=f"Rate {format_inr_paise(unit_rate_paise)}/{unit} exceeds allowed bounds.",
                        hi=f"दर {format_inr_paise(unit_rate_paise)}/{unit} अनुमत सीमा से बाहर है।",
                    ),
                    requires_confirmation=True,
                )
            op = OrderCreatedOp(
                contractor_alias=contractor_alias,
                work_type=work_type,
                unit=unit,
                quantity=qty,
                unit_rate_paise=unit_rate_paise,
            )
            proj = build_order_summary_fn(qty, unit_rate_paise, unit, None, today_ist)
            sig = compute_draft_signature([op], None, None)
            facts = build_read_back_facts(
                locale=locale,
                operations=[op],
                target_order=None,
                projected_summary=proj,
                draft_signature=sig,
            )
            return VoiceParseResponse(
                intent="create_order",
                locale=locale,
                workflow_stage="ready_for_read_back",
                operations=[op],
                projected_summary=proj,
                clarification_prompt=LocalizedTextDTO(
                    locale=locale,
                    text=facts["read_back_text"],
                    speech_text=facts["read_back_speech_text"],
                ),
                read_back_facts=facts,
                draft_signature=sig,
                requires_confirmation=True,
            )

    if kind == "returned_meaning":
        qty = clarification_ctx.get("quantity")
        unit = clarification_ctx.get("unit")
        if any(tok in low for tok in ("rework", "sudhar", "thirutham", "fix")):
            resolved_bucket = "rework"
        elif any(tok in low for tok in ("reject", "rejected", "kharab", "permanently")):
            resolved_bucket = "rejected"
        else:
            resolved_bucket = None

        if resolved_bucket is None:
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                uncertain_fields=["returned_status"],
                clarification_prompt=localized_copy(
                    locale,
                    en="Please choose whether the returned pieces are for rework, permanently rejected, or another meaning.",
                    hi="कृपया चुनें कि वापस आए पीस सुधार के लिए हैं, रिजेक्ट हुए हैं, या कोई और बात है।",
                    ta="திரும்பியவை திருத்தத்திற்கா, நிராகரிப்பா, அல்லது வேறு காரணமா எனத் தேர்ந்தெடுக்கவும்.",
                ),
                clarification_context=dict(clarification_ctx),
                requires_confirmation=True,
            )

        # Follow-up next step: ask for full delivered batch counts cleanly using one short question
        qty_txt = f"{qty}" if isinstance(qty, int) else "the"
        unit_txt = f" {unit}" if unit else ""
        return VoiceParseResponse(
            intent="clarify",
            locale=locale,
            workflow_stage="needs_clarification",
            resolved_order_id=active_order_id,
            missing_fields=["delivered_qty"],
            clarification_prompt=localized_copy(
                locale,
                en=f"Marked {qty_txt}{unit_txt} as {resolved_bucket}. Out of how many delivered total (and how many accepted)? Example: '100 delivered, 85 accepted, {qty_txt} {resolved_bucket}'.",
                hi=f"{qty_txt}{unit_txt} को {resolved_bucket} माना गया। कुल कितने पीस डिलीवर हुए थे और कितने सही (स्वीकृत) थे?",
                ta=f"{qty_txt}{unit_txt} {resolved_bucket} என குறிக்கப்பட்டது. மொத்தம் எத்தனை டெலிவரி மற்றும் எத்தனை ஏற்றுக்கொள்ளப்பட்டது?",
            ),
            clarification_context={
                "ambiguity_kind": "awaiting_delivery_split",
                resolved_bucket: qty,
                "unit": unit,
                "contractor_alias": clarification_ctx.get("contractor_alias"),
                "work_type": clarification_ctx.get("work_type"),
            },
            requires_confirmation=True,
        )

    if kind == "accepted_delta_vs_total":
        qty = int(clarification_ctx["quantity"])
        if any(tok in low for tok in ("additional", "more", "extra", "aur")):
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                resolved_order_id=active_order_id,
                missing_fields=["delivered_qty"],
                clarification_prompt=localized_copy(
                    locale,
                    en=f"If {qty} is an additional rework acceptance, open the existing delivery's Correct flow or confirm total delivered & accepted counts so work is not double-counted.",
                    hi=f"यदि {qty} सुधार के बाद अतिरिक्त स्वीकृत हैं, तो दोबारा गिनती से बचने के लिए डिलीवरी सुधार (Correct) से कुल संख्या अपडेट करें।",
                    ta=f"{qty} கூடுதலாக ஏற்றுக்கொள்ளப்பட்டால், இரட்டைப் பதிவு தவிர்க்க டெலிவரி திருத்தத்தில் (Correct) மொத்த எண்ணிக்கையைப் புதுப்பிக்கவும்.",
                ),
                clarification_context=dict(clarification_ctx),
                requires_confirmation=True,
            )

        if any(tok in low for tok in ("total", "out of", "delivered", "कुल", "மொத்த")):
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                resolved_order_id=active_order_id,
                missing_fields=["delivered_qty"],
                clarification_prompt=localized_copy(
                    locale,
                    en=f"You have {qty} accepted. How many total pieces were delivered in this batch?",
                    hi=f"{qty} पीस स्वीकृत हैं। इस बैच में कुल कितने पीस डिलीवर हुए थे?",
                    ta=f"{qty} ஏற்றுக்கொள்ளப்பட்டது. இந்தத் தொகுதியில் மொத்தம் எத்தனை டெலிவரி செய்யப்பட்டது?",
                ),
                clarification_context={
                    "ambiguity_kind": "awaiting_delivery_split",
                    "accepted_qty": qty,
                    "unit": clarification_ctx.get("unit"),
                    "contractor_alias": clarification_ctx.get("contractor_alias"),
                    "work_type": clarification_ctx.get("work_type"),
                },
                requires_confirmation=True,
            )

    if kind == "awaiting_delivery_split":
        deliv_m = re.search(
            rf"(\d[\d,]*)\s*(?:{_UNIT_WORDS_PATTERN})?\s*(?:delivered|de\s*di|de\s*diye|bheji|sent)\b|"
            r"(?:delivered|delivery)\s*:?\s*(\d[\d,]*)",
            reply_text,
            re.IGNORECASE,
        )
        acc_m = re.search(
            r"(\d[\d,]*)\s*(?:accept(?:ed)?|pass|sahi|ok)\b|accept(?:ed)?\s*(\d[\d,]*)",
            reply_text,
            re.IGNORECASE,
        )
        num_m = re.search(r"(\d[\d,]*)", reply_text)

        delivered_qty: int | None = None
        if deliv_m:
            delivered_qty = int((deliv_m.group(1) or deliv_m.group(2)).replace(",", ""))
        elif num_m and "accept" not in low and "rework" not in low and "reject" not in low:
            delivered_qty = int(num_m.group(1).replace(",", ""))

        acc_from_ctx = clarification_ctx.get("accepted_qty")
        rew_from_ctx = clarification_ctx.get("rework")
        rej_from_ctx = clarification_ctx.get("rejected")

        acc_qty: int | None = (
            int((acc_m.group(1) or acc_m.group(2)).replace(",", ""))
            if acc_m
            else (int(acc_from_ctx) if isinstance(acc_from_ctx, int) else None)
        )
        rew_qty = int(rew_from_ctx) if isinstance(rew_from_ctx, int) else 0
        rej_qty = int(rej_from_ctx) if isinstance(rej_from_ctx, int) else 0

        if delivered_qty is not None and acc_qty is None and (rew_qty > 0 or rej_qty > 0):
            if delivered_qty < rew_qty + rej_qty:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="validation_failed",
                    resolved_order_id=active_order_id,
                    uncertain_fields=["delivery_quantities"],
                    clarification_prompt=localized_copy(
                        locale,
                        en=f"Delivered ({delivered_qty}) cannot be less than {rew_qty + rej_qty}. Please verify.",
                        hi=f"डिलीवर ({delivered_qty}) {rew_qty + rej_qty} से कम नहीं हो सकता।",
                    ),
                    clarification_context=dict(clarification_ctx),
                    requires_confirmation=True,
                )
            return VoiceParseResponse(
                intent="clarify",
                locale=locale,
                workflow_stage="needs_clarification",
                resolved_order_id=active_order_id,
                missing_fields=["accepted_qty"],
                clarification_prompt=localized_copy(
                    locale,
                    en=f"Out of {delivered_qty} delivered ({rew_qty} rework, {rej_qty} rejected), how many were accepted?",
                    hi=f"{delivered_qty} डिलीवर में से ({rew_qty} सुधार, {rej_qty} रिजेक्ट), कितने पीस स्वीकृत हुए?",
                ),
                clarification_context={
                    **dict(clarification_ctx),
                    "delivered_qty": delivered_qty,
                },
                requires_confirmation=True,
            )

        if delivered_qty is not None and acc_qty is not None:
            rem = delivered_qty - acc_qty - rew_qty - rej_qty
            if rem < 0:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="validation_failed",
                    resolved_order_id=active_order_id,
                    uncertain_fields=["delivery_quantities"],
                    clarification_prompt=localized_copy(
                        locale,
                        en=f"Counts ({acc_qty} accepted + {rew_qty} rework + {rej_qty} rejected) exceed delivered ({delivered_qty}).",
                        hi=f"स्वीकृत + सुधार + रिजेक्ट कुल डिलीवर ({delivered_qty}) से ज़्यादा है।",
                    ),
                    clarification_context=dict(clarification_ctx),
                    requires_confirmation=True,
                )
            if rem > 0 and rew_qty == 0 and rej_qty == 0 and "unaccounted" not in low:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="needs_clarification",
                    resolved_order_id=active_order_id,
                    uncertain_fields=["delivery_quantities"],
                    clarification_prompt=localized_copy(
                        locale,
                        en=f"Delivered {delivered_qty} with {acc_qty} accepted leaves {rem} pieces. Say how many of those {rem} are rework, rejected, or unaccounted (e.g. '{delivered_qty} delivered, {acc_qty} accepted, {rem} rework').",
                        hi=f"{delivered_qty} डिलीवर और {acc_qty} स्वीकृत में {rem} पीस बाकी हैं। कृपया बताएँ इनमें कितने सुधार, रिजेक्ट, या बिना हिसाब हैं।",
                        ta=f"{delivered_qty} டெலிவரி, {acc_qty} ஏற்றது போக மீதி {rem} பீஸில் எத்தனை திருத்தம், நிராகரிப்பு அல்லது கணக்கில் வராதது எனக் கூறவும்.",
                    ),
                    clarification_context={
                        **dict(clarification_ctx),
                        "delivered_qty": delivered_qty,
                    },
                    requires_confirmation=True,
                )
            matching = list(active_orders)
            ctx_ctr = clarification_ctx.get("contractor_alias")
            ctx_wt = clarification_ctx.get("work_type")
            if isinstance(ctx_ctr, str) and ctx_ctr.strip():
                by_ctr = [
                    o
                    for o in matching
                    if str(o.get("contractor_alias_snap") or "").lower() == ctx_ctr.strip().lower()
                ]
                if by_ctr:
                    matching = by_ctr
            if isinstance(ctx_wt, str) and ctx_wt.strip() and ctx_wt != "piecework":
                by_wt = [
                    o for o in matching if str(o.get("work_type") or "").lower() == ctx_wt.strip().lower()
                ]
                if by_wt:
                    matching = by_wt

            target = (
                next((o for o in matching if str(o["id"]) == active_order_id), None)
                if active_order_id and any(str(o["id"]) == active_order_id for o in matching)
                else (matching[0] if len(matching) == 1 else None)
            )
            op = DeliveryClassifiedOp(
                delivered_qty=delivered_qty,
                accepted_qty=acc_qty,
                rework_qty=rew_qty,
                rejected_qty=rej_qty,
                unaccounted_qty=rem,
            )
            if target is None:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="needs_clarification",
                    candidate_orders=build_candidates_fn(matching),
                    operations=[op],
                    missing_fields=["order_id"],
                    clarification_prompt=localized_copy(
                        locale,
                        en="Which batch is this delivery for?",
                        hi="यह डिलीवरी किस बैच के लिए है?",
                        ta="இந்த டெலிவரி எந்தத் தொகுதிக்கானது?",
                    ),
                    requires_confirmation=True,
                )
            eff = fetch_order_events_fn(conn, str(target["id"]), effective_only=True)
            try:
                proj, warns, unsupported_msg = preview_fn(dict(target), eff, [op], clock_wrapper)
            except Exception as exc:
                msg = getattr(exc, "message", str(exc))
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="validation_failed",
                    resolved_order_id=str(target["id"]),
                    clarification_prompt=localized_copy(locale, en=msg, hi=msg),
                    clarification_context=dict(clarification_ctx),
                    requires_confirmation=True,
                )
            if unsupported_msg:
                return VoiceParseResponse(
                    intent="clarify",
                    locale=locale,
                    workflow_stage="validation_failed",
                    resolved_order_id=str(target["id"]),
                    clarification_prompt=localized_copy(locale, en=unsupported_msg, hi=unsupported_msg),
                    requires_confirmation=True,
                )
            sig = compute_draft_signature([op], str(target["id"]), int(target["version"]))
            facts = build_read_back_facts(
                locale=locale,
                operations=[op],
                target_order=target,
                projected_summary=proj,
                draft_signature=sig,
            )
            return VoiceParseResponse(
                intent="record_delivery",
                locale=locale,
                workflow_stage="ready_for_read_back",
                resolved_order_id=str(target["id"]),
                expected_order_version=int(target["version"]),
                operations=[op],
                projected_summary=proj,
                clarification_prompt=LocalizedTextDTO(
                    locale=locale,
                    text=facts["read_back_text"],
                    speech_text=facts["read_back_speech_text"],
                ),
                read_back_facts=facts,
                draft_signature=sig,
                warnings=warns,
                requires_confirmation=True,
            )

    return None
