"""Exhaustive automated parser and capability tests for KaamGawah Phase 4."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import AppSettings
from app.main import create_app
from app.services.clock import FixedClock
from app.services.parser import _extract_work_type, _normalize_utterance


def _make_client(tmp_path: Path) -> TestClient:
    db_path = tmp_path / "voice_parser.db"
    settings = AppSettings(
        app_db_path=str(db_path),
        app_static_dir=str(tmp_path / "missing_static"),
        optional_speech_api_key="",
        optional_llm_api_key="",
    )
    # 2026-11-28T12:00:00Z == 2026-11-28 17:30 IST (Saturday)
    clock = FixedClock(datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc))
    return TestClient(create_app(settings=settings, clock=clock))


def test_capabilities_and_keyless_transcribe_gate(tmp_path: Path) -> None:
    """Capabilities lists all 3 active parser locales; transcribe fails truthfully when keyless."""
    with _make_client(tmp_path) as client:
        caps = client.get("/api/capabilities")
        assert caps.status_code == 200
        data = caps.json()
        assert data["keyless_mode"] is True
        assert data["speech_provider"] == "browser"
        assert data["upload_stt_configured"] is False
        assert data["llm_parser_configured"] is False
        assert data["parser_locales"] == ["en-IN", "hi-IN", "ta-IN", "te-IN", "kn-IN", "ml-IN"]

        stt = client.post(
            "/api/voice/transcribe",
            files={"audio": ("sample.webm", b"RIFF0000", "audio/webm")},
            data={"locale": "hi-IN"},
        )
        assert stt.status_code == 503
        err = stt.json()["error"]
        assert err["code"] == "PROVIDER_UNAVAILABLE"
        assert err["message"] == "Voice provider key not set"


def test_spoken_numbers_and_native_digits_normalization() -> None:
    """Verify Devanagari, Tamil digits, and Hinglish/English/Tamil number words normalize accurately."""
    assert "100" in _normalize_utterance("१०० जोड़ी")
    assert "18" in _normalize_utterance("१८ रुपये")
    assert "100" in _normalize_utterance("௧௦௦ ஜோடி")
    assert "35" in _normalize_utterance("aaj paintis jodi complete ki")
    assert "1000" in _normalize_utterance("ek hazaar rupaye mile")
    assert "100" in _normalize_utterance("nooru jodi")
    # Context guard: Hindi "ek jodi" must not break rate-per-unit or English "one" idioms unexpectedly
    assert "18" in _normalize_utterance("eighteen rupees per pair")


def test_multilingual_order_creation_rate_vs_total_and_kal_ambiguity(tmp_path: Path) -> None:
    """Verify rate vs total distinction, code-mixing locale preservation, and kal IST ambiguity."""
    with _make_client(tmp_path) as client:
        # 1. Hindi/Hinglish with English loanwords preserves hi-IN locale & resolves Friday -> 2026-12-04
        res_hi = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Mujhe 100 jodi pieces stitching mili hai 18 rupaye prati jodi Friday ko dena hai",
                "locale": "hi-IN",
            },
        )
        assert res_hi.status_code == 200
        d_hi = res_hi.json()
        assert d_hi["intent"] == "create_order"
        assert d_hi["locale"] == "hi-IN"
        op = d_hi["operations"][0]
        assert op["kind"] == "order_created"
        assert op["quantity"] == 100
        assert op["unit"] == "pair"
        assert op["unit_rate_paise"] == 1800
        assert op["delivery_due_date_ist"] == "2026-12-04"
        assert d_hi["projected_summary"]["expected_gross_paise"] == 180000

        # 2. Tamil order creation
        res_ta = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Enakku 100 jodi stitching order kidaichathu 18 rubai oru jodi",
                "locale": "ta-IN",
            },
        )
        assert res_ta.status_code == 200
        d_ta = res_ta.json()
        assert d_ta["intent"] == "create_order"
        assert d_ta["locale"] == "ta-IN"
        assert d_ta["operations"][0]["quantity"] == 100
        assert d_ta["operations"][0]["unit_rate_paise"] == 1800

        # 3. English total-divisible vs indivisible clarification
        res_tot = client.post(
            "/api/voice/parse",
            json={
                "transcript": "New order 100 pairs stitching for total 1800 rupees",
                "locale": "en-IN",
            },
        )
        assert res_tot.status_code == 200
        assert res_tot.json()["intent"] == "create_order"
        assert res_tot.json()["operations"][0]["unit_rate_paise"] == 1800

        res_bad_tot = client.post(
            "/api/voice/parse",
            json={
                "transcript": "New order 3 pairs stitching for total 100 rupees",
                "locale": "en-IN",
            },
        )
        assert res_bad_tot.status_code == 200
        assert res_bad_tot.json()["intent"] == "clarify"

        # 4. "kal" ambiguity lists yesterday (2026-11-27) and tomorrow (2026-11-29) in IST
        res_kal = client.post(
            "/api/voice/parse",
            json={
                "transcript": "100 jodi 18 rupaye prati jodi kal dena hai",
                "locale": "hi-IN",
            },
        )
        assert res_kal.status_code == 200
        dk = res_kal.json()
        assert dk["intent"] == "clarify"
        assert "delivery_due_date_ist" in dk["uncertain_fields"]
        prompt_text = dk["clarification_prompt"]["text"]
        assert "2026-11-27" in prompt_text and "2026-11-29" in prompt_text


def test_self_correction_f14_multi_order_and_confirmation_safety(tmp_path: Path) -> None:
    """Verify F11 slot replacement, F14 multi-order disambiguation, and strict confirm rules."""
    with _make_client(tmp_path) as client:
        # F11: draft self-correction replaces 100 -> 120 (never 220)
        corr = client.post(
            "/api/voice/parse",
            json={
                "transcript": "100 nahi, 120 jodi",
                "locale": "hi-IN",
                "current_draft": {
                    "operations": [
                        {
                            "kind": "order_created",
                            "work_type": "stitching",
                            "unit": "pair",
                            "quantity": 100,
                            "unit_rate_paise": 1800,
                        }
                    ]
                },
            },
        )
        assert corr.status_code == 200
        assert corr.json()["intent"] == "correct_draft"
        assert corr.json()["operations"][0]["quantity"] == 120

        # Confirmation safety: explicit yes vs uncertain assent
        for explicit in ("haan save karo", "confirm", "aamam confirm", "yes save"):
            ok = client.post(
                "/api/voice/parse",
                json={"transcript": explicit, "locale": "hi-IN"},
            )
            assert ok.status_code == 200
            assert ok.json()["intent"] == "confirm"

        for uncertain in ("theek hai", "hmm", "ok", "shayed", "accha"):
            unc = client.post(
                "/api/voice/parse",
                json={"transcript": uncertain, "locale": "hi-IN"},
            )
            assert unc.status_code == 200
            assert unc.json()["intent"] != "confirm", f"Uncertain assent {uncertain!r} must not confirm!"

        # Cancel command
        cnl = client.post(
            "/api/voice/parse",
            json={"transcript": "cancel", "locale": "en-IN"},
        )
        assert cnl.json()["intent"] == "cancel"

        # F14: Create two active orders (Ramesh stitching, Beena beading)
        o1 = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "f14-1",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "stitching",
                        "unit": "pair",
                        "quantity": 100,
                        "unit_rate_paise": 1800,
                        "contractor_alias": "Ramesh",
                    }
                ],
            },
        ).json()["order"]["id"]
        o2 = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "f14-2",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "beading",
                        "unit": "piece",
                        "quantity": 50,
                        "unit_rate_paise": 2000,
                        "contractor_alias": "Beena",
                    }
                ],
            },
        ).json()["order"]["id"]

        # Ambiguous bundle utterance returns clarify + both candidate orders + preserves ops
        amb = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Aaj 35 complete ki aur 40 rupaye dhage par kharch hue",
                "locale": "hi-IN",
            },
        )
        assert amb.status_code == 200
        d_amb = amb.json()
        assert d_amb["intent"] == "clarify"
        assert len(d_amb["candidate_orders"]) == 2
        assert len(d_amb["operations"]) == 2
        assert d_amb["operations"][0]["kind"] == "progress_added"
        assert d_amb["operations"][1]["kind"] == "expense_recorded"

        # Naming contractor resolves directly to Ramesh
        named = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Ramesh ke kaam mein aaj 35 jodi complete ki aur 40 rupaye dhage par kharch hue",
                "locale": "hi-IN",
            },
        )
        assert named.status_code == 200
        d_named = named.json()
        assert d_named["intent"] == "bundle"
        assert d_named["resolved_order_id"] == o1

        # Unit mismatch blocked cleanly as unsupported (order o2 uses piece, spoken dozen)
        um = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Aaj 5 dozen complete ki",
                "locale": "hi-IN",
                "active_order_id": o2,
            },
        )
        assert um.status_code == 200
        assert um.json()["intent"] == "unsupported"


def test_queries_delivery_bundle_and_non_mutation(tmp_path: Path) -> None:
    """Verify canonical bundle, delivery, balance/summary queries in EN/HI/TA never mutate DB."""
    with _make_client(tmp_path) as client:
        seeded = client.post("/api/demo/reset", json={"seed_mode": "canonical_demo"}).json()
        order_id = seeded["seeded_order_id"]

        # Read-only balance & summary queries across EN / HI / TA
        for loc in ("en-IN", "hi-IN", "ta-IN"):
            q_bal = client.post(
                "/api/voice/parse",
                json={
                    "transcript": "Kitna paisa baaki hai" if loc != "ta-IN" else "Evvalavu paaki ullathu",
                    "locale": loc,
                    "active_order_id": order_id,
                },
            )
            assert q_bal.status_code == 200
            qb = q_bal.json()
            assert qb["intent"] == "query_balance"
            assert qb["locale"] == loc
            assert qb["requires_confirmation"] is False
            assert "1,440" in qb["query_answer"]["localized_text"]["text"]
            assert "440" in qb["query_answer"]["localized_text"]["text"]

        q_sum = client.post(
            "/api/voice/parse",
            json={"transcript": "Aaj kitna kamaya summary", "locale": "hi-IN"},
        )
        assert q_sum.status_code == 200
        assert q_sum.json()["intent"] == "query_summary"
        assert q_sum.json()["requires_confirmation"] is False

        # Second independent delivery classified utterance on canonical_demo order -> unsupported
        sec_del = client.post(
            "/api/voice/parse",
            json={
                "transcript": "15 jodi delivered 15 accepted",
                "locale": "en-IN",
                "active_order_id": order_id,
            },
        )
        assert sec_del.status_code == 200
        assert sec_del.json()["intent"] == "unsupported"

        # Unsupported chit-chat / weather -> unsupported
        off = client.post(
            "/api/voice/parse",
            json={"transcript": "What is the weather tomorrow in Chennai?", "locale": "en-IN"},
        )
        assert off.status_code == 200
        assert off.json()["intent"] in ("unsupported", "clarify")

        # Verify order version remained untouched at v5 after all read/parse calls
        detail = client.get(f"/api/orders/{order_id}").json()
        assert detail["order"]["version"] == 5


def test_phase5_unrelated_draft_preservation_hedged_numbers_and_transcribe_errors(
    tmp_path: Path,
) -> None:
    """Verify Phase 5 guards: unrelated utterances preserve draft, hedged numbers clarify."""
    with _make_client(tmp_path) as client:
        open_draft = {
            "operations": [
                {
                    "kind": "order_created",
                    "work_type": "stitching",
                    "unit": "pair",
                    "quantity": 100,
                    "unit_rate_paise": 1800,
                }
            ]
        }

        # Unrelated household chatter while a draft is open preserves ops & asks clarify
        unrel = client.post(
            "/api/voice/parse",
            json={
                "transcript": "What is the weather outside?",
                "locale": "en-IN",
                "current_draft": open_draft,
            },
        )
        assert unrel.status_code == 200
        du = unrel.json()
        assert du["intent"] == "clarify"
        assert du["requires_confirmation"] is True
        assert du["operations"][0]["quantity"] == 100

        # Unparseable noise while draft is open also preserves open draft
        noise = client.post(
            "/api/voice/parse",
            json={
                "transcript": "chalo chai peete hain",
                "locale": "hi-IN",
                "current_draft": open_draft,
            },
        )
        assert noise.status_code == 200
        dn = noise.json()
        assert dn["intent"] == "clarify"
        assert dn["operations"][0]["quantity"] == 100

        # Hedged / uncertain numbers trigger clarify instead of guessing silently
        hedged = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Mujhe lagbhag 100 jodi stitching mili hai 18 rupaye prati jodi",
                "locale": "hi-IN",
            },
        )
        assert hedged.status_code == 200
        dh = hedged.json()
        assert dh["intent"] == "clarify"
        assert "quantity_or_amount" in dh["uncertain_fields"]

        # Unsupported locale on upload transcribe returns clean 422 VALIDATION_ERROR
        bad_loc = client.post(
            "/api/voice/transcribe",
            files={"audio": ("clip.webm", b"data", "audio/webm")},
            data={"locale": "fr-FR"},
        )
        assert bad_loc.status_code == 422
        assert bad_loc.json()["error"]["code"] == "VALIDATION_ERROR"

        # Omitted payment due date remains absent/None rather than defaulted or fabricated
        no_due = client.post(
            "/api/voice/parse",
            json={
                "transcript": "New order 40 pairs stitching at 20 rupees per pair for Meena",
                "locale": "en-IN",
            },
        )
        assert no_due.status_code == 200
        nd = no_due.json()
        assert nd["intent"] == "create_order"
        assert nd["operations"][0].get("payment_due_date_ist") is None


def test_phase4_kannada_regional_field_corrections_and_pending_queries(
    tmp_path: Path,
) -> None:
    """Validate Hindi/Hinglish + Kannada regional parsing, field corrections, queries, and navigation."""
    with _make_client(tmp_path) as client:
        # 1. Kannada script & Kanglish order creation + numbers/rupees/pairs/names
        kn_script = client.post(
            "/api/voice/parse",
            json={
                "transcript": "ನೂರು ಜೋಡಿ ಹೊಲಿಗೆ ಕೆಲಸ ಹದಿನೆಂಟು ರೂಪಾಯಿ ಪ್ರತಿ ಜೋಡಿ ನಾಳೆ",
                "locale": "kn-IN",
            },
        )
        assert kn_script.status_code == 200
        kd = kn_script.json()
        assert kd["intent"] == "create_order"
        assert kd["locale"] == "kn-IN"
        op = kd["operations"][0]
        assert op["quantity"] == 100
        assert op["unit"] == "pair"
        assert op["unit_rate_paise"] == 1800
        assert op["work_type"] == "stitching"
        assert op["delivery_due_date_ist"] == "2026-11-29"
        assert "ವ್ಯಕ್ತಿ:" in kd["read_back_facts"]["read_back_text"]

        # 2. Field corrections on an active draft: name, unit, work_type, rate, Kannada qty
        corr_name = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Ramesh nahi, Suresh",
                "locale": "hi-IN",
                "current_draft": {
                    "operations": [{**op, "contractor_alias": "Ramesh"}]
                },
            },
        )
        assert corr_name.status_code == 200
        cn = corr_name.json()
        assert cn["intent"] == "correct_draft"
        assert cn["workflow_stage"] == "ready_for_read_back"
        assert cn["operations"][0]["contractor_alias"] == "Suresh"

        corr_unit = client.post(
            "/api/voice/parse",
            json={
                "transcript": "pair nahi, piece",
                "locale": "en-IN",
                "current_draft": {"operations": cn["operations"]},
            },
        )
        assert corr_unit.status_code == 200
        cu = corr_unit.json()
        assert cu["operations"][0]["unit"] == "piece"

        corr_rate = client.post(
            "/api/voice/parse",
            json={
                "transcript": "rate 22 karo",
                "locale": "hi-IN",
                "current_draft": {"operations": cu["operations"]},
            },
        )
        assert corr_rate.status_code == 200
        cr = corr_rate.json()
        assert cr["operations"][0]["unit_rate_paise"] == 2200

        corr_kn_qty = client.post(
            "/api/voice/parse",
            json={
                "transcript": "100 alla, 120 jodi",
                "locale": "kn-IN",
                "current_draft": {"operations": cr["operations"]},
            },
        )
        assert corr_kn_qty.status_code == 200
        ckq = corr_kn_qty.json()
        assert ckq["operations"][0]["quantity"] == 120
        assert ckq["draft_signature"] != cn["draft_signature"]

        # 3. Kannada confirm / cancel / uncertain phrases
        for conf_text in ("houdu save maadi", "ಹೌದು ದೃಢೀಕರಿಸಿ"):
            c_res = client.post(
                "/api/voice/parse",
                json={"transcript": conf_text, "locale": "kn-IN"},
            )
            assert c_res.status_code == 200
            assert c_res.json()["intent"] == "confirm"

        for unc_text in ("gothilla", "nodona"):
            u_res = client.post(
                "/api/voice/parse",
                json={"transcript": unc_text, "locale": "kn-IN"},
            )
            assert u_res.status_code == 200
            assert u_res.json()["intent"] != "confirm"

        for can_text in ("beda", "ರದ್ದುಮಾಡಿ"):
            can_res = client.post(
                "/api/voice/parse",
                json={"transcript": can_text, "locale": "kn-IN"},
            )
            assert can_res.status_code == 200
            assert can_res.json()["intent"] == "cancel"

        # 4. Kannada progress + expense bundle and pending work + payment queries
        open_kn_order_id = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "kn-open-batch-1",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "stitching",
                        "unit": "pair",
                        "quantity": 100,
                        "unit_rate_paise": 1800,
                        "contractor_alias": "Kavitha",
                    }
                ],
            },
        ).json()["order"]["id"]

        kn_bundle = client.post(
            "/api/voice/parse",
            json={
                "transcript": "ಇಂದು 35 ಜೋಡಿ ಮುಗಿಸಿದೆ ಮತ್ತು ದಾರಕ್ಕೆ 40 ರೂಪಾಯಿ ಖರ್ಚಾಗಿದೆ",
                "locale": "kn-IN",
                "active_order_id": open_kn_order_id,
            },
        )
        assert kn_bundle.status_code == 200
        kb = kn_bundle.json()
        assert kb["intent"] == "bundle"
        assert kb["operations"][0]["kind"] == "progress_added"
        assert kb["operations"][0]["quantity"] == 35
        assert kb["operations"][1]["kind"] == "expense_recorded"
        assert kb["operations"][1]["amount_paise"] == 4000

        seeded = client.post("/api/demo/reset", json={"seed_mode": "canonical_demo"}).json()
        seeded_order_id = seeded["seeded_order_id"]

        kn_pending = client.post(
            "/api/voice/parse",
            json={
                "transcript": "ಎಷ್ಟು ಕೆಲಸ ಮತ್ತು ಬಾಕಿ ಇದೆ",
                "locale": "kn-IN",
                "active_order_id": seeded_order_id,
            },
        )
        assert kn_pending.status_code == 200
        kp = kn_pending.json()
        assert kp["intent"] == "query_balance"
        assert "100" in kp["query_answer"]["localized_text"]["text"]
        assert "440" in kp["query_answer"]["localized_text"]["text"]

        hi_pending_work = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Kitna kaam baaki hai",
                "locale": "hi-IN",
                "active_order_id": seeded_order_id,
            },
        )
        assert hi_pending_work.status_code == 200
        assert hi_pending_work.json()["intent"] == "query_balance"
        assert "काम बाकी" in hi_pending_work.json()["query_answer"]["localized_text"]["text"]

        # 5. Voice navigation across tabs and language switch
        nav_earn = client.post(
            "/api/voice/parse",
            json={"transcript": "galike torisu", "locale": "kn-IN"},
        )
        assert nav_earn.status_code == 200
        assert nav_earn.json()["intent"] == "navigate"
        assert nav_earn.json()["navigation_target"] == "earnings"

        nav_lang = client.post(
            "/api/voice/parse",
            json={"transcript": "Kannada dalli", "locale": "en-IN"},
        )
        assert nav_lang.status_code == 200
        assert nav_lang.json()["intent"] == "navigate"
        assert nav_lang.json()["target_locale"] == "kn-IN"


def test_broader_informal_craft_recognition_and_boundary_guards() -> None:
    """Verify expanded craft preset detection across EN/HI/TA/KN/TE/ML without false-positive substrings."""
    cases = [
        ("New order 100 pieces kadhai at 20", "embroidery"),
        ("50 pieces zari work at 35", "embroidery"),
        ("40 pieces aari work at 50", "embroidery"),
        ("100 పీస్ మగ్గం పని 50 రూపాయలు", "embroidery"),
        ("200 pieces agarbatti at 5", "agarbatti"),
        ("100 pieces incense stick at 8", "agarbatti"),
        ("100 ಪೀಸ್ ಅಗರಬತ್ತಿ 12 ರೂಪಾಯಿ", "agarbatti"),
        ("100 പീസ് ചന്ദനത്തിരി 15 രൂപ", "agarbatti"),
        ("50 pieces phool mala at 30", "garland"),
        ("80 pieces hoovu garland at 25", "garland"),
        ("60 pieces gajra at 15", "garland"),
        ("100 pieces papad at 10", "papad"),
        ("100 pieces appalam at 10", "papad"),
        ("100 pieces happala at 10", "papad"),
        ("50 pieces pickle achaar at 25", "papad"),
        ("100 pieces choodi at 12", "bangles"),
        ("80 pairs bangles at 18", "bangles"),
        ("60 pieces valayal at 20", "bangles"),
        ("50 pieces bale at 15", "bangles"),
        ("40 pieces bunai basket at 40", "weaving"),
        ("30 pieces tokri at 45", "weaving"),
        ("25 pieces chatai mat at 60", "weaving"),
        ("50 pieces blouse tailoring at 80", "tailoring"),
        ("60 pieces fall pico at 25", "tailoring"),
        ("500 pieces bidi at 2", "bidi"),
        ("500 pieces beedi at 2", "bidi"),
        ("100 pieces packaging at 10", "packing"),
        ("100 pieces packing at 10", "packing"),
        ("100 pieces assembly jodna at 22", "assembly"),
        ("80 pieces fitting wiring at 30", "assembly"),
    ]
    for phrase, expected in cases:
        assert _extract_work_type(phrase) == expected, f"Failed for {phrase!r}"

    # Boundary & contractor-name guards: never trigger craft presets on substrings or contractor names
    assert _extract_work_type("Give them 100 pairs") == "piecework"
    assert _extract_work_type("mat save karo") == "piecework"
    assert _extract_work_type("available balance") == "piecework"
    assert _extract_work_type("shortfall 50 rupees") == "piecework"
    assert _extract_work_type("sari") == "piecework"
    assert _extract_work_type("New order 100 pairs stitching from Mala") == "stitching"
    assert _extract_work_type("Got 1000") == "piecework"
    assert _extract_work_type("New order 100 pairs") == "piecework"


def test_open_custom_work_type_parsing_profile_default_and_resolution(tmp_path: Path) -> None:
    """Verify arbitrary custom work types, 120-char profile default fallback, draft edits, and multi-batch match."""
    with _make_client(tmp_path) as client:
        # 1. Arbitrary custom craft phrases via positional and labeled formats
        r_clay = client.post(
            "/api/voice/parse",
            json={
                "transcript": "New order 100 pieces clay pot at 20",
                "locale": "en-IN",
            },
        )
        assert r_clay.status_code == 200
        d_clay = r_clay.json()
        assert d_clay["intent"] == "create_order"
        assert d_clay["operations"][0]["work_type"] == "clay pot"
        assert d_clay["operations"][0]["quantity"] == 100
        assert d_clay["operations"][0]["unit"] == "piece"
        assert d_clay["operations"][0]["unit_rate_paise"] == 2000

        r_lamp = client.post(
            "/api/voice/parse",
            json={
                "transcript": "work: bamboo lamp 50 pieces @ 40",
                "locale": "en-IN",
            },
        )
        assert r_lamp.status_code == 200
        d_lamp = r_lamp.json()
        assert d_lamp["intent"] == "create_order"
        assert d_lamp["operations"][0]["work_type"] == "bamboo lamp"
        assert d_lamp["operations"][0]["quantity"] == 50
        assert d_lamp["operations"][0]["unit_rate_paise"] == 4000

        r_kaam = client.post(
            "/api/voice/parse",
            json={
                "transcript": "kaam: mitti ke bartan 100 piece 20 rupaye prati piece",
                "locale": "hi-IN",
            },
        )
        assert r_kaam.status_code == 200
        d_kaam = r_kaam.json()
        assert d_kaam["intent"] == "create_order"
        assert d_kaam["operations"][0]["work_type"] == "mitti ke bartan"
        assert d_kaam["operations"][0]["unit_rate_paise"] == 2000

        # Ensure "clay pot ke order" does not treat "pot" as contractor_alias
        r_ke_order = client.post(
            "/api/voice/parse",
            json={
                "transcript": "100 pieces clay pot ke order 20 rupaye prati piece",
                "locale": "hi-IN",
            },
        )
        assert r_ke_order.status_code == 200
        assert r_ke_order.json()["operations"][0]["work_type"] == "clay pot"
        assert r_ke_order.json()["operations"][0]["contractor_alias"] is None

        # Draft correction updates work_type to a custom craft phrase
        r_corr = client.post(
            "/api/voice/parse",
            json={
                "transcript": "change work to terracotta diya",
                "locale": "en-IN",
                "current_draft": {"operations": d_clay["operations"]},
            },
        )
        assert r_corr.status_code == 200
        assert r_corr.json()["intent"] == "correct_draft"
        assert r_corr.json()["operations"][0]["work_type"] == "terracotta diya"

        # 2. Register worker with a >40 char custom default_work_type (max_length=120)
        long_craft = "handwoven terracotta and bamboo craft items"
        assert len(long_craft) > 40
        reg = client.post(
            "/api/auth/register",
            json={
                "name": "Kavitha",
                "preferred_locale": "en-IN",
                "default_work_type": long_craft,
                "default_unit": "piece",
                "default_rate_paise": 2500,
            },
        )
        assert reg.status_code == 200
        assert reg.json()["active_profile"]["default_work_type"] == long_craft

        # Partial utterance without work name falls back safely to saved long default_work_type
        r_fallback = client.post(
            "/api/voice/parse",
            json={"transcript": "New order 40 pieces", "locale": "en-IN"},
        )
        assert r_fallback.status_code == 200
        assert r_fallback.json()["intent"] == "create_order"
        assert r_fallback.json()["operations"][0]["work_type"] == long_craft
        assert r_fallback.json()["preference_applied"] is True

        # Spoken custom work type overrides saved default_work_type
        r_override = client.post(
            "/api/voice/parse",
            json={"transcript": "New order 100 pieces clay pot at 20", "locale": "en-IN"},
        )
        assert r_override.status_code == 200
        assert r_override.json()["operations"][0]["work_type"] == "clay pot"

        # 3. Multi-order disambiguation resolves directly when custom work type is named
        o_clay = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "custom-clay-1",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "clay pot",
                        "unit": "piece",
                        "quantity": 100,
                        "unit_rate_paise": 2000,
                        "contractor_alias": "Meena",
                    }
                ],
            },
        ).json()["order"]["id"]
        client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "custom-agarbatti-2",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "agarbatti",
                        "unit": "piece",
                        "quantity": 200,
                        "unit_rate_paise": 500,
                        "contractor_alias": "Ramesh",
                    }
                ],
            },
        )

        pay_clay = client.post(
            "/api/voice/parse",
            json={"transcript": "Got 1000 for clay pot", "locale": "en-IN"},
        )
        assert pay_clay.status_code == 200
        pc = pay_clay.json()
        assert pc["intent"] == "record_payment"
        assert pc["resolved_order_id"] == o_clay



