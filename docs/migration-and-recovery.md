# KaamGawah — Migration & Recovery Guide

**Last Updated:** 2026-11-30 (IST)  
**Applies To:** Phase 3 Integrated Ledger, Voice Clarification Workflow & SQLite Persistence

---

## 1. Non-Destructive Schema & Migration Architecture

SQLite initialization and upgrades are managed by `initialize_database(db_path)` in [`backend/app/database.py`](../backend/app/database.py):

- **Connection Pragmas (`get_connection`):** Every SQLite connection sets:
  - `PRAGMA busy_timeout = 5000`
  - `PRAGMA foreign_keys = ON`
  - `PRAGMA journal_mode = WAL`
- **Forward-Only Numbered Migrations (`backend/app/migrations/`):**
  - [`001_initial_schema.sql`](../backend/app/migrations/001_initial_schema.sql) — creates `schema_migrations`, `workspaces`, `contractors`, `work_orders`, `work_events`, and `idempotency_records` with `CHECK` constraints, integer-paise bounds, delivery conservation (`delivered_qty = accepted_qty + rework_qty + rejected_qty + unaccounted_qty`), partial unique constraints (`idx_one_effective_order_created_per_order`, `idx_one_effective_delivery_per_order`, `idx_unique_supersedes_target`), and seeds `ws_demo_default` only when `workspaces` is empty.
  - [`002_worker_profiles.sql`](../backend/app/migrations/002_worker_profiles.sql) — creates `worker_profiles` and `idx_worker_profiles_workspace_active`.
- **Transaction Safety:** Each unapplied `<version>_*.sql` script executes inside its own `BEGIN IMMEDIATE` transaction and appends a row to `schema_migrations`. Any SQL failure invokes `conn.rollback()`. Existing worker batches, events, and workspaces are never dropped or reset on startup.
- **No Destructive Phase 3 Schema Changes:** Phase 3 reuses existing v1/v2 tables (`bundle_id`, `status='superseded'`, `supersedes_event_id`, `superseded_by_event_id`, `work_orders.version`, `idempotency_records`). Deferred schema changes under `ADR-004`/`ADR-008` (nullable initially-unknown `work_orders.agreed_rate_paise` and persisting multi-step `rework_resolved` events in SQLite) require explicit user approval before authoring a `003_*.sql` migration.

---

## 2. Persistence, Backup & Restart Recovery

1. **Preserve WAL Files on Backup/Restore:** Because `journal_mode = WAL` is active, active writes live in `<db>.db-wal` and `<db>.db-shm` alongside the main `<db>.db` file.
   - Before copying `APP_DB_PATH` out of a local directory or Docker named volume, either stop the FastAPI server cleanly or ensure all sidecar files (`.db`, `.db-wal`, `.db-shm`) are quiesced with `PRAGMA wal_checkpoint(TRUNCATE)`.
   - Never delete the persistent Docker volume during upgrades or bug-fix rebuilds (`docker compose restart` or `docker compose up -d --build` without `-v` preserves SQLite state across container recreations).
2. **Failed Startup Migration Recovery:**
   - Because each migration runs inside `BEGIN IMMEDIATE`, a failed migration leaves `schema_migrations` at the previous committed version.
   - Inspect server logs for the failing version, restore from your pre-upgrade `.db` backup if manual edits were attempted, and never delete existing rows to force a migration through.

---

## 3. Transactional & Client Recovery Flows

| Scenario | Guarantee / Mechanism | Recovery Action for Worker or Operator |
|---|---|---|
| **Multi-part atomic bundle validation failure** | `confirm_events` runs all operations in one `BEGIN IMMEDIATE` transaction through `app.domain.reconciliation.compute_order_reconciliation`. Any `422` invariant error (e.g., `REFUND_EXCEEDS_RECEIVED`) rolls back the entire bundle, leaving `work_orders.version` untouched. | Review the field error banner in the UI (`validation_failed`), adjust quantities/amounts, complete fresh read-back review, and re-confirm. |
| **Network drop, timeout, or 5xx on Save** | Draft enters `save_failed` without marking data saved; UI retains draft facts and preserves the current `draftIdempotencyKey`. | Tap **Confirm & Save** again once connectivity/server returns; the same `idempotency_key` prevents duplicate ledger writes even if the first request actually committed on the server (`replayed=True`). |
| **Double-tap on Confirm** | `VoiceCapturePanel.tsx` blocks concurrent requests synchronously with `confirmInFlightRef`, while `idempotency_records` deduplicates identical retries using SHA-256 `request_hash`. | No duplicate payment or event is created. |
| **Same idempotency key with modified payload (`409 IDEMPOTENCY_CONFLICT`)** | `idempotency_records` compares SHA-256 `request_hash` scoped by `(workspace_id, operation_name, idempotency_key)` and rejects mismatched mutations with HTTP `409`. | Re-open or re-parse the edited draft so the UI mints a fresh `idempotency_key` before confirming. |
| **Second legitimate equal-amount payment** | Each newly confirmed draft mints a fresh `idempotency_key`; equal amounts are saved normally with a non-blocking `POSSIBLE_DUPLICATE_PAYMENT` warning. | No deduplication suppression occurs; worker sees the warning if two equal-amount payments happen the same day and can use **Correct** if one was unintentional. |
| **Batch modified after draft read-back (`409 STALE_VERSION` or live version drift)** | `STALE_BATCH_DETECTED` invalidates prior read-back/review/confirmation (`readBackCompletedForSignature`, `accessibleReviewForSignature`, `confirmedSignature` cleared). `VoiceCapturePanel` refreshes workspace data and runs non-mutating `/api/voice/parse` with `recalculate_draft: true` (`SharedDraftReview` offers **Refresh Order Data** and rotates its key). | Worker reviews the newly calculated balance in `ready_for_read_back` and explicitly confirms again before saving. |
| **Correction of an already-saved event** | `POST /api/events/{id}/correct` validates optimistic concurrency (`expected_order_version`), verifies post-correction domain invariants across the effective ledger, marks the original row `status = 'superseded'` with `superseded_by_event_id`, and inserts an `effective` replacement event (`supersedes_event_id`). | Full history remains inspectable on `/work`; confirmed amounts are never silently overwritten in place, and every event keeps `source = 'worker_reported'` within its isolated `workspace_id`. |
