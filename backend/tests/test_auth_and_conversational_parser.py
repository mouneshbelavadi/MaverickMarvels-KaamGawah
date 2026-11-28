"""Tests for local worker auth/profiles, demo reset wipe, voice navigation, and preference prompts."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import AppSettings
from app.main import create_app
from app.services.clock import FixedClock


def _make_client(tmp_path: Path) -> TestClient:
    db_path = tmp_path / "auth_chat.db"
    settings = AppSettings(
        app_db_path=str(db_path),
        app_static_dir=str(tmp_path / "missing_static"),
        optional_speech_api_key="",
        optional_llm_api_key="",
    )
    clock = FixedClock(datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc))
    return TestClient(create_app(settings=settings, clock=clock))


def test_worker_register_login_preferences_logout_and_reset_clear(tmp_path: Path) -> None:
    """Verify local registration, optional PIN login, saved preferences, and empty reset."""
    with _make_client(tmp_path) as client:
        # 1. Cold start starts unauthenticated
        s0 = client.get("/api/auth/session")
        assert s0.status_code == 200
        assert s0.json()["authenticated"] is False
        assert s0.json()["active_profile"] is None

        # 2. Register worker with default stitching rate and contractor
        reg = client.post(
            "/api/auth/register",
            json={
                "name": "Lakshmi",
                "phone": "9876543210",
                "pin": "1234",
                "preferred_locale": "ta-IN",
                "default_work_type": "stitching",
                "default_unit": "pair",
                "default_rate_paise": 1800,
                "default_contractor": "Ramesh",
            },
        )
        assert reg.status_code == 200
        rd = reg.json()
        assert rd["authenticated"] is True
        prof = rd["active_profile"]
        assert prof["name"] == "Lakshmi"
        assert prof["has_pin"] is True
        assert prof["preferred_locale"] == "ta-IN"
        assert prof["default_rate_paise"] == 1800
        assert "pin" not in prof and "pin_hash" not in prof
        prof_id = prof["id"]

        # 3. Logout clears active session while preserving saved profile
        out = client.post("/api/auth/logout")
        assert out.status_code == 200
        assert out.json()["authenticated"] is False
        assert len(out.json()["saved_profiles"]) == 1

        # 4. Login rejects missing or wrong PIN, then succeeds with valid PIN
        no_pin = client.post("/api/auth/login", json={"profile_id": prof_id})
        assert no_pin.status_code == 401
        bad_pin = client.post("/api/auth/login", json={"phone": "9876543210", "pin": "9999"})
        assert bad_pin.status_code == 401
        good_login = client.post("/api/auth/login", json={"phone": "9876543210", "pin": "1234"})
        assert good_login.status_code == 200
        assert good_login.json()["authenticated"] is True

        # 5. Update saved preferences cleanly
        upd = client.patch(
            "/api/auth/preferences",
            json={"preferred_locale": "te-IN", "default_rate_paise": 2000},
        )
        assert upd.status_code == 200
        assert upd.json()["active_profile"]["preferred_locale"] == "te-IN"
        assert upd.json()["active_profile"]["default_rate_paise"] == 2000

        # 6. Empty workspace reset wipes test profiles too
        rst = client.post("/api/demo/reset", json={"seed_mode": "empty"})
        assert rst.status_code == 200
        s_after = client.get("/api/auth/session")
        assert s_after.status_code == 200
        assert s_after.json()["authenticated"] is False
        assert s_after.json()["saved_profiles"] == []


def test_conversational_preference_autofill_and_voice_navigation(tmp_path: Path) -> None:
    """Verify saved preferences pre-fill partial requests with 'You mentioned X; may I confirm Y?' and voice nav."""
    with _make_client(tmp_path) as client:
        client.post(
            "/api/auth/register",
            json={
                "name": "Lakshmi",
                "preferred_locale": "en-IN",
                "default_work_type": "stitching",
                "default_unit": "pair",
                "default_rate_paise": 1800,
                "default_contractor": "Ramesh",
            },
        )

        # Partial order without rate or contractor -> auto-fills saved preference and asks confirmation!
        pref_parse = client.post(
            "/api/voice/parse",
            json={
                "transcript": "New order 100 pairs",
                "locale": "en-IN",
            },
        )
        assert pref_parse.status_code == 200
        pd = pref_parse.json()
        assert pd["intent"] == "create_order"
        assert pd["preference_applied"] is True
        assert pd["requires_confirmation"] is True
        op = pd["operations"][0]
        assert op["quantity"] == 100
        assert op["work_type"] == "stitching"
        assert op["unit_rate_paise"] == 1800
        assert op["contractor_alias"] == "Ramesh"
        assert "saved preference" in pd["clarification_prompt"]["text"].lower()
        assert "Yes, confirm" in pd["suggested_quick_replies"]

        # Voice page navigation & spoken language switch
        for phrase, target in [
            ("Open work page", "work"),
            ("Show my earnings page", "earnings"),
            ("Open settings", "settings"),
            ("Go home", "speak"),
        ]:
            nav = client.post(
                "/api/voice/parse",
                json={"transcript": phrase, "locale": "en-IN"},
            )
            assert nav.status_code == 200
            nd = nav.json()
            assert nd["intent"] == "navigate"
            assert nd["navigation_target"] == target
            assert nd["requires_confirmation"] is False

        sw = client.post(
            "/api/voice/parse",
            json={"transcript": "Switch to Telugu", "locale": "en-IN"},
        )
        assert sw.status_code == 200
        sd = sw.json()
        assert sd["intent"] == "navigate"
        assert sd["target_locale"] == "te-IN"
