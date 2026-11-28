# KaamGawah — Bolti Passbook: M2 API & Reconciliation Contracts

**Status:** Authoritative M2 Backend, M3 Frontend & M4 Parser Integration Reference  
**Frozen Grounding:** `docs/architecture.md` (§§2–7), `docs/DECISIONS.md` (`ADR-002`–`ADR-012`), `backend/app/migrations/001_initial_schema.sql`, `backend/app/errors.py`, `backend/app/schemas.py`  
**Currency & Timezone:** All monetary fields are integer **paise** (`₹1 = 100 paise`; IEEE-754 `float` prohibited). All event timestamps are UTC ISO-8601 (`...Z`); all business calendar dates and period windows are **`Asia/Kolkata` (`IST`, UTC+05:30)** (`YYYY-MM-DD`).

---

## 1. Global Transport, Routing & Error Envelope

### 1.1 Origin, Content Types & Defaults

- **Single Origin:** FastAPI serves `/api/*` and the compiled React PWA from `0.0.0.0:8000` (mapped to host `http://localhost:3000`).
- **Route Precedence:** Exact `/api/*` endpoints -> `/api/{path:path}` catch-all returning JSON `404 API_ROUTE_NOT_FOUND` -> static `/assets/*` (strict `404` if missing) -> SPA `index.html` fallback. `/api/*` **never** returns HTML.
- **Content-Type:** UTF-8 `application/json` for all endpoints except:
  - `POST /api/voice/transcribe` (`multipart/form-data`)
  - `GET /api/orders/{id}/receipt?format=text` (`text/plain; charset=utf-8` when `format=text`)
- **Body Limits (`BodySizeLimitMiddleware`):** `1,048,576` bytes (`1 MiB`) for JSON requests; `10,485,760` bytes (`10 MiB`) for multipart audio uploads. Exceeding either returns `413 PAYLOAD_TOO_LARGE`.
- **Workspace Default:** In single-workspace local prototype mode, omitting `workspace_id` defaults to `"ws_demo_default"` (`is_demo = 1`, `locale = "hi-IN"`).
- **M1 Baseline Endpoints (Existing):** `GET /api/health` and `GET /api/capabilities` remain unchanged per `backend/app/schemas.py`.

### 1.2 Standard JSON Error Envelope

Every non-2xx `/api/*` response (domain errors, Pydantic `RequestValidationError`, `HTTPException`, unmatched `/api/*`, unhandled `500`) uses this exact envelope and sets the `X-Request-ID` response header:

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
    "request_id": "req_a1b2c3d4e5f6"
  }
}
```

| Field | Type | Contract |
|---|---|---|
| `error.code` | `string` | Stable `UPPER_SNAKE_CASE` machine-readable code. |
| `error.message` | `string` | Safe human-readable summary (no stack traces, SQL, or secrets). |
| `error.details` | `object` | Structured context (`{}` when empty, never `null`). |
| `error.retryable` | `boolean` | `true` only if repeating the exact request unchanged may reasonably succeed. |
| `error.request_id` | `string` | Per-request correlation ID (`req_<12hex>` or validated incoming `X-Request-ID`). |

### 1.3 Canonical Error Codes & `VALIDATION_ERROR` Subcodes

| HTTP | `error.code` | `retryable` | Trigger & Required `error.details` |
|---|---|---|---|
| `400` | `MALFORMED_REQUEST` | `false` | Invalid JSON, bad `Content-Type`, invalid `Content-Length`, or missing multipart body. `details: { "reason": string }` |
| `403` | `DEMO_WORKSPACE_ONLY` | `false` | `POST /api/demo/reset` called on a workspace with `is_demo != 1`. `details: { "workspace_id": string }` |
| `404` | `API_ROUTE_NOT_FOUND` | `false` | Unmatched `/api/*` path. `details: { "path": string }` |
| `404` | `NOT_FOUND` | `false` | Missing `workspace`, `order`, or `event`. `details: { "resource": "workspace" \| "order" \| "event", "id": string }` |
| `409` | `STALE_VERSION` | `false` | `expected_order_version` (or `expected_workspace_version`) mismatches current DB `version`. `details: { "order_id": string, "expected_version": int, "current_version": int }` (or `workspace_id`). Client refreshes order and requires fresh user review. |
| `409` | `IDEMPOTENCY_CONFLICT` | `false` | Same `(workspace_id, operation_name, idempotency_key)` sent with a **different** SHA-256 `request_hash`. `details: { "idempotency_key": string }` |
| `409` | `ALREADY_SUPERSEDED` | `false` | `POST /api/events/{id}/correct` or `DELETE /api/events/{id}` targets an event already in `status = 'superseded'` (checked **after** idempotency replay). `details: { "event_id": string, "superseded_by_event_id": string \| null }` |
| `413` | `PAYLOAD_TOO_LARGE` | `false` | Body exceeds `max_json_body_bytes` or `max_upload_bytes`. `details: { "max_bytes": int }` |
| `422` | `VALIDATION_ERROR` | `false` | Schema, decimal, range, confirmation, conservation, refund, unit, date, or delete-invariant violation. `details: { "field_errors": [{ "field": string, "subcode": string, "message": string }] }` |
| `422` | `AMBIGUOUS_ORDER` | `false` | `POST /api/events/confirm` targets an existing-order update without `order_id` while `> 1` `active` orders exist. `details: { "candidate_orders": [{ "order_id": string, "work_type": string, "contractor_alias": string \| null, "version": int }] }` |
| `422` | `UNSUPPORTED_OPERATION` | `false` | Action outside MVP P0 scope (second independent `delivery_classified` on an order, unconfigured unit conversion such as `dozen`->`pair`, split-rate `order_amended`, deferred `F15` rework resubmission, unsupported voice intent). `details: { "operation": string, "suggestion": string }` |
| `429` | `RATE_LIMITED` | `true` | Optional upstream STT/LLM rate limit (`429`). `details: { "provider": string, "fallback": "deterministic_or_manual" }` |
| `503` | `PROVIDER_UNAVAILABLE` | `false` (`not_configured`) / `true` (`timeout`\|`upstream_error`) | Keyless `POST /api/voice/transcribe` (`reason: "not_configured"`, message `"Voice provider key not set"`), or optional provider failure. `details: { "provider": string, "reason": "not_configured" \| "timeout" \| "upstream_error", "fallback": "manual_transcript_or_touch" }` |
| `503` | `DATABASE_UNAVAILABLE` | `true` | SQLite unreadable/unwritable. `details: { "reason": "db_unavailable" }` |
| `500` | `INTERNAL_ERROR` | `true` | Unhandled server exception. `details: {}` |

**`VALIDATION_ERROR` `field_errors[].subcode` Values:**

| `subcode` | When Emitted |
|---|---|
| `QUANTITY_CONSERVATION_ERROR` | `delivery_classified`: `delivered_qty != accepted_qty + rework_qty + rejected_qty + unaccounted_qty` (e.g., `accepted + rework + rejected > delivered`). |
| `REFUND_EXCEEDS_RECEIVED` | Projected post-operation state has `total_refunded_after_paise > gross_received_after_paise` (includes new `payment_refunded`, upward correction of `payment_refunded`, downward correction of `payment_received`, or `DELETE` of a `payment_received` that leaves refunds exceeding receipts). |
| `UNIT_MISMATCH` | Operation `unit` differs from target order's `unit` without an explicit configured conversion. |
| `CONFIRMATION_REQUIRED` | `confirmed_by_user` is missing or not `true` on a write mutation. |
| `INVALID_DECIMAL_SCALE` | Decimal rupee input has `> 2` fractional digits, `NaN`, `Infinity`, exponent notation, or non-numeric characters. |
| `OUT_OF_RANGE` | Value violates bounds (`qty` not in `[1, 1_000_000]`, component counts not in `[0, 1_000_000]`, `rate` not in `[1, 10_000_000]`, `amount_paise` not in `[1, 100_000_000]`, `assigned_qty * agreed_rate_paise > 100_000_000`, `duration_minutes` not in `[1, 100_000]`). |
| `PROGRESS_EXCEEDS_ASSIGNED` | Projected `completed_qty > assigned_qty`. |
| `DELIVERY_EXCEEDS_ASSIGNED` | `delivered_qty > assigned_qty`. |
| `DECREASED_CUMULATIVE_PROGRESS` | `progress_added` with `mode: "cumulative_snapshot"` where `quantity < current_completed_qty`. |
| `INVALID_DATE_RANGE` | Malformed `YYYY-MM-DD` date or `from_date_ist > to_date_ist`. |
| `ORDER_CREATED_DELETE_UNSUPPORTED` | `DELETE /api/events/{id}` targeted an `order_created` event (caller must use `DELETE /api/orders/{id}`). |
| `SCHEMA_ERROR` | FastAPI/Pydantic structural validation error (missing required field, wrong type, unknown enum/extra field). |

---

## 2. Shared Data Models & Deterministic Formulas

### 2.1 Bounds, Units & Exact Decimal Parsing (`ADR-004`)

- **Canonical Units:** `"pair"` (`jodi`, `jode`, `pair`, `pairs`), `"piece"` (`piece`, `pieces`, `pcs`, `pc`, `nag`), `"dozen"` (`dozen`, `dozens`, `darjan`), `"bundle"` (`bundle`, `bundles`). Synonyms normalize to the canonical string on input; implicit cross-unit conversions (`dozen` <-> `piece`, `pair` <-> `piece`, `bundle` <-> `pair`) are rejected (`UNIT_MISMATCH` / `UNSUPPORTED_OPERATION`).
- **Bounds:**
  - `assigned_qty`, `progress_added.quantity`, `delivered_qty`: integer `1..1,000,000`.
  - `accepted_qty`, `rework_qty`, `rejected_qty`, `unaccounted_qty`: integer `0..1,000,000`.
  - `agreed_rate_paise`, `unit_rate_paise`: integer `1..10,000,000` (`₹0.01`–`₹1,00,000.00`).
  - `amount_paise` (payment, refund, expense): integer `1..100,000,000` (`₹0.01`–`₹10,00,000.00`).
  - Order total ceiling: `assigned_qty * agreed_rate_paise <= 100,000,000` (`₹10,00,000.00`).
  - `duration_minutes`: integer `1..100,000`.
- **Exact Rupee String Helper (for parser / optional decimal text):** Parse via `decimal.Decimal`, reject `NaN`/`Inf`/scientific notation/`>2` fractional digits (`422 INVALID_DECIMAL_SCALE`), multiply by `100` to exact `int`.

### 2.2 Core DTO Shapes

#### `OrderHeader`
```json
{
  "id": "ord_01J...",
  "workspace_id": "ws_demo_default",
  "contractor_id": "ctr_01J...",
  "contractor_alias": "Ramesh",
  "work_type": "stitching",
  "unit": "pair",
  "assigned_qty": 100,
  "agreed_rate_paise": 1800,
  "delivery_due_date_ist": "2026-12-04",
  "payment_due_date_ist": null,
  "status": "active",
  "is_demo_seed": false,
  "version": 5,
  "created_at_utc": "2026-11-28T06:00:00Z",
  "updated_at_utc": "2026-11-28T09:15:00Z"
}
```
*(`status` is `"active" | "completed" | "closed"`.)*

#### `OrderReconciliationSummary`
All metrics are computed server-side in `reconciliation.py` strictly over `work_events.status = 'effective'` for the order:
```json
{
  "assigned_qty": 100,
  "agreed_rate_paise": 1800,
  "expected_gross_paise": 180000,
  "completed_qty": 100,
  "remaining_to_complete_qty": 0,
  "delivered_qty": 100,
  "accepted_qty": 80,
  "rework_qty": 15,
  "rejected_qty": 0,
  "unaccounted_qty": 5,
  "accepted_gross_paise": 144000,
  "gross_received_paise": 100000,
  "total_refunded_paise": 0,
  "net_received_paise": 100000,
  "outstanding_paise": 44000,
  "advance_or_credit_paise": 0,
  "rework_potential_paise": 27000,
  "unaccounted_potential_paise": 9000,
  "expenses_paise": 4000,
  "net_earned_paise": 140000,
  "net_cash_paise": 96000,
  "recorded_minutes": 0,
  "effective_hourly_paise": null,
  "hourly_status": "working_hours_not_recorded",
  "is_overdue": false,
  "has_delivery_classified": true,
  "discrepancy_count": 0
}
```

**Exact Formulas (`ADR-005`, `ADR-008`, `ADR-009`):**
- `expected_gross_paise = assigned_qty * agreed_rate_paise` *(informational only)*
- `accepted_gross_paise = accepted_qty * agreed_rate_paise` (`0` if no effective `delivery_classified`)
- `rework_potential_paise = rework_qty * agreed_rate_paise` *(conditional; never in earned/outstanding)*
- `unaccounted_potential_paise = unaccounted_qty * agreed_rate_paise` *(unresolved; never in earned/outstanding)*
- `net_received_paise = gross_received_paise - total_refunded_paise` *(guaranteed `>= 0`)*
- `raw_balance_paise = accepted_gross_paise - net_received_paise`
- `outstanding_paise = max(raw_balance_paise, 0)`
- `advance_or_credit_paise = max(-raw_balance_paise, 0)`
- `net_earned_paise = accepted_gross_paise - expenses_paise` *(can be negative)*
- `net_cash_paise = net_received_paise - expenses_paise` *(can be negative; expenses never reduce `outstanding_paise`)*
- `is_overdue = (payment_due_date_ist != null) && (today_ist > payment_due_date_ist) && (outstanding_paise > 0)`
- `effective_hourly_paise`: when `recorded_minutes > 0`, `round_half_up(net_earned_paise * 60 / recorded_minutes)` with `hourly_status = "computed"`; when `recorded_minutes == 0`, `null` with `hourly_status = "working_hours_not_recorded"` (never `0`).

#### `WorkEventDTO`
```json
{
  "id": "evt_01J...",
  "workspace_id": "ws_demo_default",
  "order_id": "ord_01J...",
  "bundle_id": "bnd_01J...",
  "event_kind": "progress_added",
  "status": "effective",
  "supersedes_event_id": null,
  "superseded_by_event_id": null,
  "quantity": 35,
  "delivered_qty": null,
  "accepted_qty": null,
  "rework_qty": null,
  "rejected_qty": null,
  "unaccounted_qty": null,
  "amount_paise": null,
  "unit_rate_paise": null,
  "payment_kind": null,
  "duration_minutes": null,
  "source": "worker_reported",
  "note": null,
  "raw_transcript": null,
  "occurred_at_utc": "2026-11-28T07:30:00Z",
  "occurred_date_ist": "2026-11-28",
  "created_at_utc": "2026-11-28T07:30:00Z"
}
```

#### `DiscrepancyFlag` & `WarningDTO`
- **`DiscrepancyFlag` (`F10` neutral passbook flag):**
  `{ "code": "OVERDUE_BALANCE" | "UNACCOUNTED_PIECES" | "REWORK_PENDING" | "DISCREPANCY_NOTED", "severity": "info" | "caution", "message": string, "amount_paise": int | null, "quantity": int | null, "agreed_due_date_ist": string | null }`
- **`WarningDTO` (`F13` non-blocking alert):**
  `{ "code": "POSSIBLE_DUPLICATE_PAYMENT", "message": string, "matching_event_ids": [string] }` — emitted when a `payment_received` event matches an existing effective payment `(order_id, amount_paise, payment_kind)` on the same `occurred_date_ist`.

---

## 3. Authoritative M2 Ledger Endpoints

### 3.1 `GET /api/orders` (Read-Only)

Lists workspace orders with their computed reconciliation summaries and neutral discrepancy flags.

- **Query Parameters:**
  - `workspace_id` (`string`, optional, default `"ws_demo_default"`)
  - `status` (`"active" | "completed" | "closed" | "all"`, optional, default `"all"`)
- **Response `200 OK`:**
```json
{
  "workspace_id": "ws_demo_default",
  "workspace_version": 5,
  "today_ist": "2026-11-28",
  "orders": [
    {
      "order": { "...OrderHeader" },
      "summary": { "...OrderReconciliationSummary" },
      "flags": [
        {
          "code": "UNACCOUNTED_PIECES",
          "severity": "caution",
          "message": "According to your records, 5 pairs are marked unaccounted.",
          "amount_paise": 9000,
          "quantity": 5,
          "agreed_due_date_ist": null
        }
      ]
    }
  ]
}
```
- **Errors:** `404 NOT_FOUND` (`workspace`), `422 VALIDATION_ERROR` (invalid `status`).

---

### 3.2 `GET /api/orders/{id}` (Read-Only)

Returns full order header, reconciliation summary, discrepancy flags, and chronological event history (including both `effective` and `superseded` rows for audit transparency).

- **Path:** `id` (`order_id`)
- **Query:** `workspace_id` (`string`, optional, default `"ws_demo_default"`)
- **Response `200 OK`:**
```json
{
  "order": { "...OrderHeader" },
  "summary": { "...OrderReconciliationSummary" },
  "flags": [ "...DiscrepancyFlag[]" ],
  "events": [ "...WorkEventDTO[]" ]
}
```
- **Errors:** `404 NOT_FOUND` (`workspace` or `order`).

---

### 3.3 `POST /api/events/confirm` (Transactional Write)

Validates and commits a user-reviewed single operation or atomic multi-action bundle inside a single SQLite `BEGIN IMMEDIATE` transaction (`ADR-006`).

#### Execution Order inside `BEGIN IMMEDIATE`
1. **Idempotency FIRST:** Compute canonical SHA-256 `request_hash` over `(workspace_id, order_id, expected_order_version, operations, save_transcript, raw_transcript)`. Look up `(workspace_id, 'events_confirm', idempotency_key)` in `idempotency_records`.
   - Found & matching `request_hash` -> return stored `response_status` and body with `"replayed": true` without mutating DB (even if `order.version` has since incremented).
   - Found & mismatched `request_hash` -> abort with `409 IDEMPOTENCY_CONFLICT`.
2. **Confirmation & Target Resolution:** Require `confirmed_by_user === true` (`422 CONFIRMATION_REQUIRED`). If creating a new order (`operations` starts with `order_created`), `order_id` must be `null`/omitted. If updating an existing order: resolve `order_id`, or if omitted and exactly `1` `active` order exists use it, else if `>1` `active` orders exist abort with `422 AMBIGUOUS_ORDER` (or `404 NOT_FOUND` if `0` active orders or unknown `order_id`).
3. **Optimistic Version Check:** For existing-order updates, verify `expected_order_version == work_orders.version` (`409 STALE_VERSION` on mismatch).
4. **Intra-Bundle Validation:** Sequentially project all operations in `operations` (`1..20`). Any invariant failure rolls back the entire transaction.
5. **Atomic Commit:** Insert `work_events` (`source = "worker_reported"`, shared `bundle_id` if `len(operations) > 1`), create/update `work_orders` (increment `version` on existing order; set `version = 1` on new order), evaluate `F13` `POSSIBLE_DUPLICATE_PAYMENT` warnings, persist `idempotency_records`, `COMMIT`.

#### Request Payload
*(All ledger schemas enforce `extra="forbid"`.)*
```json
{
  "idempotency_key": "op_9f8e7d6c-1234-4abc-8def-0123456789ab",
  "workspace_id": "ws_demo_default",
  "order_id": "ord_01J...",
  "expected_order_version": 1,
  "confirmed_by_user": true,
  "save_transcript": false,
  "raw_transcript": null,
  "operations": [
    {
      "kind": "progress_added",
      "mode": "delta",
      "quantity": 35,
      "occurred_at_utc": "2026-11-28T07:30:00Z",
      "note": null
    },
    {
      "kind": "expense_recorded",
      "amount_paise": 4000,
      "note": "dhaga/thread",
      "occurred_at_utc": "2026-11-28T07:30:00Z"
    }
  ]
}
```
*(Note: `raw_transcript` is persisted ONLY when `save_transcript: true`; otherwise stored as `NULL`.)*

#### `ConfirmedOperation` Discriminated Union (`kind`)

| `kind` | Required Fields | Optional Fields & Rules |
|---|---|---|
| `order_created` | `work_type: str`, `unit: CanonicalUnit`, `quantity: int` (`1..1_000_000`), `unit_rate_paise: int` (`1..10_000_000`) | `contractor_alias?: str \| null`, `delivery_due_date_ist?: YYYY-MM-DD \| null`, `payment_due_date_ist?: YYYY-MM-DD \| null`, `note?: str \| null`, `occurred_at_utc?: str`. Must be the sole creation event (at most 1 effective `order_created` per order). Enforces `quantity * unit_rate_paise <= 100_000_000`. |
| `progress_added` | `quantity: int` (`1..1_000_000`) | `mode?: "delta" \| "cumulative_snapshot"` (default `"delta"`), `note?: str \| null`, `occurred_at_utc?: str`. Server converts `cumulative_snapshot` to `delta = quantity - current_completed_qty` (`422 DECREASED_CUMULATIVE_PROGRESS` if `< current`; `422 PROGRESS_EXCEEDS_ASSIGNED` if `> assigned_qty`). |
| `delivery_classified` | `delivered_qty: int`, `accepted_qty: int` | `rework_qty?: int` (default `0`), `rejected_qty?: int` (default `0`), `unaccounted_qty?: int \| null` (computed if omitted when `delivered_qty >= accepted + rework + rejected`), `note?: str \| null`, `occurred_at_utc?: str`. **MVP boundary:** `422 UNSUPPORTED_OPERATION` if order already has an effective `delivery_classified`. Must satisfy `delivered_qty == accepted + rework + rejected + unaccounted` (`QUANTITY_CONSERVATION_ERROR`) and `delivered_qty <= assigned_qty` (`DELIVERY_EXCEEDS_ASSIGNED`). |
| `payment_received` | `amount_paise: int` (`1..100_000_000`) | `payment_kind?: "advance" \| "partial" \| "final"` (default `"partial"`), `note?: str \| null`, `occurred_at_utc?: str`. Negative/zero rejected (`OUT_OF_RANGE`). Emits `WarningDTO` if same `(order_id, amount_paise, payment_kind)` already exists on same `occurred_date_ist`. |
| `payment_refunded` | `amount_paise: int` (`1..100_000_000`) | `payment_kind?: "refund"` (default `"refund"`), `note?: str \| null`, `occurred_at_utc?: str`. Projected `total_refunded_after_paise <= gross_received_after_paise` (`422 REFUND_EXCEEDS_RECEIVED`). |
| `expense_recorded` | `amount_paise: int` (`1..100_000_000`) | `note?: str \| null`, `occurred_at_utc?: str`. Reduces `net_earned_paise` and `net_cash_paise`; never reduces `outstanding_paise`. |
| `work_time_recorded` | `duration_minutes: int` (`1..100_000`) | `note?: str \| null`, `occurred_at_utc?: str`. |
| `discrepancy_noted` | `note: str` (`1..500`) | `amount_paise?: int \| null`, `occurred_at_utc?: str`. Neutral record for contractor shortfall claims or disputes; never alters `accepted_gross_paise` or `outstanding_paise`. |

*(Note on `order_amended`: `work_events.event_kind` includes `'order_amended'` in SQLite `001_initial_schema.sql`, while split-rate/mid-delivery amendments are rejected with `422 UNSUPPORTED_OPERATION` in MVP P0 per `ADR-008`.)*

#### Response (`201 Created` when creating a new order; `200 OK` on existing order)
```json
{
  "order": { "...OrderHeader" },
  "created_events": [ "...WorkEventDTO[]" ],
  "summary": { "...OrderReconciliationSummary" },
  "warnings": [ "...WarningDTO[]" ],
  "replayed": false
}
```

---

### 3.4 `POST /api/events/{id}/correct` (Transactional Write)

Supersedes an existing `effective` event (`id`) with a replacement event (`ADR-007`).

#### Execution Order inside `BEGIN IMMEDIATE`
1. **Idempotency FIRST:** Check `(workspace_id, 'event_correct', idempotency_key)` + `request_hash` -> replay stored `200` with `"replayed": true` even if `id` is now `'superseded'` and `order.version` incremented (`409 IDEMPOTENCY_CONFLICT` if hash differs).
2. **Resource & Supersession Check:** Verify workspace & event `id` exist (`404 NOT_FOUND`). If `target_event.status == 'superseded'`, abort with **`409 ALREADY_SUPERSEDED`** (`details: { "event_id": id, "superseded_by_event_id": ... }`).
3. **Version Check:** Verify `expected_order_version == work_orders.version` (`409 STALE_VERSION` on mismatch).
4. **Replacement Validation & Timestamp Preservation:**
   - Validate `replacement_operation` (same `kind` constraint for `order_created` / `delivery_classified` / `payment_received` / `payment_refunded` / etc.) against the projected order state **excluding** `target_event`.
   - Unless `replacement_operation.occurred_at_utc` is explicitly supplied, the new event **inherits `occurred_at_utc` and `occurred_date_ist`** from `target_event` so historical period summaries do not shift across months.
   - If correcting `order_created`, synchronize `work_orders` header fields (`work_type`, `unit`, `assigned_qty`, `agreed_rate_paise`, `contractor_alias_snap`, due dates) inside the same transaction.
5. **Commit:** Mark `target_event.status = 'superseded'`, insert `new_event` (`status = 'effective'`, `supersedes_event_id = target_event.id`), set `target_event.superseded_by_event_id = new_event.id`, increment `work_orders.version`, store `idempotency_records` with `target_event_id = id`, `COMMIT`.

#### Request Payload
```json
{
  "idempotency_key": "corr_01J...",
  "workspace_id": "ws_demo_default",
  "expected_order_version": 4,
  "confirmed_by_user": true,
  "reason_note": "10 rework pairs were accepted on recount",
  "replacement_operation": {
    "kind": "delivery_classified",
    "delivered_qty": 100,
    "accepted_qty": 90,
    "rework_qty": 5,
    "rejected_qty": 0,
    "unaccounted_qty": 5
  }
}
```

#### Response `200 OK`
```json
{
  "superseded_event_id": "evt_old...",
  "new_event": { "...WorkEventDTO" },
  "order": { "...OrderHeader" },
  "summary": { "...OrderReconciliationSummary" },
  "warnings": [ "...WarningDTO[]" ],
  "replayed": false
}
```

---

### 3.5 `GET /api/summary` (Read-Only)

Returns IST period flow metrics (`period_summary`) cleanly separated from cumulative per-order standing (`as_of_standing`) (`ADR-009`).

- **Query Parameters:**
  - `workspace_id` (`string`, optional, default `"ws_demo_default"`)
  - `period` (`"all" | "today" | "this_month" | "custom"`, optional, default `"all"`)
  - `from_date_ist` (`YYYY-MM-DD`, required when `period=custom`)
  - `to_date_ist` (`YYYY-MM-DD`, required when `period=custom`; must satisfy `from_date_ist <= to_date_ist`, else `422 INVALID_DATE_RANGE`)
- **Response `200 OK`:**
```json
{
  "workspace_id": "ws_demo_default",
  "today_ist": "2026-11-28",
  "period_window": {
    "period": "this_month",
    "from_date_ist": "2026-11-01",
    "to_date_ist": "2026-11-28"
  },
  "period_summary": {
    "accepted_gross_paise": 144000,
    "received_paise": 100000,
    "refunded_paise": 0,
    "net_received_paise": 100000,
    "expenses_paise": 4000,
    "net_earned_paise": 140000,
    "net_cash_paise": 96000,
    "recorded_minutes": 0,
    "effective_hourly_paise": null,
    "hourly_status": "working_hours_not_recorded"
  },
  "as_of_standing": {
    "total_outstanding_paise": 44000,
    "total_advance_or_credit_paise": 0,
    "active_orders_count": 1,
    "overdue_orders_count": 0
  }
}
```
*(Per-order aggregation rule: `total_outstanding_paise = sum(order.outstanding_paise)` and `total_advance_or_credit_paise = sum(order.advance_or_credit_paise)`, never netting an advance on one order against unpaid balance on another.)*

---

### 3.6 `GET /api/orders/{id}/receipt` (Read-Only Preview — Never Auto-Sends)

Generates a minimal localized summary preview for explicit worker review before sharing.

- **Path:** `id` (`order_id`)
- **Query Parameters:**
  - `workspace_id` (`string`, optional, default `"ws_demo_default"`)
  - `locale` (`"hi-IN" | "ta-IN" | "kn-IN" | "en-IN"`, optional, defaults to workspace locale)
  - `include_expenses` (`boolean`, optional, default `false` — worker's personal thread/travel costs are excluded from contractor share text by default)
  - `format` (`"json" | "text"`, optional, default `"json"`)
- **Response `200 OK` (`format=json`):**
```json
{
  "order_id": "ord_01J...",
  "workspace_id": "ws_demo_default",
  "locale": "en-IN",
  "receipt_version": 5,
  "generated_at_utc": "2026-11-28T09:20:00Z",
  "record_source": "worker_reported",
  "terms": {
    "contractor_alias": "Ramesh",
    "work_type": "stitching",
    "unit": "pair",
    "assigned_qty": 100,
    "agreed_rate_paise": 1800,
    "expected_gross_paise": 180000,
    "delivery_due_date_ist": "2026-12-04",
    "payment_due_date_ist": null
  },
  "quantities": {
    "completed_qty": 100,
    "delivered_qty": 100,
    "accepted_qty": 80,
    "rework_qty": 15,
    "rejected_qty": 0,
    "unaccounted_qty": 5
  },
  "finances_for_contractor_share": {
    "accepted_gross_paise": 144000,
    "net_received_paise": 100000,
    "outstanding_paise": 44000,
    "advance_or_credit_paise": 0,
    "rework_potential_paise": 27000,
    "unaccounted_potential_paise": 9000
  },
  "optional_personal_expenses_excluded_by_default": {
    "excluded_by_default": true,
    "included": false,
    "expenses_paise": null
  },
  "rendered_text": "Worker-reported passbook summary (Order ord_01J..., v5)...",
  "share_disclaimer": "Worker-reported personal record; review before sharing manually."
}
```
- **Errors:** `404 NOT_FOUND`, `422 VALIDATION_ERROR`.

---

### 3.7 `DELETE /api/orders/{id}` & `DELETE /api/events/{id}` (Privacy Hard Deletion)

Both execute inside SQLite `BEGIN IMMEDIATE` and **hard-delete** records so audit history never blocks worker privacy (`ADR-007`).

#### `DELETE /api/orders/{id}`
- **Query:** `workspace_id` (`string`, optional, default `"ws_demo_default"`), `expected_order_version` (`int`, optional; if provided and mismatched -> `409 STALE_VERSION`).
- **Behavior:** Deletes the `work_orders` row, cascades removal of all `work_events` (both `effective` and `superseded`, including notes/transcripts) and `idempotency_records` with matching `order_id`, and bumps `workspaces.version`.
- **Response `200 OK`:**
```json
{
  "deleted_order_id": "ord_01J...",
  "deleted_events_count": 5,
  "workspace_version": 2
}
```

#### `DELETE /api/events/{id}`
- **Query:** `workspace_id` (`string`, optional, default `"ws_demo_default"`), `expected_order_version` (`int`, **required**).
- **Behavior:**
  1. Verify event exists (`404 NOT_FOUND`) and `expected_order_version == work_orders.version` (`409 STALE_VERSION`).
  2. Reject `order_created` (`422 VALIDATION_ERROR`, `subcode: "ORDER_CREATED_DELETE_UNSUPPORTED"` — direct caller to `DELETE /api/orders/{id}`).
  3. Reject intermediate `status == 'superseded'` events (`409 ALREADY_SUPERSEDED` — preserves linear chain integrity).
  4. Validate post-deletion order invariants: if deleting a `payment_received` would leave `total_refunded_paise > gross_received_paise` (or if restoring `prior_event` on a correction deletion violates bounds), reject with `422 VALIDATION_ERROR` (`subcode: "REFUND_EXCEEDS_RECEIVED"` or relevant subcode).
  5. **Leaf deletion ordering:** Delete the target row and delete stale `idempotency_records` referencing `target_event_id` **before** restoring `prior_event.status = 'effective'` and `prior_event.superseded_by_event_id = NULL` (prevents `idx_one_effective_delivery_per_order` collision and stale idempotent replays). Increment `work_orders.version`.
- **Response `200 OK`:**
```json
{
  "deleted_event_id": "evt_01J...",
  "restored_event_id": "evt_prior_or_null",
  "order": { "...OrderHeader" },
  "summary": { "...OrderReconciliationSummary" }
}
```

---

### 3.8 `POST /api/demo/reset` (Explicit Synthetic Workspace Reset)

Never runs on boot or container restart. Permitted **only** when `workspace.is_demo == 1` (`403 DEMO_WORKSPACE_ONLY` otherwise).

- **Request Payload:**
```json
{
  "workspace_id": "ws_demo_default",
  "seed_mode": "empty"
}
```
*(`seed_mode`: `"empty"` default | `"canonical_demo"` inserts the clearly labeled synthetic Lakshmi sample order at Step 7 with `is_demo_seed = true`.)*
- **Behavior inside `BEGIN IMMEDIATE`:** Deletes all `idempotency_records`, `work_events`, `work_orders`, and `contractors` for `workspace_id`, bumps `workspaces.version`, and optionally seeds `canonical_demo`.
- **Response `200 OK`:**
```json
{
  "workspace_id": "ws_demo_default",
  "workspace_version": 3,
  "seed_mode": "empty",
  "seeded_order_id": null
}
```

---

## 4. Voice Parsing & Transcription Endpoints (Non-Mutating)

### 4.1 `POST /api/voice/parse` (Non-Mutating — M4 Integration Contract)

Runs the keyless server-side deterministic parser (or optional lazy LLM extractor validated by the same schemas) to convert a transcript + context into an unconfirmed draft or read-only query answer. **Never writes to `work_orders` or `work_events`.**

- **Request Payload:**
```json
{
  "transcript": "Mujhe 100 jodi silne ke liye mili hain, 18 rupaye prati jodi, Friday ko dena hai.",
  "locale": "hi-IN",
  "workspace_id": "ws_demo_default",
  "active_order_id": null,
  "current_draft": null,
  "conversation_context": {
    "turn_count": 1,
    "pending_clarification_field": null
  }
}
```
- **Response `200 OK`:**
```json
{
  "intent": "create_order",
  "locale": "hi-IN",
  "resolved_order_id": null,
  "expected_order_version": null,
  "candidate_orders": [],
  "operations": [
    {
      "kind": "order_created",
      "work_type": "stitching",
      "unit": "pair",
      "quantity": 100,
      "unit_rate_paise": 1800,
      "contractor_alias": null,
      "delivery_due_date_ist": "2026-12-04",
      "payment_due_date_ist": null,
      "note": null
    }
  ],
  "projected_summary": {
    "expected_gross_paise": 180000
  },
  "query_answer": null,
  "missing_fields": ["payment_due_date_ist", "contractor_alias"],
  "uncertain_fields": [],
  "clarification_prompt": null,
  "warnings": [],
  "requires_confirmation": true,
  "source": "worker_reported"
}
```

**Parser Behavioral Contract (`ADR-005`, `ADR-011`, `ADR-012`):**
- **`intent` enum:** `"create_order" | "update_progress" | "record_delivery" | "record_payment" | "record_refund" | "record_expense" | "record_work_time" | "note_discrepancy" | "bundle" | "query_balance" | "query_summary" | "clarify" | "correct_draft" | "confirm" | "cancel" | "unsupported"`.
- **Self-correction (`F11`):** Utterances like `"100 nahi, 120 jodi"` or `"Nahi, 800"` with `current_draft` return `intent: "correct_draft"` and **replace** the targeted slot in `operations` (never `100 + 120 = 220`).
- **Multiple active orders (`F14`):** When an order-scoped utterance omits order identity and `>1` `active` orders exist, `/api/voice/parse` returns `200` with `intent: "clarify"`, populated `candidate_orders`, and extracted `operations` preserved.
- **`"kal"` ambiguity (`ADR-005`):** Returns `intent: "clarify"` with `uncertain_fields: ["delivery_due_date_ist"]` (or `payment_due_date_ist`) and `clarification_prompt: { "locale", "text", "speech_text" }` offering yesterday vs. tomorrow with exact `YYYY-MM-DD` IST dates.
- **Queries (`query_balance`, `query_summary`):** Set `requires_confirmation: false`, populate `query_answer: { "query_kind", "order_id", "localized_text": { "locale", "text", "speech_text" }, "order_summary", "workspace_summary", "flags" }`, and keep `operations: []`.
- **Unsupported requests:** Return `intent: "unsupported"` (or `422 UNSUPPORTED_OPERATION` when invalid/out-of-scope action is forced).
- **Code-mixing stability:** Reply `locale` stays locked to the requested worker locale even when English loanwords (`"pieces"`, `"payment"`, `"Friday"`) appear.

---

### 4.2 `POST /api/voice/transcribe` (Non-Mutating Optional Upload STT)

Handles prerecorded audio uploads **only** when an external upload-capable STT provider is configured (`upload_stt_configured: true` in `GET /api/capabilities`). Never fakes transcription or runs browser `SpeechRecognition` against audio blobs.

- **Request:** `multipart/form-data` with fields:
  - `audio` (binary audio file, `<= 10 MiB`)
  - `locale` (`"hi-IN" | "ta-IN" | "kn-IN" | "en-IN"`)
  - `order_id` (optional `string`)
- **Response `200 OK` (only when configured & succeeds):**
```json
{
  "transcript": "Aaj 35 jodi complete ki",
  "detected_locale": "hi-IN",
  "provider": "configured_provider_name",
  "raw_confidence": null
}
```
- **Default Keyless Response (`503 SERVICE_UNAVAILABLE` / `PROVIDER_UNAVAILABLE`):**
```json
{
  "error": {
    "code": "PROVIDER_UNAVAILABLE",
    "message": "Voice provider key not set",
    "details": {
      "provider": "browser",
      "reason": "not_configured",
      "fallback": "manual_transcript_or_touch"
    },
    "retryable": false,
    "request_id": "req_..."
  }
}
```
- **Other Errors:** `400 MALFORMED_REQUEST`, `413 PAYLOAD_TOO_LARGE`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`.

---

## 5. Canonical Lakshmi Integer-Paise Oracle (M3 & M4 Integration Fixture)

Synthetic test fixture (`Lakshmi`, fictional footwear stitcher; `100 pairs × ₹18/pair`). Injected clock: `today_ist = 2026-11-28` (Saturday -> upcoming `"Friday"` = `2026-12-04`).

| Metric / Field | Step 3: `order_created` (`v1`) | Step 4: `+35` & `₹40` bundle (`v2`) | Step 5: `+65` progress (`v3`) | Step 6: `delivery_classified` (`v4`) | Step 7: `₹1,000` payment (`v5`) |
|---|---|---|---|---|---|
| `order.version` | `1` | `2` | `3` | `4` | `5` |
| `assigned_qty` | `100` | `100` | `100` | `100` | `100` |
| `agreed_rate_paise` | `1800` (`₹18`) | `1800` (`₹18`) | `1800` (`₹18`) | `1800` (`₹18`) | `1800` (`₹18`) |
| `expected_gross_paise` | `180000` (`₹1,800`) | `180000` (`₹1,800`) | `180000` (`₹1,800`) | `180000` (`₹1,800`) | `180000` (`₹1,800`) |
| `completed_qty` / `remaining_to_complete_qty` | `0` / `100` | `35` / `65` | `100` / `0` | `100` / `0` | `100` / `0` |
| `delivered_qty` (`acc/rew/rej/unacc`) | `0` (`0/0/0/0`) | `0` (`0/0/0/0`) | `0` (`0/0/0/0`) | `100` (`80/15/0/5`) | `100` (`80/15/0/5`) |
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
| `recorded_minutes` | `0` | `0` | `0` | `0` | `0` |
| `effective_hourly_paise` | `null` | `null` | `null` | `null` | `null` |
| `hourly_status` | `"working_hours_not_recorded"` | `"working_hours_not_recorded"` | `"working_hours_not_recorded"` | `"working_hours_not_recorded"` | `"working_hours_not_recorded"` |

**Step 8–10 Post-Conditions (at `order.version = 5`):**
- **Step 8 (`GET /api/orders/{id}`):** Matches Step 7 column identically (`₹440` outstanding kept separate from `15` rework `₹270` and `5` unaccounted `₹90`).
- **Step 9 (`GET /api/summary?period=this_month`):** `period_summary` = `{ accepted_gross_paise: 144000, received_paise: 100000, refunded_paise: 0, net_received_paise: 100000, expenses_paise: 4000, net_earned_paise: 140000, net_cash_paise: 96000, recorded_minutes: 0, effective_hourly_paise: null, hourly_status: "working_hours_not_recorded" }`; `as_of_standing` = `{ total_outstanding_paise: 44000, total_advance_or_credit_paise: 0, active_orders_count: 1, overdue_orders_count: 0 }`.
- **Step 10 (Draft correction/cancel & restart):** Cancelling a parsed draft leaves `order.version = 5`; container restart preserves all Step 7–9 totals; `GET /api/orders/{id}/receipt` returns `receipt_version: 5`, `record_source: "worker_reported"`, `80/15/0/5`, `144000`, `100000`, `44000`.

### M3 Frontend & M4 Parser Integration Rules
1. **Zero UI Arithmetic:** Frontend displays and formats server-supplied `*_paise` fields (`Intl.NumberFormat("en-IN")`)—never aggregates events or subtracts payments client-side.
2. **Idempotency Key Lifecycle:** Mint one UUID `idempotency_key` per reviewed confirmation attempt; reuse it unchanged across retries; generate a new key whenever the worker edits draft fields or starts a new confirmation.
3. **Conflict Recovery:** On `409 STALE_VERSION` or `409 ALREADY_SUPERSEDED`, refetch `GET /api/orders/{id}` and require explicit worker re-review before confirming again.
4. **Strict Draft Isolation:** Never treat `/api/voice/parse` or local IndexedDB pending audio as confirmed balances until `POST /api/events/confirm` returns `2xx`.
