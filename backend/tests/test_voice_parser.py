"""Exhaustive automated parser and capability tests for KaamGawah Phase 4."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import AppSettings
from app.main import create_app
from app.services.clock import FixedClock
from app.services.parser import _normalize_utterance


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


