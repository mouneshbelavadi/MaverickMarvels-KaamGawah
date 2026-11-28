# KaamGawah — Independent Teammate Cold-Start Reproduction Kit

Use this protocol on a **separate machine or teammate laptop** with zero local cache, zero `.env` file, and zero API keys to independently confirm `ORG-02`, `ORG-03`, `ORG-04`, and `F16` prior to final submission (`M8`).

> **Status:** `PENDING INDEPENDENT REPORT` — Local disposable-clone Docker cold-start passed on Docker Engine `29.4.3`; independent teammate machine confirmation has not yet been logged below.

---

## 1. Zero-Hidden-Setup Cold-Start Commands

Prerequisites on fresh machine: `Git`, `Docker Desktop / Docker Engine` (`docker compose` v2+), port `3000` free. First build requires internet access to pull public `node:24-slim` / `python:3.13-slim` base images and pinned `npm`/`PyPI` dependencies; container runtime is **100% keyless and offline-capable**.

```bash
# 1. Clone cleanly into an empty directory (or from pushed GitHub URL in M7)
git clone <REPO_URL_OR_LOCAL_PATH> kaamgawah-repro
cd kaamgawah-repro

# Confirm NO .env file or API keys exist
ls -la

# 2. One-command keyless build and startup (mapped 3000 -> 8000)
docker compose -p kg_repro up --build -d

# 3. Wait ~5-10s, then check health, capabilities, and web root in browser
curl -f http://localhost:3000/api/health
curl -f http://localhost:3000/api/capabilities
# Open http://localhost:3000 in Chrome / Chromium
```

## 2. Independent Verification Checklist (Interactive or Automated)

1. Confirm root `/` loads **KaamGawah — Bolti Passbook** immediately (never an API JSON/marketing page).
2. Switch language (`en-IN` -> `hi-IN` -> `ta-IN`) and verify zero horizontal scroll at mobile `360px` width in DevTools.
3. Click **Create your first work batch** (`100` pairs @ `₹18`, `Ramesh`) -> **Confirm & Save**.
4. Log `35` completed + `₹40` thread expense -> confirm negative pre-acceptance net `-₹40` on `/earnings`.
5. Restart the container and verify saved batch persists:
   ```bash
   docker compose -p kg_repro restart app
   curl -f http://localhost:3000/api/orders
   ```
6. Optional full Playwright verification (if Python + Playwright installed on teammate host):
   ```bash
   python tests/smoke_e2e.py --base-url http://localhost:3000
   python tests/phase6_qa_e2e.py --base-url http://localhost:3000
   ```
7. Clean up cleanly after testing:
   ```bash
   docker compose -p kg_repro down -v
   ```

---

## 3. Teammate Sign-Off Slot (`PENDING INDEPENDENT REPORT`)

| Field | Value |
|---|---|
| **Independent Tester** | `PENDING` |
| **Host OS / Docker Version** | `PENDING` |
| **Clone Source Tested** | `PENDING` |
| **Observed Verdict** | **`PENDING INDEPENDENT REPORT`** |
| **Notes / Issues Found** | `—` |
