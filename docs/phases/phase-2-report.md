# Phase 2 Verification Report (`M2` — Authoritative Ledger & Exact Reconciliation)

**Date:** 2026-11-28 (IST)  
**Milestone:** `M2` (Authoritative Ledger & Deterministic Financial Engine)  
**Overall Gate Status:** `PASS` *(Keyless local SQLite + FastAPI integration tests verified; Docker daemon runtime remains `NOT RUN`)*

---

## 1. Implemented Artifacts & Functional Scope

1. **Contract Specification ([docs/api-contracts.md](../../docs/api-contracts.md)):** Froze request/response schemas, validation subcodes, idempotency precedence, leaf-first deletion, `Asia/Kolkata` period rules, and non-mutating parse/receipt contracts.
2. **Timezone & Money Foundations:**
   - [backend/app/services/clock.py](../../backend/app/services/clock.py): `IST_ZONE` (`Asia/Kolkata`), `Clock` protocol, `SystemClock`, `FixedClock`, UTC ISO-8601 conversions, weekday resolution, and IST period windows (`all`, `today`, `this_month`, `custom`).
   - [backend/app/services/money.py](../../backend/app/services/money.py): Integer-paise decimal parsing (`parse_rupees_to_paise`, up to 2 fractional digits, rejects IEEE-754 float/NaN/Inf), unit synonym normalization (`jodi -> pair`, `nag -> piece`, `darjan -> dozen`, `bundle -> bundle`), bounded ranges, and Indian-grouping INR formatter (`format_inr_paise`).
3. **Deterministic Reconciliation Engine & Authoritative Transactional Ledger:**
   - [backend/app/services/reconciliation.py](../../backend/app/services/reconciliation.py): Pure server-side derivation of expected gross, completed/remaining/delivered/accepted/rework/rejected/unaccounted quantities, accepted gross, gross/net received, refunds, outstanding vs advance/credit, conditional rework/unaccounted potential, personal expenses, net earned, net cash, `ROUND_HALF_UP` hourly rate (explicitly `working_hours_not_recorded` when minutes == 0), strict IST overdue calculation (`today_ist > payment_due_date_ist`), non-netting workspace standing summary, and contractor-share receipt builder (personal expenses excluded by default).
   - [backend/app/services/ledger.py](../../backend/app/services/ledger.py): `BEGIN IMMEDIATE` transactional `confirm_events`, `correct_event`, `delete_event`, `delete_order`, `list_orders`, `get_order_detail`, `get_order_receipt`, `get_workspace_summary`, and non-mutating `parse_draft_preview`.
   - [backend/app/services/seed.py](../../backend/app/services/seed.py): Explicit synthetic demo reset (`reset_demo_workspace`) gated strictly to `workspaces.is_demo == 1` (`403 DEMO_WORKSPACE_ONLY` otherwise).
4. **FastAPI Schemas & Routes:**
   - [backend/app/schemas_ledger.py](../../backend/app/schemas_ledger.py) & [backend/app/schemas.py](../../backend/app/schemas.py): Strict Pydantic v2 models (`extra="forbid"`, `bool`/`float` rejection on integer fields).
   - [backend/app/routes/](../../backend/app/routes/): `orders.py`, `events.py`, `summary.py`, `demo.py`, `voice.py` (`POST /api/voice/transcribe` returns `503 PROVIDER_UNAVAILABLE` `"Voice provider key not set"` when keyless), wired cleanly before `/api/{path:path}` catch-all in [backend/app/main.py](../../backend/app/main.py).
5. **Stable Parity Fixtures & Integration Suite:**
   - [tests/fixtures/canonical_lakshmi_oracle.json](../../tests/fixtures/canonical_lakshmi_oracle.json) & [tests/fixtures/error_responses.json](../../tests/fixtures/error_responses.json)
   - [backend/tests/test_reconciliation_oracle.py](../../backend/tests/test_reconciliation_oracle.py), [backend/tests/test_ledger_api.py](../../backend/tests/test_ledger_api.py), [backend/tests/test_fixtures_parity.py](../../backend/tests/test_fixtures_parity.py)

---

## 2. Executed Checks & Verified Results

| Check Command | Outcome | Scope & Observed Details |
|---|---|---|
| `python -m pytest backend/tests -v` | `PASS` | `52 passed, 0 failed` (`test_fixtures_parity.py`, `test_health_and_capabilities.py`, `test_ledger_api.py`, `test_migrations_and_startup.py`, `test_reconciliation_oracle.py`, `test_routing_and_errors.py`) in `1.38s`. Verified canonical Lakshmi Steps 1..7 (`₹1,800`, `35 + ₹40` atomic bundle, `+65`, `80/15/0/5`, `₹1,440`, `₹1,000`, `₹440`, `₹270`, `₹90`, `₹40`, `₹1,400`, `₹960`, hourly omitted), atomic rollback, idempotency replay + `409 IDEMPOTENCY_CONFLICT`, `409 STALE_VERSION`, `409 ALREADY_SUPERSEDED`, genuine same-day equal payment warning, overpayment non-netting, refund floors on new/corrected/deleted payments, `23:30` vs `00:05 IST` overdue rollover, `403 DEMO_WORKSPACE_ONLY`, leaf restoration on `DELETE /api/events/{id}`, cascade hard-delete on `DELETE /api/orders/{id}`, restart persistence, and keyless `503` on `/api/voice/transcribe`. |
| `python tests/smoke_e2e.py` | `PASS` | `SMOKE_E2E_PASSED (local-uvicorn)` — verified M1 shell routes and static/API isolation remain intact alongside new routes. |

---

## 3. Explicit Gaps / Unrun Checks

- **Docker Engine Build/Run:** Still `NOT RUN` (Docker Desktop Linux engine named pipe was unreachable in M1; planned for verification when Docker daemon is running).
- **UI Wiring & Voice Input (`M3`/`M4`):** Work/Earnings/Draft Review screens and full browser voice pipeline are scoped to Phases 3 and 4 next.
