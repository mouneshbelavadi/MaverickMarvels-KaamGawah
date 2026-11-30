"""Phase 3 ledger integration, persistence, idempotency, rollback, and correction tests.

Covers:
1. Canonical ₹440 outstanding scenario end-to-end via multi-part voice parse
   ("80 accepted, 15 returned for rework, 5 unaccounted, got 1000") + atomic save.
2. All-or-nothing atomic rollback when one op in a multi-part bundle violates invariants.
3. Retry idempotency replay (`replayed=True`) without falsely deduplicating two
   different legitimate equal-amount payments with distinct idempotency keys.
4. Stale-draft (`409 STALE_VERSION`) detection & non-mutating recalculation (`recalculate_draft`).
5. Traceable correction history (`superseded_by_event_id` / `supersedes_event_id`),
   `worker_reported` retention, workspace separation, and SQLite restart persistence.
"""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import AppSettings
from app.main import create_app
from app.services.clock import FixedClock


def _app_client(db_path: Path) -> TestClient:
    settings = AppSettings(
        app_db_path=str(db_path),
        app_static_dir=str(db_path.parent / "missing_static"),
        optional_speech_api_key="",
        optional_llm_api_key="",
    )
    clock = FixedClock(datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc))
    return TestClient(create_app(settings=settings, clock=clock))


def test_canonical_440_multipart_atomic_save_and_restart_persistence(tmp_path: Path) -> None:
    """Verify multi-part '80 accepted, 15 returned for rework, 5 unaccounted, got 1000' persists across restart."""
    db_path = tmp_path / "phase3_persist.db"

    with _app_client(db_path) as client:
        # 1. Create 100 pairs @ ₹18 stitching batch for Ramesh
        create_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "p3-create",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "contractor_alias": "Ramesh",
                        "work_type": "stitching",
                        "unit": "pair",
                        "quantity": 100,
                        "unit_rate_paise": 1800,
                    }
                ],
            },
        )
        assert create_res.status_code == 201
        order = create_res.json()["order"]
        order_id = order["id"]
        assert create_res.json()["summary"]["expected_gross_paise"] == 180000

        # 2. Parse multi-part canonical report into an atomic bundle
        parsed_res = client.post(
            "/api/voice/parse",
            json={
                "transcript": "80 accepted, 15 returned for rework, 5 unaccounted, got 1000",
                "locale": "en-IN",
                "active_order_id": order_id,
            },
        )
        assert parsed_res.status_code == 200
        parsed = parsed_res.json()
        assert parsed["intent"] == "bundle"
        assert parsed["workflow_stage"] == "ready_for_read_back"
        assert len(parsed["operations"]) == 2
        deliv_op, pay_op = parsed["operations"]
        assert deliv_op["kind"] == "delivery_classified"
        assert deliv_op["delivered_qty"] == 100
        assert deliv_op["accepted_qty"] == 80
        assert deliv_op["rework_qty"] == 15
        assert deliv_op["rejected_qty"] == 0
        assert deliv_op["unaccounted_qty"] == 5
        assert pay_op["kind"] == "payment_received"
        assert pay_op["amount_paise"] == 100000
        assert parsed["projected_summary"]["accepted_gross_paise"] == 144000
        assert parsed["projected_summary"]["outstanding_paise"] == 44000
        assert "440" in parsed["read_back_facts"]["resulting_balance_display"]

        # 3. Confirm bundle atomically under optimistic concurrency (version 1 -> 2)
        confirm_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "p3-bundle-1",
                "order_id": order_id,
                "expected_order_version": order["version"],
                "operations": parsed["operations"],
                "confirmed_by_user": True,
            },
        )
        assert confirm_res.status_code == 200
        cd = confirm_res.json()
        assert len(cd["created_events"]) == 2
        assert cd["created_events"][0]["bundle_id"] is not None
        assert cd["created_events"][0]["bundle_id"] == cd["created_events"][1]["bundle_id"]
        assert all(ev["source"] == "worker_reported" for ev in cd["created_events"])
        assert cd["order"]["version"] == 2
        assert cd["summary"]["accepted_gross_paise"] == 144000
        assert cd["summary"]["net_received_paise"] == 100000
        assert cd["summary"]["outstanding_paise"] == 44000
        assert cd["summary"]["rework_potential_paise"] == 27000
        assert cd["summary"]["unaccounted_potential_paise"] == 9000

        # 4. Add ₹40 worker expense -> outstanding remains ₹440; net earned ₹1,400; net cash ₹960
        exp_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "p3-exp-40",
                "order_id": order_id,
                "expected_order_version": 2,
                "operations": [{"kind": "expense_recorded", "amount_paise": 4000, "note": "thread"}],
                "confirmed_by_user": True,
            },
        )
        assert exp_res.status_code == 200
        esum = exp_res.json()["summary"]
        assert esum["outstanding_paise"] == 44000
        assert esum["net_earned_paise"] == 140000
        assert esum["net_cash_paise"] == 96000

    # 5. Simulate full server restart against same SQLite DB file & verify data + isolation
    with _app_client(db_path) as restarted:
        detail = restarted.get(f"/api/orders/{order_id}")
        assert detail.status_code == 200
        dd = detail.json()
        assert dd["order"]["version"] == 3
        assert dd["summary"]["outstanding_paise"] == 44000
        assert dd["summary"]["net_earned_paise"] == 140000
        assert dd["summary"]["net_cash_paise"] == 96000
        assert len(dd["events"]) == 4  # created + delivery + payment + expense

        # Secondary isolated workspace has zero visibility into primary worker's batch
        iso = restarted.get("/api/orders?workspace_id=ws_other_worker")
        assert iso.status_code == 404


def test_atomic_rollback_idempotency_equal_legitimate_payments_stale_and_correction(
    tmp_path: Path,
) -> None:
    """Verify multi-op rollback, idempotent replay vs equal payments, stale recalculation, and audit trail."""
    db_path = tmp_path / "phase3_guards.db"

    with _app_client(db_path) as client:
        order = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "g-create",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "contractor_alias": "Meena",
                        "work_type": "hemming",
                        "unit": "piece",
                        "quantity": 100,
                        "unit_rate_paise": 1800,
                    }
                ],
            },
        ).json()["order"]
        oid = order["id"]

        # 1. Atomic rollback: valid progress + invalid excess refund rolls back ENTIRE bundle
        bad_bundle = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "g-bad-bundle",
                "order_id": oid,
                "expected_order_version": 1,
                "operations": [
                    {"kind": "progress_added", "mode": "delta", "quantity": 25},
                    {"kind": "payment_refunded", "amount_paise": 50000},
                ],
                "confirmed_by_user": True,
            },
        )
        assert bad_bundle.status_code == 422
        assert bad_bundle.json()["error"]["details"]["field_errors"][0]["subcode"] == "REFUND_EXCEEDS_RECEIVED"
        still_v1 = client.get(f"/api/orders/{oid}").json()
        assert still_v1["order"]["version"] == 1
        assert still_v1["summary"]["completed_qty"] == 0

        # 2. Retry idempotency replay vs TWO legitimate ₹1,000 payments
        pay_payload = {
            "idempotency_key": "pay-retry-key-1",
            "order_id": oid,
            "expected_order_version": 1,
            "operations": [{"kind": "payment_received", "amount_paise": 100000, "payment_kind": "partial"}],
            "confirmed_by_user": True,
        }
        p1 = client.post("/api/events/confirm", json=pay_payload)
        assert p1.status_code == 200
        assert p1.json()["replayed"] is False
        p1_retry = client.post("/api/events/confirm", json=pay_payload)
        assert p1_retry.status_code == 200
        assert p1_retry.json()["replayed"] is True

        # Same key with altered amount conflicts (409 IDEMPOTENCY_CONFLICT)
        p_conflict = client.post(
            "/api/events/confirm",
            json={
                **pay_payload,
                "operations": [{"kind": "payment_received", "amount_paise": 50000, "payment_kind": "partial"}],
            },
        )
        assert p_conflict.status_code == 409
        assert p_conflict.json()["error"]["code"] == "IDEMPOTENCY_CONFLICT"

        # Different legitimate ₹1,000 payment with fresh key is NOT dropped!
        p2 = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "pay-second-legit-key-2",
                "order_id": oid,
                "expected_order_version": 2,
                "operations": [{"kind": "payment_received", "amount_paise": 100000, "payment_kind": "partial"}],
                "confirmed_by_user": True,
            },
        )
        assert p2.status_code == 200
        assert p2.json()["summary"]["net_received_paise"] == 200000
        assert any(w["code"] == "POSSIBLE_DUPLICATE_PAYMENT" for w in p2.json()["warnings"])
        second_pay_event_id = p2.json()["created_events"][0]["id"]

        # 3. Stale draft detection & fresh recalculation
        draft_ops = [{"kind": "expense_recorded", "amount_paise": 5000, "note": "needles"}]
        # Read draft while version was 2 -> server is already at version 3!
        stale_confirm = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "stale-exp-1",
                "order_id": oid,
                "expected_order_version": 2,
                "operations": draft_ops,
                "confirmed_by_user": True,
            },
        )
        assert stale_confirm.status_code == 409
        assert stale_confirm.json()["error"]["code"] == "STALE_VERSION"

        recalc = client.post(
            "/api/voice/parse",
            json={
                "transcript": "recalculate",
                "locale": "en-IN",
                "active_order_id": oid,
                "current_draft": {"operations": draft_ops},
                "conversation_context": {"recalculate_draft": True, "order_disambiguated": True},
            },
        )
        assert recalc.status_code == 200
        rd = recalc.json()
        assert rd["workflow_stage"] == "ready_for_read_back"
        assert rd["expected_order_version"] == 3
        assert rd["projected_summary"]["net_cash_paise"] == 195000

        # 4. Traceable correction history preserves original confirmed row without silent rewrite
        corr = client.post(
            f"/api/events/{second_pay_event_id}/correct",
            json={
                "idempotency_key": "corr-pay-2",
                "expected_order_version": 3,
                "replacement_operation": {
                    "kind": "payment_received",
                    "amount_paise": 120000,
                    "payment_kind": "partial",
                },
                "reason_note": "Corrected second installment amount",
                "confirmed_by_user": True,
            },
        )
        assert corr.status_code == 200
        cd = corr.json()
        assert cd["superseded_event_id"] == second_pay_event_id
        assert cd["summary"]["net_received_paise"] == 220000

        all_events = client.get(f"/api/orders/{oid}").json()["events"]
        old_ev = next(ev for ev in all_events if ev["id"] == second_pay_event_id)
        new_ev = next(ev for ev in all_events if ev["id"] == cd["new_event"]["id"])
        assert old_ev["status"] == "superseded"
        assert old_ev["amount_paise"] == 100000  # Original confirmed amount preserved untouched!
        assert old_ev["superseded_by_event_id"] == new_ev["id"]
        assert new_ev["status"] == "effective"
        assert new_ev["supersedes_event_id"] == second_pay_event_id
        assert new_ev["source"] == "worker_reported"
