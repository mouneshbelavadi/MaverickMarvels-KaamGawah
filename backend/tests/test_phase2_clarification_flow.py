"""Phase 2 clarification, read-back, and confirmation workflow verification tests.

Covers:
1. 'I got 30,000 for 10 pairs': received payment vs agreed total vs another meaning.
2. '15 returned': returned for rework vs permanently rejected vs another meaning.
3. 'Got 1000' with multiple possible batches: batch selection / payment allocation.
4. '80 accepted': additional acceptance vs total out of delivery.
5. Missing rate, unclear units, and conflicting quantities.
6. Correction after read-back invalidates signature and produces fresh read-back facts.
7. Cancellation, unsupported input, unconfirmed confirm_events save rejection,
   and strict guarantee that clarification/parse calls never mutate saved ledger data.
"""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import AppSettings
from app.main import create_app
from app.services.clock import FixedClock


def _client(tmp_path: Path) -> TestClient:
    settings = AppSettings(
        app_db_path=str(tmp_path / "phase2_clarify.db"),
        app_static_dir=str(tmp_path / "missing_static"),
        optional_speech_api_key="",
        optional_llm_api_key="",
    )
    clock = FixedClock(datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc))
    return TestClient(create_app(settings=settings, clock=clock))


def _create_batch(
    client: TestClient,
    *,
    key: str,
    contractor: str,
    work_type: str = "stitching",
    unit: str = "pair",
    qty: int = 100,
    rate_paise: int = 1800,
) -> dict[str, object]:
    res = client.post(
        "/api/events/confirm",
        json={
            "idempotency_key": key,
            "confirmed_by_user": True,
            "operations": [
                {
                    "kind": "order_created",
                    "contractor_alias": contractor,
                    "work_type": work_type,
                    "unit": unit,
                    "quantity": qty,
                    "unit_rate_paise": rate_paise,
                }
            ],
        },
    )
    assert res.status_code in (200, 201)
    return res.json()["order"]


def test_got_30000_for_10_pairs_payment_vs_agreed_total_and_non_mutation(tmp_path: Path) -> None:
    """'I got 30,000 for 10 pairs' asks payment vs agreed total vs other; clarifies cleanly."""
    with _client(tmp_path) as client:
        order = _create_batch(client, key="b-1", contractor="Ramesh", qty=100, rate_paise=1800)
        ws_before = client.get("/api/orders").json()["workspace_version"]

        r1 = client.post(
            "/api/voice/parse",
            json={"transcript": "I got 30,000 for 10 pairs", "locale": "en-IN"},
        )
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["intent"] == "clarify"
        assert d1["workflow_stage"] == "needs_clarification"
        assert d1["clarification_context"]["ambiguity_kind"] == "payment_vs_agreed_total"
        opt_ids = {o["id"] for o in d1["clarification_options"]}
        assert {"received_payment", "agreed_total", "other_meaning"}.issubset(opt_ids)
        assert "30,000" in d1["clarification_prompt"]["text"]

        # Branch A: Agreed total -> creates deterministic 10-pair batch @ ₹3,000/pair ready for read-back
        r_total = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Agreed total",
                "locale": "en-IN",
                "conversation_context": {"clarification_context": d1["clarification_context"]},
            },
        )
        assert r_total.status_code == 200
        dt = r_total.json()
        assert dt["intent"] == "create_order"
        assert dt["workflow_stage"] == "ready_for_read_back"
        assert dt["operations"][0]["quantity"] == 10
        assert dt["operations"][0]["unit"] == "pair"
        assert dt["operations"][0]["unit_rate_paise"] == 300000
        assert dt["draft_signature"] is not None
        assert "3,000" in dt["read_back_facts"]["rate_display"]
        assert "30,000" in dt["read_back_facts"]["resulting_balance_display"]

        # Branch B: Received payment -> prepares PaymentReceivedOp for the active batch
        r_pay = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Received payment",
                "locale": "en-IN",
                "active_order_id": order["id"],
                "conversation_context": {"clarification_context": d1["clarification_context"]},
            },
        )
        assert r_pay.status_code == 200
        dp = r_pay.json()
        assert dp["intent"] == "record_payment"
        assert dp["workflow_stage"] == "ready_for_read_back"
        assert dp["operations"][0]["amount_paise"] == 3000000
        assert dp["resolved_order_id"] == order["id"]
        assert dp["read_back_facts"]["contractor_alias"] == "Ramesh"

        # Verify zero mutations occurred during all clarification turns
        ws_after = client.get("/api/orders").json()["workspace_version"]
        assert ws_after == ws_before


def test_15_returned_multi_turn_rework_vs_rejected_clarification(tmp_path: Path) -> None:
    """'15 returned' asks rework vs rejected vs other, retains 15 across follow-up."""
    with _client(tmp_path) as client:
        order = _create_batch(client, key="ret-1", contractor="Ramesh", qty=100, rate_paise=1800)

        r1 = client.post(
            "/api/voice/parse",
            json={
                "transcript": "15 returned",
                "locale": "en-IN",
                "active_order_id": order["id"],
            },
        )
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["intent"] == "clarify"
        assert d1["workflow_stage"] == "needs_clarification"
        assert d1["clarification_context"]["ambiguity_kind"] == "returned_meaning"
        opt_ids = {o["id"] for o in d1["clarification_options"]}
        assert {"rework", "rejected", "other_meaning"}.issubset(opt_ids)

        # Turn 2: Clarify "Returned for rework" -> retains 15 and asks single question about delivered/accepted
        r2 = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Returned for rework",
                "locale": "en-IN",
                "active_order_id": order["id"],
                "conversation_context": {"clarification_context": d1["clarification_context"]},
            },
        )
        assert r2.status_code == 200
        d2 = r2.json()
        assert d2["intent"] == "clarify"
        assert d2["workflow_stage"] == "needs_clarification"
        assert d2["clarification_context"]["rework"] == 15

        # Turn 3: Provide "100 delivered, 85 accepted" -> retains 15 rework automatically (0 unaccounted)
        r3 = client.post(
            "/api/voice/parse",
            json={
                "transcript": "100 delivered, 85 accepted",
                "locale": "en-IN",
                "active_order_id": order["id"],
                "conversation_context": {"clarification_context": d2["clarification_context"]},
            },
        )
        assert r3.status_code == 200
        d3 = r3.json()
        assert d3["intent"] == "record_delivery"
        assert d3["workflow_stage"] == "ready_for_read_back"
        op = d3["operations"][0]
        assert op["delivered_qty"] == 100
        assert op["accepted_qty"] == 85
        assert op["rework_qty"] == 15
        assert op["unaccounted_qty"] == 0
        assert d3["read_back_facts"]["contractor_alias"] == "Ramesh"
        assert "1,530" in d3["read_back_facts"]["resulting_balance_display"]

        # DB remained untouched through clarification
        assert client.get(f"/api/orders/{order['id']}").json()["order"]["version"] == 1


def test_got_1000_multiple_batches_asks_which_batch_even_with_passive_active_id(tmp_path: Path) -> None:
    """'Got 1000' with 2 active batches asks which batch or allocation before read-back."""
    with _client(tmp_path) as client:
        o1 = _create_batch(client, key="mb-1", contractor="Ramesh", work_type="stitching")
        o2 = _create_batch(client, key="mb-2", contractor="Beena", work_type="beading", unit="piece")

        # Even if active_order_id is passively sent from UI, 'Got 1000' without batch name clarifies!
        r1 = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Got 1000",
                "locale": "en-IN",
                "active_order_id": o1["id"],
            },
        )
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["intent"] == "clarify"
        assert d1["workflow_stage"] == "needs_clarification"
        assert len(d1["candidate_orders"]) == 2
        assert d1["operations"][0]["kind"] == "payment_received"
        assert d1["operations"][0]["amount_paise"] == 100000
        assert any(o["id"] == "split_allocation" for o in d1["clarification_options"])

        # Selecting Beena resolves target batch & read-back facts for Beena!
        r2 = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Beena",
                "locale": "en-IN",
                "conversation_context": {"clarification_context": d1["clarification_context"]},
            },
        )
        assert r2.status_code == 200
        d2 = r2.json()
        assert d2["intent"] == "record_payment"
        assert d2["workflow_stage"] == "ready_for_read_back"
        assert d2["resolved_order_id"] == o2["id"]
        assert d2["read_back_facts"]["contractor_alias"] == "Beena"
        assert "1,000" in d2["read_back_facts"]["action_summary"]


def test_80_accepted_additional_vs_total_and_missing_rate_unit_conflicts(tmp_path: Path) -> None:
    """Cover '80 accepted' delta-vs-total, missing rate, unclear unit, and quantity conflicts."""
    with _client(tmp_path) as client:
        order = _create_batch(client, key="acc-1", contractor="Ramesh", qty=100, rate_paise=1800)

        # 1. "80 accepted" asks additional vs total
        r_acc = client.post(
            "/api/voice/parse",
            json={"transcript": "80 accepted", "locale": "en-IN", "active_order_id": order["id"]},
        )
        assert r_acc.status_code == 200
        da = r_acc.json()
        assert da["intent"] == "clarify"
        assert da["workflow_stage"] == "needs_clarification"
        assert da["clarification_context"]["ambiguity_kind"] == "accepted_delta_vs_total"
        opt_ids = {o["id"] for o in da["clarification_options"]}
        assert {"total_accepted", "additional_accepted"}.issubset(opt_ids)

        # Clarify total -> ask delivered count -> supply 80 -> ready_for_read_back
        r_tot = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Total accepted",
                "locale": "en-IN",
                "active_order_id": order["id"],
                "conversation_context": {"clarification_context": da["clarification_context"]},
            },
        )
        dt = r_tot.json()
        assert dt["intent"] == "clarify"
        assert dt["clarification_context"]["accepted_qty"] == 80

        r_del = client.post(
            "/api/voice/parse",
            json={
                "transcript": "80",
                "locale": "en-IN",
                "active_order_id": order["id"],
                "conversation_context": {"clarification_context": dt["clarification_context"]},
            },
        )
        dd = r_del.json()
        assert dd["intent"] == "record_delivery"
        assert dd["workflow_stage"] == "ready_for_read_back"
        assert dd["operations"][0]["delivered_qty"] == 80
        assert dd["operations"][0]["accepted_qty"] == 80

        # 2. Missing rate preserves 50 pairs stitching context and resolves cleanly on rate reply
        r_mr = client.post(
            "/api/voice/parse",
            json={"transcript": "New order 50 pairs stitching from Meena", "locale": "en-IN"},
        )
        dmr = r_mr.json()
        assert dmr["intent"] == "clarify"
        assert dmr["workflow_stage"] == "needs_clarification"
        assert "unit_rate_paise" in dmr["missing_fields"]
        assert dmr["operations"][0]["quantity"] == 50
        assert dmr["operations"][0]["contractor_alias"] == "Meena"

        r_rate_ok = client.post(
            "/api/voice/parse",
            json={
                "transcript": "20 rupees per pair",
                "locale": "en-IN",
                "current_draft": {"operations": dmr["operations"]},
            },
        )
        dro = r_rate_ok.json()
        assert dro["intent"] == "create_order"
        assert dro["workflow_stage"] == "ready_for_read_back"
        assert dro["read_back_facts"]["contractor_alias"] == "Meena"
        assert "1,000" in dro["read_back_facts"]["resulting_balance_display"]

        # 3. Unclear unit ("50 boxes completed") -> needs_clarification -> reply "pair" -> ready_for_read_back
        r_uu = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Today 50 boxes completed",
                "locale": "en-IN",
                "active_order_id": order["id"],
            },
        )
        duu = r_uu.json()
        assert duu["intent"] == "clarify"
        assert duu["workflow_stage"] == "needs_clarification"
        assert "unit" in duu["uncertain_fields"]

        r_ufix = client.post(
            "/api/voice/parse",
            json={
                "transcript": "pair",
                "locale": "en-IN",
                "active_order_id": order["id"],
                "conversation_context": {"clarification_context": duu["clarification_context"]},
            },
        )
        duf = r_ufix.json()
        assert duf["intent"] == "update_progress"
        assert duf["workflow_stage"] == "ready_for_read_back"
        assert duf["operations"][0]["quantity"] == 50

        # 4. Conflicting quantities (150 completed exceeds 100 assigned) -> validation_failed clarify, zero writes!
        r_conf = client.post(
            "/api/voice/parse",
            json={
                "transcript": "Today 150 pairs completed",
                "locale": "en-IN",
                "active_order_id": order["id"],
            },
        )
        d_conf = r_conf.json()
        assert d_conf["intent"] == "clarify"
        assert d_conf["workflow_stage"] == "validation_failed"
        assert client.get(f"/api/orders/{order['id']}").json()["order"]["version"] == 1


def test_correction_after_readback_cancellation_unsupported_and_unconfirmed_save_blocked(
    tmp_path: Path,
) -> None:
    """Verify correction generates new signature, cancel/unsupported write nothing, unconfirmed confirm fails."""
    with _client(tmp_path) as client:
        # 1. Read-back draft A -> draft_signature A
        r_draft = client.post(
            "/api/voice/parse",
            json={
                "transcript": "New order 100 pairs stitching at 18 rupees per pair from Ramesh",
                "locale": "en-IN",
            },
        )
        assert r_draft.status_code == 200
        da = r_draft.json()
        assert da["workflow_stage"] == "ready_for_read_back"
        sig_a = da["draft_signature"]
        assert sig_a is not None
        assert "1,800" in da["read_back_facts"]["resulting_balance_display"]

        # 2. Correction after read-back produces new draft_signature B and fresh read-back balance ₹2,160
        r_corr = client.post(
            "/api/voice/parse",
            json={
                "transcript": "100 nahi, 120 jodi",
                "locale": "en-IN",
                "current_draft": {"operations": da["operations"]},
            },
        )
        assert r_corr.status_code == 200
        dc = r_corr.json()
        assert dc["intent"] == "correct_draft"
        assert dc["workflow_stage"] == "ready_for_read_back"
        assert dc["draft_signature"] is not None
        assert dc["draft_signature"] != sig_a
        assert "2,160" in dc["read_back_facts"]["resulting_balance_display"]

        # 3. Cancel & unsupported input never mutate ledger
        r_can = client.post("/api/voice/parse", json={"transcript": "cancel", "locale": "en-IN"})
        assert r_can.json()["intent"] == "cancel"
        assert r_can.json()["workflow_stage"] == "cancelled"

        r_uns = client.post(
            "/api/voice/parse",
            json={"transcript": "Tell me cricket scores", "locale": "en-IN"},
        )
        assert r_uns.json()["intent"] == "unsupported"
        assert client.get("/api/orders").json()["orders"] == []

        # 4. Attempting to save directly via POST /api/events/confirm without confirmed_by_user=True fails (422)
        bad_save = client.post(
            "/api/events/confirm",
            json={
                "idempotency_key": "unconf-1",
                "confirmed_by_user": False,
                "operations": dc["operations"],
            },
        )
        assert bad_save.status_code == 422
        assert client.get("/api/orders").json()["orders"] == []
