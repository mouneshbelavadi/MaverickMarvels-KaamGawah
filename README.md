# KaamGawah — Bolti Passbook

*Every piece counts. Every rupee matters.*

**KaamGawah — Bolti Passbook** is a multilingual, voice-capable personal work passbook prototype designed for India's informal home-based piece-rate workers (initial domain focus: footwear stitching and garment piecework). Workers record piece assignments, incremental completion, supply expenses, 4-way delivery inspection counts (`accepted`, `rework`, `rejected`, `unaccounted`), payments, and refunds—using either browser speech recognition/typed spoken phrases or a complete touch passbook—backed by a deterministic server-authoritative SQLite ledger.

> **Hackathon Track & Scope Notice:** Built for **Scaler × Wispr Flow — India Runs on Voice** (Round 1 **Track 05: Everyday Access**). Compatibility with any separate official Round 2 problem statement remains **`UNVERIFIED`**; development is modular and anchored to the authenticated dashboard deadline (**30 November 2026, 11:59 PM IST**, noting the public page displayed `29 November`).

---

## Quick Start (One-Command Keyless Docker Boot)

No `.env` file, API keys, or AI account login are required to start the application and use every ledger, touch passbook, parser, and PWA shell workflow.

```bash
git clone <your-repo-url> kaamgawah
cd kaamgawah
docker compose up --build
```

Open **`http://localhost:3000`** in Chromium / Chrome / Edge.

### Build Network vs. Keyless Runtime

- **First Docker build (`docker compose build`):** Downloads pinned public `npm` and `PyPI` dependencies (`node:24-slim` compiles React + TypeScript via Vite; `python:3.13-slim` installs FastAPI + Uvicorn). No private registry tokens or secrets are required.
- **Runtime startup (`docker compose up`):** Runs **100% keyless** (`SPEECH_PROVIDER=browser`), with zero `.env` file required, zero bundled secrets, and zero outbound network calls at startup or during normal operation. Optional keys documented in [`.env.example`](.env.example) (`OPTIONAL_SPEECH_API_KEY`, `OPTIONAL_LLM_API_KEY`) are omitted by default.
- **Persistence:** SQLite stores its authoritative event ledger at `/data/kaamgawah.db` on the named Docker volume `kaamgawah_data` under non-root UID/GID (`appuser`). Schema initialization is forward-only and preserves saved records across restarts (`docker compose restart` or `docker compose down` followed by `up`).

---

## Architecture & Capabilities

- **Single Runtime Container (`3000:8000`):** Multi-stage [`Dockerfile`](Dockerfile) serves both the compiled Vite React+TypeScript bundle and FastAPI endpoints from one origin on `0.0.0.0:8000`, mapped to host port `3000` in [`docker-compose.yml`](docker-compose.yml).
- **Server-Authoritative Integer-Paise Ledger:** All arithmetic (order value, accepted gross earned, supply expense deduction, net earned, cash received, net cash after supplies, outstanding, overpaid advance/credit, and overdue status in `Asia/Kolkata`) is computed deterministically in Python paise (`backend/app/services/reconciliation.py`). Draft edits never mutate confirmed records; multi-operation progress + expense confirmations commit atomically inside `BEGIN IMMEDIATE` transactions with SHA-256 `idempotency_key` deduplication and optimistic `expected_version` checks.
- **API & Routing Surface:**
  - `GET /api/health` (local SQLite read/write readiness probe) & `GET /api/capabilities` (keyless capability booleans, zero secrets)
  - `GET/DELETE /api/orders`, `GET /api/orders/{id}`, `GET /api/orders/{id}/receipt`
  - `POST /api/events/confirm`, `POST /api/events/{id}/correct`, `DELETE /api/events/{id}`
  - `GET /api/summary` (`all`, `today`, `week`, `month` in `Asia/Kolkata`), `POST /api/demo/reset`
  - `POST /api/voice/parse`, `POST /api/voice/transcribe` (returns `503 PROVIDER_UNAVAILABLE` in default keyless mode)
  - Unmatched `/api/*` paths return normalized JSON errors (`{ error: { code, message, details, retryable, request_id } }`); SPA routes serve `index.html`; missing `/assets/*` files return strict JSON `404`.
- **Voice, Read-Back & Offline Resilience:**
  - Capability-checked browser `SpeechRecognition` + user-triggered `SpeechSynthesis` (`SpeechReadbackBar`, zero autoplay on screen load).
  - Deterministic multilingual parser (`backend/app/services/parser.py`) supporting `en-IN`, `hi-IN` (Devanagari + Hinglish), and provisional `ta-IN` (Tamil + Tanglish), plus disambiguation for ambiguous `"kal"` dates, uncertain quantities, self-corrections, and multiple matching batches.
  - Versioned PWA shell cache (`frontend/public/sw.js` — strictly skips `/api/*`), consented IndexedDB pending audio queue (`frontend/src/voice/pendingQueue.ts` with 7-day retention & 60s/5 MiB caps), and receipt Copy / Download (`.txt`) / Native Share recovery.

### Honest Language & Offline Speech Disclosures

| Layer | `en-IN` | `hi-IN` *(Devanagari + Hinglish)* | `ta-IN` *(Provisional 2nd Locale)* | `te-IN` / `mr-IN` |
|---|---|---|---|---|
| **UI Copy & Forms** | Active baseline | Unreviewed draft *(speaker review pending)* | Provisional & unreviewed *(speaker review pending)* | `DEFERRED` (not advertised) |
| **Deterministic Parser** | `PASS` (automated) | `PASS` (automated) | `PASS` (automated, provisional) | `DEFERRED` |
| **Live Browser STT / TTS** | Browser/device-dependent *(mocked in E2E; live human mic pending)* | Browser/device-dependent *(mocked in E2E; live human mic pending)* | Browser/device-dependent *(mocked in E2E; live human mic pending)* | `DEFERRED` |
| **Keyless Offline Audio Blob STT** | Not supported locally without keys *(consented clip saved with playback + manual typing recovery)* | Same | Same | `DEFERRED` |

---

## Verification & Local Development Commands

### Backend (`Python 3.13+`)

```bash
python -m pip install -r backend/requirements-dev.txt
python -m pytest backend/tests -v
```

### Frontend (`Node 24+`)

```bash
cd frontend
npm ci
npm run typecheck
npm run build
```

### End-to-End Browser & Docker Verification (`Playwright Chromium`)

```bash
# HTTP + responsive shell smoke (against local uvicorn or running Docker on 3000):
python tests/smoke_e2e.py
python tests/smoke_e2e.py --base-url http://localhost:3000

# Functional UI canonical reconciliation, mocked voice, mocked offline queue & full QA suite:
python tests/phase3_ui_e2e.py
python tests/phase4_voice_e2e.py
python tests/phase5_resilience_e2e.py
python tests/phase6_qa_e2e.py
```

---

## Research Grounding, Privacy & Licenses

- **Research Context:** Problem motivation is grounded strictly in published secondary statistics: WIEGO's national estimate of ~74M home-based workers in India (~44M women) and Cividep India's Ambur leather homeworker survey (80 women surveyed: 98% piece-rate, 10% countersigned wage cards; >10,000 local cluster estimate). No firsthand field interviews, wage recoveries, or worker pilots were conducted.
- **Privacy:** Runs strictly with synthetic demo data (`ws_demo_default`, `is_demo = 1`) and worker-owned local SQLite storage (`"according to your records"` — no employer login, no cloud telemetry, no automatic sharing, no contractor-verified stamp). Never commit `.env`, real worker PII, `.db` files, or audio recordings.
- **Licenses & Attribution:** Adapted project skills in [`.agents/skills/`](.agents/skills/) retain their upstream MIT (`nextlevelbuilder/ui-ux-pro-max-skill`) and Apache-2.0 (`anthropics/skills`, `docker/skills`) notices (`LICENSE.txt`, `NOTICE.md`, `PROVENANCE.md`) and are excluded from original project code counts.
