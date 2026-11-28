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
| **`M2`: Ledger & Reconciliation** | Phase 2 | `PASS` | Implemented integer-paise deterministic engine (`clock.py`, `money.py`, `reconciliation.py`), transactional SQLite ledger (`ledger.py`), demo seed (`seed.py`), strict Pydantic v2 DTOs (`schemas_ledger.py`), FastAPI routes (`orders`, `events`, `summary`, `demo`, `voice`), API fixtures (`tests/fixtures/`), and full integration suite (`52/52 pytest` passed + `SMOKE_E2E_PASSED`). See `docs/phases/phase-2-report.md`. |
| **`M3`: Passbook UI** | Phase 3 | `PASS` | Connected responsive accessible React passbook (`SpeakHomeScreen`, `WorkPassbookScreen`, `EarningsScreen`, `SettingsScreen`, `SharedDraftReview`, `BatchSwitcherModal`) to real M2 SQLite APIs across `en-IN`, `hi-IN` (unreviewed), `ta-IN` (provisional). Verified `tsc --noEmit`, `vite build`, `smoke_e2e.py`, `phase3_ui_e2e.py` (canonical Lakshmi journey, failed-save key retention, `320–1280px` + `200%` text zoom), and `52/52 pytest`. See `docs/phases/phase-3-report.md`. |
| **`M4`: Multilingual Voice** | Phase 4 | `IN PROGRESS` | Implementing capability-checked Web Speech STT/TTS adapters, 11-state voice machine, multilingual Hindi/Hinglish/Tamil/English deterministic parser, and automated state/parser verification. |
| **`M5`: Resilience & Controls** | Phase 5 | `NOT STARTED` | Needs 2-failure fallback, error recovery, privacy/delete/reset, receipt sharing, optional offline handling. |
| **`M6`: QA & Cold-Start** | Phase 6 | `NOT STARTED` | Needs `F01–F18` report, consenting speaker trials, accessibility audit, independent clean-clone Docker run. |
| **`M7`: Submission Assets** | Phase 7 | `NOT STARTED` | Needs finalized `README.md` LOC count, public GitHub push, ≤180s YouTube demo, selectable-text PDF deck. |
| **`M8`: Final Readiness** | Phase 8 | `NOT STARTED` | Needs live portal recheck, logged-out link checks, `docs/submission-checklist.md`, team lead submit. |

---

## 2. Frozen Stack & Local Toolchain Snapshot

- **Stack Implemented (`M1`):** React `19.3.1` + TypeScript `7.0.2` (Vite `8.4.0`) compiled static frontend served from FastAPI `0.141.1` + Uvicorn `0.52.4` + Pydantic `2.13.5` + SQLite (`001_initial_schema.sql`).
- **Verified Commands Run in `M3`:**
  - `cd frontend && npm run typecheck && npm run build` — `PASS` (`0` TS errors; Vite built `494.03 kB` JS + `32.09 kB` CSS in `120ms`).
  - `python tests/smoke_e2e.py` — `PASS` (`SMOKE_E2E_PASSED (local-uvicorn)`).
  - `python tests/phase3_ui_e2e.py` — `PASS` (`PHASE3_UI_E2E_PASSED (local-uvicorn)` — full UI canonical oracle, receipt privacy default, failed-save retry idempotency, Settings demo reset, `320px–1280px` `en-IN`/`hi-IN`/`ta-IN`, and `360px` `200%` text zoom).
  - `python -m pytest backend/tests -q` — `PASS` (`52 passed, 0 failed` in `1.28s`).

---

## 3. API & Schema Versions

- **Schema Version:** `1` (`backend/app/migrations/001_initial_schema.sql`: `schema_migrations`, `workspaces`, `contractors`, `work_orders`, `work_events`, `idempotency_records`; auto-seeds synthetic `ws_demo_default` only if `workspaces` is empty).
- **Implemented Endpoints (`M2`):** `GET /api/health`, `GET /api/capabilities`, `GET /api/orders`, `GET /api/orders/{id}`, `GET /api/orders/{id}/receipt`, `DELETE /api/orders/{id}`, `POST /api/events/confirm`, `POST /api/events/{id}/correct`, `DELETE /api/events/{id}`, `GET /api/summary`, `POST /api/demo/reset`, `POST /api/voice/parse`, `POST /api/voice/transcribe` (returns `503 PROVIDER_UNAVAILABLE` `"Voice provider key not set"` when keyless), `/api/{path:path}` JSON `404 API_ROUTE_NOT_FOUND` catch-all, `/assets/*` strict `404`, SPA fallback `index.html`.
- **Error Envelope:** `{ "error": { "code", "message", "details", "retryable", "request_id" } }`.

---

## 4. Language & Provider Capability Coverage

| Layer | `hi-IN` | `ta-IN` *(Provisional 2nd)* | `kn-IN` *(Swap Option)* | `en-IN` | `te-IN` / `mr-IN` |
|---|---|---|---|---|---|
| **UI Dictionaries** | `IMPLEMENTED_UNREVIEWED_M1` (Shell) | `PROVISIONAL_UNREVIEWED_M1` (Shell) | `DEFERRED` (unless swapped pre-`M3`/`M4`) | `IMPLEMENTED_M1` (Shell) | `DEFERRED` (P1+) |
| **Deterministic Parser** | `PREVIEW_M2` (Expanding in `M4`) | `PLANNED` (`M4`) | `DEFERRED` | `PREVIEW_M2` (Expanding in `M4`) | `DEFERRED` |
| **Live Browser STT / TTS** | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `DEFERRED` |

- **Optional Provider Mode:** `SPEECH_PROVIDER=browser`, `keyless_mode=true`, zero startup network calls, zero secrets exposed.

---

## 5. Exact Prerequisites for `M3` (Accessible Passbook UI Connected to Real Records)

1. Connect `frontend/src/api/client.ts` to all `M2` endpoints with client `idempotency_key` generation preserved across retries and `expected_order_version` conflict handling.
2. Build `SharedDraftReview` (`Confirm / Correct / Cancel`, retaining draft state on error), `Speak` (touch/text entry + labeled non-live sample triggers), `Work` (active order switching + large labeled piece counts + correction/delete), `Earnings` (confirmed vs conditional separation, never blending rework/unaccounted into earned income), and `Settings` (synthetic reset + privacy controls).
3. Verify measured contrast (`>= 4.5:1` / `>= 3:1`), `200%` text size reflow, keyboard navigation, and full Playwright E2E canonical journey against live local Uvicorn.
