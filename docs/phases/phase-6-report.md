# Phase 6 Execution Report (`M6`: Integrated QA, Accessibility & Clean-Clone Cold Start)

**Project:** KaamGawah — Bolti Passbook (*"Every piece counts. Every rupee matters."*)  
**Date:** 2026-11-28 (IST)  
**Scope:** Freeze feature expansion, audit & fix real functional/accessibility/hygiene defects, verify `F01–F18` cleanly (`F15` honestly `NOT APPLICABLE`), run clean-clone keyless Docker cold-start verification (`Docker 29.4.3`), refresh LOC metrics, and prepare `M7` prerequisites.

---

## 1. Root-Cause Defects Fixed in `M6`

1. **API Validation Subcode Loss ([backend/app/errors.py](../../backend/app/errors.py)):** FastAPI's `validation_exception_handler` flattened Pydantic `model_validator` `ValueError("QUANTITY_CONSERVATION_ERROR: ...")` to `subcode: "VALUE_ERROR"`. Added `_extract_validation_subcode_and_message` so `422 VALIDATION_ERROR` responses preserve domain subcodes like `QUANTITY_CONSERVATION_ERROR` for localized UI error mapping.
2. **F14 Active-Order Precedence & Disambiguation Loop ([backend/app/services/parser.py](../../backend/app/services/parser.py), [frontend/src/components/VoiceCapturePanel.tsx](../../frontend/src/components/VoiceCapturePanel.tsx)):**
   - Passive `active_order_id` previously short-circuited `_resolve_target_order`, ignoring spoken contractor/work-type ambiguity when `>= 2` active batches matched. Updated precedence so explicit spoken filters disambiguate when multiple batches match, while explicit candidate selection sets `conversation_context: { order_disambiguated: true }`.
   - Fixed a synchronous `sessionRef.current` race in `parseTranscriptWithServer` where fast localhost `/api/voice/parse` responses could be dropped if resolved prior to React render commit.
3. **`F13` Non-Blocking Duplicate Warning Surface ([frontend/src/app/App.tsx](../../frontend/src/app/App.tsx)):** `handleDraftSaved` previously discarded `result.warnings`; surfaced `POSSIBLE_DUPLICATE_PAYMENT` cleanly on the confirmed `.kg-saved-banner`.
4. **Modal Focus Management, Inertness, Live Regions & Sticky Topbar Obscuration ([useModalFocus.ts](../../frontend/src/utils/useModalFocus.ts), [AppShell.tsx](../../frontend/src/components/AppShell.tsx), [App.tsx](../../frontend/src/app/App.tsx), [tokens.css](../../frontend/src/styles/tokens.css), [app.css](../../frontend/src/styles/app.css)):** Added `Tab`/`Shift+Tab` trapping, `Escape`, focus restore on close, step-switch & invalid-field focus management, `aria-hidden`/`inert` background masking while dialogs are open, persistent ARIA live saved banner across all 4 tabs, named landmarks (`unnamed_regions === 0`), `--kg-topbar-clearance: 10.5rem`, and `>= 48px` `.kg-lang-btn` width.
5. **Vite Bundle Chunk Splitting ([App.tsx](../../frontend/src/app/App.tsx), [vite.config.ts](../../frontend/vite.config.ts)):** Lazy-loaded non-home screens and modals and split `react`/`react-dom`, eliminating Vite's `>500 kB` single-chunk warning (`233.88 kB` index / `218.25 kB` react).
6. **PWA Icon 404, Stale Copy & Local Machine Paths ([favicon.ico](../../frontend/public/favicon.ico), [icon.svg](../../frontend/public/icons/icon.svg), [manifest.webmanifest](../../frontend/public/manifest.webmanifest), [sw.js](../../frontend/public/sw.js), [resilienceCopy.ts](../../frontend/src/i18n/resilienceCopy.ts), [strings.ts](../../frontend/src/i18n/strings.ts), [passbookCopy.ts](../../frontend/src/i18n/passbookCopy.ts), [README.md](../../README.md), `tests/phase{3,4,5}_*_e2e.py`):** Added valid `/favicon.ico` & `/icons/icon.svg`, removed unused `PassbookEmptyCard.tsx`, replaced stale `"arrives in Phase 4"`/`"in M1"` text & 3 hardcoded English snippets, updated `README.md`, and replaced hardcoded local machine paths with relative Markdown links and `--screenshot-dir` (`tempfile.gettempdir()`).

---

## 2. Verification Summary & Generated QA Reports

| Report / Suite | Verdict | Key Outcome |
|---|---|---|
| **Frontend Typecheck & Production Build** | `PASS` | `tsc --noEmit` (`0` errors) + `vite build` (`44` modules, `0` chunk warnings). |
| **Backend Unit & API Suite (`pytest`)** | `PASS` | `59 passed, 0 failed` in `2.39s` (includes `QUANTITY_CONSERVATION_ERROR`, `DECREASED_CUMULATIVE_PROGRESS`, neutral `"according to your records"` wording, and omitted due date parity). |
| **Integrated Browser QA & A11y (`tests/phase6_qa_e2e.py`) + Prior E2E Suites** | `PASS` *(with explicit mocks on `phase4`/`phase5`)* | `smoke_e2e.py`, `phase3_ui_e2e.py`, `phase4_voice_e2e.py` `[MOCKED_BROWSER_SPEECH_API]`, `phase5_resilience_e2e.py` `[MOCKED_MEDIA_AND_SHARE_APIS]`, and `phase6_qa_e2e.py` ALL passed (`0` console/page errors). |
| **Clean-Clone Keyless Docker Cold-Start (`F16`)** | `PASS` | Fresh `git clone` (`HAS_ENV=False`) on Docker `29.4.3`: `/api/health`, `/api/capabilities` (`keyless_mode: true`), `/api/voice/transcribe` (`503`), `/favicon.ico`, `appuser` (`uid=999`) `/data/kaamgawah.db`, `smoke_e2e.py`, `phase6_qa_e2e.py`, restart + container-recreation persistence (`count=4`), clean `down -v`. |
| **Traceable Reports Written** | `PASS` | [f01-f18-report.md](../qa/f01-f18-report.md), [accessibility-audit.md](../qa/accessibility-audit.md), [live-voice-and-speaker-protocol.md](../qa/live-voice-and-speaker-protocol.md), [public-safety-and-release-audit.md](../qa/public-safety-and-release-audit.md), [independent-repro-kit.md](../qa/independent-repro-kit.md). |
| **Remaining External / Human Gaps (`NOT RUN`)** | **Disclosed Honestly** | Live consenting `hi-IN` & `ta-IN` speaker microphone recognition, manual Android TalkBack / desktop NVDA navigation, independent remote teammate clone sign-off (`PENDING INDEPENDENT REPORT`), `F15` marked `NOT APPLICABLE`. |
