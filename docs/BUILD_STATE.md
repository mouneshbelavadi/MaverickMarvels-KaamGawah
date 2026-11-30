# KaamGawah — Bolti Passbook: Build State (`BUILD_STATE.md`)

**Project:** KaamGawah — Bolti Passbook (*"Every piece counts. Every rupee matters."*)  
**Last Updated:** 2026-11-30 (IST)  
**Working Deadline:** `30 November 2026, 11:59 PM IST` (authenticated dashboard wording; conflicting `29 November` on public organizer page must be re-verified live before submission)  
**Separate Round 2 Statement Compatibility:** `UNVERIFIED` (proceeding with KaamGawah under explicit user authorization; modular architecture retained)  
**Current Revision:** *Speaking Work Journal* UI/UX redesign (`redesign/speaking-work-journal`; Cobalt & Porcelain tokens, offline bundled Noto/Plus Jakarta Sans fonts, verified locally & in Keyless Docker)

---

## 1. Milestone & Gate Status Summary

| Stage / Milestone | Playbook Ref | Status | Gate Evidence / Key Artifacts |
|---|---|---|---|
| **Pre-Build Context & Readiness** | Context Load | `PASS` | Both source docs read completely; 10 read-only audit checks verified zero pre-existing code; [PHASE_BUILD_SUMMARY.md](../PHASE_BUILD_SUMMARY.md) initialized. |
| **`M0`: Scope & Contracts** | Phase 0 | `PASS` | `docs/requirements.md`, `docs/architecture.md`, `docs/DECISIONS.md`, `docs/design-system.md`, `docs/voice-localization-plan.md`, `docs/roadmap-and-cut-plan.md`, `.gitignore`, 5 materialized skills in `.agents/skills/` with MIT/Apache-2.0 notices. |
| **`M1`: Foundation & Docker** | Phase 1 | `PASS (VERIFIED IN M6 COLD-START)` | `Dockerfile` (`node:24-slim` -> `python:3.13-slim`, non-root `appuser`), root `docker-compose.yml` (`3000:8000`), `.dockerignore`, `.env.example`, `README.md`, FastAPI `/api/health` + `/api/capabilities`, SQLite `001_initial_schema.sql`, React+TS shell. |
| **`M2`: Ledger & Reconciliation** | Phase 2 | `PASS` | Integer-paise deterministic engine (`clock.py`, `money.py`, `reconciliation.py`), transactional SQLite ledger (`ledger.py`), demo seed (`seed.py`), strict Pydantic v2 DTOs (`schemas_ledger.py`), FastAPI routes, API fixtures (`tests/fixtures/`). See `docs/phases/phase-2-report.md`. |
| **`M3`: Passbook UI** | Phase 3 | `PASS` | Connected responsive accessible React passbook (`SpeakHomeScreen`, `WorkPassbookScreen`, `EarningsScreen`, `SettingsScreen`, `SharedDraftReview`, `BatchSwitcherModal`) across `en-IN`, `hi-IN` (unreviewed), `ta-IN` (provisional). See `docs/phases/phase-3-report.md`. |
| **`M4`: Multilingual Voice** | Phase 4 | `PASS (LIVE MIC NOT RUN)` | Web Speech/TTS adapters (`voice/capabilities.ts`, `voice/speechAdapter.ts`), 11-state `voiceReducer`, `VoiceCapturePanel`, zero-autoplay `SpeechReadbackBar`, multilingual parser (`backend/app/services/parser.py`). See `docs/voice-capabilities.md` and `docs/phases/phase-4-report.md`. |
| **`M5`: Resilience & Controls** | Phase 5 | `PASS (MOCKED MEDIA/SHARE; OFFLINE STT OMITTED)` | Versioned PWA shell cache (`public/sw.js` skipping `/api/*`, `/favicon.ico`, `/icons/icon.svg`), consent-gated recorder, 7-day IndexedDB queue, Share/Copy/Download recovery, Settings local clear. See `docs/phases/phase-5-report.md`. |
| **`M6`: QA & Cold-Start** | Phase 6 | `PASS (LIVE MIC & MANUAL SCREEN READER NOT RUN)` | Closed `F01–F14, F17–F18` gaps (`F15` `NOT APPLICABLE`); fixed modal focus/inertness/subcodes/`F14` precedence/PWA icon/stale copy/bundle split; `59/59 pytest`; all 5 Playwright suites + clean disposable `git clone` keyless Docker cold-start (`Docker 29.4.3`, `F16` volume persistence across `restart` and `down`/`up`). See `docs/qa/*` and `docs/phases/phase-6-report.md`. |
| **`M7`: Submission Assets** | Phase 7 | `LOCAL ASSETS PASS (RECORDING / GITHUB PUSH / YOUTUBE UPLOAD PENDING)` | Finalized [README.md](../README.md), [repo-publication.md](submission/repo-publication.md), `2:50` (`170s`) [demo-video-script-and-guide.md](submission/demo-video-script-and-guide.md) (`INCOMPLETE` live human capture), `6` real UI PNGs in `docs/submission/assets/`, editable [kaamgawah-deck.html](submission/kaamgawah-deck.html), and verified 7-page selectable-text [kaamgawah-pitch-deck.pdf](submission/kaamgawah-pitch-deck.pdf) (`0` `U+FFFD` glyphs). Zero external push/upload run without authorization. See `docs/phases/phase-7-report.md`. |
| **`M8`: Final Readiness** | Phase 8 | `NOT READY (SOFTWARE READY; EXTERNAL PUBLISH/RECORDING PENDING)` | Rehearsed clean-clone Docker on `279d19f` (`/api/health`, `/api/capabilities`, Playwright smoke + Phase 6 QA, restart persistence `PASS`), verified `7`-page selectable PDF (`sha256` `aa658378...`, `0` `U+FFFD`), fixed `README.md` API/field parity & `phase-7-report.md` reminder, and authored [submission-checklist.md](submission-checklist.md), [submission-manifest.json](submission/submission-manifest.json) & `docs/phases/phase-8-report.md`. Blocked solely on external human/team publishing actions. |

---

## 2. Frozen Stack & Local Toolchain Snapshot

- **Stack Implemented (`M1–M6`):** React `19.3.1` + TypeScript `7.0.2` (Vite `8.4.0`) compiled static frontend (`44` modules, split chunks <= `233.88 kB`) served from FastAPI `0.141.1` + Uvicorn `0.52.4` + Pydantic `2.13.5` + SQLite (`001_initial_schema.sql`).
- **Original Authored Scope (`1074b93`):** `59` app source files (`28,935` total / `26,534` non-blank LOC) + `16` test/fixture files (`4,469` total / `3,981` non-blank LOC) + `12` config files (`368` / `338` LOC); adapted `.agents/skills/` (`13` files) & lockfile/docs tracked separately.
- **Verified Commands Run After *Speaking Work Journal* Redesign (`redesign/speaking-work-journal`):**
  - `cd frontend && npm run typecheck && npm run build` — `PASS` (`0` TS errors; `71` modules with offline bundled `@fontsource-variable/plus-jakarta-sans` + 6 `@fontsource/noto-sans` Indic/Latin packages).
  - `python -m pytest backend/tests -v` — `PASS` (`61 passed, 0 failed`).
  - `python tests/smoke_e2e.py`, `phase3_ui_e2e.py`, `phase4_voice_e2e.py` (`MOCKED_BROWSER_SPEECH_API`), `phase5_resilience_e2e.py` (`MOCKED_MEDIA_AND_SHARE_APIS`), `phase6_qa_e2e.py` — ALL `PASS`.
  - Visual screenshot & Web Interface Guidelines audit across `320px` Tamil, `390px` mobile, `768px` tablet, `1440px` desktop, and `1440px` at `200%` text scaling (`overflowX: false` across all tested views). Live Keyless `docker compose up --build -d` verified via `python tests/smoke_e2e.py --base-url http://localhost:3000` (`SMOKE_E2E_PASSED`). Live human mic speech trials and manual screen-reader checks were not run in this session.

---

## 3. API & Schema Versions

- **Schema Version:** `1` (`backend/app/migrations/001_initial_schema.sql`: `schema_migrations`, `workspaces`, `contractors`, `work_orders`, `work_events`, `idempotency_records`; auto-seeds synthetic `ws_demo_default` only if `workspaces` is empty).
- **Implemented Endpoints (`M2`):** `GET /api/health`, `GET /api/capabilities`, `GET /api/orders`, `GET /api/orders/{id}`, `GET /api/orders/{id}/receipt`, `DELETE /api/orders/{id}`, `POST /api/events/confirm`, `POST /api/events/{id}/correct`, `DELETE /api/events/{id}`, `GET /api/summary`, `POST /api/demo/reset`, `POST /api/voice/parse`, `POST /api/voice/transcribe` (returns `503 PROVIDER_UNAVAILABLE` `"Voice provider key not set"` when keyless), `/api/{path:path}` JSON `404 API_ROUTE_NOT_FOUND` catch-all, `/assets/*` strict `404`, SPA fallback `index.html`.
- **Error Envelope:** `{ "error": { "code", "message", "details", "retryable", "request_id" } }`.

---

## 4. Language & Provider Capability Coverage

| Layer | `en-IN` | `hi-IN` | `ta-IN` | `te-IN` | `kn-IN` | `ml-IN` *(active vs planned `mr-IN`)* | `mr-IN` *(deferred)* |
|---|---|---|---|---|---|---|---|
| **UI Dictionaries** | `IMPLEMENTED` (Baseline) | `UNREVIEWED` (Speaker check pending) | `UNREVIEWED` (Speaker check pending) | `UNREVIEWED` (Speaker check pending) | `UNREVIEWED` (Speaker check pending) | `UNREVIEWED` (Implemented in place of `mr-IN`) | `DEFERRED` (Not active) |
| **Deterministic Parser** | `PASS` (Automated) | `PASS` (Automated) | `PASS` (Automated) | `PASS` (Automated) | `PASS` (Automated) | `PASS` (Automated) | `DEFERRED` |
| **Live Browser STT / TTS** | `MOCKED PASS · LIVE MIC NOT RUN` | `MOCKED PASS · LIVE MIC NOT RUN` | `MOCKED PASS · LIVE MIC NOT RUN` | `LIVE MIC NOT RUN` | `LIVE MIC NOT RUN` | `LIVE MIC NOT RUN` | `DEFERRED` |

- **Scope Discrepancy Note:** Early planning docs scoped `mr-IN`, whereas the active application implements **`ml-IN` (`മലയാളം`)** alongside `en-IN`, `hi-IN`, `ta-IN`, `te-IN`, and `kn-IN`. `mr-IN` remains unimplemented and is not advertised as active.

- **Optional Provider Mode:** `SPEECH_PROVIDER=browser`, `keyless_mode=true`, zero startup network calls, zero secrets exposed.

---

## 5. Team-Lead Single-Submission Handoff & Unfinished External Gate (`M8`)

- **Overall Verdict (`M8`):** **`NOT READY`** — clean-clone Docker (`279d19f`), tests, and selectable-text `7`-slide PDF (`sha256`: `aa65837821c22e26eaab0aaf1ec342e5cb4064c3e3031c96246a1cd80f2586a2`) are verified ready locally; see [submission-checklist.md](submission-checklist.md), [submission-manifest.json](submission/submission-manifest.json), and `docs/phases/phase-8-report.md`.
- Complete live consenting speaker mic trials (`hi-IN` + `ta-IN`) and manual TalkBack/NVDA checks ([live-voice-and-speaker-protocol.md](qa/live-voice-and-speaker-protocol.md), [accessibility-audit.md](qa/accessibility-audit.md)), plus the `<=180s` live human demo video + YouTube upload ([demo-video-script-and-guide.md](submission/demo-video-script-and-guide.md)) and logged-out playback verification.
- Supply final team identity for Slide 1 of [kaamgawah-deck.html](submission/kaamgawah-deck.html) -> re-run `python tests/build_submission_pdf.py` and refresh `pdf_sha256` in [submission-manifest.json](submission/submission-manifest.json) if replacing `PENDING TEAM DETAILS`.
- Authorize & push public GitHub repo ([repo-publication.md](submission/repo-publication.md)), record remote teammate clean-clone result ([independent-repro-kit.md](qa/independent-repro-kit.md)), verify live portal deadline (`29 Nov` vs `30 Nov`) & Round 2 statement compatibility, and have the team lead submit once.
