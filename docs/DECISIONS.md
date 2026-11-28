# KaamGawah — Bolti Passbook: Architecture & Product Decisions (`DECISIONS.md`)

**Project:** KaamGawah — Bolti Passbook (*"Every piece counts. Every rupee matters."*)  
**Milestone:** `M0` — Requirements, Design Direction & Implementation Contracts  
**Prepared:** 2026-11-28 (IST)  
**Document Status:** Architecture & domain decision freeze only. **No application code, Docker image, automated tests, live speech runs, or deployment checks have been executed (`NOT RUN`).**

---

## Authority & Grounding Rules

Per `KaamGawah_Antigravity_Development_Playbook.md` (§1, §3) and `KaamGawah_Hackathon_Master_Handoff.md` (§0, §2):

1. **Source-of-truth order:** (1) Latest user clarification, (2) Authentic organizer requirements supplied or verified, (3) Master Handoff (`KaamGawah_Hackathon_Master_Handoff.md`), (4) Playbook engineering refinements & Phase 0 frozen contracts, (5) Adapted skills/external references (never override organizer rules).
2. **Mandatory Organizer Rules vs. Engineering Choices:** Organizer build/submission rules (Handoff §2) are mandatory constraints; architectural, schema, UI, and language specifications are Phase 0 engineering decisions frozen to satisfy those constraints and product gates.
3. **Honesty Markers Used Below:**
   - `FROZEN` — Decision locked for Phase 1+ build unless explicitly revisited.
   - `PROVISIONAL` — Best starting choice subject to human/empirical confirmation (e.g., speaker testing, contrast measurement).
   - `UNVERIFIED` — Cannot be established from supplied materials (e.g., separate Round 2 brief compatibility, live browser STT/TTS coverage, Wispr API availability).
   - `PENDING` — Requires external user/team input or future phase action.
   - `NOT RUN` — Implementation or verification not yet executed.

---

## Decision Index

| ID | Topic | Classification | Status Summary |
|---|---|---|---|
| [ADR-001](#adr-001-project-governance-deadline-authority-modular-boundary--brand-preservation) | Project governance, deadline conflict, modularity & brand | Governance / Mandatory + User Clarification | `FROZEN` / `UNVERIFIED` brief compat / `PENDING` portal & team info |
| [ADR-002](#adr-002-single-container-runtime-keyless-startup--sqlite-persistence) | Single-container runtime (`React+TS` Vite + `FastAPI` + `SQLite`) | Mandatory Keyless Rule + Phase 0 Architecture | `FROZEN` / Verification `NOT RUN` |
| [ADR-003](#adr-003-authoritative-server-side-event-ledger-draft-isolation--zero-uillm-arithmetic) | Single authoritative ledger, draft isolation, zero UI/LLM math | Phase 0 Domain Contract | `FROZEN` / Verification `NOT RUN` |
| [ADR-004](#adr-004-integer-paise-exact-decimal-parsing-safe-bounds--explicit-units) | Integer paise, `<=2`-decimal parsing, bounds & explicit units | Phase 0 Financial Data Contract | `FROZEN` / Verification `NOT RUN` |
| [ADR-005](#adr-005-utc-persistence-asiakolkata-ist-semantics-injectable-clock--strict-overdue-rule) | UTC storage, `IST` dates, test clock, `Friday`/`kal`, overdue rule | Phase 0 Temporal Contract | `FROZEN` / Verification `NOT RUN` |
| [ADR-006](#adr-006-concurrency-idempotency-atomic-bundles--equal-payment-warnings-f13) | `BEGIN IMMEDIATE`, idempotency-before-version, `409`s, bundles, `F13` | Phase 0 Concurrency & Integrity Contract | `FROZEN` / Verification `NOT RUN` |
| [ADR-007](#adr-007-correctionsupersession-model-worker-hard-deletion--explicit-synthetic-reset) | Correction supersession, `409 ALREADY_SUPERSEDED`, deletion, reset | Phase 0 Ledger Lifecycle Contract | `FROZEN` / Verification `NOT RUN` |
| [ADR-008](#adr-008-single-delivery-plus-correction-mvp-boundary-quantity-caps--historical-rates) | Single-delivery MVP boundary (`F15` deferred) & historical rates | Phase 0 MVP Boundary Contract | `FROZEN` / `F15` `DEFERRED` |
| [ADR-009](#adr-009-financial-semantics-separation-earned-received-creditrefunds-expenses-periods--hourly-rate) | Separation of earned, received, credit/refund, expenses, periods, hourly | Phase 0 Financial Oracle Contract | `FROZEN` / Verification `NOT RUN` |
| [ADR-010](#adr-010-uniform-json-api-error-envelope--api-vs-spa-route-isolation) | Uniform JSON error envelope & `/api/*` vs SPA isolation | Phase 0 API Contract | `FROZEN` / Verification `NOT RUN` |
| [ADR-011](#adr-011-language--voice-strategy-keyless-browser-route-coverage-reporting--honest-fallbacks) | `hi-IN` + provisional `ta-IN`/`kn-IN` + `en-IN`, keyless voice & limits | Phase 0 Voice & Localization Strategy | `FROZEN` / `ta-IN` `PROVISIONAL` / Live STT `UNVERIFIED` |
| [ADR-012](#adr-012-ambiguity-handling-self-correction-failure-escalation--unsupported-operations) | Narrow clarification, 2-failure fallback, replacement, explicit errors | Phase 0 Interaction & Safety Policy | `FROZEN` / Verification `NOT RUN` |

---

## ADR-001: Project Governance, Deadline Authority, Modular Boundary & Brand Preservation

- **Context:**  
  The team finalized Round 1 under Track **05 — Everyday Access** as **KaamGawah — Bolti Passbook** (*"Every piece counts. Every rupee matters."*), a voice-first personal work passbook for India's informal home-based piece-rate workers (with *Lakshmi* in Ambur as an illustrative **synthetic persona**). Handoff §0 and §16 originally required halting until a separate official Round 2 problem statement was supplied. Playbook §1 records the user's explicit clarification overriding that block: the team has no separate Round 2 statement beyond the dashboard build instructions pasted in Handoff §2 and authorized proceeding with KaamGawah. Separately, a deadline conflict exists: the latest authenticated Round 2 dashboard instructions state **27–30 November** and **30 Nov, 11:59 PM IST** (single submission), whereas Round 1 Activities 2–3 text and the public portal (`https://hackos.scaler.com/wispr/`, checked 28 Nov 2026) displayed **29 November** and referenced a common Round 2 problem statement.
- **Decision:**  
  1. **Proceed under user clarification:** Build **KaamGawah — Bolti Passbook** from the finalized Round 1 baseline and Handoff §2 requirements while explicitly marking separate Round 2 problem-statement compatibility **`UNVERIFIED`** in planning docs, README, and submission notes.
  2. **Working deadline & conflict logging:** Plan backwards from **30 November 2026, 11:59 PM IST** (authenticated dashboard wording), preserve record of the **`29 November`** public portal / Activity 2–3 conflict, and require authenticated dashboard reconfirmation (`PENDING`) prior to submission.
  3. **Modular separation:** Keep voice adapters, deterministic parsing, ledger reconciliation, and UI decoupled so transferable voice/reconciliation components remain reusable if new organizer instructions emerge.
  4. **Exact brand & product boundary:** Preserve the exact name **KaamGawah — Bolti Passbook** and tagline **Every piece counts. Every rupee matters.** Preserve the central distinction (Handoff §0): worker-owned personal passbook reporting recorded facts (`"according to your records"` / `"needs clarification"`), **not** employer payroll, legal adjudication, payment processing, covert recording, or compulsory contractor participation.
  5. **Strict separation of mandatory rules vs. recommendations:** Treat Handoff §2 deliverables (public logged-out GitHub repo, root `docker-compose.yml`, exposed app port, keyless/.env-less cold start, `.env.example` placeholders, `~300+` substantive original code lines, `<= 180s` public/unlisted YouTube demo, text-extractable PDF deck covering the 4 required topics, single submission) as **mandatory organizer rules** distinct from Playbook/Handoff engineering recommendations. External publishing, hosting, and portal submission require explicit team authorization (`PENDING`).
  6. **Zero fabricated claims:** Never invent user interviews, pilot completions, wage recovery, accuracy percentages, partner organizations, or "world's first / no competitors" claims.
- **Rationale:** Prevents hackathon paralysis on a tight timeline while honoring source precedence, conflict transparency, and academic/engineering honesty.
- **Consequences:**  
  - Every downstream phase must cut optional P1/P2 scope before risking P0 ledger/voice/Docker quality or mandatory deliverables.
  - Team names, GitHub/YouTube URLs, live portal check, and independent clone tester sign-off remain `PENDING` external inputs.
- **Status:** `FROZEN` (Governance & brand); `UNVERIFIED` (Separate Round 2 brief compatibility); `PENDING` (Live authenticated portal check & team/account metadata).

---

## ADR-002: Single-Container Runtime, Keyless Startup & SQLite Persistence

- **Context:**  
  Mandatory organizer rules (Handoff §2) require a root `docker-compose.yml` that launches the working application via one command on an exposed port showing the real app (never a default server page), without any `.env` file, secret API keys, or AI account logins. Handoff §9.1 and Playbook §3 recommend avoiding multi-container overhead, CORS issues, external databases, Redis, Kubernetes, or heavy local ML model downloads.
- **Decision:**  
  1. **Single runtime container (multi-stage Dockerfile):**
     - **Build stage:** Node.js builds the **`React + TypeScript`** frontend using **Vite** into static production assets.
     - **Runtime stage:** Python (**`FastAPI`** + ASGI server) serves both `/api/*` routes and the compiled static SPA bundle from one origin.
  2. **Port & host binding:** Root `docker-compose.yml` maps **`3000:8000`** (host `3000` -> container `8000`). Inside the container, the server binds to **`0.0.0.0:8000`** (never `127.0.0.1` only).
  3. **Non-root & persistent SQLite volume:** Container runs under a **non-root user**. SQLite database lives on a writable Docker named volume (e.g., `/data/kaamgawah.db` mounted from `kaamgawah_data`). App startup automatically initializes directories and applies versioned schema migrations without ever wiping existing confirmed records.
  4. **Zero `.env` / zero key startup:** Do **not** include `env_file: .env` in `docker-compose.yml`. Optional variables (`SPEECH_PROVIDER=browser`, `OPTIONAL_SPEECH_API_KEY=`, `OPTIONAL_LLM_API_KEY=`) default to empty/disabled, are loaded lazily only when invoked, and are never bundled into frontend JavaScript. Provide `.env.example` with safe placeholder names only. Disclose clearly that first-time image build downloads npm/pip packages while runtime execution is fully keyless.
  5. **Pinning & judging hygiene:** Pin runtime/package versions and lock files at build time against official docs; omit source bind mounts from judging Compose config; never mount container audio hardware devices for browser microphone capture.
- **Rationale:** Minimizes cold-start failure modes on an unfamiliar judge machine, eliminates cross-origin issues, and cleanly satisfies mandatory Docker and keyless constraints.
- **Consequences:**  
  - Prototype SQLite persistence is single-node; multi-user authentication, encrypted sync, and production scaling remain P2 and must be disclosed as out-of-scope limits.
  - Browser microphone capture relies on host browser secure-context rules (`http://localhost:3000` is a secure context; any optional hosted URL must use HTTPS).
- **Status:** `FROZEN` (Architecture contract); Build, clean-clone, and non-root volume persistence checks: `NOT RUN` (owned by Phases 1 & 6).

---

## ADR-003: Authoritative Server-Side Event Ledger, Draft Isolation & Zero UI/LLM Arithmetic

- **Context:**  
  Handoff §10.1–10.3 and Playbook §3 identify double counting across overlapping tables, unconfirmed voice drafts leaking into totals, UI/backend rounding divergence, and LLM arithmetic hallucinations as critical failure modes in financial passbooks.
- **Decision:**  
  1. **Single authoritative ledger:** Maintain one authoritative server-side SQLite ledger (`WorkOrder` + unified `WorkEvent` event table—never two independent overlapping tables for deliveries/payments/expenses). Derived summaries and projections read strictly from confirmed, effective ledger records.
  2. **Strict draft isolation:** Unconfirmed voice transcripts, `/api/voice/parse` drafts, edit forms, and local offline pending audio/draft queues are **never** persisted to confirmed ledger tables or counted in balances. Ledger mutations occur exclusively via explicit worker confirmation (`POST /api/events/confirm` or `POST /api/events/{id}/correct`). Voice queries (`query_balance`, `query_summary`), silence, timeouts, blur events, and `"maybe"` never mutate ledger state.
  3. **Zero UI-local calculator:** All financial metrics, quantity reconciliations, period aggregates, and overdue flags are calculated deterministically on the FastAPI server. React screens and TTS response templates render only server-supplied numeric values (applying display formatting/grouping only, never duplicating business math).
  4. **Zero LLM arithmetic or SQL access:** Any optional LLM extraction adapter is treated strictly as untrusted structured draft input validated against schemas and current order state. LLMs never hold SQL credentials, write access, or balance calculation responsibilities.
- **Rationale:** Ensures 100% consistency across voice read-back, mobile/desktop UI cards, receipt previews, and API responses.
- **Consequences:**  
  - Every write workflow routes through a non-mutating parse/validation step into a reusable confirmation review before persistence.
  - Slight API interaction overhead for draft review/confirmation is accepted in exchange for ledger integrity.
- **Status:** `FROZEN` (Domain contract); Implementation & ledger tests: `NOT RUN` (owned by Phases 2 & 3).

---

## ADR-004: Integer Paise, Exact `<=2`-Decimal Parsing, Safe Bounds & Explicit Units

- **Context:**  
  Binary floating-point representation introduces rounding corruption in currency arithmetic. Spoken piecework inputs also mix local units (`jodi`/pair, `piece`/`nag`, `dozen`, `bundle`), decimal rupee amounts (`18.50`), and potentially noisy/oversized speech numbers.
- **Decision:**  
  1. **Integer paise representation:** Persist and compute all currency fields strictly as integer **paise** (`₹18.00 = 1800` paise; Handoff §10). Convert to formatted rupees (`₹1,440` or `₹1,440.50` with Indian digit grouping) only for presentation and spoken read-back.
  2. **Exact `<=2`-decimal parsing:** Parse rupee inputs strictly from validated decimal text / `Decimal` representation matching at most **two decimal places** (`0`, `1`, or `2` digits after `.`), rejecting `>2` decimal places, `NaN`, `Infinity`, scientific notation, or float arithmetic before exact scaling by `100` to integer paise.
  3. **Bounded safe numeric ranges (Phase 0 contract bounds):** Enforce explicit non-negative/positive schema and SQLite `CHECK` constraints so all values remain safely below SQLite 64-bit signed integer and JS `Number.MAX_SAFE_INTEGER` (`9,007,199,254,740,991`) limits:
     - Quantities (`assigned_qty`, `progress_added.quantity`, `delivered_qty`, and non-negative component counts `accepted_qty`/`rework_qty`/`rejected_qty`/`unaccounted_qty`): exact integers (`[1, 1_000_000]` for `assigned_qty`, `progress_added.quantity`, and `delivered_qty`; `[0, 1_000_000]` for delivery component buckets).
     - Monetary values (`agreed_rate_paise`, `unit_rate_paise`, payments, refunds, expenses): strictly positive integers (`[1, 10_000_000]` paise / `₹1 lakh` per unit rate; `[1, 100_000_000]` paise / `₹10 lakh` per single payment/refund/expense event; cross-field order total `assigned_qty * agreed_rate_paise <= 100_000_000` paise / `₹10 lakh` so every valid order settles cleanly within event bounds and far below `Number.MAX_SAFE_INTEGER`).
     - Reject negative, out-of-range, non-integer quantity, or malformed numeric inputs with `422 VALIDATION_ERROR`—never clamp or coerce silently.
  4. **Explicit units (no silent dozen/bundle guessing):** Map recognized synonyms to explicit canonical units on an order (e.g., `jodi` -> `pair`, `nag`/`pieces` -> `piece`). Never silently apply `×12` (`dozen`), `×2` (`pair` vs `piece`), or variable `bundle` multipliers. If a spoken update uses a unit different from the target order's confirmed unit (or an unspecified bundle/dozen factor), block silent conversion and ask the worker to clarify or confirm explicit unit/piece count.
- **Rationale:** Prevents floating-point errors, protects against noisy ASR number inflation, and eliminates silent unit-conversion miscalculations (`12×` or `2×` errors).
- **Consequences:**  
  - API contracts standardize on integer `*_paise` fields plus exact decimal-string parsing helpers on `/api/voice/parse` and touch/text inputs.
  - Multi-unit orders require explicit confirmation rather than inferred conversions.
- **Status:** `FROZEN` (Data contract); Schema & boundary tests: `NOT RUN` (owned by Phase 2).

---

## ADR-005: UTC Persistence, `Asia/Kolkata` (`IST`) Semantics, Injectable Clock & Strict Overdue Rule

- **Context:**  
  Container runtimes typically default to UTC, whereas Indian homeworkers track workdays, deadlines (`"Friday"`, `"aaj"`, `"kal"`), and monthly earnings in **`Asia/Kolkata` (`IST`, UTC+05:30)**. Ambiguous terms like Hindi/Hinglish `"kal"` (which means either yesterday or tomorrow) and unknown payment dates (`"jab paise milenge"`) create calendar and overdue-flag hazards (Handoff §6.4, §10, §11.2, `F09`, `F10`).
- **Decision:**  
  1. **UTC persistence with IST calendar semantics:** Store all system/event timestamps (`created_at`, `occurred_at`) in **UTC ISO-8601** (`Z`). Store pure calendar deadlines (`delivery_due`, `payment_due`) and event dates as `YYYY-MM-DD` dates interpreted in **`Asia/Kolkata`** (`IST`). Period boundaries (`today`, `"this month"`, daily/monthly aggregates) convert UTC `occurred_at` to `IST` calendar dates before filtering.
  2. **Injectable test clock:** All time-dependent services (relative date resolution, overdue evaluation, period filtering, synthetic demo dates) read current time exclusively through an **injectable clock dependency** (defaulting to real UTC clock in runtime; overridable in automated tests and explicitly labeled demo clock setups). Never hardcode fixed 2026 calendar dates into domain logic.
  3. **Relative date resolution & `kal` clarification:**
     - `"Aaj"` resolves to `today_ist`.
     - Weekday names (e.g., `"Friday"` in canonical step 2) resolve in `IST` relative to `today_ist` (upcoming/matching weekday) and are read back as exact calendar dates (`YYYY-MM-DD` / localized date) for explicit worker confirmation.
     - **`"Kal"` ambiguity:** Because `"kal"` can denote yesterday (`today_ist - 1 day`) or tomorrow (`today_ist + 1 day`), never guess silently when context/tense leaves direction uncertain; trigger a narrow clarification offering yesterday vs. tomorrow with exact resolved dates.
     - Unknown payment/delivery dates (e.g., `"jab paise milenge"`) remain explicitly `null` (`unknown`).
  4. **Strict overdue rule (`F09`, `F10`):**
     - An order is overdue **if and only if**: `payment_due IS NOT NULL` **AND** `today_ist > payment_due` **AND** `outstanding_paise > 0`.
     - On the exact due date (`today_ist == payment_due`), the order is **not yet overdue** (may show `"due today"`).
     - Unknown `payment_due` (`null`) is **never** marked overdue.
     - Overdue messages state recorded facts neutrally (agreed date + recorded outstanding balance), never accusations.
- **Rationale:** Guarantees deterministic IST behavior inside UTC Linux containers, prevents `"kal"` off-by-two-day errors, and preserves non-accusatory passbook semantics.
- **Consequences:**  
  - Test suites must cover IST midnight boundaries (`18:29 UTC` vs `18:31 UTC`), `"Friday"` rollover, `"kal"` clarification, `today_ist == payment_due`, and `payment_due = null`.
- **Status:** `FROZEN` (Temporal contract); Clock & date boundary tests: `NOT RUN` (owned by Phase 2 & 4).

---

## ADR-006: Concurrency, Idempotency, Atomic Bundles & Equal-Payment Warnings (`F13`)

- **Context:**  
  Mobile workers face intermittent connectivity, leading to retry storms or lost HTTP responses after server commit. Multiple tabs or stale offline drafts can also submit against outdated order versions. Meanwhile, canonical step 4 combines progress + expense (`+35 pairs` + `₹40` thread) in one utterance, and `F13` requires permitting two real equal-value payments while warning if suspicious.
- **Decision:**  
  1. **Single `BEGIN IMMEDIATE` write transaction:** Both `POST /api/events/confirm` and `POST /api/events/{id}/correct` wrap validation, conflict detection, persistence, and `WorkOrder.version` increment inside one SQLite `BEGIN IMMEDIATE` transaction.
  2. **Check `idempotency_key` + `request_hash` *before* `ALREADY_SUPERSEDED` and `order_version`:**
     - **Step 1 — Idempotency check:** Enforce a unique DB constraint on `(workspace_id, operation_name, idempotency_key)` storing a canonical SHA-256 `request_hash` and serialized response snapshot.
       - Same `(workspace_id, operation_name, idempotency_key)` + **matching** `request_hash`: return the original committed response immediately without mutating state (`F02`), **even if `order_version` has since incremented or the target event is now `'superseded'`** (protecting lost-response network retries).
       - Same `(workspace_id, operation_name, idempotency_key)` + **mismatched** `request_hash`: abort and return **`409 IDEMPOTENCY_CONFLICT`**.
     - **Step 2 — Resource & supersession check (`correct`):** Verify workspace/order exist and (on `/correct`) target event is still `'effective'` (`409 ALREADY_SUPERSEDED` otherwise).
     - **Step 3 — Optimistic version check:** Verify `expected_order_version == current_order.version`. On mismatch, abort and return **`409 STALE_VERSION`** with current order state/version so the worker refreshes and re-reviews before saving.
  3. **Atomic multi-action bundles:** A single reviewed confirmation payload may contain multiple sub-actions (such as canonical step 4: `progress` + `expense`) under one `idempotency_key`. Validation runs across all sub-actions against evolving intra-bundle state; if **any** sub-action fails (e.g., invalid expense or quantity cap exceeded), the entire `BEGIN IMMEDIATE` transaction rolls back—all operations save once or none save.
  4. **Genuine repeated equal-value payments (`F13`):** Two distinct confirmations (different `idempotency_key`s) for the same order and `amount_paise` are **never** silently blocked or merged. If an effective payment of the same `(order_id, amount_paise, payment_kind)` already exists on the same `Asia/Kolkata` calendar date (`occurred_date_ist`), `/api/voice/parse` and `POST /api/events/confirm` return a non-blocking `warnings` entry (`POSSIBLE_DUPLICATE_PAYMENT`) so the worker reviews deliberately while allowing both distinct events to persist once confirmed.
- **Rationale:** Ordering idempotency before `order_version` resolves the classic lost-ACK retry conflict without sacrificing optimistic concurrency protection against genuinely stale drafts.
- **Consequences:**  
  - Frontend clients must generate one stable `idempotency_key` per reviewed draft attempt, reuse it unchanged across retries, and rotate it only when the worker edits fields or starts a new operation.
  - `409 STALE_VERSION` forces fresh UI review rather than blind background resubmission.
- **Status:** `FROZEN` (Concurrency & bundle contract); Concurrency/rollback tests: `NOT RUN` (owned by Phases 2, 3 & 5).

---

## ADR-007: Correction/Supersession Model, Worker Hard Deletion & Explicit Synthetic Reset

- **Context:**  
  Handoff §10.3 and Playbook §3 require confirmed events not to be silently mutated in place: corrections must reference the prior event (`correction_of`), preserve audit history, and avoid double counting, while worker-controlled privacy deletion must still delete records cleanly and startup must never reset data automatically.
- **Decision:**  
  1. **Append-only supersession (`supersedes_event_id`):** `POST /api/events/{id}/correct` creates a new effective `WorkEvent` referencing `supersedes_event_id = target_event.id` and marks `target_event` as superseded (`status = 'superseded'`, `superseded_by_event_id = new_event.id`). *(Note: `supersedes_event_id` implements the `correction_of` relationship from Master Handoff §10.1.)*
  2. **Audit preservation & original `occurred_at_utc`:** Superseded rows remain inspectable in order event history for passbook transparency, while all reconciliation/summary queries aggregate **only effective (non-superseded)** events so values count exactly once. Unless the correction explicitly modifies the event date, the superseding event preserves the target event's original `occurred_at_utc`/`occurred_date_ist` while storing its own `created_at_utc`, ensuring period reports (`ADR-009`) stay accurate.
  3. **`409 ALREADY_SUPERSEDED` & correction idempotency:** Following `ADR-006`, `POST /api/events/{id}/correct` checks `(workspace_id, operation_name, idempotency_key)` + `request_hash` **first** (so retrying a committed correction is idempotent). For a new `idempotency_key`, if `target_event` is already superseded (or deleted), abort with **`409 ALREADY_SUPERSEDED`** (rather than allowing two forks off one original event); subsequent edits must target the active superseding event.
  4. **Worker-controlled hard deletion:** Provide explicit worker-triggered scoped deletion controls (`DELETE /api/orders/{id}`, `DELETE /api/events/{id}`, and pending local audio deletion) that **permanently hard-delete** targeted ledger/audit rows and recalculate order/workspace summaries—never trapping worker privacy behind undeletable audit rows. When deleting a leaf correction event (`DELETE /api/events/{id}`), delete the target row and clear stale `idempotency_records` referencing `target_event_id` **before** restoring `prior_event.status = 'effective'` (preventing `idx_one_effective_delivery_per_order` partial-index collisions and stale idempotent replays), and restrict direct deletion of intermediate superseded events cleanly. Reject deleting an effective payment if dependent refunds would exceed remaining receipts (`422 VALIDATION_ERROR`).
  5. **Explicit synthetic reset (`POST /api/demo/reset`):** Startup/migrations never wipe data. `POST /api/demo/reset` operates **only** on explicit worker action to restore the synthetic demo workspace to a clean baseline/seeded state.
- **Rationale:** Balances auditable mistake recovery against worker data ownership and prevents branching correction trees.
- **Consequences:**  
  - Queries and UI history badges must clearly distinguish `superseded` history rows from active effective events.
  - Re-correcting an already corrected entry always chains off the latest effective event ID.
- **Status:** `FROZEN` (Ledger lifecycle contract); Correction & deletion tests: `NOT RUN` (owned by Phases 2 & 5).

---

## ADR-008: Single-Delivery-Plus-Correction MVP Boundary, Quantity Caps & Historical Rates

- **Context:**  
  General piecework can involve multiple partial deliveries and multi-round rework (`rework -> resubmitted -> accepted/rejected` across batches, test case `F15`), which risks double-counting physical garments/shoes if implemented partially. Handoff §10.3 and Playbook §3 explicitly permit scoping Round 2 to a single delivery classification per order plus a correction path, provided the boundary is declared honestly.
- **Decision:**  
  1. **Single-delivery-plus-correction MVP boundary:** Each `WorkOrder` supports **one effective delivery classification event** (amendable/replaceable via `ADR-007` correction/supersession). Multi-batch partial delivery aggregation and multi-round rework transfer lifecycles (**`F15`**) are **deferred out of P0**; attempting a second independent delivery event on an order that already has an effective delivery returns an explicit error (`422 UNSUPPORTED_OPERATION` / guidance to use the correction flow), and `F15` is disclosed as `DEFERRED` / `NOT APPLICABLE` unless explicitly implemented and verified later.
  2. **Physical quantity conservation & independent caps:**
     - Delivery classification requires `delivered_qty == accepted_qty + rework_qty + rejected_qty + unaccounted_qty` (all integers `>= 0`; `unaccounted_qty = delivered_qty - accepted_qty - rework_qty - rejected_qty`). If `accepted + rework + rejected > delivered`, block confirmation (`422`) and ask for clarification (`F12`).
     - **Independent caps:** Effective cumulative `completed_qty` (`0 <= completed_qty <= assigned_qty`) and effective `delivered_qty` (`0 <= delivered_qty <= assigned_qty`) are each bounded independently by `assigned_qty`. A worker need not log daily progress steps before recording delivery, and neither progress nor delivery can silently exceed `assigned_qty` without an explicit order amendment.
     - **Delta vs. cumulative progress:** Parse `"35 today"` / `"baaki 65"` as incremental deltas, and `"35 so far"` / `"total 100"` as cumulative targets (`delta = target_total - current_completed`, rejecting decreases or ambiguous phrasing via clarification).
  3. **Historical rate preservation:** `agreed_rate_paise` is locked per order. Subsequent rate changes **never** retroactively alter past orders or accepted earnings; workers create a new order/batch for a new rate (or use an explicitly dated/scoped amendment if implemented). Unexplained contractor pay shortfalls remain recorded discrepancy notes rather than silently altering `agreed_rate_paise`.
- **Rationale:** Guarantees zero physical double-counting (`F05`) in the Round 2 timeframe while matching canonical step 6 (`100 = 80 + 15 + 0 + 5`) and mistake correction cleanly.
- **Consequences:**  
  - Multi-delivery / multi-round rework (`F15`) is clearly documented as a known prototype limitation in README, deck, and test reports unless explicitly added and tested later.
- **Status:** `FROZEN` (MVP boundary); `F15`: `DEFERRED` (unless promoted later); Invariant tests: `NOT RUN` (owned by Phases 2 & 6).

---

## ADR-009: Financial Semantics Separation (Earned, Received, Credit/Refunds, Expenses, Periods & Hourly Rate)

- **Context:**  
  Informal pieceworkers often suffer confusion when expected order totals, accepted piece earnings, cash advances, material costs, and pending rework value are blended. Handoff §6.5, §10.3 and Playbook §3 define strict semantic boundaries verified by the canonical synthetic oracle.
- **Decision:**  
  Enforce the following exact server-side definitions (in integer paise over effective non-superseded events; canonical API DTO aliases in `docs/architecture.md` §4/§5.8 noted in brackets):
  1. **Conditional order value:** `expected_gross_paise = assigned_qty * agreed_rate_paise` *(conceptual `order_expected_paise`)* (canonical: `100 × 1800 = 180,000` paise / `₹1,800`). Informational expectation only; never added to earned income or payable balance.
  2. **Accepted gross earnings:** `accepted_gross_paise = accepted_qty * agreed_rate_paise` (canonical: `80 × 1800 = 144,000` paise / `₹1,440`).
  3. **Received payments & bounded explicit refunds:**
     - Ledger distinguishes `event_kind = 'payment_received'` (`payment_kind` in `{advance, partial, final}`) from `event_kind = 'payment_refunded'` (`payment_kind = 'refund'`). Negative payment amounts are rejected (`422`); cash returned to a contractor uses `event_kind = 'payment_refunded'` with positive `amount_paise`.
     - `gross_received_paise = sum(effective 'payment_received' amounts)`.
     - `total_refunded_paise = sum(effective 'payment_refunded' amounts)` *(conceptual `refunds_paise`)*.
     - **Projected post-operation refund bound:** Across both confirmations and corrections (excluding any superseded target event from the prior sum), the projected effective state MUST satisfy `0 < total_refunded_after_paise <= gross_received_after_paise` (keeping `net_received_after_paise >= 0`; `422 VALIDATION_ERROR` with `subcode: "REFUND_EXCEEDS_RECEIVED"` otherwise).
     - `net_received_paise = gross_received_paise - total_refunded_paise` *(conceptual `received_paise`)* (canonical: `₹1,000`). Advances count toward `net_received_paise`, never as expenses or hidden deductions.
  4. **Outstanding vs. Advance/Credit (`F08`):**
     - Per order: `raw_balance_paise = accepted_gross_paise - net_received_paise`.
     - `outstanding_paise = max(raw_balance_paise, 0)` (canonical: `₹440`).
     - `advance_or_credit_paise = max(-raw_balance_paise, 0)` (tracks overpayment / unapplied advance separately rather than hiding it via clamping).
     - **Workspace summary sum:** Aggregate `as_of_standing.total_outstanding_paise = sum(order.outstanding_paise)` and `as_of_standing.total_advance_or_credit_paise = sum(order.advance_or_credit_paise)` per order—never netting an advance credit on Order B against an unpaid balance on Order A.
  5. **Expenses (`net_earned` vs. `net_cash`):**
     - `expenses_paise = sum(effective expenses)` (canonical: `₹40`).
     - `net_earned_paise = accepted_gross_paise - expenses_paise` (canonical: `₹1,400`).
     - `net_cash_paise = net_received_paise - expenses_paise` (canonical: `₹960`).
     - Expenses **never** reduce contractor `outstanding_paise`. Negative `net_earned_paise` or `net_cash_paise` is valid and displayed honestly when expenses exceed accepted work or receipts.
  6. **Conditional / potential values isolated:** `rework_potential_paise = rework_qty * agreed_rate_paise` (`₹270`) and `unaccounted_potential_paise = unaccounted_qty * agreed_rate_paise` (`₹90`) are informational only—never recognized as income, cash, or payable debt, and never summed with `accepted_gross` or `outstanding`.
  7. **Period flow vs. as-of `outstanding`:** Period queries (`GET /api/summary` for an IST date range with `from_date_ist <= to_date_ist`) report **flow within the IST period** by event `occurred_date_ist`—acceptance-date `accepted_gross`, payment-date `net_received`, and expense-date `expenses` (plus period `net_earned`/`net_cash`)—explicitly separated from **as-of cumulative `total_outstanding_paise`** and `total_advance_or_credit_paise`.
  8. **Hourly rate omission rule:** Compute `effective_hourly_paise = int((Decimal(net_earned_paise * 60) / Decimal(recorded_minutes)).quantize(Decimal("1"), rounding=ROUND_HALF_UP))` **only** when comparable recorded work time has `recorded_minutes > 0`. When recorded hours are zero or missing, **omit** any hourly figure (never report `₹0/hr`) and state `"working hours not recorded"` (localized equivalent).
- **Rationale:** Preserves financial clarity for workers and enforces exact agreement with the canonical oracle (`1800 / 1440 / 1000 / 440 / 270 / 90 / 40 / 1400 / 960`).
- **Consequences:**  
  - UI cards, receipt previews, and spoken summaries must maintain separate labeled fields for every metric above.
- **Status:** `FROZEN` (Financial specification); Unit & oracle tests: `NOT RUN` (owned by Phase 2).

---

## ADR-010: Uniform JSON API Error Envelope & `/api/*` vs. SPA Route Isolation

- **Context:**  
  Handoff §9.1 & §10.4 and Playbook §3 / foundation setup require that single-origin FastAPI static serving never swallow `/api/*` failures into `index.html`, while deep SPA routes (`/work`, `/work/{id}`, `/earnings`, `/settings`) must load the frontend cleanly on refresh. Both frontend retry UX (`STALE_VERSION`, `IDEMPOTENCY_CONFLICT`, `ALREADY_SUPERSEDED`) and optional provider unavailable states need predictable machine-readable errors.
- **Decision:**  
  1. **Uniform JSON error envelope:** All non-2xx `/api/*` responses—including domain conflicts, FastAPI/Pydantic `422` validation errors, `404` unknown API endpoints, unavailable optional provider calls, and unhandled `500` errors (with raw stack traces suppressed)—return:
     ```json
     {
       "error": {
         "code": "STRING_ENUM_CODE",
         "message": "Clear user/developer-safe message",
         "details": {},
         "retryable": false,
         "request_id": "req_01J..."
       }
     }
     ```
     Core frozen error codes (full authoritative table in `docs/architecture.md` §2.3) include `MALFORMED_REQUEST` (`400`), `DEMO_WORKSPACE_ONLY` (`403`), `NOT_FOUND` (`404`), `API_ROUTE_NOT_FOUND` (`404`), `STALE_VERSION` (`409`), `IDEMPOTENCY_CONFLICT` (`409`), `ALREADY_SUPERSEDED` (`409`), `PAYLOAD_TOO_LARGE` (`413`), `VALIDATION_ERROR` (`422`, with `field_errors[].subcode` such as `QUANTITY_CONSERVATION_ERROR`, `REFUND_EXCEEDS_RECEIVED`, `UNIT_MISMATCH`), `AMBIGUOUS_ORDER` (`422`), `UNSUPPORTED_OPERATION` (`422`), `RATE_LIMITED` (`429`), `PROVIDER_UNAVAILABLE` (`503`, with `details.reason = "not_configured"` when optional speech/LLM key is unset), `DATABASE_UNAVAILABLE` (`503`), and `INTERNAL_ERROR` (`500`).
  2. **Strict `/api/*` vs. SPA routing precedence:** Register all `/api/*` endpoints first, followed by an explicit `/api/{rest:path}` catch-all returning `404` JSON (`API_ROUTE_NOT_FOUND`). Serve built static assets (`/assets/*`, icons/manifest) directly, and fall back to SPA `index.html` **only** for non-API `GET` routes.
- **Rationale:** Prevents silent HTML-instead-of-JSON failures in frontend code and automated tests while keeping browser refresh working across all SPA destinations.
- **Consequences:**  
  - Frontend API client keys directly off `error.code` for localized retry/conflict/fallback behavior.
  - Phase 1 and Phase 6 smoke tests must explicitly assert JSON `404` on `/api/nonexistent` and HTML `200` on deep SPA routes.
- **Status:** `FROZEN` (API contract); Implementation & routing smoke checks: `NOT RUN` (owned by Phases 1 & 2).

---

## ADR-011: Language & Voice Strategy — Keyless Browser Route, Coverage Reporting & Honest Fallbacks

- **Context:**  
  Round 1 Activity 2 envisioned six languages (`hi-IN`, `kn-IN`, `ta-IN`, `te-IN`, `mr-IN`, `en-IN`). However, Handoff §9.2, §11.1 and Playbook §3 / Phase 0 caution that browser `SpeechRecognition` availability varies by browser/OS/network, locale codes do not prove working ASR/TTS, Wispr Flow is the builder's dictation tool without a verified public backend API, and browser live recognition cannot transcribe offline prerecorded audio blobs.
- **Decision:**  
  1. **Focused MVP language scope:**
     - Target **Hindi/Hinglish (`hi-IN`)** + **provisional Tamil (`ta-IN`)** (matching the Ambur persona) + **English fallback (`en-IN`)**.
     - Keep an explicit **swap option to Kannada (`kn-IN`)** prior to Phase 3/4 lock if available team speaker/device testing is stronger in Kannada.
     - Do **not** advertise an unsupported six-language claim; Telugu (`te-IN`) and Marathi (`mr-IN`) remain deferred/unsupported in the prototype unless explicitly implemented and tested (`PENDING` speaker availability).
  2. **Four-layer capability reporting:** Measure, expose (`GET /api/capabilities`), and document (`docs/voice-capabilities.md`) coverage **separately** across:
     - **UI dictionary/localization**
     - **Deterministic intent/number parser**
     - **Speech-to-Text (`STT`)**
     - **Text-to-Speech (`TTS`)**
  3. **Keyless browser voice route + deterministic parser + permanent touch/text path:**
     - **Live STT:** Capability-checked browser `SpeechRecognition` / `webkitSpeechRecognition` with push-to-talk, secure-context and permission handling, track/listener cleanup, and pause during TTS playback.
     - **TTS:** Browser `speechSynthesis` matching the active locale; if a device lacks a voice for that locale, show localized text with an explicit notice that voice playback is unavailable—never silently playing the wrong language.
     - **Parser & Touch/Text:** Server-side deterministic parser (`POST /api/voice/parse`) supporting documented phrasing variations, Indian number/unit glossaries (`jodi`, `piece`, `silai`, `dhaga`, `baaki`, `advance`, `correction`), and English loanwords, paired with a permanent accessible structured **touch/text** workflow so every core transaction works completely without a mic or keys.
     - **Optional external provider:** Abstract `transcribe(audio, locale)`, `speak(text, locale)`, and `parse(text, context)` behind server-side optional flags. When unconfigured, `POST /api/voice/transcribe` returns a clear unconfigured state (`"Voice provider key not set"`) without blocking startup.
  4. **No fake Wispr API or blob offline-transcription illusions:**
     - Never invent a Wispr Flow backend API or pretend Wispr Flow supplies runtime STT (`UNVERIFIED` partner access).
     - Recognize that browser `SpeechRecognition` does **not** accept prerecorded audio blobs. Queued offline audio (persisted in IndexedDB **only** with explicit user consent and delete controls) recovers honestly via **real upload-capable provider if configured**, or otherwise **local audio playback + manual transcript entry / re-dictation**—never claiming automatic offline transcription or substituting canned transcripts.
     - Label any judge sample-utterance buttons explicitly as **"Sample input — not live speech."**
- **Rationale:** Guarantees a truthful, zero-key experience across judge machines while keeping real browser speech central where supported.
- **Consequences:**  
  - Team must identify Hindi/Hinglish and Tamil or Kannada human test speakers and target browsers/devices (`PENDING`).
  - Headless Playwright mocks verify state/parser integration only; real microphone evidence must be collected and logged manually on real hardware (`NOT RUN`).
- **Status:** `FROZEN` (Strategy); `ta-IN` vs `kn-IN`: `PROVISIONAL`; Human speaker access & live browser STT/TTS coverage: `PENDING` / `UNVERIFIED`.

---

## ADR-012: Ambiguity Handling, Self-Correction, Failure Escalation & Unsupported Operations

- **Context:**  
  Real-world home piecework includes sewing-machine noise, background speech, code-mixed utterances, mid-sentence self-corrections, multiple active orders, and browser/mic errors. Guessing silently or looping failing voice prompts risks financial errors and user abandonment (Handoff §11.2, Playbook §3).
- **Decision:**  
  1. **Explicit voice state machine:** Implement `Idle → Permission/Listening → Understanding → Clarifying → Confirming → Saving → Saved`, plus reachable `Error`, `Cancelled`, `Unsupported`, and `OfflineQueued` states. Track active voice session IDs so obsolete callbacks from cancelled/navigated sessions are ignored.
  2. **Narrow clarification questions:** When critical fields are missing or ambiguous—multiple open orders (`F14`), `"kal"` date ambiguity (`ADR-005`), delta vs. cumulative progress, unit mismatch (`ADR-004`), unclear rate vs. total, or invalid delivery sum (`F12`)—retain all already-parsed fields in the draft and ask one narrow clarifying question or present large tap choices. Allow optional fields (`contractor`, `payment_due`, `work_time`) to stay explicitly unknown.
  3. **Code-mixing reply stability:** Keep the worker's selected reply language stable even when utterances include English loanwords (`"payment"`, `"pieces"`, `"complete"`, `"Friday"`) or regional code-mixing unless the user explicitly switches language.
  4. **Self-correction by replacement (`F11`):** Draft corrections (e.g., `"100 nahi, 120 jodi"`, `"Nahi, 800"`) **replace** the target draft field and recalculate the preview—never summing `100 + 120`. Unrelated utterances while a draft awaits confirmation cannot silently overwrite or commit that draft.
  5. **2-failure escalation:** After **two consecutive failed/unclear voice attempts** in an interaction, halt repeated voice retries and proactively offer large accessible choices, structured touch/text entry, or `Cancel`, preserving any valid fields already captured.
  6. **Explicit unsupported operation errors:** Unsupported intents, deferred lifecycles (`F15`), invalid/out-of-range numbers (`F12`), denied mic permissions, unavailable TTS voices, and unconfigured upload STT return explicit, actionable localized feedback (`UNSUPPORTED_OPERATION` / recovery controls)—never guessing silently, fabricating ASR confidence scores, or committing unconfirmed guesses.
- **Rationale:** Ensures noisy or ambiguous speech degrades into safe, worker-controlled clarification or touch/text review rather than corrupting ledger balances.
- **Consequences:**  
  - Voice/parse state must preserve partial draft fields across clarification turns and track consecutive failure counts per turn sequence.
- **Status:** `FROZEN` (Interaction & safety policy); Parser & failure-mode tests: `NOT RUN` (owned by Phases 4–6).

---

## Pending External Inputs & Verification Gates (Honest Status Snapshot)

The following items remain unresolved at Phase 0 and must not be fabricated or hidden in later phases:

| Item | Current Status | Owner / Target Phase |
|---|---|---|
| Separate official Round 2 problem statement compatibility | `UNVERIFIED` (proceeding per user clarification) | User / Re-check before Phase 8 submission |
| Live authenticated portal deadline reconfirmation (`30 Nov` vs `29 Nov`) | `PENDING` | Team lead before Phase 8 submission |
| Team member names, public GitHub URL, YouTube channel, optional host | `PENDING` | User / Phase 7 |
| Real Hindi/Hinglish and Tamil (`ta-IN`) or Kannada (`kn-IN`) test speakers & devices | `PENDING` | Team / Before Phase 4 live voice tests |
| Optional external STT/LLM credentials & verified rate cards | `PENDING` (keyless browser route active by default) | Team / Optional in Phase 4 |
| Wispr Flow backend Voice Interface API access | `UNVERIFIED` (assumed unavailable; not used) | N/A unless official partner docs supplied |
| Independent clean-clone tester availability | `PENDING` | Teammate / friend in Phase 6 |
| Application build, unit/API tests, UI accessibility checks, live mic tests, Docker cold start | `NOT RUN` | Phases 1–6 |
