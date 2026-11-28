# KaamGawah — Bolti Passbook: Frozen System Architecture & Domain Contract

**Project:** KaamGawah — Bolti Passbook  
**Tagline:** *Every piece counts. Every rupee matters.*  
**Milestone Status:** Contracts & Architecture Baseline (`NOT RUN` — planning document only; zero application code, Dockerfiles, dependencies, or runtime checks exist yet)  
**Separate Round 2 Statement Compatibility:** `UNVERIFIED` (proceeding under user clarification in Playbook §1 using finalized Round 1 Idea, Prompt, and Impact baseline plus supplied Round 2 dashboard build rules)  
**Working Submission Deadline:** 30 November 2026, 11:59 PM IST (authenticated dashboard wording; public organizer page showed 29 November — reconfirm portal before submission)  
**Governing Sources:** `KaamGawah_Hackathon_Master_Handoff.md` (§§6.4–6.5, 9–11) and `KaamGawah_Antigravity_Development_Playbook.md` (§3, §4 `kaamgawah-ledger-integrity` & `kaamgawah-keyless-docker`, §6 `M0`–`M2` specs)

---

## 0. Authority & Normative Separation

This document freezes the Phase 0 technical contracts so Phases 1–5 can be implemented unambiguously without drift. It separates binding organizer obligations from frozen engineering architecture choices and records unverified items honestly.

| Category | Source Grounding | Status / Binding Force |
|---|---|---|
| **Mandatory Organizer Build Rules** | Handoff §2; Playbook §3 | **Mandatory for submission:** Public GitHub repository accessible while logged out; root `docker-compose.yml` exposing an app port serving the real main screen (not a default server page); clean cold start with **no `.env` file, no API keys, and no AI login**; `.env.example` with placeholders if env vars are used; ~300+ lines of substantive original code; public/unlisted YouTube demo ≤180s; selectable-text PDF deck covering the 4 required topics; single submission by deadline; independent clean-clone verification. |
| **Wispr Flow Boundary** | Handoff §9.2; Playbook §3 | Builder dictation uses Wispr Flow externally; **no supplied rule mandates a Wispr backend API**, and no public Wispr STT/TTS endpoint or key is assumed (`UNVERIFIED` / `NOT CONFIGURED`). |
| **Frozen Engineering Contracts (§§1–7 below)** | Handoff §§6.4–6.5, 9–11; Playbook §§3, 4, 6 | **Frozen Phase 0 architectural & domain decisions:** React + TypeScript PWA + Python FastAPI + SQLite single runtime container (`3000:8000`), single authoritative ledger, deterministic paise arithmetic, strict transaction/idempotency rules, and keyless adapter abstractions. Material deviations require updating this contract and `docs/DECISIONS.md`. |
| **Runtime, Voice, Speaker & Accessibility Evidence** | Playbook §3, §6 Phases 1–6 | **NOT RUN / PENDING:** Docker build/boot, unit/integration tests, live browser STT/TTS coverage across locales, speaker testing, and accessibility audits remain unexecuted until later phases. |

---

## 1. System & Runtime Topology

### 1.1 Single-Container, Single-Origin Architecture

KaamGawah MUST run as a **single runtime container** serving both the compiled frontend PWA and the FastAPI HTTP API on **one origin** (eliminating cross-origin CORS complexity and multi-service coordination hazards for cold-start evaluation).

```text
+-----------------------------------------------------------------------------+
| Host Machine (Judge / Developer)                                            |
|   Browser opens http://localhost:3000                                       |
+-----------------------------------------------------------------------------+
                                      |
                                      | Port map 3000:8000 (docker-compose.yml)
                                      v
+-----------------------------------------------------------------------------+
| Container: app (Non-root runtime user, bound to 0.0.0.0:8000)               |
|                                                                             |
|  +-----------------------------------------------------------------------+  |
|  | FastAPI + Uvicorn (Python)                                            |  |
|  |  - /api/* routes (isolated; unknown /api/* -> JSON 404)               |  |
|  |  - /assets/*, /manifest.webmanifest, /sw.js (compiled React PWA)      |  |
|  |  - /* SPA fallback -> index.html                                      |  |
|  |  - Deterministic Reconciliation Engine (integer paise, IST clock)     |  |
|  |  - Keyless Deterministic Parser + Optional Lazy External Adapters     |  |
|  +-----------------------------------------------------------------------+  |
|                                      |                                      |
|                                      v                                      |
|  +-----------------------------------------------------------------------+  |
|  | SQLite Database (/data/kaamgawah.db)                                  |  |
|  |  - Automatic forward-only schema_migrations on boot (never wipes)     |  |
|  |  - WAL + foreign_keys=ON + BEGIN IMMEDIATE + busy_timeout             |  |
|  +-----------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------+
                                      ^
                                      | Writable Named Volume
                         [kaamgawah_data:/data]
```

1. **Multi-Stage `Dockerfile` (`PENDING Phase 1 implementation`)**:
   - **Stage 1 (Node.js Build Stage)**: Installs pinned frontend dependencies via lockfile (`frontend/package-lock.json`) and compiles the React + TypeScript PWA static bundle (`dist/`).
   - **Stage 2 (Python Runtime Stage)**: Uses a pinned Python slim base image, installs pinned backend dependencies (`backend/requirements.txt` / locked manifest), and copies only the compiled `dist/` static assets plus `backend/` application code.
   - **Forbidden Infrastructure**: Do **not** add Redis, Celery, Kubernetes, GPU dependencies, local multi-GB model weight downloads, separate database containers, or container audio-device passthrough privileges (microphone capture runs in the user's browser, not inside Docker).
   - **Build-Time vs Runtime Network Distinction**: First-time `docker compose build` requires public internet access to download pinned npm/PyPI packages (with zero private registry tokens). Once built, container **runtime startup** requires **zero outbound network calls**, zero `.env` files, and zero credentials.

2. **Root `docker-compose.yml` Contract**:
   - Located at repository root (`docker-compose.yml`); no competing Compose files (`compose.yaml` / `docker-compose.override.yml`) that could alter judge startup.
   - Maps **`"3000:8000"`** and exposes port `3000` directly to the real KaamGawah application shell.
   - FastAPI / Uvicorn inside the container binds to **`0.0.0.0:8000`** (never `127.0.0.1`).
   - **No `env_file: .env` directive**: Environment variables pass optional defaults safely (`${VARIABLE:-}`), so a clean clone with no `.env` file boots immediately.
   - Example `.env.example` at repo root lists optional variables with empty/safe placeholder values only; secrets must never be committed or bundled into frontend JS.

3. **Non-Root Runtime & Writable Named Volume**:
   - The runtime container MUST execute as an unprivileged non-root UID/GID user (e.g., `appuser`).
   - `docker-compose.yml` mounts a persistent named Docker volume: `kaamgawah_data:/data`.
   - `APP_DB_PATH` defaults to `/data/kaamgawah.db`. Both the `Dockerfile` / entrypoint or volume setup MUST ensure `/data` is owned by or writable by the non-root runtime user (allowing SQLite to create `.db`, `-wal`, `-shm`, and `-journal` files).
   - No host source-code bind mounts in the default judging `docker-compose.yml`.

4. **Automatic Versioned Schema Migrations (Non-Destructive)**:
   - On FastAPI startup (`lifespan`), the server ensures `dirname(APP_DB_PATH)` exists, opens SQLite with `PRAGMA foreign_keys = ON`, `PRAGMA busy_timeout = 5000`, and `PRAGMA journal_mode = WAL`, initializes `schema_migrations` if absent, and applies any unapplied numbered migrations in ascending version order inside transactions.
   - **Non-Destructive Boot Invariant**: Startup migrations MUST **never** drop tables, truncate rows, overwrite existing worker data, or reset synthetic demo records on boot or container restart.
   - **First-Boot Initialization**: If `workspaces` is empty on first boot, initialization inserts the single default local synthetic demo workspace row (`id = "ws_demo_default"`, `is_demo = 1`, `locale = "hi-IN"`, `version = 1`) with **zero pre-seeded orders** so the worker sees an honest empty passbook onboarding experience (synthetic demo sample data is loaded only via explicit user action on `POST /api/demo/reset`).

5. **Zero Mandatory Keys / Startup Network Calls**:
   - Startup executes zero external HTTP requests (no LLM pings, no STT health probes, no telemetry, no font/CDN calls required for app boot — prefer system fonts or locally bundled licensed fonts).
   - Optional provider clients (`OPTIONAL_SPEECH_API_KEY`, `OPTIONAL_LLM_API_KEY`) are initialized **lazily** on demand only when explicitly invoked and configured.

6. **PWA & Service Worker Cache Boundaries**:
   - Compiled frontend includes a Web App Manifest and a minimal versioned Service Worker (Phase 5 scope) caching **only static app-shell assets** (`index.html`, hashed JS/CSS bundles, local SVG/icon/font assets).
   - **Strict Mutation Isolation**: The Service Worker MUST **never** cache `POST`/`DELETE` requests, MUST **never** serve stale cached API JSON as authoritative ledger balances, and MUST **never** silently replay queued financial mutations via Background Sync without interactive user review and confirmation.

---

## 2. Routing & JSON Error Contract

### 2.1 Route Precedence & `/api/*` Isolation

FastAPI MUST evaluate routes in strict precedence so static SPA fallbacks never swallow API errors and missing assets never return `index.html`:

1. **Exact `/api/*` endpoints** (`/api/health`, `/api/capabilities`, `/api/orders`, etc.).
2. **Catch-all `/api/{path:path}` guard** (all HTTP methods: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`, `HEAD`): Any unmatched path beginning with `/api` or `/api/` returns HTTP **`404`** with `Content-Type: application/json` using the standard error envelope (`code: "API_ROUTE_NOT_FOUND"`). **Never return HTML on any `/api/*` path.**
3. **Static Assets (`/assets/*`, `/manifest.webmanifest`, `/sw.js`, `/icons/*`, `/favicon.ico`)**: Served directly from compiled `dist/`. Missing files under `/assets/*` MUST return `404` (not `index.html`, preventing MIME-type script load errors).
4. **SPA Fallback (`GET` / `HEAD` for `/`, `/work`, `/work/{id}`, `/earnings`, `/settings`, and other non-`/api/*` client paths)**: Returns compiled `index.html` (`Cache-Control: no-cache`) so deep links and browser refreshes work cleanly.

### 2.2 Standard JSON Error Envelope

All error responses across `/api/*`—including Pydantic schema validation failures (`RequestValidationError`), `HTTPException`, unmatched `/api/*` routes, and unhandled server exceptions—MUST be normalized by FastAPI exception handlers into this exact JSON shape:

```json
{
  "error": {
    "code": "STALE_VERSION",
    "message": "Order changed since this draft was prepared. Please review the latest values and confirm again.",
    "details": {
      "order_id": "ord_01J...",
      "expected_version": 2,
      "current_version": 3
    },
    "retryable": false,
    "request_id": "req_01J..."
  }
}
```

| Field | Type | Contract |
|---|---|---|
| `error.code` | `string` (UPPER_SNAKE_CASE) | Stable machine-readable error identifier for UI recovery logic. |
| `error.message` | `string` | Clear human-readable diagnostic summary (safe for display/logs; zero stack traces or secret values). |
| `error.details` | `object` | Structured context (`field_errors`, version numbers, conflicting quantities, fallback hint, etc.). Always `{}` when empty. |
| `error.retryable` | `boolean` | `true` only if repeating the exact request unchanged may reasonably succeed (e.g., transient upstream timeout); `false` for validation/conflict/missing-key errors. |
| `error.request_id` | `string` | Per-request correlation ID (propagated to logs without exposing PII or secrets). |

### 2.3 Canonical Error Codes & HTTP Status Mapping

| HTTP Status | `error.code` | Trigger Conditions | `retryable` | Required `details` / Recovery Behavior |
|---|---|---|---|---|
| `400` | `MALFORMED_REQUEST` | Unparseable JSON, invalid `Content-Type`, missing multipart body. | `false` | `{ "reason": "..." }`. Client fixes payload syntax. |
| `403` | `DEMO_WORKSPACE_ONLY` | `POST /api/demo/reset` invoked on a workspace with `is_demo != 1`. | `false` | `{ "workspace_id": "..." }`. Never wipes non-demo records. |
| `404` | `API_ROUTE_NOT_FOUND` | Unknown `/api/*` endpoint path matched by the API catch-all guard. | `false` | `{ "path": "/api/..." }`. Guarantees JSON errors on API typos. |
| `404` | `NOT_FOUND` | Unknown `workspace_id`, `order_id`, or `event_id` (or deleted resource). | `false` | `{ "resource": "workspace" \| "order" \| "event", "id": "..." }`. |
| `409` | `STALE_VERSION` | `expected_order_version` (or `expected_workspace_version`) does not match current DB row version at commit/correction time. | `false` | `{ "order_id": "...", "expected_version": int, "current_version": int }`. UI refreshes order summary and requires fresh user review before re-confirming. |
| `409` | `IDEMPOTENCY_CONFLICT` | Same `(workspace_id, operation_name, idempotency_key)` received with a **different** SHA-256 `request_hash`. | `false` | `{ "idempotency_key": "..." }`. Never overwrites prior saved event; client must mint a new key for a genuinely different action. |
| `409` | `ALREADY_SUPERSEDED` | `POST /api/events/{id}/correct` targets an event whose `status` is already `'superseded'` (evaluated *after* idempotency replay check). | `false` | `{ "event_id": "...", "superseded_by_event_id": "..." }`. UI refreshes ledger and targets current effective event if needed. |
| `413` | `PAYLOAD_TOO_LARGE` | Audio upload or JSON body exceeds configured byte/duration limit. | `false` | `{ "max_bytes": int }`. Client prompts shorter clip or manual entry. |
| `422` | `VALIDATION_ERROR` | Schema failure, >2 decimal places, `NaN`/`Inf`, negative/zero money or qty, out-of-bounds numbers, missing `confirmed_by_user: true`, `progress > assigned_qty`, `delivered > assigned_qty`, `delivered != accepted + rework + rejected + unaccounted` (`subcode: "QUANTITY_CONSERVATION_ERROR"`), `refund > net_received` (`subcode: "REFUND_EXCEEDS_RECEIVED"`), `subcode: "UNIT_MISMATCH"`, invalid IST date (`from_date_ist > to_date_ist`). | `false` | `{ "field_errors": [{ "field": "...", "subcode": "...", "message": "..." }] }`. Draft remains open for user correction; nothing persisted. |
| `422` | `AMBIGUOUS_ORDER` | Confirm/parse cannot resolve a single active order when multiple open orders match. | `false` | `{ "candidate_orders": [{ "order_id": "...", "work_type": "...", "contractor_alias": "..." }] }`. UI asks worker to choose order. |
| `422` | `UNSUPPORTED_OPERATION` | Unconfigured unit conversion (e.g. `dozen` to `pair`), mid-delivery split-rate amendment, second independent delivery without correcting existing delivery, deferred `F15` rework resubmission, or unsupported intent. | `false` | `{ "operation": "...", "suggestion": "..." }`. Explains MVP boundary honestly. |
| `429` | `RATE_LIMITED` | Upstream optional speech/LLM rate limit (`429`) when invoked. | `true` | `{ "provider": "...", "fallback": "deterministic_or_manual" }`. |
| `503` | `PROVIDER_UNAVAILABLE` | `POST /api/voice/transcribe` called without configured upload STT provider (`reason: "not_configured"`, message `"Voice provider key not set"`), or optional provider timeout/upstream 5xx. | `false` (`not_configured`) / `true` (`timeout` / `upstream_error`) | `{ "provider": "...", "reason": "not_configured" \| "timeout" \| "upstream_error", "fallback": "manual_transcript_or_touch" }`. |
| `503` | `DATABASE_UNAVAILABLE` | SQLite DB file unreadable, unwritable, or failed `/api/health` readiness check. | `true` | `{ "reason": "db_unavailable" }`. |
| `500` | `INTERNAL_ERROR` | Unexpected unhandled runtime exception. | `true` | `{}`. Raw stack traces and secrets MUST NOT be exposed. |

---

## 3. Authoritative Single Event Ledger & Schema Contract

### 3.1 Single Source of Ledger Truth

KaamGawah uses **one authoritative server-side SQLite event ledger** (`work_events` anchored to `work_orders` and `workspaces`). There are **no** separate `deliveries`, `payments`, `expenses`, or `work_times` tables, preventing projection drift or double-counting across overlapping tables.

- **Server Ledger (Authoritative)**: `workspaces`, `contractors`, `work_orders`, `work_events`, `idempotency_records`, `schema_migrations`.
- **Non-Mutating Client Drafts (Ephemeral)**: Parsed candidate intents/bundles returned by `/api/voice/parse` or typed in touch forms live solely in browser memory/draft UI state until explicit user confirmation. Drafts hold `client_operation_id` (`idempotency_key`) and `expected_order_version`.
- **Client Offline Pending Audio Queue (IndexedDB — Phase 5)**: Stores consented pending audio clips locally (`queue_id`, `locale`, `order_id_hint`, `captured_at_utc`, bounded `audio_blob`, `mime_type`, `state`, `retry_count`). Queued audio is **pending raw input, never confirmed work or earned money**. Processing on reconnect must go through transcription (or manual entry/re-dictation in keyless browser mode) -> non-mutating draft parse -> current-version check -> explicit worker review & confirmation.

### 3.2 Relational SQLite Schema Contract

```sql
-- 1. Schema version tracking (forward-only migrations; never wipes data)
CREATE TABLE schema_migrations (
  version         INTEGER PRIMARY KEY,
  name            TEXT NOT NULL,
  applied_at_utc  TEXT NOT NULL
);

-- 2. Worker workspace (single local synthetic workspace in prototype; multi-tenant auth is P2)
CREATE TABLE workspaces (
  id              TEXT PRIMARY KEY,
  display_name    TEXT NOT NULL,
  locale          TEXT NOT NULL DEFAULT 'hi-IN',
  is_demo         INTEGER NOT NULL DEFAULT 1 CHECK (is_demo IN (0, 1)),
  version         INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc  TEXT NOT NULL,
  updated_at_utc  TEXT NOT NULL
);

-- 3. Optional contractor aliases (no contractor login or compulsory contact)
CREATE TABLE contractors (
  id              TEXT PRIMARY KEY,
  workspace_id    TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  alias           TEXT NOT NULL,
  contact_note    TEXT,
  created_at_utc  TEXT NOT NULL,
  deleted_at_utc  TEXT
);

-- 4. Piece-rate work orders (batch header + optimistic concurrency version)
CREATE TABLE work_orders (
  id                     TEXT PRIMARY KEY,
  workspace_id           TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  contractor_id          TEXT REFERENCES contractors(id) ON DELETE SET NULL,
  contractor_alias_snap  TEXT,
  work_type              TEXT NOT NULL,
  unit                   TEXT NOT NULL,
  assigned_qty           INTEGER NOT NULL CHECK (assigned_qty >= 1 AND assigned_qty <= 1000000),
  agreed_rate_paise      INTEGER NOT NULL CHECK (agreed_rate_paise >= 1 AND agreed_rate_paise <= 10000000),
  delivery_due_date_ist  TEXT, -- Nullable YYYY-MM-DD (Asia/Kolkata)
  payment_due_date_ist   TEXT, -- Nullable YYYY-MM-DD (Asia/Kolkata); NULL = explicitly unknown
  status                 TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'closed')),
  is_demo_seed           INTEGER NOT NULL DEFAULT 0 CHECK (is_demo_seed IN (0, 1)),
  version                INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc         TEXT NOT NULL,
  updated_at_utc         TEXT NOT NULL
);

-- 5. Single authoritative append-and-supersede event ledger
CREATE TABLE work_events (
  id                     TEXT PRIMARY KEY,
  workspace_id           TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  order_id               TEXT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
  bundle_id              TEXT, -- Shared UUID for atomic multi-action confirmations
  event_kind             TEXT NOT NULL CHECK (event_kind IN (
                           'order_created',
                           'order_amended',
                           'progress_added',
                           'delivery_classified',
                           'payment_received',
                           'payment_refunded',
                           'expense_recorded',
                           'work_time_recorded',
                           'discrepancy_noted'
                         )),
  status                 TEXT NOT NULL DEFAULT 'effective' CHECK (status IN ('effective', 'superseded')),
  supersedes_event_id    TEXT REFERENCES work_events(id) ON DELETE SET NULL,
  superseded_by_event_id TEXT REFERENCES work_events(id) ON DELETE SET NULL,

  -- Quantity fields (used by order_created / order_amended / progress_added)
  quantity               INTEGER CHECK (quantity IS NULL OR (quantity >= 1 AND quantity <= 1000000)),

  -- Delivery classification fields (all 5 required & conserved when event_kind='delivery_classified')
  delivered_qty          INTEGER CHECK (delivered_qty IS NULL OR (delivered_qty >= 1 AND delivered_qty <= 1000000)),
  accepted_qty           INTEGER CHECK (accepted_qty IS NULL OR (accepted_qty >= 0 AND accepted_qty <= 1000000)),
  rework_qty             INTEGER CHECK (rework_qty IS NULL OR (rework_qty >= 0 AND rework_qty <= 1000000)),
  rejected_qty           INTEGER CHECK (rejected_qty IS NULL OR (rejected_qty >= 0 AND rejected_qty <= 1000000)),
  unaccounted_qty        INTEGER CHECK (unaccounted_qty IS NULL OR (unaccounted_qty >= 0 AND unaccounted_qty <= 1000000)),

  -- Financial & rate fields (integer paise only)
  amount_paise           INTEGER CHECK (amount_paise IS NULL OR (amount_paise >= 1 AND amount_paise <= 100000000)),
  unit_rate_paise        INTEGER CHECK (unit_rate_paise IS NULL OR (unit_rate_paise >= 1 AND unit_rate_paise <= 10000000)),
  payment_kind           TEXT CHECK (payment_kind IS NULL OR payment_kind IN ('advance', 'partial', 'final', 'refund')),

  -- Optional working time (minutes)
  duration_minutes       INTEGER CHECK (duration_minutes IS NULL OR (duration_minutes >= 1 AND duration_minutes <= 100000)),

  -- Provenance & timestamps
  source                 TEXT NOT NULL DEFAULT 'worker_reported' CHECK (source IN ('worker_reported', 'contractor_acknowledged')),
  note                   TEXT,
  raw_transcript         TEXT, -- NULL unless explicit user transcript-retention consent
  occurred_at_utc        TEXT NOT NULL,
  occurred_date_ist      TEXT NOT NULL, -- YYYY-MM-DD in Asia/Kolkata
  created_at_utc         TEXT NOT NULL,

  CHECK (
    event_kind != 'delivery_classified' OR (
      delivered_qty IS NOT NULL AND accepted_qty IS NOT NULL AND rework_qty IS NOT NULL AND
      rejected_qty IS NOT NULL AND unaccounted_qty IS NOT NULL AND
      delivered_qty = accepted_qty + rework_qty + rejected_qty + unaccounted_qty
    )
  ),
  CHECK (
    event_kind != 'payment_received' OR (
      amount_paise IS NOT NULL AND payment_kind IN ('advance', 'partial', 'final')
    )
  ),
  CHECK (
    event_kind != 'payment_refunded' OR (
      amount_paise IS NOT NULL AND payment_kind = 'refund'
    )
  ),
  CHECK (
    event_kind != 'expense_recorded' OR amount_paise IS NOT NULL
  )
);

-- Enforce MVP boundary: at most ONE effective order_created and ONE effective delivery classification per order
CREATE UNIQUE INDEX idx_one_effective_order_created_per_order
  ON work_events(order_id)
  WHERE event_kind = 'order_created' AND status = 'effective';

CREATE UNIQUE INDEX idx_one_effective_delivery_per_order
  ON work_events(order_id)
  WHERE event_kind = 'delivery_classified' AND status = 'effective';

-- Prevent concurrent split corrections on the same target event
CREATE UNIQUE INDEX idx_unique_supersedes_target
  ON work_events(supersedes_event_id)
  WHERE supersedes_event_id IS NOT NULL;

CREATE INDEX idx_work_events_order_status ON work_events(order_id, status, occurred_at_utc);
CREATE INDEX idx_work_events_ws_date ON work_events(workspace_id, status, occurred_date_ist);

-- 6. Idempotency deduplication & conflict store
CREATE TABLE idempotency_records (
  workspace_id    TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  operation_name  TEXT NOT NULL, -- 'events_confirm' | 'event_correct'
  idempotency_key TEXT NOT NULL,
  request_hash    TEXT NOT NULL, -- SHA-256 hex of canonicalized request payload
  response_status INTEGER NOT NULL,
  response_body   TEXT NOT NULL, -- JSON snapshot returned on identical retry
  order_id        TEXT,          -- Optional reference for scoped cleanup on order deletion
  target_event_id TEXT,          -- Optional reference for scoped cleanup on event deletion
  created_at_utc  TEXT NOT NULL,
  PRIMARY KEY (workspace_id, operation_name, idempotency_key)
);
```

### 3.3 Draft/Confirm Isolation, Worker Deletion & Synthetic Reset Rules

1. **Draft/Confirm Isolation**:
   - No API read or parse route (`GET`, `/api/voice/parse`, `/api/voice/transcribe`) ever writes to `work_orders`, `work_events`, or `contractors`.
   - Confirmations require explicit `confirmed_by_user: true` and an explicit client `idempotency_key`. Cancelling a draft discards client state with zero DB side effects.
   - `work_events.raw_transcript` stays `NULL` by default unless the worker explicitly consents to keeping transcript notes.

2. **Worker-Controlled Scoped Deletion (Privacy Control)**:
   - Audit history (`status = 'superseded'`) preserves traceability for active records, **but audit history MUST never block worker-controlled deletion**.
   - **`DELETE /api/orders/{id}`**: Inside `BEGIN IMMEDIATE`, removes the order and cascades removal to all its `work_events` (both `effective` and `superseded`, including notes/transcripts) plus `idempotency_records` linked to that `order_id`, and bumps `workspaces.version`. Hard deletion from SQLite ensures private records do not linger in hidden server tables (while disclosing Docker volume / filesystem backup caveats in Settings/Privacy).
   - **`DELETE /api/events/{id}`**: Inside `BEGIN IMMEDIATE`, allows deleting an individual non-`order_created` event (`order_created` deletion directs the worker to `DELETE /api/orders/{id}`).
     - Only leaf (`status = 'effective'`) events or full supersession tails may be deleted directly (`409 ALREADY_SUPERSEDED` if targeting an intermediate `'superseded'` event directly, preserving linear chain integrity; deleting an order removes the whole chain atomically).
     - If deleting an `effective` event that has `supersedes_event_id` set (a correction), the server checks whether restoring the prior superseded event keeps order invariants valid; if valid, it **first deletes the target row and clears stale `idempotency_records` referencing `target_event_id`**, then restores `prior_event.status = 'effective'` and `superseded_by_event_id = NULL` (avoiding partial unique index collisions on `idx_one_effective_delivery_per_order`), and increments `work_orders.version`. (Also if correcting `order_created` updated `work_orders` snapshot headers, restoring `prior_event` syncs `work_orders` back inside the same transaction.)
     - If deleting an `effective` event would break a downstream invariant (e.g., deleting a payment when a refund already depended on it, leaving `refunds > payments`), reject with `422 VALIDATION_ERROR` explaining the dependent refund must be deleted first. Otherwise delete the event, clear matching `idempotency_records` for `target_event_id`, and increment `work_orders.version`.

3. **Synthetic Demo Reset (`POST /api/demo/reset`)**:
   - Permitted **only** when `workspace.is_demo == 1` (`403 DEMO_WORKSPACE_ONLY` otherwise).
   - **Never runs automatically on startup or container restart.**
   - Triggered only explicitly from UI Settings/Demo Reset or manual API call.
   - Inside `BEGIN IMMEDIATE`: deletes all `idempotency_records`, `work_events`, `work_orders`, and `contractors` for the demo workspace, resets `workspaces.version`, and either:
     - `seed_mode = "empty"` (default): leaves zero orders for a clean start; or
     - `seed_mode = "canonical_demo"`: inserts a clearly labeled synthetic Lakshmi sample order/state (`is_demo_seed = 1`).
   - Client clears any local draft and IndexedDB pending audio queue items belonging to the reset demo workspace.

---

## 4. API Endpoint Surface (Aligned with Handoff §10.4)

All endpoints live under `/api/*`, emit/consume UTF-8 `application/json` (except `POST /api/voice/transcribe` multipart upload and optional `GET /api/orders/{id}/receipt?format=text`), and enforce the §2.2 error envelope. In single-workspace local prototype mode, `workspace_id` defaults to `"ws_demo_default"` when omitted.

| Method & Path | Mutation? | Request Contract | Success Response (`2xx`) | Primary Failure Modes |
|---|---|---|---|---|
| `GET /api/health` | Read-only (no external calls) | None | `200`: `{status:"ok", database:"ready", schema_version:int, demo_mode:bool, timestamp_utc}` | `503 DATABASE_UNAVAILABLE` if SQLite unreadable/unwritable |
| `GET /api/capabilities` | Read-only | None | `200`: `{keyless_mode:bool, speech_provider:str, upload_stt_configured:bool, llm_parser_configured:bool, ui_locales:[...], parser_locales:[...], supported_units:[...], features:{single_delivery_plus_correction:bool, rework_resubmission_lifecycle:bool, contractor_verified_acknowledgment:bool}, note:"Browser Web Speech availability is detected client-side"}` (zero secret values) | `500` |
| `GET /api/orders` | Read-only | Query: `?workspace_id=&status=active\|completed\|closed\|all` | `200`: `{workspace_id, workspace_version, today_ist, orders:[OrderWithSummary...]}` (each includes `flags:[DiscrepancyFlag...]`) | `404 NOT_FOUND`, `422 VALIDATION_ERROR` |
| `GET /api/orders/{id}` | Read-only | Path: `id`; Query: `?workspace_id=` | `200`: `{order:OrderHeader, summary:OrderReconciliationSummary, flags:[DiscrepancyFlag...], events:[WorkEventDTO...]}` | `404 NOT_FOUND` |
| `POST /api/voice/parse` | **Non-mutating** | `{transcript:str, locale:str, workspace_id?:str, active_order_id?:str, current_draft?:DraftBundle, conversation_context?:object}` | `200`: `{intent, locale, resolved_order_id, expected_order_version, candidate_orders:[...], operations:[DraftOperation...], projected_summary:PreviewMetrics\|null, query_answer:QueryAnswer\|null, missing_fields:[...], uncertain_fields:[...], clarification_prompt:LocalizedText\|null, warnings:[WarningDTO...], requires_confirmation:bool, source:"worker_reported"}` | `400`, `422 AMBIGUOUS_ORDER \| UNSUPPORTED_OPERATION \| VALIDATION_ERROR` |
| `POST /api/voice/transcribe` | **Non-mutating** | `multipart/form-data`: `audio` file + `locale` + optional `order_id` | `200` (only if external STT configured & succeeds): `{transcript, detected_locale, provider, raw_confidence:float\|null}` | `413 PAYLOAD_TOO_LARGE`, `422`, `503 PROVIDER_UNAVAILABLE` (`"Voice provider key not set"` when keyless) |
| `POST /api/events/confirm` | **Transactional Write** | `{idempotency_key:str, workspace_id?:str, order_id?:str, expected_order_version?:int, operations:[ConfirmedOperation...], confirmed_by_user:true, save_transcript?:false}` | `201` (new order) / `200` (existing order): `{order:OrderHeader, created_events:[WorkEventDTO...], summary:OrderReconciliationSummary, warnings:[WarningDTO...], replayed:bool}` | `400`, `404`, `409 STALE_VERSION \| IDEMPOTENCY_CONFLICT`, `422 AMBIGUOUS_ORDER \| UNSUPPORTED_OPERATION \| VALIDATION_ERROR` |
| `POST /api/events/{id}/correct` | **Transactional Write** | `{idempotency_key:str, workspace_id?:str, expected_order_version:int, replacement_operation:ConfirmedOperation, reason_note?:str, confirmed_by_user:true}` | `200`: `{superseded_event_id:str, new_event:WorkEventDTO, order:OrderHeader, summary:OrderReconciliationSummary, warnings:[WarningDTO...], replayed:bool}` | `404`, `409 IDEMPOTENCY_CONFLICT \| ALREADY_SUPERSEDED \| STALE_VERSION`, `422` |
| `GET /api/summary` | Read-only | Query: `?workspace_id=&period=all\|today\|this_month\|custom&from_date_ist=&to_date_ist=` (`from_date_ist <= to_date_ist`) | `200`: `{workspace_id, today_ist, period_window:{...}, period_summary:PeriodSummary, as_of_standing:AsOfStanding}` | `404`, `422 VALIDATION_ERROR` |
| `GET /api/orders/{id}/receipt` | Read-only (never sends) | Path: `id`; Query: `?workspace_id=&locale=&include_expenses=false&format=json\|text` | `200`: Minimal receipt preview (`receipt_version:order.version`, `generated_at_utc`, `record_source:"worker_reported"`, `terms`, `quantities`, `finances_for_contractor_share`, `optional_personal_expenses_excluded_by_default`, `rendered_text`) | `404` |
| `POST /api/demo/reset` | **Transactional Write** (demo only) | `{workspace_id?:str, seed_mode?:"empty"\|"canonical_demo"}` | `200`: `{workspace_id, workspace_version, seed_mode, seeded_order_id:str\|null}` | `403 DEMO_WORKSPACE_ONLY`, `404`, `422` |
| `DELETE /api/orders/{id}` | **Transactional Write** (privacy) | Path: `id`; Query/Header: `workspace_id`, optional `expected_order_version` | `200`: `{deleted_order_id:str, deleted_events_count:int, workspace_version:int}` | `404`, `409 STALE_VERSION` |
| `DELETE /api/events/{id}` | **Transactional Write** (privacy) | Path: `id`; Query/Header: `workspace_id`, `expected_order_version` | `200`: `{deleted_event_id:str, restored_event_id:str\|null, order:OrderHeader, summary:OrderReconciliationSummary}` | `404`, `409 ALREADY_SUPERSEDED \| STALE_VERSION`, `422` |

**Supporting DTO Contracts (`DiscrepancyFlag`, `WarningDTO`, `work_orders.status`, `F13`/`F14`):**
- `DiscrepancyFlag` (`F10` neutral passbook alert): `{ "code": "OVERDUE_BALANCE" | "UNACCOUNTED_PIECES" | "REWORK_PENDING", "severity": "info" | "caution", "message": "Neutral recorded-fact description ('according to your records...')", "amount_paise": int | null, "quantity": int | null, "agreed_due_date_ist": "YYYY-MM-DD" | null }`. Never accusatory.
- `WarningDTO` (`F13` non-blocking alert): `{ "code": "POSSIBLE_DUPLICATE_PAYMENT", "message": "...", "matching_event_ids": [...] }` — triggered when a `payment_received` entry matches an existing effective payment `(order_id, amount_paise, payment_kind)` on the same `Asia/Kolkata` calendar date (`occurred_date_ist`), allowing distinct genuine payments when confirmed.
- `F14` disambiguation split: `POST /api/voice/parse` returns `200` `{ intent: "clarify", candidate_orders: [...], operations: [...] }` retaining parsed amounts when multiple open orders match; `POST /api/events/confirm` returns `422 AMBIGUOUS_ORDER` if an existing-order update omits `order_id` while `>1` active orders exist.
- `work_orders.status` transitions: `'active'` (default open batch; eligible for `F14` disambiguation) -> `'completed'` (automatically set or eligible when `delivered_qty == assigned_qty` and all pieces accounted/settled, or explicitly updated) -> `'closed'` (archived/settled by worker). `is_overdue` flag evaluates independently on `payment_due_date_ist` and `outstanding_paise > 0`.

---

## 5. Deterministic Calculation Engine & Concurrency Invariants

### 5.1 Single Calculator Rule (No UI Math, No LLM Math)

- **Server Authority**: Every monetary total, piece count, balance, potential value, overdue flag, and hourly rate is calculated exclusively by deterministic Python functions in the backend reconciliation service (`reconciliation.py`).
- **No Second UI Calculator**: Frontend React components display and format server-returned integer paise values (`Intl.NumberFormat("en-IN")` or equivalent Indian digit grouping `₹1,440`) and MUST NOT independently aggregate events, subtract payments, or compute balances.
- **No LLM Arithmetic or SQL Access**: Any optional LLM is strictly limited to untrusted structured draft extraction (`parse`). It has zero database connection, zero SQL execution capability, and its numeric outputs are treated purely as unconfirmed candidate fields subject to deterministic validation and user review.

### 5.2 Exact Paise, Decimal Parsing, Bounds & Units

1. **Integer Paise Representation**:
   - All monetary quantities are stored and manipulated solely as Python `int` paise (`₹1 = 100 paise`, `₹18 = 1800 paise`, `₹18.50 = 1850 paise`). IEEE-754 floating-point (`float`) is prohibited in monetary storage and arithmetic.
2. **Exact Decimal Rupee Parsing**:
   - Rupee inputs accepted as string or normalized decimal are parsed with `decimal.Decimal` (never `float`):
     - Reject `NaN`, `Infinity`, `-Infinity`, scientific exponent notation, malformed separators, or values with **`> 2` fractional decimal places** (e.g., `"18.125"` -> `422 VALIDATION_ERROR`).
     - Multiply exact `Decimal` by `100` and verify exact integer alignment (`(val * 100) % 1 == 0`).
3. **Safe Prototype Numeric Bounds**:
   - `quantity` / `assigned_qty` / `delivered_qty`: integer in `[1, 1_000_000]` (component counts `accepted_qty`, `rework_qty`, `rejected_qty`, `unaccounted_qty` in `[0, 1_000_000]`).
   - `agreed_rate_paise` / `unit_rate_paise`: integer in `[1, 10_000_000]` (`₹0.01` to `₹1,00,000.00` per unit).
   - `amount_paise` (payment, refund, expense): integer in `[1, 100_000_000]` (`₹0.01` to `₹10,00,000.00` per event).
   - Cross-field order total ceiling: `assigned_qty * agreed_rate_paise <= 100_000_000` (`₹10,00,000.00`), ensuring any valid order fits comfortably inside SQLite 64-bit signed `INTEGER` and can be settled by a single bounded payment.
   - `duration_minutes`: integer in `[1, 100_000]` (`<= 1,440` recommended per daily log).
4. **Explicit Unit Rules**:
   - Canonical unit synonyms normalize cleanly at input validation (`"jodi"`, `"pair"`, `"pairs"` -> `"pair"`; `"piece"`, `"pieces"`, `"pcs"`, `"nag"` -> `"piece"`; `"dozen"` -> `"dozen"`; `"bundle"` -> `"bundle"`).
   - All progress/delivery events on an order MUST use the order's canonical unit (`422 VALIDATION_ERROR` with `subcode: "UNIT_MISMATCH"` otherwise).
   - **Explicit Conversion Guard**: Implicit unit conversions (e.g., `dozen -> piece` or `bundle -> pair`) are **rejected** (`422 UNSUPPORTED_OPERATION` / `UNIT_MISMATCH`) unless an explicit conversion factor is configured on the order (not included in MVP P0; requires clarification or matching unit).

### 5.3 UTC Storage & `Asia/Kolkata` Clock Injection

- All event persistence timestamps (`created_at_utc`, `occurred_at_utc`) are stored in ISO-8601 UTC (`...Z`).
- All business calendar dates (`delivery_due_date_ist`, `payment_due_date_ist`, `occurred_date_ist`, relative phrases like `"today"`, `"kal"`, `"Friday"`, `"this month"`) are interpreted strictly in **`ZoneInfo("Asia/Kolkata")`** (`UTC+05:30`).
- **Injectable Clock Interface**:
  - Backend domain services accept an injected `Clock` dependency (`now_utc() -> datetime`, `today_ist() -> date`).
  - Default runtime `SystemClock` reads real system UTC time; automated tests inject deterministic `FixedClock` instances to verify relative dates, month boundaries, and IST midnight overdue transitions without mutating system time.
  - Relative weekday resolution (e.g., `"Friday"`): resolves to the next matching IST calendar date (`>= today_ist`, or explicitly clarifies if ambiguous when spoken on Friday itself), and **always displays and reads back the exact resolved date** (e.g., `2026-12-04`) prior to confirmation.

### 5.4 Concurrency, Atomic Bundles & Idempotency Ordering

All mutations (`POST /api/events/confirm`, `POST /api/events/{id}/correct`, `DELETE /api/orders/{id}`, `DELETE /api/events/{id}`, `POST /api/demo/reset`) execute inside a single SQLite **`BEGIN IMMEDIATE`** transaction (acquiring the writer lock immediately to prevent read-then-write race conditions).

**Mandatory Execution Order inside `BEGIN IMMEDIATE` (`confirm` & `correct`)**:

1. **Idempotency Check FIRST (before `ALREADY_SUPERSEDED` and before `order_version`)**:
   - Compute deterministic SHA-256 `request_hash` over the canonicalized payload (excluding transient metadata, preserving workspace, target id, expected version, operations, and timestamps).
   - Look up `(workspace_id, operation_name, idempotency_key)` in `idempotency_records`.
   - If found and `stored.request_hash == request_hash`: immediately return `stored.response_status` and `stored.response_body` (`replayed: true`) and commit nothing. **Why first?** If an initial commit succeeded (incrementing `order.version` and marking a corrected target `'superseded'`) and the HTTP response dropped before reaching the phone, retrying with the same `idempotency_key` MUST return the original saved success response instead of spuriously failing with `409 STALE_VERSION` or `409 ALREADY_SUPERSEDED`.
   - If found and `stored.request_hash != request_hash`: abort and return **`409 IDEMPOTENCY_CONFLICT`**.
2. **Resource & Supersession State Check**:
   - Verify `workspace` and `order` exist (`404 NOT_FOUND` if missing).
   - For `correct`: verify target event `{id}` exists in that workspace/order and `target_event.status == 'effective'`; if `status == 'superseded'`, abort and return **`409 ALREADY_SUPERSEDED`**.
3. **Optimistic Version Check**:
   - For existing orders (`confirm` on existing order or `correct`): verify `expected_order_version == work_orders.version`. If mismatched, abort and return **`409 STALE_VERSION`** (`details` carries `expected_version` and `current_version`).
4. **Atomic Bundle Validation & Invariant Enforcement**:
   - All operations in an atomic draft bundle (e.g., `progress_added(+35)` + `expense_recorded(₹40)`) are validated sequentially against the projected post-operation state of the order. If **any** operation violates any invariant, the entire transaction rolls back (zero partial writes).
5. **Atomic Commit**:
   - Insert all new `work_events` rows (sharing `bundle_id` if bundled; for `correct`, mark `target_event.status = 'superseded'` and `superseded_by_event_id = new_event.id`, and set `new_event.supersedes_event_id = target_event.id`).
   - Increment `work_orders.version = work_orders.version + 1` and update `updated_at_utc`.
   - Store the response snapshot into `idempotency_records` and `COMMIT`.

**Equal-Value Distinct Payments**: Two genuinely separate payments of the same amount on the same order use two **distinct** `idempotency_key`s and therefore both commit normally (a non-blocking UI/response warning flags nearby identical amounts for worker confirmation per Handoff §10.3 & F13).

### 5.5 Superseding Corrections & Timestamp Preservation

- Corrections NEVER overwrite historical financial rows silently. They mark the prior event `status = 'superseded'` and insert a new `status = 'effective'` event referencing `supersedes_event_id`.
- **Original Timestamp Preservation**: Unless the correction explicitly overrides the occurrence timestamp/date, the new superseding event inherits **`occurred_at_utc`** and **`occurred_date_ist`** from the superseded event. This ensures correcting a mistake from last month does not shift historical earnings/expenses into the current month.
- All ledger aggregations filter strictly on `work_events.status = 'effective'`.

### 5.6 Single-Delivery-Plus-Correction MVP Boundary & Quantity Conservation

- **Progress Invariants**:
  - `progress_added` events support `mode = "delta"` (`"35 completed today"`) or `mode = "cumulative_snapshot"` (`"100 complete so far"` -> converted inside `BEGIN IMMEDIATE` to `delta = target_cumulative - current_completed_qty`; rejected with `422` if `target_cumulative < current_completed_qty`). Ambiguous utterances without delta/cumulative context trigger clarification rather than guessing.
  - Across all effective `progress_added` events on an order: `0 <= total_completed_qty <= current_assigned_qty`, where `remaining_to_complete_qty = current_assigned_qty - total_completed_qty`.
- **Delivery Conservation & MVP Boundary**:
  - Enforced by SQLite partial unique index and application code: **at most ONE effective `delivery_classified` event per order** in the MVP.
  - Conservation invariant: `delivered_qty == accepted_qty + rework_qty + rejected_qty + unaccounted_qty`, all integers `>= 0`, and `delivered_qty <= current_assigned_qty`.
  - If items returned for rework are later accepted (or counts were misreported), the worker updates the order via **`POST /api/events/{delivery_event_id}/correct`** (e.g., changing `80 accepted + 15 rework + 0 rejected + 5 unaccounted` to `90 accepted + 5 rework + 0 rejected + 5 unaccounted`), transferring physical status cleanly without inflating batch size or double-counting.
  - Attempting a second independent `delivery_classified` event via `/api/events/confirm` on an already-delivered order returns **`422 UNSUPPORTED_OPERATION`** instructing the client/user to correct the existing delivery classification or start a separate batch order. Broader multi-shipment / physical rework sub-lot lifecycles remain out of MVP scope and are explicitly disclosed as unsupported.

### 5.7 Historical Rate Preservation & Deductions Policy

- An order's `agreed_rate_paise` is captured at `order_created` and snapped onto rate-sensitive records (`unit_rate_paise`), with `work_orders` storing the synchronized header snapshot (`assigned_qty`, `agreed_rate_paise`, dates, `status`) inside the same `BEGIN IMMEDIATE` transaction whenever `order_created` is confirmed, corrected (`POST /api/events/{order_created_id}/correct`), or restored.
- **Historical Rate Preservation & `order_amended` Boundary**: Changing a piece rate for future batches requires creating a **new work order**. Past accepted deliveries and settled values are NEVER retroactively recomputed under a new rate. Split-rate partial re-pricing within an already-delivered single order (or unimplemented `order_amended` rate splits) returns `422 UNSUPPORTED_OPERATION`.
- **Unexplained Deductions**: Because no approved deduction/penalty model exists in MVP P0, contractor-claimed cuts are recorded neutrally as `discrepancy_noted` items and highlighted beside `outstanding_paise` rather than silently reducing confirmed `accepted_gross_paise` or `outstanding_paise`.

### 5.8 Exact Financial Formulas & Edge Invariants

Let all summations below filter strictly on `work_events.status = 'effective'` for a given `work_order`:

1. **Order Potential & Accepted Value**:
   - `expected_gross_paise = assigned_qty * agreed_rate_paise` *(informational/conditional only)*
   - `accepted_gross_paise = (delivery.accepted_qty * effective_rate_paise)` if effective `delivery_classified` exists, else `0`
   - `rework_potential_paise = (delivery.rework_qty * effective_rate_paise)` if exists, else `0` *(conditional; NEVER included in earned or payable)*
   - `unaccounted_potential_paise = (delivery.unaccounted_qty * effective_rate_paise)` if exists, else `0` *(unresolved; NEVER included in earned or payable)*
   - *(Invariant: `expected_gross_paise`, `accepted_gross_paise`, `outstanding_paise`, `rework_potential_paise`, and `unaccounted_potential_paise` MUST NEVER be summed together as independent assets.)*

2. **Receipts, Refunds, Outstanding vs Advance/Credit**:
   - `gross_received_paise = sum(amount_paise for event_kind == 'payment_received')`
   - `total_refunded_paise = sum(amount_paise for event_kind == 'payment_refunded')`
   - **Projected Post-Operation Refund Bounds**: Across both new confirmations (`POST /api/events/confirm`) and corrections (`POST /api/events/{id}/correct`, excluding the superseded target event from the pre-existing sum), the **resulting projected effective state** MUST satisfy **`0 < total_refunded_after_paise <= gross_received_after_paise`** (i.e., `net_received_after_paise >= 0`; returns `422 VALIDATION_ERROR` with `subcode: "REFUND_EXCEEDS_RECEIVED"` otherwise). This permits increasing an existing refund via `/correct` within total gross receipts while also blocking downward corrections of `payment_received` below already-recorded refunds. Negative inputs (`<= 0`) to `payment_received` are invalid (`422 VALIDATION_ERROR`); refunds must use explicit `payment_refunded`.
   - `net_received_paise = gross_received_paise - total_refunded_paise` *(guaranteed `>= 0`)*
   - `raw_balance_paise = accepted_gross_paise - net_received_paise`
   - **`outstanding_paise = max(raw_balance_paise, 0)`**
   - **`advance_or_credit_paise = max(-raw_balance_paise, 0)`** *(separately surfaces overpayments or pre-acceptance advances rather than clamping away real cash received)*

3. **Worker Expenses, Net Earned & Net Cash**:
   - `expenses_paise = sum(amount_paise for event_kind == 'expense_recorded')`
   - **`net_earned_paise = accepted_gross_paise - expenses_paise`** *(may legitimately be negative before acceptance or when costs exceed accepted work; expenses NEVER reduce `outstanding_paise`)*
   - **`net_cash_paise = net_received_paise - expenses_paise`** *(may legitimately be negative; distinct from `net_earned_paise` and from payment due)*

4. **Overdue Strict IST Boundary**:
   - `is_overdue = (order.payment_due_date_ist is not None) and (today_ist > order.payment_due_date_ist) and (outstanding_paise > 0)`
   - Unknown `payment_due_date_ist` (`None`) -> `is_overdue = False`.
   - On the exact due calendar day (`today_ist == payment_due_date_ist`) -> `is_overdue = False` (becomes overdue only after local `Asia/Kolkata` midnight passes).
   - Fully settled (`outstanding_paise == 0`) -> `is_overdue = False`.

5. **Period Summary vs As-Of Standing Separation (`GET /api/summary`)**:
   - **`period_summary`** filters effective events by each event's own `occurred_date_ist` inside `[from_date_ist, to_date_ist]`:
     - `accepted_gross_paise`: effective `delivery_classified` events whose `occurred_date_ist` falls in the period.
     - `received_paise` / `refunded_paise` / `net_received_paise`: effective `payment_received` / `payment_refunded` events whose `occurred_date_ist` falls in the period.
     - `expenses_paise`: effective `expense_recorded` events whose `occurred_date_ist` falls in the period.
     - `net_earned_paise = period_accepted_gross - period_expenses`
     - `net_cash_paise = period_net_received - period_expenses`
   - **`as_of_standing`** reflects cumulative ledger state across all non-deleted workspace orders as of `today_ist`:
     - **`total_outstanding_paise = sum(order.outstanding_paise for order in orders)`** *(per-order aggregation prevents an advance on Order B from masking unpaid balance owed on Order A)*
     - **`total_advance_or_credit_paise = sum(order.advance_or_credit_paise for order in orders)`**

6. **Effective Hourly Income**:
   - `recorded_minutes = sum(duration_minutes for effective work_time_recorded)` in the matching scope (order or period).
   - If `recorded_minutes > 0`:
     - `effective_hourly_paise = int((Decimal(net_earned_paise * 60) / Decimal(recorded_minutes)).quantize(Decimal("1"), rounding=ROUND_HALF_UP))`
     - `hourly_status = "computed"`
   - If `recorded_minutes == 0` (no working hours recorded):
     - `effective_hourly_paise = null`
     - `hourly_status = "working_hours_not_recorded"`
     - Localized summary text MUST state **`"working hours not recorded"`** (or localized equivalent) and MUST NEVER fabricate `₹0/hr` or guess hours.

---

## 6. Canonical 10-Step Journey & Numeric Oracle Table

All numbers below are synthetic demo values (`Lakshmi`, fictional footwear stitcher persona; `100 pairs × ₹18/pair`). Assume injected test clock `today_ist = 2026-11-28` (Saturday; resolved upcoming `"Friday"` = `2026-12-04`).

### 6.1 Step-by-Step Request / Payload Flow (`F01`–`F18` Traceable)

| Step (`Tests`) | User Action / Utterance | API Call & Key Payload / Bundle | DB Mutation? | Oracle Output State (Integer Paise & ₹) |
|---|---|---|---|---|
| **1 — Onboard** | Select `"Hindi"` (`hi-IN`); accept mic info & synthetic demo disclosure | Client preference (+ optional workspace locale update); no order/event routes called | **No** | `orders: 0`; no ledger rows |
| **2 — Parse Order (`F01`, `F09`)** | *"Mujhe 100 jodi silne ke liye mili hain, 18 rupaye prati jodi, Friday ko dena hai."* | `POST /api/voice/parse` -> `intent: "create_order"`, `resolved_order_id: null`, `operations: [{kind:"order_created", quantity:100, unit:"pair", work_type:"stitching", unit_rate_paise:1800, delivery_due_date_ist:"2026-12-04", payment_due_date_ist:null}]`, `missing_fields: ["payment_due_date_ist", "contractor_alias"]`, `requires_confirmation: true` | **No** | Draft preview `expected_gross: 180000 paise (₹1,800)`; **0 saved orders** |
| **3 — Confirm Order (`F01`, `F02`, `F09`)** | Worker clarifies payment date unknown / optional contractor alias `"Ramesh"` and confirms *"Haan, sahi hai"* | `POST /api/events/confirm` (`idempotency_key: k1`, `operations: [{kind:"order_created", contractor_alias:"Ramesh", quantity:100, unit:"pair", work_type:"stitching", unit_rate_paise:1800, delivery_due_date_ist:"2026-12-04", payment_due_date_ist:null}]`, `confirmed_by_user: true`) | **Yes** (`201`, `order.version = 1`) | Expected `180000 (₹1,800)`; Completed `0`; Remaining `100`; Accepted `0`; Outstanding `0`; Overdue `false` |
| **4 — Atomic Progress + Expense (`F03`, `F14`)** | *"Aaj 35 jodi complete ki aur dhage ke liye 40 rupaye kharch hue."* -> Confirm bundle | `POST /api/voice/parse` -> bundle of 2 ops; `POST /api/events/confirm` (`idempotency_key: k2`, `order_id`, `expected_order_version: 1`, `operations: [{kind:"progress_added", mode:"delta", quantity:35}, {kind:"expense_recorded", amount_paise:4000, note:"dhaga/thread"}]`, `confirmed_by_user: true`) | **Yes** (`200`, atomic `bundle_id`, `order.version = 2`) | Completed `35`; **Remaining `65`**; Expenses `4000 (₹40)`; Net earned **`-4000 (-₹40)`**; Net cash **`-4000 (-₹40)`** |
| **5 — Finish Progress (`F04`)** | *"Baaki 65 jodi bhi complete ho gayi."* -> Confirm | `POST /api/events/confirm` (`idempotency_key: k3`, `order_id`, `expected_order_version: 2`, `operations: [{kind:"progress_added", mode:"delta", quantity:65}]`, `confirmed_by_user: true`) | **Yes** (`200`, `order.version = 3`) | **Completed `100` (complete)**; Remaining `0`; same order (NOT a second order); Expenses `4000 (₹40)` |
| **6 — Delivery Classification (`F05`, `F12`)** | *"100 jodi de di, 80 accept hui, 15 correction ke liye wapas mili."* -> Confirm | `POST /api/voice/parse` detects `100 - 80 - 15 = 5 unaccounted`; `POST /api/events/confirm` (`idempotency_key: k4`, `order_id`, `expected_order_version: 3`, `operations: [{kind:"delivery_classified", delivered_qty:100, accepted_qty:80, rework_qty:15, rejected_qty:0, unaccounted_qty:5}]`, `confirmed_by_user: true`) | **Yes** (`200`, `order.version = 4`) | Delivered `100 = 80 accepted + 15 rework + 0 rejected + 5 unaccounted`; Accepted gross `144000 (₹1,440)`; Outstanding `144000 (₹1,440)`; Rework potential `27000 (₹270)`; Unaccounted potential `9000 (₹90)`; Net earned `140000 (₹1,400)`; Net cash `-4000 (-₹40)` |
| **7 — Payment Received (`F06`, `F08`, `F13`)** | *"Mujhe 1,000 rupaye mile."* -> Confirm | `POST /api/events/confirm` (`idempotency_key: k5`, `order_id`, `expected_order_version: 4`, `operations: [{kind:"payment_received", amount_paise:100000, payment_kind:"partial"}]`, `confirmed_by_user: true`) | **Yes** (`200`, `order.version = 5`) | Received `100000 (₹1,000)`; Accepted gross `144000 (₹1,440)`; **Outstanding `44000 (₹440)`**; Advance/credit `0`; Rework potential `27000 (₹270)`; Unaccounted potential `9000 (₹90)`; Expenses `4000 (₹40)`; **Net earned `140000 (₹1,400)`**; **Net cash `96000 (₹960)`** |
| **8 — Balance Query (`F06`, `F10`)** | *"Mera kitna paisa baaki hai?"* | `POST /api/voice/parse` (`intent: "query_balance"`) + `GET /api/orders/{id}` | **No** | Identical to Step 7; localized reply reads ₹440 accepted balance separately from 15 rework (`₹270`) and 5 unaccounted (`₹90`) |
| **9 — Earnings & Hourly Query (`F07`)** | *"Is mahine maine kitna kamaya?"* | `POST /api/voice/parse` (`intent: "query_summary"`) + `GET /api/summary?period=this_month` | **No** | `accepted_gross_paise: 144000 (₹1,440)`, `expenses_paise: 4000 (₹40)`, `net_earned_paise: 140000 (₹1,400)`, `net_cash_paise: 96000 (₹960)`, `as_of_standing.total_outstanding_paise: 44000 (₹440)`, `recorded_minutes: 0`, `effective_hourly_paise: null`, `hourly_status: "working_hours_not_recorded"` (**hourly omitted**) |
| **10 — Correction, Cancel, Restart & Receipt (`F11`, `F16`, `F17`, `F18`)** | (a) Self-correct draft `"100 nahi, 120 jodi"` -> replaces to `120` (not `220`) and cancel draft; (b) Restart container & re-query `GET /api/orders/{id}`; (c) *"Iska hisaab bhejo."* | (a) `POST /api/voice/parse` (`correct_draft`), user clicks Cancel (no confirm call); (b) `docker compose restart` -> `GET /api/orders/{id}`; (c) `GET /api/orders/{id}/receipt` | **No** | (a) Ledger unchanged (`version = 5`); (b) All Step 7–9 oracle amounts survive restart; (c) Receipt preview shows `worker_reported`, `80/15/0/5`, `₹1,440`, `₹1,000`, `₹440` with explicit share permission prompt (never auto-sent) |

### 6.2 Canonical Numeric Oracle Verification Matrix

| Metric | Step 3 (Order) | Step 4 (+35 & ₹40) | Step 5 (+65) | Step 6 (Delivery) | Step 7 (₹1,000 Paid) |
|---|---|---|---|---|---|
| `order.version` | `1` | `2` | `3` | `4` | `5` |
| `assigned_qty` | `100` | `100` | `100` | `100` | `100` |
| `agreed_rate_paise` | `1800` (`₹18`) | `1800` (`₹18`) | `1800` (`₹18`) | `1800` (`₹18`) | `1800` (`₹18`) |
| `expected_gross_paise` | `180000` (`₹1,800`) | `180000` (`₹1,800`) | `180000` (`₹1,800`) | `180000` (`₹1,800`) | `180000` (`₹1,800`) |
| `completed_qty` / `remaining` | `0` / `100` | `35` / `65` | `100` / `0` | `100` / `0` | `100` / `0` |
| `delivered` (`acc/rew/rej/unacc`) | `0` (`0/0/0/0`) | `0` (`0/0/0/0`) | `0` (`0/0/0/0`) | `100` (`80/15/0/5`) | `100` (`80/15/0/5`) |
| `accepted_gross_paise` | `0` (`₹0`) | `0` (`₹0`) | `0` (`₹0`) | `144000` (`₹1,440`) | **`144000` (`₹1,440`)** |
| `net_received_paise` | `0` (`₹0`) | `0` (`₹0`) | `0` (`₹0`) | `0` (`₹0`) | **`100000` (`₹1,000`)** |
| `outstanding_paise` | `0` (`₹0`) | `0` (`₹0`) | `0` (`₹0`) | `144000` (`₹1,440`) | **`44000` (`₹440`)** |
| `advance_or_credit_paise` | `0` (`₹0`) | `0` (`₹0`) | `0` (`₹0`) | `0` (`₹0`) | `0` (`₹0`) |
| `rework_potential_paise` | `0` (`₹0`) | `0` (`₹0`) | `0` (`₹0`) | `27000` (`₹270`) | **`27000` (`₹270`)** |
| `unaccounted_potential_paise` | `0` (`₹0`) | `0` (`₹0`) | `0` (`₹0`) | `9000` (`₹90`) | **`9000` (`₹90`)** |
| `expenses_paise` | `0` (`₹0`) | `4000` (`₹40`) | `4000` (`₹40`) | `4000` (`₹40`) | **`4000` (`₹40`)** |
| `net_earned_paise` | `0` (`₹0`) | `-4000` (`-₹40`) | `-4000` (`-₹40`) | `140000` (`₹1,400`) | **`140000` (`₹1,400`)** |
| `net_cash_paise` | `0` (`₹0`) | `-4000` (`-₹40`) | `-4000` (`-₹40`) | `-4000` (`-₹40`) | **`96000` (`₹960`)** |
| `is_overdue` | `false` | `false` | `false` | `false` | `false` |
| `effective_hourly_paise` | `null` (omitted) | `null` (omitted) | `null` (omitted) | `null` (omitted) | `null` (`"working hours not recorded"`) |

---

## 7. Voice & Optional Provider Adapter Interfaces

### 7.1 Provider Interfaces & Keyless Defaults

All speech and parsing integrations sit behind strict, swappable adapter contracts so no provider SDK leaks into domain arithmetic or SQLite persistence:

| Interface | Signature & Data Boundary | Keyless Default (Out-of-the-Box) | Optional External Provider Mode |
|---|---|---|---|
| **`transcribe(audio, locale)`** *(Server upload STT)* | `transcribe(audio: AudioPayload, locale: LocaleCode) -> TranscribeResult` (`transcript`, `detected_locale`, `provider`, `raw_confidence: float \| null`) | **`NullUploadSTTProvider`**: Returns `ProviderUnavailableError` -> HTTP `503 PROVIDER_UNAVAILABLE` (`"Voice provider key not set"`). Live microphone capture runs directly via browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) when supported. **Browser live recognition is NOT an adapter for prerecorded offline blobs**: queued offline recordings offer audio playback + manual transcript entry or live re-dictation unless an upload STT provider is configured. | Optional server adapter enabled lazily if `OPTIONAL_SPEECH_API_KEY` is configured (`PENDING` provider selection/access). Enforces payload size/duration limits and timeouts; returns `null` confidence if provider omits it. |
| **`speak(text, locale)`** *(Speech output TTS)* | Client `TTSAdapter.speak(text: string, locale: LocaleCode) -> PlaybackOutcome` | **Browser `window.speechSynthesis`**: Inspects `speechSynthesis.getVoices()` for the exact target locale. Pauses mic recognition during playback; never autoplays on page load; provides `Stop`, `Mute`, and `Replay`. If no matching locale voice is installed, displays clear localized text and marks speech playback unavailable (**never** silently speaks English as if it were Hindi/Tamil/Kannada). | Optional server/cloud TTS adapter only if configured in future; optional TTS failure degrades silently to readable localized text. |
| **`parse(text, context)`** *(Intent & slot extraction)* | `parse(text: str, context: ParseContext) -> ParsedDraftResponse` (`intent`, `operations`, `missing_fields`, `uncertain_fields`, `candidate_orders`, `requires_confirmation: true`) | **`DeterministicRuleParser`**: Keyless rule, glossary, Indian numeric, transliteration, and IST relative-date parser supporting documented variants across Hindi/Hinglish, chosen South Indian locale (`ta-IN` provisional / `kn-IN` pending speaker test), and `en-IN`, plus full touch/text structured draft entry. | **`OptionalLLMParserAdapter`**: Lazy-loaded only if `OPTIONAL_LLM_API_KEY` is set. Strict schema validation + timeout + size caps. Treated as untrusted text extraction only (zero SQL/math); falls back cleanly to `DeterministicRuleParser` on error/timeout. |

### 7.2 Voice State Machine & Audio Lifecycle Rules

- **Explicit Voice States**: `Idle` -> `Permission/Listening` -> `Understanding` -> `Clarifying` -> `Confirming` -> `Saving` -> `Saved`, with recovery/exit states `Error`, `Cancelled`, `Unsupported`, and `OfflineQueued` (displayed in UI as `Offline queued`).
- **Stale Callback & Hardware Guard**: Every mic capture mints a monotonic `session_id`. Cancelling, switching tabs, or unmounting stops `MediaStream` tracks and recognition listeners immediately and discards any late callbacks with mismatched `session_id`.
- **Sample Fallback Labeling**: Any demo/sample transcript helper button in UI or testing MUST be visibly labeled **`"Sample input — not live speech"`** and MUST never be represented as microphone recognition.
- **Language Target vs Tested Honesty**: Target locales from Activity 2 are `hi-IN`, `kn-IN`, `ta-IN`, `te-IN`, `mr-IN`, and `en-IN`. P0 prioritizes `hi-IN` (Hindi/Hinglish), one team-tested South Indian locale (`ta-IN` provisional or `kn-IN`), and `en-IN` fallback. UI translation, deterministic parser coverage, browser STT availability, and TTS voice availability MUST be tracked and disclosed separately (`PENDING` live speaker verification).

### 7.3 Unambiguous Clarification & Explicit Unsupported-Operation Policy

1. **Mandatory Clarification Rules (Never Guess Silently)**:
   - **Multiple plausible orders**: When an order-scoped utterance omits order identity and >1 open order exists, return `intent: "clarify"` (or `422 AMBIGUOUS_ORDER`) listing `candidate_orders` and retain extracted draft amounts until the worker picks an order.
   - **Missing/uncertain critical values**: Ask a single narrow question for the missing/uncertain field while preserving already-extracted fields. Optional fields (`payment_due_date_ist`, `contractor_alias`) may remain explicitly unknown (`null`).
   - **Ambiguous cumulative vs delta progress**: If existing progress > 0 and `"35"` lacks clear delta/total phrasing (`"today"`/`"aur"` vs `"total"`/`"so far"`), return `clarify` asking whether `35` is newly completed or total completed.
   - **Draft protection & non-assent**: An active unconfirmed draft blocks silent replacement by unrelated speech. Silence, timeouts, background noise, or `"maybe"` NEVER confirm saves.
   - **Two-failure circuit breaker**: After 2 consecutive recognition/clarification failures on the same step, offer large visual option buttons, structured touch/text fields, or `Cancel` while keeping previously captured fields.
   - **Stable reply language**: English loanwords (`"pieces"`, `"complete"`, `"payment"`, `"Friday"`) MUST NOT switch the worker's selected reply language.

2. **Explicit Unsupported-Operation Policy**:
   - Operations outside the frozen P0 ledger boundary—including implicit unit conversions without configured factors, retroactive mid-order rate splits, second independent deliveries without correcting the existing delivery, automatic contractor-dispute deductions, automated WhatsApp/SMS sends, or real money transfers—MUST return an explicit non-mutating `unsupported` intent or HTTP `422 UNSUPPORTED_OPERATION` with a plain localized explanation and safe next step (e.g., correct the existing delivery or open a new batch order). Never coerce, approximate, or fabricate success.

---

## 8. Open Risks & Initial Verification Gates (`NOT RUN`)

- **Separate Round 2 brief compatibility**: `UNVERIFIED` until/unless an official separate Round 2 problem statement is obtained; keep domain routes and adapters modular.
- **Actual speaker & browser STT/TTS test coverage**: `PENDING` identification of Hindi/Hinglish and Tamil/Kannada test speakers and supported Android/desktop browser testing.
- **Docker cold start & toolchain checks**: `NOT RUN` (exact pinned Dockerfile image digests and `requirements.txt` / `package-lock.json` versions to be verified against official docs during container foundation build).
