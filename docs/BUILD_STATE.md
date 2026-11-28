# KaamGawah — Bolti Passbook: Build State (`BUILD_STATE.md`)

**Project:** KaamGawah — Bolti Passbook (*"Every piece counts. Every rupee matters."*)  
**Last Updated:** 2026-11-28 (IST)  
**Working Deadline:** `30 November 2026, 11:59 PM IST` (authenticated dashboard wording; conflicting `29 November` on public organizer page must be re-verified live before submission)  
**Separate Round 2 Statement Compatibility:** `UNVERIFIED` (proceeding with KaamGawah under explicit user authorization; modular architecture retained)  
**Current Revision:** Isolated local Git repository on `main` inside `c:\Users\moune\OneDrive\Desktop\kaamgawah` (isolated from parent `C:/Users/moune/.git`)

---

## 1. Milestone & Gate Status Summary

| Stage / Milestone | Playbook Ref | Status | Gate Evidence / Key Artifacts |
|---|---|---|---|
| **Pre-Build Context & Readiness** | Context Load | `PASS` | Both source docs read completely; 10 read-only audit checks verified zero pre-existing code; [PHASE_BUILD_SUMMARY.md](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/PHASE_BUILD_SUMMARY.md) initialized. |
| **`M0`: Scope & Contracts** | Phase 0 | `PASS` *(Planning)* | `docs/requirements.md`, `docs/architecture.md`, `docs/DECISIONS.md`, `docs/design-system.md`, `docs/voice-localization-plan.md`, `docs/roadmap-and-cut-plan.md`, `docs/BUILD_STATE.md`, `docs/phases/phase-0-report.md`, `.gitignore`, and 5 materialized skills in `.agents/skills/` with MIT/Apache-2.0 notices. Zero app code created. |
| **`M1`: Foundation & Docker** | Phase 1 | `NOT STARTED` | Needs `Dockerfile`, root `docker-compose.yml`, `.dockerignore`, `.env.example`, `README.md`, minimal React+TS shell, FastAPI `/api/health` & `/api/capabilities`, SQLite volume init. |
| **`M2`: Ledger & Reconciliation** | Phase 2 | `NOT STARTED` | Needs migrations, single event ledger, integer-paise reconciliation engine, `F01–F14, F16–F17` backend tests. |
| **`M3`: Passbook UI** | Phase 3 | `NOT STARTED` | Needs ≤4 tabs (`Speak`, `Work`, `Earnings`, `Settings`), reusable draft review, permanent touch/text workflow, `en-IN`/`hi-IN` + locked 2nd locale dictionaries, measured WCAG contrast & reflow screenshots. |
| **`M4`: Multilingual Voice** | Phase 4 | `NOT STARTED` | Needs browser STT/TTS adapters, voice state machine, bilingual deterministic parser, `docs/voice-capabilities.md`, and separate live speaker test logs. |
| **`M5`: Resilience & Controls** | Phase 5 | `NOT STARTED` | Needs 2-failure fallback, denied mic/error recovery, privacy/delete/reset controls, consented receipt preview (`F18`), optional static PWA shell + pending queue (or honest unsupported state). |
| **`M6`: QA & Cold-Start** | Phase 6 | `NOT STARTED` | Needs executed `F01–F18` matrix, consenting human speaker noise trials, accessibility audit, clean-checkout Docker boot, independent friend/teammate clone verification. |
| **`M7`: Submission Assets** | Phase 7 | `NOT STARTED` | Needs finalized `README.md` with original-code LOC count, authorized public GitHub push, ≤180s YouTube demo, extractable-text 4-topic PDF deck. |
| **`M8`: Final Readiness** | Phase 8 | `NOT STARTED` | Needs live portal recheck, logged-out link checks, `docs/submission-checklist.md` & release manifest (`READY`), team lead single submit. |

---

## 2. Frozen Stack & Local Toolchain Snapshot

- **Frozen Stack (`M0` Contract):** React + TypeScript PWA (Vite build in Node stage) + Python FastAPI + SQLite in a single runtime container (`3000:8000`, `0.0.0.0`, non-root user, `/data/kaamgawah.db` named volume).
- **Local Toolchain Observed (Read-Only):**
  - `git 2.53.0.windows.1`
  - `node v24.14.0`, `npm 11.9.0`
  - `python 3.13.9` (Anaconda) / `py 3.13.10` (`python3` Windows Store alias fails with exit 9009 — use `python` locally)
  - `pytest 9.1.1` (`python -m pytest`)
  - `docker 29.4.3` CLI & `docker compose v5.1.3` CLI installed; **Docker Desktop Linux daemon (`dockerDesktopLinuxEngine`) was NOT running at initial check (`NOT RUN`)** — must be started before `M1` cold-start testing.
- **Verified Build/Test Commands:** `NONE RUN YET` (zero application code or containers exist at `M0`).

---

## 3. API & Schema Versions

- **Schema Version:** `0` (`NOT INITIALIZED` — DDL contract frozen in `docs/architecture.md` §3.2; migrations to be authored in `M1`/`M2`).
- **API Surface Frozen (`docs/architecture.md` §4):** `/api/health`, `/api/capabilities`, `/api/orders`, `/api/orders/{id}`, `/api/voice/parse`, `/api/voice/transcribe`, `/api/events/confirm`, `/api/events/{id}/correct`, `/api/summary`, `/api/orders/{id}/receipt`, `/api/demo/reset`, `DELETE /api/orders/{id}`, `DELETE /api/events/{id}`.
- **Error Envelope:** `{ "error": { "code", "message", "details", "retryable", "request_id" } }`.

---

## 4. Language & Provider Capability Coverage

| Layer | `hi-IN` | `ta-IN` *(Provisional 2nd)* | `kn-IN` *(Swap Option)* | `en-IN` | `te-IN` / `mr-IN` |
|---|---|---|---|---|---|
| **UI Dictionaries** | `PLANNED` (`M3`) | `PLANNED` (`M3`, lock pre-`M3`/`M4`) | `DEFERRED` (unless swapped) | `PLANNED` (`M3`) | `DEFERRED` (P1+) |
| **Deterministic Parser** | `PLANNED` (`M4`) | `PLANNED` (`M4`) | `DEFERRED` (unless swapped) | `PLANNED` (`M4`) | `DEFERRED` (P1+) |
| **Live Browser STT** | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `DEFERRED` |
| **Browser TTS** | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `REQUIRES_DEVICE_CHECK` | `DEFERRED` |

- **Selected Optional External Speech/LLM Provider:** **NONE (`SPEECH_PROVIDER=browser`)**. Keyless startup and deterministic fallback are mandatory. Wispr Flow backend API is `UNVERIFIED` and excluded.

---

## 5. Known Defects, Gaps & Open External Inputs

1. **Docker Desktop Daemon Not Running:** Observed `npipe:////./pipe/dockerDesktopLinuxEngine` unavailable during read-only inspection (`M1` cold-start verification depends on starting Docker Desktop or noting `NOT RUN`).
2. **Separate Round 2 Problem Statement:** `UNVERIFIED` (must be re-checked on live portal before `M8` submission).
3. **Portal Deadline Conflict:** Authenticated dashboard `30 Nov 2026, 11:59 PM IST` vs public organizer page `29 Nov` (`PENDING` live recheck).
4. **Pending Human & Hardware Resources:** Consenting `hi-IN` and `ta-IN` (or `kn-IN`) speakers, real Android test phone, independent clean-clone friend/teammate, team/member names, GitHub repo URL, and YouTube channel remain `PENDING`.
5. **Unvalidated Research/Design Items:** WCAG contrast hex tokens (`UNVERIFIED`), native-script label review (`PENDING`), Cividep PDF exact sample/date & Ambur `>10k` passage verification (`PENDING` pre-deck).

---

## 6. Exact Prerequisites for Next Milestone (`M1`: Foundation & Docker)

Before coding `M1`:
1. Receive explicit user authorization to execute Phase 1 / `M1`.
2. Verify pinned base image tags and React/TypeScript/FastAPI/SQLite package versions against official documentation.
3. Ensure Docker Desktop Linux engine is running (or record `M1` Docker checks honestly as `NOT RUN` with exact teammate verification steps if unavailable).
4. Keep `M0` frozen contracts intact: single container (`3000:8000`, `0.0.0.0`, non-root `/data` volume), real branded shell at `/`, keyless `/api/health` and `/api/capabilities`, JSON `/api/*` errors, zero `.env` or secret dependency.
5. Check authenticated portal deadline (`29 Nov` vs `30 Nov`) and start coordinating consenting speakers & independent clone tester during Day-1 logistics slack.
