# Phase 1 Execution Report (`M1`: Real Application Foundation & Keyless Docker Boot)

**Project:** KaamGawah — Bolti Passbook (*"Every piece counts. Every rupee matters."*)  
**Date:** 2026-11-28 (IST)  
**Scope:** Reproducible frontend/backend skeleton, pinned manifests/locks, root `Dockerfile` & `docker-compose.yml` (`3000:8000`), non-root SQLite initialization, branded accessible shell, `/api/health` + `/api/capabilities`, SPA/JSON route isolation, smoke tests, and `README.md`.

---

## 1. Files Created & Updated

### Root Infrastructure & Documentation
- [Dockerfile](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/Dockerfile) — Multi-stage `node:24-slim` Vite build -> `python:3.13-slim` runtime (`0.0.0.0:8000`, non-root `appuser`, `/data` pre-owned by `appuser`, stdlib `HEALTHCHECK`).
- [docker-compose.yml](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/docker-compose.yml) — Single `app` service mapping `3000:8000`, `kaamgawah_data:/data`, keyless env defaults (`SPEECH_PROVIDER:-browser`), zero `env_file:` or source bind mounts.
- [.dockerignore](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/.dockerignore) & [.env.example](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/.env.example) — Excludes secrets/DBs/artifacts; documents empty optional env placeholders.
- [README.md](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/README.md) — One-command `docker compose up --build`, `http://localhost:3000`, first-build internet vs runtime keylessness distinction, tested dev commands, and research/privacy disclosures.

### Backend (`backend/`)
- [requirements.txt](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/requirements.txt) & [requirements-dev.txt](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/requirements-dev.txt) — Pinned (`fastapi==0.141.1`, `uvicorn[standard]==0.52.4`, `pydantic==2.13.5`, `pydantic-settings==2.12.0`, `python-multipart==0.0.32`, `tzdata==2025.2`; dev: `pytest==9.1.1`, `httpx==0.28.1`).
- [config.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/app/config.py), [schemas.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/app/schemas.py), [errors.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/app/errors.py) — Keyless settings, strict Pydantic models, `RequestIDMiddleware`, `BodySizeLimitMiddleware` (`413`), and normalized `{error:{code,message,details,retryable,request_id}}` handlers.
- [database.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/app/database.py) & [001_initial_schema.sql](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/app/migrations/001_initial_schema.sql) — WAL + `foreign_keys=ON`, forward-only `schema_migrations`, non-destructive boot seeding `ws_demo_default` only when `workspaces` is empty, temp-table read/write probe in `check_database_readiness`.
- [provider.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/app/services/provider.py), [health.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/app/routes/health.py), [capabilities.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/app/routes/capabilities.py), [main.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/app/main.py) — `/api/health`, `/api/capabilities` (zero secrets), `/api/*` JSON `404 API_ROUTE_NOT_FOUND` catch-all, strict `/assets/*` serving, and SPA `index.html` fallback.
- Backend tests: [conftest.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/tests/conftest.py), [test_health_and_capabilities.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/tests/test_health_and_capabilities.py), [test_routing_and_errors.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/tests/test_routing_and_errors.py), [test_migrations_and_startup.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/backend/tests/test_migrations_and_startup.py).

### Frontend (`frontend/`) & E2E Smoke (`tests/`)
- [package.json](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/package.json), [package-lock.json](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/package-lock.json), [tsconfig.json](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/tsconfig.json), [vite.config.ts](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/vite.config.ts), [index.html](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/index.html)
- Design tokens & CSS: [tokens.css](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/styles/tokens.css), [app.css](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/styles/app.css) (all WCAG text pairs measured `7.12:1`–`15.30:1`; `18px` body text; `>=48px` tap targets; `prefers-reduced-motion`; mobile bottom nav + desktop rail).
- Core modules & UI: [client.ts](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/api/client.ts), [router.ts](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/app/router.ts), [strings.ts](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/i18n/strings.ts), [Icons.tsx](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/components/Icons.tsx), [AppShell.tsx](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/components/AppShell.tsx), [StatusBanner.tsx](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/components/StatusBanner.tsx), [PassbookEmptyCard.tsx](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/components/PassbookEmptyCard.tsx), [App.tsx](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/app/App.tsx), [main.tsx](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/frontend/src/main.tsx), and the 4 screens (`SpeakHomeScreen.tsx`, `WorkPassbookScreen.tsx`, `EarningsScreen.tsx`, `SettingsScreen.tsx`).
- E2E verification script: [smoke_e2e.py](file:///c:/Users/moune/OneDrive/Desktop/kaamgawah/tests/smoke_e2e.py).

---

## 2. Commands Executed & Observed Results

| Check | Command | Outcome | Observed Result |
|---|---|---|---|
| Frontend install, typecheck & build | `cd frontend && npm install && npm run typecheck && npm run build` | `PASS` | `25` packages installed, `0` vulnerabilities, `0` TS errors, `dist/` built in `167ms` after CSS polish (`index.html`, CSS `20.16 kB`, JS `322.81 kB`). |
| Backend unit & API tests | `python -m pytest backend/tests -v` | `PASS` | `17 passed, 0 failed` in `0.65s` (1 Starlette `httpx` deprecation warning). |
| Live HTTP + Playwright Chromium E2E | `python tests/smoke_e2e.py` | `PASS` | `SMOKE_E2E_PASSED (local-uvicorn)` across `320px`, `360px`, `390px`, `1280px`; `en-IN`/`hi-IN`/`ta-IN` switch; deep SPA routes; `/api/health`; `/api/capabilities`; `/api/*` JSON `404`; strict `/assets/*` `404`; `>=48px` nav tap targets; zero console/page errors. |
| Compose schema check | `docker compose -p kg_phase1_smoke config -q` | `PASS` | Exited `0` without `.env`. |
| Isolated Docker image build & start | `docker compose -p kg_phase1_smoke up --build -d` | `NOT RUN` | Daemon pipe `npipe:////./pipe/dockerDesktopLinuxEngine` unavailable (`docker desktop start` reported success in launcher check, but engine pipe remained unreachable). |

---

## 3. Gate Verdicts & Teammate Docker Verification Steps

- **Branded Keyless Shell & Routing:** `PASS`
- **SQLite Non-Destructive Schema Init & Health/Capabilities:** `PASS`
- **Automated Tests & Local Playwright Reflow/Contrast Audit:** `PASS`
- **Live Docker Cold-Start & Container Restart Persistence:** **`NOT RUN`** *(Docker Desktop Linux Engine daemon inaccessible in this session)*

### Exact Commands for Teammate / Local Docker Verification
Once Docker Desktop is running on a host with port `3000` free:
```bash
docker compose -p kg_smoke up --build -d
curl -f http://localhost:3000/api/health
python tests/smoke_e2e.py --base-url http://localhost:3000
docker compose -p kg_smoke restart app
curl -f http://localhost:3000/api/health
docker compose -p kg_smoke logs --tail=50 app
docker compose -p kg_smoke down -v
```
