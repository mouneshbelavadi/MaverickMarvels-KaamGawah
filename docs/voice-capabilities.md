# KaamGawah — Bolti Passbook: Voice Capability & Honest Test Matrix

**Date:** 2026-11-28 (IST)  
**Scope (`M4`):** Keyless browser Web Speech + deterministic server parser + user-triggered speech synthesis across `en-IN`, `hi-IN` (unreviewed draft), and provisional `ta-IN` (`te-IN` / `mr-IN` deferred; zero 6-language claims).

---

## 1. Per-Locale Architecture & Capability Matrix

| Locale | UI Dictionary | Deterministic Parser (`POST /api/voice/parse`) | Browser STT (`SpeechRecognition`) | Browser TTS (`speechSynthesis`) | Keyless Upload STT (`POST /api/voice/transcribe`) |
|---|---|---|---|---|---|
| **`en-IN`** | `PASS` (Baseline) | `PASS` (Automated tests) | Runtime browser check (`isSecureContext` + API probe) | Runtime voice-tag match (`en`) | Returns `503 PROVIDER_UNAVAILABLE` (`"Voice provider key not set"`) |
| **`hi-IN`** | `IMPLEMENTED_UNREVIEWED` *(Speaker review pending)* | `PASS` (Hindi Devanagari + Romanized Hinglish + English loanwords) | Runtime browser check (`isSecureContext` + API probe) | Runtime voice-tag match (`hi`); honest text notice if voice absent | Returns `503 PROVIDER_UNAVAILABLE` |
| **`ta-IN`** *(Provisional 2nd)* | `PROVISIONAL_UNREVIEWED` *(Speaker review pending)* | `PASS` (Tamil script + Tanglish Romanized + English loanwords) | Runtime browser check (`isSecureContext` + API probe) | Runtime voice-tag match (`ta`); honest text notice if voice absent | Returns `503 PROVIDER_UNAVAILABLE` |
| **`te-IN` / `mr-IN`** | `DEFERRED` | `DEFERRED` | Not advertised | Not advertised | `—` |

> **Critical Invariant:** Having `window.SpeechRecognition` or `window.speechSynthesis` present on a browser does **not** prove `hi-IN` or `ta-IN` acoustic or voice support. KaamGawah checks `speechSynthesis.getVoices()` by language tag (`hi` / `ta` / `en`) and shows a truthful text fallback whenever a matching voice is missing rather than silently speaking English for a Hindi or Tamil worker.

---

## 2. Implemented Voice Controls & Privacy Guarantees

1. **Explicit 11-State Lifecycle (`frontend/src/voice/voiceStateMachine.ts`):**
   `idle -> requesting_permission -> listening -> processing -> clarifying | reviewing_draft | error_recovery -> confirming -> saving -> saved | speaking_feedback`.
2. **Stale Session Rejection & Teardown (`frontend/src/voice/speechAdapter.ts`):**
   Monotonic `sessionId` rejects any recognition or parse callback belonging to a cancelled, stopped, or superseded session; `onend`/`onerror`/`onresult`/`onstart` handlers are cleared and recognition is aborted cleanly on cancel, locale switch, unmount, or before starting speech output.
3. **Zero Autoplay Audio Privacy (`frontend/src/components/SpeechReadbackBar.tsx`):**
   Nothing speaks on page load, tab switch, query parse, or save completion. `Read Summary` / `Read Balance` runs strictly on explicit tap with immediate `Stop Audio` and `Mute Audio` controls.
4. **Uncertainty-Safe Assent & Atomic Review:**
   Silence, empty input, or weak/ambiguous tokens (`"theek hai"`, `"hmm"`, `"ok"`, `"shayed"`, `"accha"`) never trigger `confirm`. Spoken confirmation commits ONLY when a reviewed draft is active. Multi-event utterances (`35 pairs + ₹40 thread`) produce one atomic bundle requiring one deliberate confirmation.
5. **2-Failure Touch/Text Escalation:**
   Two consecutive speech/recognition/unsupported failures automatically highlight a large `"Edit with Touch / Text"` card routing smoothly to `SharedDraftReview`, while an always-visible editable transcript box works seamlessly even when a mic is blocked or offline.

---

## 3. Evidence Boundary: Automated vs. Live Human Verification

| Evidence Category | Status | Scope & What It Proves |
|---|---|---|
| **Keyless Backend Parser & API Tests (`backend/tests/test_voice_parser.py`)** | `PASS` | Proves spoken digits/words (`hi-IN`/`ta-IN`/`en-IN`), rate vs. total, money vs. quantity, cumulative vs. delta progress, `"kal"` IST date ambiguity, `F14` multi-order clarification + contractor resolution, `F11` self-correction replacement (`100 nahi, 120`), strict confirmation gating, code-mixing locale lock, unit-mismatch rejection, and keyless `503` on `/api/voice/transcribe`. |
| **Browser UI + State Machine Checks (`tests/phase4_voice_e2e.py`, `MOCKED_BROWSER_SPEECH_API`)** | `PASS (MOCKED)` | Uses mocked `window.SpeechRecognition` and `window.speechSynthesis` in headless Chromium. Proves UI transitions, zero autoplay, missing-TTS-voice truthful fallback, `100 nahi, 120` slot replacement, `"theek hai"` non-commit vs `"haan save karo"` save, stale session cancellation, 2-failure fallback UI, and `320px` reflow. **Does NOT prove live human microphone accuracy.** |
| **Live Human Speaker + Real Microphone Hardware Trial** | **`NOT RUN`** | Requires real Chrome/Edge on localhost/HTTPS with physical microphone & consenting Hindi/Hinglish and Tamil speakers in Phase 6 (`M6`). |

---

## 4. Live Human Mic Verification Protocol (For Phase 6)

1. Open `http://localhost:3000` in Chrome/Edge with a working microphone (`isSecureContext === true`).
2. Test `hi-IN`, provisional `ta-IN`, and `en-IN` across: order creation, atomic progress+expense, delivery split, balance query, mic permission denial -> manual typing recovery, missing TTS voice notice, and `Stop Audio` / `Mute Audio`.
3. Log device model, browser version, OS voices list, spoken phrase, recognized transcript, parsed fields, and pass/fail notes.
