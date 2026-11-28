# KaamGawah — Bolti Passbook

*Every piece counts. Every rupee matters.*

**KaamGawah — Bolti Passbook** is a multilingual, voice-capable personal work passbook prototype designed for India's informal home-based piece-rate workers, with an initial domain beachhead in **Ambur leather footwear stitching and garment piecework**. Workers record piece assignments, incremental completion, supply expenses, 4-way delivery inspection counts (`accepted`, `rework`, `rejected`, `unaccounted`), payments, and refunds—using either browser speech recognition/typed spoken phrases or a complete touch passbook—backed by a deterministic server-authoritative SQLite ledger.

---

## Track & Brief Mapping

- **Hackathon Track:** Built for **Scaler × Wispr Flow — India Runs on Voice** — **Round 1 Track 05: Everyday Access**.
- **Round 2 Brief Status:** Compatibility with any separate official **Round 2** problem statement remains **`UNVERIFIED`**.
- **Deadline Verification Notice:** Development is anchored to the authenticated dashboard deadline (**`30 Nov 2026, 11:59 PM IST`**), whereas the public organizer site displayed **`29 Nov`**. The live portal deadline **must be confirmed live prior to portal submit**.

---

## Actual vs. Proposed Scope

| Scope Area | Status | What Is Included / Excluded |
|---|---|---|
| **Core Passbook UI & Touch Workflow (`P0`)** | **Implemented** | 4-tab responsive passbook (`Speak`, `Work`, `Earnings`, `Settings`), reusable reviewed draft card (`SharedDraftReview`), `en-IN`, unreviewed `hi-IN` (Devanagari + Hinglish), and provisional `ta-IN` (Tamil + Tanglish) UI copy. |
| **Authoritative Paise Ledger & Invariants (`P0`)** | **Implemented** | Integer-paise Python reconciliation, atomic `progress + expense` bundles, `BEGIN IMMEDIATE` transactions, SHA-256 `idempotency_key` deduplication, optimistic `expected_order_version`, 4-way delivery split, IST (`Asia/Kolkata`) due dates, neutral `"according to your records"` flags, superseding corrections (`F01–F14`, `F16–F17`). |
| **Voice Capture, Parser & Resilience (`P0`)** | **Implemented** | Capability-checked browser `SpeechRecognition` + user-triggered `SpeechSynthesis` (`0` autoplay), deterministic multilingual parser (`en-IN`, `hi-IN`, provisional `ta-IN`), `"kal"` / hedged-number / `F14` multi-order clarification, `"100 nahi, 120 jodi"` self-correction, static-shell PWA (`sw.js`), consented IndexedDB audio queue (`pendingQueue.ts`). |
| **Selected Secondary Controls (`P1`)** | **Implemented** | Worker-reported receipt preview with expenses excluded by default + Copy / `.txt` Download / Native Share recovery (`F18` / `P1-02`), scoped order/event deletion & synthetic demo reset (`P1-04`), optional work-hours logging (`P1-05`). |
| **Second Delivery / Rework Resubmission (`F15`)** | **Omitted (`NOT APPLICABLE`)** | Intentionally omitted from MVP (`ADR-008`; `rework_resubmission_lifecycle: false` in `/api/capabilities`). Users are guided to correct the existing single delivery classification event (`F11`). |
| **Additional Locales (`te-IN`, `mr-IN`)** | **Deferred** | Telugu (`te-IN`) and Marathi (`mr-IN`) UI, parser, and speech support are deferred and not advertised in the UI. |
| **Keyless Offline Audio Transcription (`P1-03` / `P1-06`)** | **Deferred (Key-Gated)** | Without an optional server key (`OPTIONAL_SPEECH_API_KEY`), `/api/voice/transcribe` returns `503 PROVIDER_UNAVAILABLE`; queued offline audio clips rely on local playback + manual typing or re-dictation. |
| **Employer Auth, Sync, NGO Exports & Rails (`P2`)** | **Deferred** | No employer/contractor login, verified contractor handshake (`P2-01`), multi-user auth/cloud sync (`P2-02`), NGO/SHG exports (`P2-03`), or payment rails (`P2-04`). |
| **Live Human Mic & Screen-Reader Sessions** | **`NOT RUN`** | Live consenting `hi-IN` / `ta-IN` speaker mic recognition trials and manual Android TalkBack / desktop NVDA navigation sessions remain `NOT RUN`. |

---

## Quick Start & Architecture (One-Command Keyless Docker Boot)

No `.env` file, API keys, or AI account login are required to start the application and use every ledger, touch passbook, parser, and PWA shell workflow.

```bash
git clone <your-repo-url> kaamgawah
cd kaamgawah
docker compose up --build
```

Open **`http://localhost:3000`** in Chromium / Chrome / Edge.

### Docker, Port & No-`.env` Runtime Behavior

- **Single Runtime Container (`3000` -> `8000`):** Multi-stage [`Dockerfile`](Dockerfile) builds the Vite React + TypeScript UI (`node:24-slim`) and serves both the compiled SPA and FastAPI backend from a single origin on container port `8000`, mapped to host port `3000` in [`docker-compose.yml`](docker-compose.yml).
- **Non-Root Storage & Persistence:** Container runs as non-root `appuser` (`uid=999`, `gid=999`). SQLite stores its authoritative event ledger at `/data/kaamgawah.db` on the named Docker volume `kaamgawah_data`, preserving saved records across `docker compose restart` and `docker compose down` / `up`.
- **Zero-Key, Zero-Secret Startup (`SPEECH_PROVIDER=browser`):**
  - **First build (`docker compose build`):** Downloads pinned public `npm` and `PyPI` dependencies only (zero private registry tokens or secrets).
  - **Runtime startup (`docker compose up`):** Boots **100% keyless** with no `.env` file, `SPEECH_PROVIDER=browser`, and zero outbound network calls at startup or during normal operation.
- **Optional `.env.example` Variables:** [`.env.example`](.env.example) documents `APP_DB_PATH`, `SPEECH_PROVIDER`, `OPTIONAL_SPEECH_API_KEY`, and `OPTIONAL_LLM_API_KEY` (plus commented `APP_STATIC_DIR`). When optional server keys are absent, `/api/voice/transcribe` returns a server-only `503 PROVIDER_UNAVAILABLE` and deterministic local parsing handles `/api/voice/parse`.

### Server-Authoritative Ledger & API Surface

All financial arithmetic (order potential, accepted gross earned, supply expense deduction, net earned, cash received, net cash after supplies, outstanding, overpaid advance/credit, and `Asia/Kolkata` overdue status) is computed deterministically in Python integer paise (`backend/app/services/reconciliation.py`).

- `GET /api/health` (local SQLite read/write readiness probe) & `GET /api/capabilities` (keyless capability booleans, zero secrets)
- `GET /api/orders`, `GET/DELETE /api/orders/{id}`, `GET /api/orders/{id}/receipt`
- `POST /api/events/confirm`, `POST /api/events/{id}/correct`, `DELETE /api/events/{id}`
- `GET /api/summary` (`all`, `today`, `this_month`, `custom` with `from_date_ist`/`to_date_ist` in `Asia/Kolkata`), `POST /api/demo/reset`
- `POST /api/voice/parse`, `POST /api/voice/transcribe` (`503 PROVIDER_UNAVAILABLE` in default keyless mode)
- Unmatched `/api/*` paths return normalized JSON errors (`{ error: { code, message, details, retryable, request_id } }`); SPA routes serve `index.html`; missing `/assets/*` files return strict JSON `404`.

---

## Tested Browser / Locale / Provider Matrix & Fallback Limits

| Layer | `en-IN` | `hi-IN` *(Devanagari + Hinglish)* | `ta-IN` *(Provisional 2nd Locale)* | `te-IN` / `mr-IN` |
|---|---|---|---|---|
| **UI Copy & Forms** | Active baseline (`PASS`) | Unreviewed draft *(speaker review pending)* | Provisional & unreviewed *(speaker review pending)* | `DEFERRED` (not advertised) |
| **Deterministic Parser** | `PASS` (automated) | `PASS` (automated) | `PASS` (automated, provisional) | `DEFERRED` |
| **Browser Speech UI & State Machine** | `PASS [MOCKED_BROWSER_SPEECH_API]` | `PASS [MOCKED_BROWSER_SPEECH_API]` | `PASS [MOCKED_BROWSER_SPEECH_API]` | `DEFERRED` |
| **Live Human Mic Trials** | **`NOT RUN`** | **`NOT RUN`** | **`NOT RUN`** | `DEFERRED` |
| **Manual TalkBack / NVDA Checks** | **`NOT RUN`** | **`NOT RUN`** | **`NOT RUN`** | `DEFERRED` |
| **Keyless Offline Audio Blob STT** | Not supported locally without keys *(consented clip saved with playback + manual typing/re-dictation recovery)* | Same | Same | `DEFERRED` |

### Offline & Fallback Boundaries

- **PWA Static Shell Only (`frontend/public/sw.js`):** Cache `kaamgawah-shell-v2` caches static shell assets (`/`, `/assets/*`, `/manifest.webmanifest`, `/icons/icon.svg`, `/favicon.ico`) only and **strictly skips `/api/*`**—never caching or silently replaying financial mutations.
- **Consented Pending Audio Queue (`frontend/src/voice/pendingQueue.ts`):** Offline audio clips save **only after explicit user consent** inside IndexedDB (`kaamgawah_pending_v1`), bounded by a **7-day retention cap**, **60-second duration limit**, and **5 MiB payload ceiling**. Queued clips represent strictly pending raw input (never confirmed work or money). In default keyless mode (`503 PROVIDER_UNAVAILABLE`), queued clips require local audio playback plus manual typing or re-dictation to proceed to the reviewed draft screen.

---

## Canonical Synthetic Demo Flow & Reset Instructions

All numbers below use the synthetic **Lakshmi** footwear piecework demo scenario (`ws_demo_default`, `is_demo = 1`):

1. **Create Work Batch (`Speak` or `Work`):** Create a batch for **`100` pairs** @ **`₹18`/pair** (Contractor: `Ramesh` — or seeded `/api/demo/reset` alias `"Ramesh (Sample)"`) -> expected order potential **`₹1,800`** (pre-confirm cancel / `Escape` writes `0` rows).
2. **Atomic Progress + Expense Bundle:** Log **`+35` completed pairs** + **`₹40` thread expense** -> commits atomically (`35/100` complete, `65` remaining); pre-acceptance `Earnings` shows **`-₹40`** net earned.
3. **Finish Batch Progress:** Log remaining **`+65` completed pairs** -> cumulative **`100/100`** complete.
4. **4-Way Delivery Inspection Split:** Record **`100` delivered** = **`80` accepted** + **`15` rework** + **`0` rejected** + **`5` unaccounted** -> confirmed accepted gross **`₹1,440`**, alongside conditional rework (**`₹270`**) and conditional unaccounted (**`₹90`**) kept strictly outside confirmed payable earnings.
5. **Partial Payment:** Record **`₹1,000`** payment -> confirmed received **`₹1,000`**; accepted outstanding **`₹440`** (`₹1,440 - ₹1,000`).
6. **Verify `Earnings` Totals & Conditional Hourly Rate:**
   - **Confirmed:** Accepted gross **`₹1,440`** · Received **`₹1,000`** · Outstanding **`₹440`**
   - **Costs & Net:** Supply expenses **`₹40`** · Net earned **`₹1,400`** (`₹1,440 - ₹40`) · Net cash **`₹960`** (`₹1,000 - ₹40`)
   - **Conditional (Not Payable):** Rework **`₹270`** · Unaccounted **`₹90`**
   - **Hourly Rate:** Omitted when working minutes equal `0` (**`"Working hours not recorded"`**, never `₹0/hr`).

### Resetting the Demo Workspace

- **Via Settings UI:** Navigate to **Settings** -> click **Load Canonical Lakshmi Demo** (or **Reset to Empty Workspace**) -> click **Confirm reset**.
- **Via API (`POST /api/demo/reset`):**
  ```bash
  # Load the canonical Lakshmi synthetic demo workspace:
  curl -X POST http://localhost:3000/api/demo/reset \
    -H "Content-Type: application/json" \
    -d '{"workspace_id":"ws_demo_default","seed_mode":"canonical_demo"}'

  # Or reset back to an empty workspace:
  curl -X POST http://localhost:3000/api/demo/reset \
    -H "Content-Type: application/json" \
    -d '{"workspace_id":"ws_demo_default","seed_mode":"empty"}'
  ```

---

## Verified Test Commands & Results Summary

Full `F01–F18` requirement traceability is documented in **[docs/qa/f01-f18-report.md](docs/qa/f01-f18-report.md)** (alongside [accessibility-audit.md](docs/qa/accessibility-audit.md), [live-voice-and-speaker-protocol.md](docs/qa/live-voice-and-speaker-protocol.md), [public-safety-and-release-audit.md](docs/qa/public-safety-and-release-audit.md), and [independent-repro-kit.md](docs/qa/independent-repro-kit.md)).

| Verification Command | Scope & Conditions | Observed Result |
|---|---|---|
| `cd frontend && npm ci && npm run typecheck && npm run build` | TypeScript strict check + Vite production bundle | **`PASS`** (`0` TS errors; `44` modules; `0` chunk warnings) |
| `python -m pytest backend/tests -v` | Authoritative paise ledger, invariants, IST dates, API & multilingual parser | **`PASS` (`59/59`)** |
| `python tests/smoke_e2e.py` *(and `--base-url http://localhost:3000`)* | HTTP health/capabilities, SPA routing, responsive shell (`0` errors) | **`PASS`** |
| `python tests/phase3_ui_e2e.py` | Full touch canonical flow, receipt exclusion, retry idempotency, demo reset | **`PASS`** |
| `python tests/phase4_voice_e2e.py` | Voice state machine, `0` autoplay, self-correction, cancel (`[MOCKED_BROWSER_SPEECH_API]`) | **`PASS` *(Mocked Speech APIs)*** |
| `python tests/phase5_resilience_e2e.py` | Consented IndexedDB queue, `503` manual fallback, share recovery (`[MOCKED_MEDIA_AND_SHARE_APIS]`) | **`PASS` *(Mocked Media/Share APIs)*** |
| `python tests/phase6_qa_e2e.py` *(and `--base-url http://localhost:3000`)* | Integrated `F01–F18` (`F15` `NOT APPLICABLE`), `409` stale version, `F13`/`F14`, WCAG focus/reflow/reduced-motion | **`PASS`** |
| `docker compose -p kg_qa_coldstart up --build -d` *(clean clone, no `.env`)* | Fresh `git clone` (`HAS_ENV=False`) on Docker `29.4.3`: `/api/health`, `appuser` (`uid=999`), `smoke_e2e`, `phase6_qa_e2e`, `F16` restart & `down`/`up` SQLite persistence | **`PASS`** *(independent remote teammate clone remains `PENDING INDEPENDENT REPORT`)* |

---

## Honest Original Code Accounting

Measured on release-candidate revision `1074b93` (`git ls-files`) cleanly separating authored code from non-original skill adaptations, lockfiles, builds, and prose docs (see [docs/qa/public-safety-and-release-audit.md](docs/qa/public-safety-and-release-audit.md)):

| Category | Files | Total Lines | Non-Blank LOC | Accounting Scope |
|---|---:|---:|---:|---|
| `backend/app/**` | `25` | `9,207` | `8,215` | Original app source |
| `frontend/src/**` + `frontend/public/**` | `34` | `19,728` | `18,319` | Original app source *(incl. 2 static icons)* |
| **Original App Source Subtotal** | **`59`** | **`28,935`** | **`26,534`** | **Included** |
| **Tests & E2E Fixtures** (`backend/tests/**` `9` files + `tests/**` `7` files) | **`16`** | **`4,469`** | **`3,981`** | **Included** *(verification suite)* |
| **Infra & Manifest Config** (`Dockerfile`, `docker-compose.yml`, `package.json`, etc.) | **`12`** | **`368`** | **`338`** | **Included** *(infra/config)* |
| **Excluded Non-Original / Non-Code Assets** | — | — | — | Excluded: `.agents/skills/` (`13` files, MIT/Apache-2.0), `frontend/package-lock.json` (`1,302` lines), build outputs (`dist/`), and Markdown docs (`docs/**`, `README.md`, `PHASE_BUILD_SUMMARY.md`). |

---

## Supplemental Visual Proof

*The images below are supplemental UI screenshots — run `docker compose up --build` for interactive verification.*

- **Speak Home (`hi-IN`, Desktop):** [docs/submission/assets/speak-home-hi-desktop.png](docs/submission/assets/speak-home-hi-desktop.png)
- **Work Passbook (`en-IN`, Desktop):** [docs/submission/assets/work-passbook-en-desktop.png](docs/submission/assets/work-passbook-en-desktop.png)
- **Work Passbook (`en-IN`, Mobile `360px`):** [docs/submission/assets/work-passbook-en-mobile.png](docs/submission/assets/work-passbook-en-mobile.png)
- **Draft Review Card (`en-IN`, Desktop):** [docs/submission/assets/draft-review-en-desktop.png](docs/submission/assets/draft-review-en-desktop.png)
- **Earnings & Canonical Separation (`en-IN`, Desktop):** [docs/submission/assets/earnings-en-desktop.png](docs/submission/assets/earnings-en-desktop.png)
- **Settings & Demo Controls (`en-IN`, Desktop):** [docs/submission/assets/settings-en-desktop.png](docs/submission/assets/settings-en-desktop.png)

---

## Research Grounding, Privacy & Licenses

- **Research Grounding & Claim Boundaries:** Problem motivation relies strictly on published secondary research:
  - **WIEGO (Macro National Category):** Estimates ~74M home-based workers in India (~44M women, ~30M men). This is a broad national employment category—**not** a piece-rate serviceable addressable market or user pipeline.
  - **Cividep India (Ambur Leather Homeworker Study):** Non-random local field study of `80` women leather homeworkers in Ambur (`98%` piece-rate, `10%` countersigned wage cards, `80%` no written work agreement, `97%` collecting work/pay via agents) and a local cluster estimate of `>10,000` women homeworkers in Ambur. These are local cluster findings only and are not generalized nationally.
  - **Absence of Firsthand Validation:** Zero firsthand field interviews, usability studies, live speaker benchmarks, NGO partnerships, or wage recoveries have been conducted.
- **Privacy Disclosure:** Runs strictly with synthetic demo data (`ws_demo_default`, `is_demo = 1`) and worker-owned local SQLite storage (`"according to your records"`—no employer login, no cloud telemetry, no automatic sharing, and no contractor-verified stamp). Never commit `.env`, real worker PII, `.db` files, or audio recordings.
- **Licenses & Attribution:** Adapted project skills in [`.agents/skills/`](.agents/skills/) retain their upstream **MIT** (`nextlevelbuilder/ui-ux-pro-max-skill`) and **Apache-2.0** (`anthropics/skills`, `docker/skills`) notices (`LICENSE.txt`, `NOTICE.md`, `PROVENANCE.md`) and are excluded from original project code counts.
