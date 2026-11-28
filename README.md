# KaamGawah — Bolti Passbook

*Every piece counts. Every rupee matters.*

**KaamGawah — Bolti Passbook** is a multilingual, voice-first personal work passbook prototype designed for India's informal home-based piece-rate workers (initial focus: footwear stitching and garment piecework). It turns everyday spoken batch arrangements, progress, expenses, deliveries, and payments into worker-owned records with deterministic server-side reconciliation.

> **Hackathon Track & Scope Notice:** Built under **Scaler × Wispr Flow — India Runs on Voice** (Round 1 **Track 05: Everyday Access**). Compatibility with any separate official Round 2 problem statement remains **`UNVERIFIED`**; development is modular and anchored to the authenticated dashboard deadline (**30 November 2026, 11:59 PM IST**, noting the public page displayed `29 November`).
>
> **Current Build Stage (Foundation):** This release establishes the keyless single-container runtime, React + TypeScript accessible shell, SQLite versioned schema initialization, and `/api/health` + `/api/capabilities` routes. Deterministic ledger mutations, full localized passbook workflows, live microphone speech capture, and offline resilience follow in subsequent milestones. Unimplemented features are honestly marked unavailable—no simulated speech or fabricated earnings are present.

---

## Quick Start (One-Command Keyless Docker Boot)

No `.env` file, API keys, or AI account login are required to start the application and open its main screen.

1. Ensure Docker Desktop / Docker Engine is running.
2. From the repository root, run:

```bash
docker compose up --build
```

3. Open **`http://localhost:3000`** in your browser.

### First-Build Network vs. Keyless Runtime

- **First image build (`docker compose build`):** Downloads pinned public `npm` and `PyPI` dependencies (`node:24-slim` builds the React + TypeScript bundle; `python:3.13-slim` installs FastAPI/Uvicorn). No private registry token is needed.
- **Runtime startup (`docker compose up`):** Runs **100% keyless** with zero `.env` file, zero API keys, and zero outbound network calls. Optional speech/LLM keys (`OPTIONAL_SPEECH_API_KEY`, `OPTIONAL_LLM_API_KEY` in [`.env.example`](.env.example)) are omitted by default (`SPEECH_PROVIDER=browser`) and loaded lazily only if configured.
- **Persistence:** SQLite data lives at `/data/kaamgawah.db` on the named Docker volume `kaamgawah_data` under a non-root container user (`appuser`). Schema initialization is forward-only and never wipes existing records on restart.

---

## Architecture Overview

- **Single Runtime Container (`3000:8000`):** Multi-stage [`Dockerfile`](Dockerfile) compiles the React + TypeScript Vite frontend (`frontend/dist/`) and serves both static assets and FastAPI endpoints from one origin on `0.0.0.0:8000`, mapped to host port `3000` in [`docker-compose.yml`](docker-compose.yml).
- **Routing Isolation:**
  - `/api/health` checks SQLite read/write readiness locally (zero external calls).
  - `/api/capabilities` exposes safe capability booleans (zero secret values).
  - Unmatched `/api/*` paths return normalized JSON errors (`404 API_ROUTE_NOT_FOUND`), never SPA HTML.
  - SPA deep routes (`/`, `/work`, `/work/{id}`, `/earnings`, `/settings`) return compiled `index.html`; missing static files under `/assets/*` return `404`.
- **Authoritative SQLite Schema:** [`001_initial_schema.sql`](backend/app/migrations/001_initial_schema.sql) initializes `schema_migrations`, `workspaces` (single local synthetic workspace `ws_demo_default`, `is_demo = 1`), `contractors`, `work_orders`, `work_events`, and `idempotency_records`.

---

## Language & Capability Status

| Capability | Current Status | Notes |
|---|---|---|
| **UI Shell Locales** | `en-IN`, `hi-IN` *(unreviewed draft)*, `ta-IN` *(provisional, unreviewed)* | `te-IN` and `mr-IN` are deferred; no 6-language badge is displayed. |
| **Live Microphone STT / TTS** | `Upcoming` *(disabled honestly in Foundation UI)* | No simulated transcripts or autoplay audio. |
| **Ledger Mutations & Reconciliation** | `Schema initialized; routes upcoming` | Canonical integer-paise math and draft confirmation follow next. |

---

## Local Development & Verification Commands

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

### End-to-End HTTP & Browser Smoke Check

```bash
# Against a locally spawned Uvicorn server (compiles frontend/dist first):
python tests/smoke_e2e.py

# Or against a running Docker container at port 3000:
python tests/smoke_e2e.py --base-url http://localhost:3000
```

---

## Research Grounding, Privacy & Licenses

- **Research Context:** Grounded in WIEGO's national category of 74M home-based workers in India (44M women) and Cividep India's local Ambur leather homeworker research (80 women surveyed: 98% piece-rate, 10% countersigned cards; >10,000 local cluster estimate). No firsthand field interviews, pilot deployments, or wage recoveries have been conducted.
- **Privacy:** This prototype contains synthetic demo data only (`ws_demo_default`). Never commit `.env`, real worker PII, SQLite DBs, or raw audio files.
- **Licenses & Attribution:** Adapted project skills in `.agents/skills/` retain upstream MIT (`nextlevelbuilder/ui-ux-pro-max-skill`) and Apache-2.0 (`anthropics/skills`, `docker/skills`) notices and are excluded from original project code counts.
