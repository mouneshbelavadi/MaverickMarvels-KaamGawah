"""API parity checks tying tests/fixtures JSON contracts to real HTTP endpoints."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import AppSettings
from app.main import create_app
from app.services.clock import FixedClock

_REPO_ROOT = Path(__file__).resolve().parents[2]
_ORACLE_PATH = _REPO_ROOT / "tests" / "fixtures" / "canonical_lakshmi_oracle.json"
_ERRORS_PATH = _REPO_ROOT / "tests" / "fixtures" / "error_responses.json"


def _make_client(tmp_path: Path) -> TestClient:
    settings = AppSettings(
        app_db_path=str(tmp_path / "fixture_parity.db"),
        app_static_dir=str(tmp_path / "missing_static"),
        optional_speech_api_key="",
        optional_llm_api_key="",
    )
    clock = FixedClock(datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc))
    return TestClient(create_app(settings=settings, clock=clock))


def test_canonical_lakshmi_oracle_fixture_parity(tmp_path: Path) -> None:
    """Walk the exact fixture oracle steps against live confirm + seed endpoints."""
    fixture = json.loads(_ORACLE_PATH.read_text(encoding="utf-8"))
    with _make_client(tmp_path) as client:
        step1 = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "fix-step-1",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": fixture["terms"]["work_type"],
                        "unit": fixture["terms"]["unit"],
                        "quantity": fixture["terms"]["assigned_qty"],
                        "unit_rate_paise": fixture["terms"]["agreed_rate_paise"],
                        "contractor_alias": fixture["terms"]["contractor_alias"],
                    }
                ],
            },
        )
        assert step1.status_code == 201
        order_id = step1.json()["order"]["id"]

        step2 = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "fix-step-2",
                "order_id": order_id,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "progress_added",
                        "quantity": 35,
                        "mode": "delta",
                    },
                    {
                        "kind": "expense_recorded",
                        "amount_paise": 4000,
                        "note": "thread",
                    },
                ],
            },
        )
        assert step2.status_code == 200

        step3 = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "fix-step-3",
                "order_id": order_id,
                "expected_order_version": 2,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "progress_added",
                        "quantity": 65,
                        "mode": "delta",
                    }
                ],
            },
        )
        assert step3.status_code == 200

        step4 = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "fix-step-4",
                "order_id": order_id,
                "expected_order_version": 3,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "delivery_classified",
                        "delivered_qty": 100,
                        "accepted_qty": 80,
                        "rework_qty": 15,
                        "rejected_qty": 0,
                        "unaccounted_qty": 5,
                    }
                ],
            },
        )
        assert step4.status_code == 200

        step7 = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "fix-step-7",
                "order_id": order_id,
                "expected_order_version": 4,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "payment_received",
                        "amount_paise": 100000,
                        "payment_kind": "partial",
                    }
                ],
            },
        )
        assert step7.status_code == 200

        responses_by_step = {
            1: step1.json(),
            2: step2.json(),
            3: step3.json(),
            4: step4.json(),
            7: step7.json(),
        }

        for expected_step in fixture["steps"]:
            actual = responses_by_step[expected_step["step"]]
            assert actual["order"]["version"] == expected_step["expected_order_version"]
            for field, expected_val in expected_step["summary"].items():
                assert actual["summary"][field] == expected_val, f"Mismatch on step {expected_step['step']}.{field}"

        # Canonical demo reset must produce identical Step 7 oracle values.
        reset_resp = client.post("/api/demo/reset", json={"seed_mode": "canonical_demo"})
        assert reset_resp.status_code == 200
        seeded_id = reset_resp.json()["seeded_order_id"]
        seeded_detail = client.get(f"/api/orders/{seeded_id}").json()
        step7_expected = fixture["steps"][-1]
        assert seeded_detail["order"]["version"] == step7_expected["expected_order_version"]
        for field, expected_val in step7_expected["summary"].items():
            assert seeded_detail["summary"][field] == expected_val


def test_error_response_fixture_parity(tmp_path: Path) -> None:
    """Verify normalized error envelopes across canonical error contracts."""
    spec = json.loads(_ERRORS_PATH.read_text(encoding="utf-8"))
    with _make_client(tmp_path) as client:
        seeded = client.post("/api/demo/reset", json={"seed_mode": "canonical_demo"}).json()
        order_id = seeded["seeded_order_id"]
        detail = client.get(f"/api/orders/{order_id}").json()
        delivery_event = next(
            ev for ev in detail["events"] if ev["event_kind"] == "delivery_classified"
        )

        # Trigger each normalized error case via real HTTP calls.
        stale = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "err-stale-1",
                "order_id": order_id,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [{"kind": "expense_recorded", "amount_paise": 500}],
            },
        )
        # First valid op for idempotency conflict check:
        valid_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "err-idem-key",
                "order_id": order_id,
                "expected_order_version": 5,
                "confirmed_by_user": True,
                "operations": [{"kind": "expense_recorded", "amount_paise": 500}],
            },
        )
        assert valid_res.status_code == 200
        idem_conflict = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "err-idem-key",
                "order_id": order_id,
                "expected_order_version": 5,
                "confirmed_by_user": True,
                "operations": [{"kind": "expense_recorded", "amount_paise": 600}],
            },
        )
        second_delivery = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "err-second-delivery",
                "order_id": order_id,
                "expected_order_version": 6,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "delivery_classified",
                        "delivered_qty": 15,
                        "accepted_qty": 15,
                        "rework_qty": 0,
                        "rejected_qty": 0,
                        "unaccounted_qty": 0,
                    }
                ],
            },
        )
        corr_ok = client.post(
            f"/api/events/{delivery_event['id']}/correct",
            json={
                "idempotency_key": "err-corr-1",
                "expected_order_version": 6,
                "confirmed_by_user": True,
                "replacement_operation": {
                    "kind": "delivery_classified",
                    "delivered_qty": 100,
                    "accepted_qty": 90,
                    "rework_qty": 5,
                    "rejected_qty": 0,
                    "unaccounted_qty": 5,
                },
            },
        )
        assert corr_ok.status_code == 200
        already_superseded = client.post(
            f"/api/events/{delivery_event['id']}/correct",
            json={
                "idempotency_key": "err-corr-2",
                "expected_order_version": 7,
                "confirmed_by_user": True,
                "replacement_operation": {
                    "kind": "delivery_classified",
                    "delivered_qty": 100,
                    "accepted_qty": 95,
                    "rework_qty": 0,
                    "rejected_qty": 0,
                    "unaccounted_qty": 5,
                },
            },
        )
        keyless_stt = client.post(
            "/api/voice/transcribe",
            files={"audio": ("clip.webm", b"dummy", "audio/webm")},
            data={"locale": "hi-IN"},
        )

        # Insert non-demo workspace via direct sqlite check? Handled in test_ledger_api;
        # verify the HTTP error contracts present here.
        observed = {
            "stale_version": stale,
            "idempotency_conflict": idem_conflict,
            "already_superseded": already_superseded,
            "unsupported_second_delivery": second_delivery,
            "keyless_transcribe": keyless_stt,
        }
        for case in spec["error_cases"]:
            if case["name"] not in observed:
                continue
            resp = observed[case["name"]]
            assert resp.status_code == case["http_status"]
            err = resp.json()["error"]
            assert set(spec["envelope_keys"]).issubset(err.keys())
            assert err["code"] == case["code"]
            assert err["retryable"] is case["retryable"]
            if "expected_message" in case:
                assert err["message"] == case["expected_message"]
            for detail_key in case["required_detail_keys"]:
                assert detail_key in err["details"]
