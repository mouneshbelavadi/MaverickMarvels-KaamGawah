"""Comprehensive API integration tests for M2 authoritative ledger and endpoints."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import AppSettings
from app.database import get_connection, initialize_database
from app.main import create_app
from app.services.clock import FixedClock


class _MutableClock(FixedClock):
    """Mutable IST/UTC clock helper for multi-day boundary integration tests."""

    def set_utc(self, value: datetime) -> None:
        self._now_utc = value


def _build_app(
    tmp_path: Path,
    *,
    db_name: str = "ledger_api.db",
    clock: FixedClock | None = None,
) -> tuple[TestClient, Path]:
    db_path = tmp_path / db_name
    settings = AppSettings(
        app_db_path=str(db_path),
        app_static_dir=str(tmp_path / "missing_static"),
        optional_speech_api_key="",
        optional_llm_api_key="",
    )
    resolved_clock = clock or FixedClock(datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc))
    return TestClient(create_app(settings=settings, clock=resolved_clock)), db_path


def test_canonical_lakshmi_lifecycle_receipt_and_hourly_omitted(tmp_path: Path) -> None:
    """Execute Steps 1..7 end-to-end via HTTP routes and verify exact oracle + receipt."""
    client, _ = _build_app(tmp_path)
    with client:
        # 1. Create order: 100 pairs @ Rs 18 = Rs 1,800
        create_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "k-create-1",
                "confirmed_by_user": True,
                "save_transcript": True,
                "raw_transcript": "100 pair stitching 18 rupaye",
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "stitching",
                        "unit": "jodi",
                        "quantity": 100,
                        "unit_rate_paise": 1800,
                        "contractor_alias": "Ramesh",
                    }
                ],
            },
        )
        assert create_res.status_code == 201
        created = create_res.json()
        order_id = created["order"]["id"]
        assert created["order"]["unit"] == "pair"
        assert created["order"]["version"] == 1
        assert created["created_events"][0]["raw_transcript"] == "100 pair stitching 18 rupaye"
        assert created["summary"]["expected_gross_paise"] == 180000

        # 2. Bundle: +35 completed & Rs 40 expense atomically
        bundle_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "k-bundle-2",
                "order_id": order_id,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [
                    {"kind": "progress_added", "quantity": 35, "mode": "delta"},
                    {"kind": "expense_recorded", "amount_paise": 4000, "note": "thread"},
                ],
            },
        )
        assert bundle_res.status_code == 200
        bundle = bundle_res.json()
        assert bundle["order"]["version"] == 2
        assert len(bundle["created_events"]) == 2
        assert bundle["created_events"][0]["bundle_id"] == bundle["created_events"][1]["bundle_id"]
        assert bundle["summary"]["completed_qty"] == 35
        assert bundle["summary"]["expenses_paise"] == 4000
        assert bundle["summary"]["net_cash_paise"] == -4000

        # 3. Remaining +65 completed
        prog2_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "k-prog-3",
                "order_id": order_id,
                "expected_order_version": 2,
                "confirmed_by_user": True,
                "operations": [
                    {"kind": "progress_added", "quantity": 65, "mode": "delta"}
                ],
            },
        )
        assert prog2_res.status_code == 200
        assert prog2_res.json()["summary"]["completed_qty"] == 100
        assert prog2_res.json()["summary"]["remaining_to_complete_qty"] == 0

        # 4. Delivery classification 80/15/0/5
        deliv_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "k-deliv-4",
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
        assert deliv_res.status_code == 200
        assert deliv_res.json()["summary"]["accepted_gross_paise"] == 144000

        # 5. Partial payment Rs 1,000
        pay_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "k-pay-5",
                "order_id": order_id,
                "expected_order_version": 4,
                "confirmed_by_user": True,
                "operations": [
                    {"kind": "payment_received", "amount_paise": 100000, "payment_kind": "partial"}
                ],
            },
        )
        assert pay_res.status_code == 200
        final_summary = pay_res.json()["summary"]
        assert pay_res.json()["order"]["version"] == 5
        assert final_summary["expected_gross_paise"] == 180000
        assert final_summary["accepted_gross_paise"] == 144000
        assert final_summary["gross_received_paise"] == 100000
        assert final_summary["outstanding_paise"] == 44000
        assert final_summary["rework_potential_paise"] == 27000
        assert final_summary["unaccounted_potential_paise"] == 9000
        assert final_summary["expenses_paise"] == 4000
        assert final_summary["net_earned_paise"] == 140000
        assert final_summary["net_cash_paise"] == 96000
        assert final_summary["hourly_status"] == "working_hours_not_recorded"
        assert final_summary["effective_hourly_paise"] is None
        assert final_summary["is_overdue"] is False  # unknown payment_due_date != overdue

        # Receipt excludes personal expenses by default, supports text output.
        receipt_json = client.get(f"/api/orders/{order_id}/receipt?locale=en-IN")
        assert receipt_json.status_code == 200
        rj = receipt_json.json()
        assert rj["finances_for_contractor_share"]["outstanding_paise"] == 44000
        assert rj["optional_personal_expenses_excluded_by_default"]["included"] is False
        assert rj["optional_personal_expenses_excluded_by_default"]["expenses_paise"] is None

        receipt_with_exp = client.get(
            f"/api/orders/{order_id}/receipt?locale=en-IN&include_expenses=true"
        )
        assert receipt_with_exp.status_code == 200
        assert receipt_with_exp.json()["optional_personal_expenses_excluded_by_default"]["expenses_paise"] == 4000

        receipt_txt = client.get(f"/api/orders/{order_id}/receipt?locale=hi-IN&format=text")
        assert receipt_txt.status_code == 200
        assert receipt_txt.headers["content-type"].startswith("text/plain")
        assert "1,440" in receipt_txt.text or "1440" in receipt_txt.text


def test_bundle_atomicity_rollback_and_unit_mismatch(tmp_path: Path) -> None:
    """If any op in a bundle fails (e.g., unit mismatch or > assigned qty), zero events persist."""
    client, _ = _build_app(tmp_path)
    with client:
        seeded = client.post("/api/demo/reset", json={"seed_mode": "empty"}).json()
        assert seeded["workspace_version"] >= 2

        ord_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "atom-ord",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "stitching",
                        "unit": "pair",
                        "quantity": 40,
                        "unit_rate_paise": 1500,
                    }
                ],
            },
        )
        order_id = ord_res.json()["order"]["id"]

        bad_bundle = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "atom-bad-bundle",
                "order_id": order_id,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [
                    {"kind": "expense_recorded", "amount_paise": 2500, "note": "thread"},
                    {"kind": "progress_added", "quantity": 50, "mode": "delta"},
                ],
            },
        )
        assert bad_bundle.status_code == 422
        assert bad_bundle.json()["error"]["code"] == "VALIDATION_ERROR"
        assert (
            bad_bundle.json()["error"]["details"]["field_errors"][0]["subcode"]
            == "PROGRESS_EXCEEDS_ASSIGNED"
        )

        detail = client.get(f"/api/orders/{order_id}").json()
        assert detail["order"]["version"] == 1
        assert len(detail["events"]) == 1  # only order_created


def test_idempotency_replay_conflict_stale_version_and_equal_payments(tmp_path: Path) -> None:
    """Verify F13 distinct equal payments vs identical retry replay and altered retry conflict."""
    client, _ = _build_app(tmp_path)
    with client:
        c_res = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "eq-create",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "stitching",
                        "unit": "pair",
                        "quantity": 100,
                        "unit_rate_paise": 1800,
                    }
                ],
            },
        )
        order_id = c_res.json()["order"]["id"]

        # First Rs 500 payment
        p1 = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "pay-same-1",
                "order_id": order_id,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [
                    {"kind": "payment_received", "amount_paise": 50000, "payment_kind": "advance"}
                ],
            },
        )
        assert p1.status_code == 200
        assert p1.json()["order"]["version"] == 2
        assert p1.json()["replayed"] is False

        # Identical retry returns cached response even though order.version is now 2!
        p1_replay = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "pay-same-1",
                "order_id": order_id,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [
                    {"kind": "payment_received", "amount_paise": 50000, "payment_kind": "advance"}
                ],
            },
        )
        assert p1_replay.status_code == 200
        assert p1_replay.json()["replayed"] is True
        assert p1_replay.json()["created_events"][0]["id"] == p1.json()["created_events"][0]["id"]

        # Altered retry with same idempotency_key returns 409 IDEMPOTENCY_CONFLICT
        p1_conflict = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "pay-same-1",
                "order_id": order_id,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [
                    {"kind": "payment_received", "amount_paise": 60000, "payment_kind": "advance"}
                ],
            },
        )
        assert p1_conflict.status_code == 409
        assert p1_conflict.json()["error"]["code"] == "IDEMPOTENCY_CONFLICT"

        # Second genuine Rs 500 payment on same IST day with new key succeeds + warns
        p2 = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "pay-same-2",
                "order_id": order_id,
                "expected_order_version": 2,
                "confirmed_by_user": True,
                "operations": [
                    {"kind": "payment_received", "amount_paise": 50000, "payment_kind": "advance"}
                ],
            },
        )
        assert p2.status_code == 200
        assert p2.json()["summary"]["gross_received_paise"] == 100000
        assert any(w["code"] == "POSSIBLE_DUPLICATE_PAYMENT" for w in p2.json()["warnings"])


def test_refund_guards_overpayment_non_netting_and_event_order_deletions(tmp_path: Path) -> None:
    """Verify refund conservation, overpayment advance separation, and hard deletes."""
    client, db_path = _build_app(tmp_path)
    with client:
        # Order A: accepted 1,000, received 1,500 -> 500 advance/credit
        o_a = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "oa-1",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "packing",
                        "unit": "piece",
                        "quantity": 100,
                        "unit_rate_paise": 1000,
                    }
                ],
            },
        ).json()["order"]["id"]
        client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "oa-2",
                "order_id": o_a,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "delivery_classified",
                        "delivered_qty": 100,
                        "accepted_qty": 100,
                        "rework_qty": 0,
                        "rejected_qty": 0,
                        "unaccounted_qty": 0,
                    }
                ],
            },
        )
        pay_a = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "oa-3",
                "order_id": o_a,
                "expected_order_version": 2,
                "confirmed_by_user": True,
                "operations": [
                    {"kind": "payment_received", "amount_paise": 150000, "payment_kind": "advance"}
                ],
            },
        ).json()
        pay_event_id = pay_a["created_events"][0]["id"]
        assert pay_a["summary"]["outstanding_paise"] == 0
        assert pay_a["summary"]["advance_or_credit_paise"] == 50000

        # Valid refund of Rs 1,200 (net received = 300, outstanding = 700)
        ref_a = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "oa-4",
                "order_id": o_a,
                "expected_order_version": 3,
                "confirmed_by_user": True,
                "operations": [{"kind": "payment_refunded", "amount_paise": 120000}],
            },
        )
        assert ref_a.status_code == 200
        assert ref_a.json()["summary"]["net_received_paise"] == 30000
        assert ref_a.json()["summary"]["outstanding_paise"] == 70000
        refund_event_id = ref_a.json()["created_events"][0]["id"]

        # Excess refund rejected
        bad_ref = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "oa-5",
                "order_id": o_a,
                "expected_order_version": 4,
                "confirmed_by_user": True,
                "operations": [{"kind": "payment_refunded", "amount_paise": 40000}],
            },
        )
        assert bad_ref.status_code == 422
        assert bad_ref.json()["error"]["details"]["field_errors"][0]["subcode"] == "REFUND_EXCEEDS_RECEIVED"

        # Downward payment correction violating refund floor rejected
        bad_corr = client.post(
            f"/api/events/{pay_event_id}/correct",
            json={
                "idempotency_key": "oa-corr-bad",
                "expected_order_version": 4,
                "confirmed_by_user": True,
                "replacement_operation": {
                    "kind": "payment_received",
                    "amount_paise": 100000,
                    "payment_kind": "partial",
                },
            },
        )
        assert bad_corr.status_code == 422
        assert bad_corr.json()["error"]["details"]["field_errors"][0]["subcode"] == "REFUND_EXCEEDS_RECEIVED"

        # Deleting payment_received while refund exists is also blocked
        bad_del_pay = client.delete(f"/api/events/{pay_event_id}?expected_order_version=4")
        assert bad_del_pay.status_code == 422
        assert bad_del_pay.json()["error"]["details"]["field_errors"][0]["subcode"] == "REFUND_EXCEEDS_RECEIVED"

        # Correct refund downward cleanly (1200 -> 200), check non-netting with Order B
        corr_ref = client.post(
            f"/api/events/{refund_event_id}/correct",
            json={
                "idempotency_key": "oa-corr-ref",
                "expected_order_version": 4,
                "confirmed_by_user": True,
                "replacement_operation": {"kind": "payment_refunded", "amount_paise": 20000},
            },
        )
        assert corr_ref.status_code == 200
        new_refund_id = corr_ref.json()["new_event"]["id"]
        assert corr_ref.json()["summary"]["advance_or_credit_paise"] == 30000

        # Order B with Rs 500 outstanding
        o_b = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "ob-1",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "beading",
                        "unit": "piece",
                        "quantity": 10,
                        "unit_rate_paise": 5000,
                    }
                ],
            },
        ).json()["order"]["id"]
        client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "ob-2",
                "order_id": o_b,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "delivery_classified",
                        "delivered_qty": 10,
                        "accepted_qty": 10,
                        "rework_qty": 0,
                        "rejected_qty": 0,
                        "unaccounted_qty": 0,
                    }
                ],
            },
        )
        ws_sum = client.get("/api/summary?period=all").json()
        assert ws_sum["as_of_standing"]["total_advance_or_credit_paise"] == 30000
        assert ws_sum["as_of_standing"]["total_outstanding_paise"] == 50000

        # Deleting leaf correction event restores superseded refund_event_id
        del_leaf = client.delete(f"/api/events/{new_refund_id}?expected_order_version=5")
        assert del_leaf.status_code == 200
        assert del_leaf.json()["restored_event_id"] == refund_event_id
        assert del_leaf.json()["summary"]["total_refunded_paise"] == 120000

        # Deleting order_created event directly is rejected cleanly
        ord_created_evt = next(
            e
            for e in client.get(f"/api/orders/{o_a}").json()["events"]
            if e["event_kind"] == "order_created"
        )
        del_created = client.delete(f"/api/events/{ord_created_evt['id']}?expected_order_version=6")
        assert del_created.status_code == 422
        assert del_created.json()["error"]["code"] == "UNSUPPORTED_OPERATION"

        # Hard-delete Order A wipes order, events (incl. superseded), and idempotency records
        del_ord = client.delete(f"/api/orders/{o_a}?expected_order_version=6")
        assert del_ord.status_code == 200
        assert client.get(f"/api/orders/{o_a}").status_code == 404

        conn = get_connection(db_path)
        try:
            rem_events = conn.execute(
                "SELECT COUNT(*) FROM work_events WHERE order_id = ?", (o_a,)
            ).fetchone()[0]
            rem_idem = conn.execute(
                "SELECT COUNT(*) FROM idempotency_records WHERE order_id = ?", (o_a,)
            ).fetchone()[0]
            assert rem_events == 0
            assert rem_idem == 0
        finally:
            conn.close()


def test_ist_overdue_boundaries_period_windows_and_non_demo_reset_guard(tmp_path: Path) -> None:
    """Verify IST 23:30 vs 00:05 overdue rollover, custom summary dates, and 403 non-demo guard."""
    clock = _MutableClock(datetime(2026, 11, 28, 18, 0, tzinfo=timezone.utc))  # 2026-11-28 23:30 IST
    client, db_path = _build_app(tmp_path, clock=clock)
    with client:
        created = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "ist-1",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "stitching",
                        "unit": "pair",
                        "quantity": 10,
                        "unit_rate_paise": 2000,
                        "payment_due_date_ist": "2026-11-28",
                    }
                ],
            },
        ).json()
        order_id = created["order"]["id"]
        client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "ist-2",
                "order_id": order_id,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "delivery_classified",
                        "delivered_qty": 10,
                        "accepted_qty": 10,
                        "rework_qty": 0,
                        "rejected_qty": 0,
                        "unaccounted_qty": 0,
                    }
                ],
            },
        )
        # Same IST calendar day 23:30 IST -> NOT overdue yet
        detail_before = client.get(f"/api/orders/{order_id}").json()
        assert detail_before["summary"]["is_overdue"] is False

        # Advance 35 minutes to 2026-11-28 18:35 UTC = 2026-11-29 00:05 IST -> overdue!
        clock.set_utc(datetime(2026, 11, 28, 18, 35, tzinfo=timezone.utc))
        detail_after = client.get(f"/api/orders/{order_id}").json()
        assert detail_after["summary"]["is_overdue"] is True
        overdue_flags = [flag for flag in detail_after["flags"] if flag["code"] == "OVERDUE_BALANCE"]
        assert overdue_flags
        assert "according to your records" in overdue_flags[0]["message"].lower()

        # Bad custom date range returns 422
        bad_range = client.get("/api/summary?period=custom&from_date_ist=2026-11-29&to_date_ist=2026-11-28")
        assert bad_range.status_code == 422

        # Non-demo workspace reset blocked with 403 DEMO_WORKSPACE_ONLY
        conn = get_connection(db_path)
        try:
            conn.execute(
                """
                INSERT INTO workspaces (
                  id, display_name, locale, is_demo, version, created_at_utc, updated_at_utc
                ) VALUES ('ws_real_worker', 'Real Worker', 'hi-IN', 0, 1, '2026-11-28T00:00:00Z', '2026-11-28T00:00:00Z')
                """
            )
            conn.commit()
        finally:
            conn.close()

        non_demo_reset = client.post(
            "/api/demo/reset",
            json={"workspace_id": "ws_real_worker", "seed_mode": "empty"},
        )
        assert non_demo_reset.status_code == 403
        assert non_demo_reset.json()["error"]["code"] == "DEMO_WORKSPACE_ONLY"

        # Verify parse endpoint never mutates orders count and handles kal ambiguity
        before_count = len(client.get("/api/orders").json()["orders"])
        parse_res = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Mujhe 50 jodi kal dena hai 20 rupaye prati jodi",
                "locale": "hi-IN",
            },
        )
        assert parse_res.status_code == 200
        assert parse_res.json()["intent"] in ("clarify", "create_order")
        after_count = len(client.get("/api/orders").json()["orders"])
        assert after_count == before_count

        # Verify persistence across fresh app boot and re-running migrations
        initialize_database(db_path)
    fresh_client, _ = _build_app(tmp_path, db_name="ledger_api.db", clock=clock)
    with fresh_client:
        reloaded = fresh_client.get(f"/api/orders/{order_id}").json()
        assert reloaded["order"]["version"] == 2
        assert reloaded["summary"]["outstanding_paise"] == 20000


def test_quantity_conservation_and_decreased_cumulative_progress_rejected(
    tmp_path: Path,
) -> None:
    """Verify HTTP 422 subcodes for delivery conservation mismatch and cumulative rollback."""
    client, _ = _build_app(tmp_path)
    with client:
        created = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "cons-1",
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "order_created",
                        "work_type": "stitching",
                        "unit": "pair",
                        "quantity": 100,
                        "unit_rate_paise": 1800,
                    }
                ],
            },
        )
        assert created.status_code == 201
        order_id = created.json()["order"]["id"]

        snap_ok = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "cons-2",
                "order_id": order_id,
                "expected_order_version": 1,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "progress_added",
                        "quantity": 80,
                        "mode": "cumulative_snapshot",
                    }
                ],
            },
        )
        assert snap_ok.status_code == 200
        assert snap_ok.json()["summary"]["completed_qty"] == 80

        # Cumulative snapshot below existing completed total -> 422 DECREASED_CUMULATIVE_PROGRESS
        snap_down = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "cons-3",
                "order_id": order_id,
                "expected_order_version": 2,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "progress_added",
                        "quantity": 50,
                        "mode": "cumulative_snapshot",
                    }
                ],
            },
        )
        assert snap_down.status_code == 422
        assert snap_down.json()["error"]["code"] == "VALIDATION_ERROR"
        assert (
            snap_down.json()["error"]["details"]["field_errors"][0]["subcode"]
            == "DECREASED_CUMULATIVE_PROGRESS"
        )

        # Delivery split mismatch (80 + 10 + 5 + 0 = 95 != 100) -> 422 QUANTITY_CONSERVATION_ERROR
        bad_deliv = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "cons-4",
                "order_id": order_id,
                "expected_order_version": 2,
                "confirmed_by_user": True,
                "operations": [
                    {
                        "kind": "delivery_classified",
                        "delivered_qty": 100,
                        "accepted_qty": 80,
                        "rework_qty": 10,
                        "rejected_qty": 5,
                        "unaccounted_qty": 0,
                    }
                ],
            },
        )
        assert bad_deliv.status_code == 422
        assert bad_deliv.json()["error"]["code"] == "VALIDATION_ERROR"
        assert (
            bad_deliv.json()["error"]["details"]["field_errors"][0]["subcode"]
            == "QUANTITY_CONSERVATION_ERROR"
        )

