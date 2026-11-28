# KaamGawah — Bolti Passbook: Build State (`BUILD_STATE.md`)

**Project:** KaamGawah — Bolti Passbook (*"Every piece counts. Every rupee matters."*)  
**Last Updated:** 2026-11-28 (IST)  
**Working Deadline:** `30 November 2026, 11:59 PM IST` (authenticated dashboard wording; conflicting `29 November` on public organizer page must be re-verified live before submission)  
**Separate Round 2 Statement Compatibility:** `UNVERIFIED` (proceeding with KaamGawah under explicit user authorization; modular architecture retained)  
**Current Revision:** Isolated local Git repository on `main` inside `c:\Users\moune\OneDrive\Desktop\kaamgawah`

---

## 1. Milestone & Gate Status Summary

| Stage / Milestone | Playbook Ref | Status | Gate Evidence / Key Artifacts |
|---|---|---|---|
| **Pre-Build Context & Readiness** | Context Load | `PASS` | Both source docs read completely; 10 read-only audit checks verified zero pre-existing code; [PHASE_BUILD_SUMMARY.md](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/PHASE_BUILD_SUMMARY.md) initialized. |
| **`M0`: Scope & Contracts** | Phase 0 | `PASS` | `docs/requirements.md`, `docs/architecture.md`, `docs/DECISIONS.md`, `docs/design-system.md`, `docs/voice-localization-plan.md`, `docs/roadmap-and-cut-plan.md`, `.gitignore`, 5 materialized skills in `.agents/skills/` with MIT/Apache-2.0 notices. |
| **`M1`: Foundation & Docker** | Phase 1 | `LOCAL PASS (DOCKER RUNTIME NOT RUN)` | Built `Dockerfile`, root `docker-compose.yml` (`3000:8000`), `.dockerignore`, `.env.example`, `README.md`, FastAPI backend (`/api/health`, `/api/capabilities`, SQLite `001_initial_schema.sql`, JSON error envelope, SPA/API isolation), React+TS shell (`frontend/` + `package-lock.json`), `17/17` backend `pytest`, `tsc --noEmit` + `vite build`, `tests/smoke_e2e.py` Playwright Chromium (`320px/360px/390px/1280px`), `docker compose config -q` (`PASS`). Live Docker image build/start: **`NOT RUN`** (`dockerDesktopLinuxEngine` named pipe unavailable). |
| **`M2`: Ledger & Reconciliation** | Phase 2 | `IN PROGRESS` | Implementing deterministic integer-paise engine, order/event/confirm/correct/summary/receipt/demo-reset/delete APIs, fixtures, and full invariant test suite. |
| **`M3`: Passbook UI** | Phase 3 | `NOT STARTED` | Needs full accessible screens & touch/text workflow wired to `M2` APIs. |
| **`M4`: Multilingual Voice** | Phase 4 | `NOT STARTED` | Needs capability-checked browser STT/TTS, voice state machine, bilingual deterministic parser, `docs/voice-capabilities.md`. |
| **`M5`: Resilience & Controls** | Phase 5 | `NOT STARTED` | Needs 2-failure fallback, error recovery, privacy/delete/reset, receipt sharing, optional offline handling. |
| **`M6`: QA & Cold-Start** | Phase 6 | `NOT STARTED` | Needs `F01–F18` report, consenting speaker trials, accessibility audit, independent clean-clone Docker run. |
| **`M7`: Submission Assets** | Phase 7 | `NOT STARTED` | Needs finalized `README.md` LOC count, public GitHub push, ≤180s YouTube demo, selectable-text PDF deck. |
| **`M8`: Final Readiness** | Phase 8 | `NOT STARTED` | Needs live portal recheck, logged-out link checks, `docs/submission-checklist.md`, team lead submit. |

---

## 2. Frozen Stack & Local Toolchain Snapshot

- **Stack Implemented (`M1`):** React `19.3.1` + TypeScript `7.0.2` (Vite `8.4.0`) compiled static frontend served from FastAPI `0.141.1` + Uvicorn `0.52.4` + Pydantic `2.13.5` + SQLite (`001_initial_schema.sql`).
- **Verified Commands Run in `M1`:**
  - `cd frontend && npm install && npm run typecheck && npm run build` — `PASS` (`0` TS errors; `dist/` built in `167ms` after CSS polish; `0` npm audit vulnerabilities).
  - `python -m pytest backend/tests -v` — `PASS` (`17 passed, 0 failed` in `0.65s`).
  - `python tests/smoke_e2e.py` — `PASS` (`SMOKE_E2E_PASSED (local-uvicorn)` across `320px`, `360px`, `390px`, `1280px` Chromium viewports, `en-IN`/`hi-IN`/`ta-IN` switches, deep SPA routes, `/api/health`, `/api/capabilities`, `/api/*` JSON 404, `/assets/*` strict 404).
  - `docker compose -p kg_phase1_smoke config -q` — `PASS` (exit `0` without `.env`).
  - `docker compose -p kg_phase1_smoke up --build -d` — **`NOT RUN`** (`dockerDesktopLinuxEngine` named pipe unreachable in this session).

---

## 3. API & Schema Versions

- **Schema Version:** `1` (`backend/app/migrations/001_initial_schema.sql`: `schema_migrations`, `workspaces`, `contractors`, `work_orders`, `work_events`, `idempotency_records`; auto-seeds synthetic `ws_demo_default` only if `workspaces` is empty).
- **Implemented Endpoints (`M1`):** `GET /api/health`, `GET /api/capabilities`, `/api/{path:path}` JSON `404 API_ROUTE_NOT_FOUND` catch-all, `/assets/*` strict `404`, SPA fallback `index.html`.
- **Error Envelope:** `{ "error": { "code", "message", "details", "retryable", "request_id" } }`.

---

## 4. Language & Provider Capability Coverage

| Layer | `hi-IN` | `ta-IN` *(Provisional 2nd)* | `kn-IN` *(Swap Option)* | `en-IN` | `te-IN` / `mr-IN` |
|---|---|---|---|---|---|
| **UI Dictionaries** | `IMPLEMENTED_UNREVIEWED_M1` (Shell) | `PROVISIONAL_UNREVIEWED_M1` (Shell) | `DEFERRED` (unless swapped pre-`M3`/`M4`) | `IMPLEMENTED_M1` (Shell) | `DEFERRED` (P1+) |
| **Deterministic Parser** | `PLANNED` (`M4`) | `PLANNED` (`M4`) | `DEFERRED` | `PLANNED` (`M4`) | `DEFERRED` |
| **Live Browser STT / TTS** | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `DEFERRED` |

- **Optional Provider Mode:** `SPEECH_PROVIDER=browser`, `keyless_mode=true`, zero startup network calls, zero secrets exposed.

---

## 5. Exact Prerequisites for `M2` (Authoritative Ledger & Exact Reconciliation)

1. Preserve keyless `M1` startup, `/api/health`, `/api/capabilities`, and SPA/JSON routing isolation.
2. Implement `backend/app/services/clock.py` (`Asia/Kolkata` + injectable `Clock`), `backend/app/services/reconciliation.py` (integer-paise deterministic calculations & invariants), `backend/app/services/ledger.py` (atomic `BEGIN IMMEDIATE` confirm, idempotency-before-version checks, superseding corrections, leaf-first deletion, explicit synthetic reset), and `backend/app/routes/` (`orders`, `events`, `summary`, `receipt`, `demo`).
3. Verify every canonical step (`₹1,800`, `35 + ₹40` bundle, `65`, `80/15/0/5`, `₹1,440`, `₹1,000`, `₹440`, `₹270`, `₹90`, `₹1,400`, `₹960`, hourly omitted) plus negative/edge invariants via `pytest`, and save stable API fixtures for `M3`/`M4`.
