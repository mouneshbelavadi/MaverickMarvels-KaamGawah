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

- **Schema Version:** `2` (`backend/app/migrations/001_initial_schema.sql` + `002_worker_profiles.sql`: `schema_migrations`, `workspaces`, `contractors`, `work_orders`, `work_events`, `idempotency_records`, `worker_profiles`; auto-seeds synthetic `ws_demo_default` only if `workspaces` is empty). See [migration-and-recovery.md](migration-and-recovery.md).
- **Implemented Endpoints (`M2`):** `GET /api/health`, `GET /api/capabilities`, `GET /api/orders`, `GET /api/orders/{id}`, `GET /api/orders/{id}/receipt`, `DELETE /api/orders/{id}`, `POST /api/events/confirm`, `POST /api/events/{id}/correct`, `DELETE /api/events/{id}`, `GET /api/summary`, `POST /api/demo/reset`, `POST /api/voice/parse`, `POST /api/voice/transcribe` (returns `503 PROVIDER_UNAVAILABLE` `"Voice provider key not set"` when keyless), `/api/{path:path}` JSON `404 API_ROUTE_NOT_FOUND` catch-all, `/assets/*` strict `404`, SPA fallback `index.html`.
- **Error Envelope:** `{ "error": { "code", "message", "details", "retryable", "request_id" } }`.

---

## 4. Language & Provider Capability Coverage (Reported Separately)

| Layer | `en-IN` *(English)* | `hi-IN` *(Hindi / Hinglish)* | `kn-IN` *(Kannada / Kanglish)* | `ta-IN` *(Tamil / Tanglish)* | `te-IN` *(Telugu)* & `ml-IN` *(Malayalam)* | `mr-IN` *(Deferred)* |
|---|---|---|---|---|---|---|
| **UI Translation Dictionary** | `IMPLEMENTED` (Baseline) | `IMPLEMENTED` *(Speaker check pending)* | `IMPLEMENTED` *(Speaker check pending)* | `IMPLEMENTED` *(Speaker check pending)* | `IMPLEMENTED` *(Speaker check pending)* | `DEFERRED` (Not active) |
| **Deterministic Server Parser** | `PASS` (Automated) | `PASS` (Automated — Devanagari + Hinglish) | `PASS` (Automated — script + Kanglish) | `PASS` (Automated — Tamil + Tanglish) | `PARTIAL` (Numbers `0..1000` + nav + chips; full domain verbs pending) | `DEFERRED` |
| **Browser STT (`SpeechRecognition`)** | `MOCKED PASS` · Real mic `NOT RUN` | `MOCKED PASS` · Real mic `NOT RUN` | `RUNTIME PROBE` · Real mic `NOT RUN` | `RUNTIME PROBE` · Real mic `NOT RUN` | `RUNTIME PROBE` · Real mic `NOT RUN` | `DEFERRED` |
| **Browser TTS (`speechSynthesis`)** | `MOCKED PASS` (OS voice dependent) | `MOCKED HONEST FALLBACK` (OS voice dependent) | `RUNTIME VOICE MATCH` (OS voice dependent) | `RUNTIME VOICE MATCH` (OS voice dependent) | `RUNTIME VOICE MATCH` (OS voice dependent) | `DEFERRED` |
| **Upload STT (`/api/voice/transcribe`)** | Keyless `503` | Keyless `503` | Keyless `503` | Keyless `503` | Keyless `503` | `—` |

- **Scope & Connectivity Discrepancy Notes:**
  1. Early planning docs scoped `mr-IN`; the active application implements **`kn-IN`**, **`ta-IN`**, **`hi-IN`**, **`en-IN`**, **`te-IN`**, and **`ml-IN`**, while `mr-IN` remains unimplemented (`DEFERRED`).
  2. **Browser STT Connectivity:** Standard Chromium Web Speech `SpeechRecognition` generally requires vendor cloud connectivity (not claimed offline). Typing, touch forms, and the consented local audio queue remain fully usable offline; see [voice-capabilities.md](voice-capabilities.md).
  3. **Optional Provider Mode:** `SPEECH_PROVIDER=browser`, `keyless_mode=true`, zero startup network calls, zero secrets required.

---

## 5. Phase 1 Pure Domain & Phase 2 Clarification/Confirmation Workflow (`2026-11-30`)

- **Phase 1 — Pure Domain Package (`backend/app/domain/`):** Consolidated deterministic integer-paise parsing, unit compatibility checks, delta/cumulative/rework-transfer event semantics, structured clarification errors (`DomainValidationError`), reconciliation, workspace non-netting summaries, and receipt payload formatting into `backend/app/domain/` (`errors.py`, `money.py`, `events.py`, `reconciliation.py`, `__init__.py`), strictly free of UI, speech, LLM, FastAPI, Pydantic, and SQLite imports (enforced via AST test). `backend/app/services/money.py` and `backend/app/services/reconciliation.py` delegate cleanly with zero duplication. Documented in [financial-invariants.md](financial-invariants.md).
- **Phase 2 — Clarification, Read-Back & Exact-Draft Confirmation Workflow:**
  - **Explicit Workflow State Machine ([voiceStateMachine.ts](../frontend/src/voice/voiceStateMachine.ts)):** Enforces `captured -> needs_clarification -> ready_for_read_back -> awaiting_confirmation -> confirmed -> saving -> saved`, plus `cancelled`, `validation_failed`, and `save_failed`. Tracks canonical `draftSignature`; any correction wipes prior read-back/review/confirmation (`ready_for_read_back`), cancellation writes nothing (`cancelled`), and unconfirmed save attempts block cleanly (`CONFIRMATION_REQUIRED` / `READ_BACK_REQUIRED`).
  - **Non-Mutating Bounded Clarification Engine ([clarification.py](../backend/app/services/clarification.py), [parser.py](../backend/app/services/parser.py), [schemas_ledger.py](../backend/app/schemas_ledger.py)):** Handles `"I got 30,000 for 10 pairs"` (payment vs. agreed total vs. other), `"15 returned"` (rework vs. rejected vs. other), `"Got 1000"` across multiple batches (batch/allocation disambiguation even when passive active batch is selected), `"80 accepted"` (additional acceptance vs. total), missing rate, unclear/mixed units, and conflicting quantities using one short question at a time while preserving previously confirmed person/batch context and assembling `read_back_facts` via Phase 1 domain reconciliation.
  - **Accessible Read-Back & Speech Unavailability Disclosure ([VoiceCapturePanel.tsx](../frontend/src/components/VoiceCapturePanel.tsx), [SpeechReadbackBar.tsx](../frontend/src/components/SpeechReadbackBar.tsx), [SharedDraftReview.tsx](../frontend/src/components/SharedDraftReview.tsx)):** Displays and reads back person/contractor, work batch, rate, unit, entry amount/quantity, and resulting balance. Never fakes TTS completion; when speech output is unavailable or muted (or non-audio accessibility path chosen), discloses speech status honestly and requires explicit accessible fact review before confirming.
- **Pending Decisions Before Schema/API Changes (`ADR-004` / `ADR-008`):**
  1. Keep `work_orders.agreed_rate_paise` strictly `NOT NULL CHECK >= 1` in SQLite (`001_initial_schema.sql`), or add a migration/API mode allowing worker-reported orders with an initially pending (`NULL`) piece rate (already supported cleanly in `app.domain`).
  2. Persist multi-step `rework_resolved` events (`F15`, already implemented deterministically in `app.domain.reconciliation`) in `ledger.py` / `schemas_ledger.py` / SQLite beyond the current `ADR-008` single-delivery + correction boundary.
- **Verification Results (Phase 1 + Phase 2):**
  - `cd frontend && npm run typecheck && npm run build` — `PASS` (`0` TS errors, `71` modules built).
  - `python -m pytest backend/tests -v` — `PASS` (`76 passed, 0 failed`, including `test_domain_reconciliation.py` and `test_phase2_clarification_flow.py`).
  - `python tests/phase4_voice_e2e.py` — `PASS` (`PHASE4_VOICE_MOCKED_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)`).
  - `python tests/phase2_clarification_e2e.py` — `PASS` (`PHASE2_CLARIFICATION_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)`).

---

## 6. Phase 3 Database & Workflow Integration (`2026-11-30`)

- **Domain Engine Routing ([ledger.py](../backend/app/services/ledger.py)):** Replaced inline projected quantity/conservation/refund checks inside `_validate_projected_order_invariants` with direct delegation to `app.domain.compute_order_reconciliation` while mapping `DomainValidationError` subcodes into structured `ApiError` responses and `UnsupportedOperation` flags. Preserves `worker_reported` provenance and `workspace_id` isolation without altering v1/v2 schemas.
- **Atomic Multi-Part Bundle Parsing & Save ([parser.py](../backend/app/services/parser.py), [clarification.py](../backend/app/services/clarification.py)):** Multi-part reports such as `"80 accepted, 15 returned for rework, 5 unaccounted, got 1000"` parse into an atomic `bundle` (`DeliveryClassifiedOp` + `PaymentReceivedOp`), infer `delivered_qty = 100` from explicit split buckets while preserving bare `"80 accepted"` ambiguity, and commit in one `BEGIN IMMEDIATE` transaction via shared `bundle_id` (canonical ₹440 outstanding; adding ₹40 expense preserves ₹440 outstanding with ₹1,400 net earned and ₹960 net cash).
- **Double-Tap, Retry Idempotency & Stale-Batch Recalculation ([VoiceCapturePanel.tsx](../frontend/src/components/VoiceCapturePanel.tsx), [SharedDraftReview.tsx](../frontend/src/components/SharedDraftReview.tsx), [voiceStateMachine.ts](../frontend/src/voice/voiceStateMachine.ts)):**
  - `confirmInFlightRef` blocks double-taps synchronously; `draftIdempotencyKey` persists across transient `save_failed` retries (`replayed=True`) and rotates only after save or explicit post-stale refresh so distinct equal-amount legitimate payments are never deduplicated (`POSSIBLE_DUPLICATE_PAYMENT` warning remains non-blocking).
  - Passive `orders` version drift and server `409 STALE_VERSION` responses trigger `STALE_BATCH_DETECTED`, clear prior read-back/review/confirmation state, refresh workspace data, and invoke non-mutating `recalculate_draft` parsing so the worker reviews updated balances before confirming.
- **Migration & Recovery Steps:** Documented in [migration-and-recovery.md](migration-and-recovery.md).
- **Verification Results (Phase 3 Post-Edit Suite):**
  - `cd frontend && npm run typecheck && npm run build` — `PASS` (`0` TS errors, `71` modules built).
  - `python -m pytest backend/tests -v` — `PASS` (`78 passed, 0 failed`, including `test_phase3_integration.py`).
  - `python tests/phase3_integration_e2e.py` — `PASS` (`PHASE3_INTEGRATION_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)`).
  - `python tests/phase2_clarification_e2e.py` — `PASS` (`PHASE2_CLARIFICATION_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)`).
  - `python tests/phase4_voice_e2e.py` — `PASS` (`PHASE4_VOICE_MOCKED_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)`).
  - `python tests/phase6_qa_e2e.py` — `PASS` (`PHASE6_QA_E2E_PASSED (local-uvicorn)`).

---

## 7. Phase 4 Voice-First Integration, Adapter Hardening & Localization (`2026-11-30`)

- **Speech Adapter & Echo Prevention ([speechAdapter.ts](../frontend/src/voice/speechAdapter.ts), [VoiceCapturePanel.tsx](../frontend/src/components/VoiceCapturePanel.tsx), [LoginScreen.tsx](../frontend/src/screens/LoginScreen.tsx), [SettingsScreen.tsx](../frontend/src/screens/SettingsScreen.tsx), [SharedDraftReview.tsx](../frontend/src/components/SharedDraftReview.tsx)):**
  - `speakLocalizedText` calls `cancelActiveRecognitionSessions()` cleanly before playback and sets `isSpeechSynthesisActive()`, causing `recognition.onresult` to ignore any recognition result while TTS is speaking (also interrupting open `LoginScreen` name capture before spoken guidance).
  - `PAUSE_MIC_FOR_SPEECH` in [voiceStateMachine.ts](../frontend/src/voice/voiceStateMachine.ts) transitions active listening cleanly back to draft/clarify/idle when speech output interrupts capture; `Stop Listening` keeps recognition listeners attached to flush unfinalized interim results before ending (with a 650ms fallback flush timer); silent `onEnd` and unexpected external `"aborted"` interruptions transition to recoverable failure states cleanly rather than hanging at `"listening"`.
  - Added dedicated localized handling for `language-not-supported`, `network` (disclosing browser STT connectivity dependency honestly), `audio-capture`, `not-allowed`, `no-speech`, and external `aborted`, plus localized `stageBadges` for all 6 locales (`kn-IN`, `te-IN`, `ml-IN` included) and `role="status"`/`aria-live="polite"`/`role="alert"` indicators across all 9 workflow stages (`ready`, `listening`, `processing`, `clarification`, `read-back`, `confirmation`, `saving`, `success`, `failure`).
- **Voice Workflows & Regional Language Expansion ([parser.py](../backend/app/services/parser.py), [clarification.py](../backend/app/services/clarification.py)):**
  - Extended `parser.py` and `clarification.py` with Kannada script + Kanglish vocabulary (`ನೂರು`, `ಜೋಡಿ`/`jote`, `ರೂಪಾಯಿ`/`roopayi`, `ಹೊಲಿಗೆ`/`holige`, `ಖರ್ಚು`/`kharchu`, `ದಾರ`/`daara`, `ಮುಗಿಸಿದೆ`/`mugiside`, confirm/cancel/uncertain phrases, localized read-back & answers), added non-numeric/named draft field corrections (`contractor_alias`, `unit`, `work_type`, `rate`, `quantity`, `accepted`/`rework`), and enriched `query_balance` to report both pending work counts (`remaining_to_complete_qty`, `completed_qty`, `rework_qty`) and pending payment balance (`outstanding_paise`).
- **Verification Results (Phase 4 Post-Edit Suite):**
  - `cd frontend && npm run typecheck && npm run build` — `PASS` (`0` TS errors, `71` modules built).
  - `python -m pytest backend/tests -q` — `PASS` (`79 passed, 0 failed`, including expanded `test_voice_parser.py`).
  - `python tests/phase4_voice_e2e.py` — `PASS` (`PHASE4_VOICE_MOCKED_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)`).
  - `python tests/phase2_clarification_e2e.py` — `PASS` (`PHASE2_CLARIFICATION_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)`).
  - `python tests/phase3_integration_e2e.py` — `PASS` (`PHASE3_INTEGRATION_E2E_PASSED (MOCKED_BROWSER_SPEECH_API)`).
  - `python tests/phase6_qa_e2e.py` — `PASS` (`PHASE6_QA_E2E_PASSED (local-uvicorn)`).
  - See [voice-capabilities.md](voice-capabilities.md) for separate per-locale UI/parser/STT/TTS support tables, initial microphone activation steps, and browser restrictions.
  - Real physical microphone testing with numbers, rupees, names, pairs, and corrections on target Android/desktop devices remains `NOT RUN` in this headless sandbox; see [live-voice-and-speaker-protocol.md](qa/live-voice-and-speaker-protocol.md).

---

## 8. Phase 5 UI Refinement & Accessible Polish (`2026-11-30`)

- **Decluttered Workflow & Zero Duplicate Chrome ([SpeakHomeScreen.tsx](../frontend/src/screens/SpeakHomeScreen.tsx), [VoiceCapturePanel.tsx](../frontend/src/components/VoiceCapturePanel.tsx)):**
  - Removed the duplicated `.kg-sample-tag` heading pill and tucked secondary non-live sample phrase buttons inside an accessible collapsible `<details className="kg-card kg-disclosure">` panel so Speak Home stays focused on one clear Speak action, manual entry, and compact active-batch context.
  - Replaced dual bordered workflow badges with one primary status pill plus an understated transition stage caption (hidden visually when `idle`), while restoring full Phase 3 `STALE_VERSION` recalculation (`recalculateDraftForOrder` session sync) and Phase 4 mic/TTS echo cancellation and interim stop flushing.
- **Plain-Language Earnings & Piecework Clarity ([passbookCopy.ts](../frontend/src/i18n/passbookCopy.ts), [EarningsScreen.tsx](../frontend/src/screens/EarningsScreen.tsx), [WorkPassbookScreen.tsx](../frontend/src/screens/WorkPassbookScreen.tsx)):**
  - Added plain-language helper subtitles distinguishing **Accepted Earned** (*"From accepted pieces only"*), **Received** (*"Already paid to you"*), and emphasized **Outstanding** (*"Contractor still owes you"*).
  - Clarified **Correction / Rework** (*"Sent back to fix — not earned pay until re-accepted"*) and **Unaccounted** (*"Missing pieces — check with contractor"*) across all 6 active locales (`en-IN`, `hi-IN`, `ta-IN`, `te-IN`, `kn-IN`, `ml-IN`) and removed nested `.kg-pill` borders inside `.kg-piece-card` via `.kg-piece-header`.
- **Keyboard Focus, Reduced Motion & 320px/200%-Zoom Reflow ([app.css](../frontend/src/styles/app.css)):**
  - Strengthened high-contrast `:focus-visible` halo outlines (`outline: 3px solid var(--kg-focus-ring)`) across buttons, nav links, disclosure summaries, filter/period chips, and checkbox rows (`focus-within`).
  - Ensured `max-width: 100%` wrapping for Indic chips, period pills, hero money displays, `.kg-field-hint:has(> svg)` inline icon alignment, and `prefers-reduced-motion: reduce` button press safety.
- **Verification Results (Phase 5 Post-Edit Suite):**
  - `cd frontend && npm run typecheck && npm run build` — `PASS` (`0` TS errors, `71` modules built).
  - `python -m pytest backend/tests -q` — `PASS` (`79 passed, 1 warning`).
  - All 8 Playwright E2E scripts — `PASS`: `smoke_e2e.py`, `phase2_clarification_e2e.py`, `phase3_integration_e2e.py`, `phase3_ui_e2e.py`, `phase4_voice_e2e.py`, `phase5_resilience_e2e.py`, `phase6_qa_e2e.py`, and [phase5_ui_polish_e2e.py](../tests/phase5_ui_polish_e2e.py) (verified 6-locale x `320px`/`360px` (`200%` zoom)/`1280px` zero overflow & zero text clipping, reduced motion, keyboard Tab skip-link focus, empty/loading/HTTP-500 retry states, and canonical `₹1,800` / `₹1,440` / `₹1,000` / `₹440` / `₹40` / `₹1,400` / `₹960` / `₹270` / `₹90` UI values).

---

## 9. Team-Lead Single-Submission Handoff & Unfinished External Gate (`M8`)

- **Overall Verdict (`M8`):** **`NOT READY`** — clean-clone Docker (`279d19f`), tests, and selectable-text `7`-slide PDF (`sha256`: `aa65837821c22e26eaab0aaf1ec342e5cb4064c3e3031c96246a1cd80f2586a2`) are verified ready locally; see [submission-checklist.md](submission-checklist.md), [submission-manifest.json](submission/submission-manifest.json), and `docs/phases/phase-8-report.md`.
- Complete live consenting speaker mic trials (`hi-IN` + `ta-IN`) and manual TalkBack/NVDA checks ([live-voice-and-speaker-protocol.md](qa/live-voice-and-speaker-protocol.md), [accessibility-audit.md](qa/accessibility-audit.md)), plus the `<=180s` live human demo video + YouTube upload ([demo-video-script-and-guide.md](submission/demo-video-script-and-guide.md)) and logged-out playback verification.
- Supply final team identity for Slide 1 of [kaamgawah-deck.html](submission/kaamgawah-deck.html) -> re-run `python tests/build_submission_pdf.py` and refresh `pdf_sha256` in [submission-manifest.json](submission/submission-manifest.json) if replacing `PENDING TEAM DETAILS`.
- Authorize & push public GitHub repo ([repo-publication.md](submission/repo-publication.md)), record remote teammate clean-clone result ([independent-repro-kit.md](qa/independent-repro-kit.md)), verify live portal deadline (`29 Nov` vs `30 Nov`) & Round 2 statement compatibility, and have the team lead submit once.
