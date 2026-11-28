# KaamGawah — Public GitHub Repository Publication Guide

> **Publication Gate Status:** **`PENDING TEAM AUTHORIZATION & GITHUB PUSH`** — Local repository hygiene, LOC accounting, and clean-clone keyless Docker verification are complete on `main` (`1074b93` & `7178d25`), while remote creation, public push, and logged-out remote clone checks await explicit team authorization.

---

## 1. Repository Identity & Publication Description

- **Suggested GitHub Repository Name:** `kaamgawah`
- **Project Display Title:** **KaamGawah — Bolti Passbook**
- **Tagline:** *"Every piece counts. Every rupee matters."*
- **Recommended Public Visibility:** `Public` (required so judges and automated evaluators can clone and boot the project directly without credentials)
- **Suggested GitHub Topics:** `voice-first`, `accessibility`, `india`, `passbook`, `fastapi`, `react`, `typescript`, `sqlite`, `docker`, `pwa`

### Concise 1-Paragraph Publication Description

**KaamGawah — Bolti Passbook** (*"Every piece counts. Every rupee matters."*) is a multilingual, voice-capable personal work passbook prototype built for **Scaler × Wispr Flow — India Runs on Voice** under Round 1 **Track 05: Everyday Access** to help India's informal home-based piece-rate workers record piece assignments, incremental completion, supply expenses, 4-way delivery inspection counts (`accepted`, `rework`, `rejected`, `unaccounted`), payments, and refunds in a worker-owned SQLite integer-paise ledger using either browser speech/typed phrases (`en-IN`, `hi-IN` Devanagari/Hinglish, and provisional `ta-IN` Tamil/Tanglish) or a complete touch passbook, running keyless from a single `docker compose up --build` command.

> **Track, Scope & Deadline Disclosures:**
> - **Round 2 Statement Compatibility (`UNVERIFIED`):** KaamGawah is aligned to Round 1 **Track 05: Everyday Access**; compatibility with any separate official Round 2 problem statement remains **`UNVERIFIED`** until confirmed directly on the live submission portal.
> - **Deadline Conflict (`30 Nov 2026, 11:59 PM IST` vs `29 Nov`):** The authenticated Round 2 dashboard wording states **`30 November 2026, 11:59 PM IST`**, whereas public organizer instructions referenced **`29 November`**. Re-verify the live portal deadline before submitting (one submission per team).
> - **Truthful Scope Boundary:** Ledger records are strictly `"Worker-reported"` (`"according to your records"`), using synthetic demo data only; no employer verification, legal proof, live human speaker accuracy score, or keyless offline audio-blob transcription is claimed.

---

## 2. Publication Hygiene Audit

Verified against tracked repository state (`git ls-files` at audited commits [`1074b93`](../qa/public-safety-and-release-audit.md) and `7178d25`) and documented in [Public Safety & Release Audit](../qa/public-safety-and-release-audit.md):

| Hygiene Dimension | Verification Outcome | Evidence / Notes |
|---|---|---|
| **Committed `.env` or API Keys** | `PASS` (`0` secrets) | Zero `.env` files, zero API keys, and zero personal tokens or credentials in `git ls-files`. Only empty placeholder [`.env.example`](../../.env.example) is tracked; runtime defaults to `SPEECH_PROVIDER=browser` (`keyless_mode: true`). |
| **SQLite `.db` / Journals** | `PASS` (`0` database files) | Zero `.db`, `.db-wal`, `.db-shm`, `.sqlite`, or `/data/` artifacts committed; excluded via [`.gitignore`](../../.gitignore). Container SQLite lives exclusively in the runtime Docker volume `kaamgawah_data`. |
| **Raw Audio Recordings** | `PASS` (`0` audio files) | Zero `.wav`, `.mp3`, `.m4a`, `.ogg`, `.opus`, `.webm`, `.aac`, `.flac`, or `recordings/` assets in `git ls-files`. |
| **Real Worker PII** | `PASS` (`0` PII) | Zero real worker names, phone numbers, bank accounts, or employer identities. Demo workspace uses strictly synthetic illustrative records (`ws_demo_default`, `is_demo = 1`). |
| **Hardcoded Local Machine Paths** | `PASS` (scrubbed at `1074b93`) | Local path defaults in E2E scripts replaced with `tempfile.gettempdir()` (`--screenshot-dir`), and tracked Markdown docs scrubbed to relative links only. |
| **Verified Baseline Commits** | `1074b93` & `7178d25` | `1074b93` hardened modal focus trapping, validation subcodes, `F14` disambiguation, PWA icons (`/favicon.ico`, `/icons/icon.svg`), and `tests/phase6_qa_e2e.py`; `7178d25` recorded `F01–F18` traceability, accessibility, public safety, LOC, and clean-clone Docker cold-start reports. |

### Untracked Planning Briefs Excluded from Git History

The following two internal planning and handoff briefs remain **untracked outside Git history** and must **not** be added or pushed to the public repository so that GitHub contains only engineering source code, tests, configuration, and project documentation:

1. `KaamGawah_Hackathon_Master_Handoff.md`
2. `KaamGawah_Antigravity_Development_Playbook.md`

*(Before running `git push`, confirm via `git status --short` that neither file is staged and that any local working-tree artifacts remain outside the push commit unless explicitly reviewed and committed by the team.)*

---

## 3. Exact Original Line-of-Code (LOC) Accounting

Measured programmatically over `git ls-files` at audited commit `1074b93` (see [Public Safety & Release Audit](../qa/public-safety-and-release-audit.md)), cleanly separating original authored code, tests, and configuration from attributed upstream skills, generated lockfiles, and Markdown documentation:

| Asset Category | Tracked Scope (`git ls-files`) | File Count | Total Lines | Non-Blank Lines | Counted as Original Code? |
|---|---|---:|---:|---:|---|
| **Original Backend Code** | `backend/app/**` | `25` | `9,207` | `8,215` | **Yes** |
| **Original Frontend Code** | `frontend/src/**` & `frontend/public/**` *(incl. 2 static SVG/ICO icons)* | `34` | `19,728` | `18,319` | **Yes** |
| **Subtotal — Original App Source** | **`backend/app/**` + `frontend/src/**` + `frontend/public/**`** | **`59`** | **`28,935`** | **`26,534`** | **Yes** |
| **Original Backend Tests** | `backend/tests/**` | `9` | `2,658` | `2,389` | **Yes** *(Verification suite)* |
| **Original E2E Suites & Fixtures** | `tests/**` | `7` | `1,811` | `1,592` | **Yes** *(Verification suite)* |
| **Subtotal — Original Tests & Fixtures** | **`backend/tests/**` + `tests/**`** | **`16`** | **`4,469`** | **`3,981`** | **Yes** *(Verification suite)* |
| **Infra & Manifest Config** | [`Dockerfile`](../../Dockerfile), [`docker-compose.yml`](../../docker-compose.yml), [`frontend/package.json`](../../frontend/package.json), etc. | `12` | `368` | `338` | **Yes** *(Config/infra)* |
| **Total Original Assets** | **All original authored app, test, fixture & config files** | **`87`** | **`33,772`** | **`30,853`** | **Original authored codebase** |
| **Excluded — Adapted Skills** | [`.agents/skills/**`](../../.agents/skills/) (MIT / Apache-2.0 upstream notices preserved) | `13` | `698` | `541` | **Excluded** |
| **Excluded — Lockfile** | [`frontend/package-lock.json`](../../frontend/package-lock.json) | `1` | `1,302` | `1,302` | **Excluded** |
| **Excluded — Documentation** | `docs/**`, [`README.md`](../../README.md), [`PHASE_BUILD_SUMMARY.md`](../../PHASE_BUILD_SUMMARY.md) *(expanded from `17` files at `1074b93` with Phase 6/7 reports)* | `17+` | `3,360+` | `2,719+` | **Excluded** |

---

## 4. GitHub Publication & Post-Push Logged-Out Clean-Clone Verification

> **Status:** **`PENDING TEAM AUTHORIZATION & GITHUB PUSH`**
> Do **not** create a remote repository or execute `git push` until the team lead authorizes publication and provides the exact target GitHub account/organization (`<TEAM_GITHUB_ORG_OR_USER>`). No GitHub URL has been created or assumed.

### Step A — Pre-Push Local Gate & Branch Check

Run from the repository root prior to adding the GitHub remote:

```bash
# 1. Confirm clean status and verify excluded planning briefs are NOT tracked
git status --short
git ls-files | grep -E "Master_Handoff|Development_Playbook|\.env$|\.db$" || echo "HYGIENE_OK"

# 2. Confirm exact baseline commits are on main
git log --oneline -n 5

# 3. Verify clean-worktree test/build parity if any final submission commits were added
python -m pytest backend/tests -v
cd frontend && npm run typecheck && npm run build && cd ..
```

### Step B — Authorized Public GitHub Push (`PENDING TEAM AUTHORIZATION & GITHUB PUSH`)

Once the team lead creates the **public** `kaamgawah` repository on GitHub (or authorizes `gh repo create`):

```bash
# Attach the authorized public GitHub repository (replace placeholder with team's actual repo URL)
git remote add origin https://github.com/<TEAM_GITHUB_ORG_OR_USER>/kaamgawah.git
git branch -M main
git push -u origin main
```

### Step C — Post-Push Logged-Out Clean-Clone Verification (`PENDING TEAM AUTHORIZATION & GITHUB PUSH`)

Run on a clean temporary directory (and ideally a separate teammate machine per the [Independent Teammate Cold-Start Reproduction Kit](../qa/independent-repro-kit.md)) using **unauthenticated HTTPS** (`GIT_TERMINAL_PROMPT=0`, zero SSH keys, zero `.env` file, zero API keys):

```bash
# 1. Verify public unauthenticated clone succeeds (no GitHub login or credentials)
GIT_TERMINAL_PROMPT=0 git clone https://github.com/<TEAM_GITHUB_ORG_OR_USER>/kaamgawah.git kaamgawah-clean-verify
cd kaamgawah-clean-verify

# 2. Confirm zero .env, zero secrets, zero planning briefs in the public clone
ls -la
test ! -f .env
test ! -f KaamGawah_Hackathon_Master_Handoff.md
test ! -f KaamGawah_Antigravity_Development_Playbook.md

# 3. One-command keyless Docker cold-start (mapped 3000 -> 8000)
docker compose -p kg_post_push up --build -d

# 4. Verify live health, keyless capabilities, honest 503 voice fallback, and web routes
curl -f http://localhost:3000/api/health
curl -f http://localhost:3000/api/capabilities
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/favicon.ico
curl -s -X POST http://localhost:3000/api/voice/transcribe

# 5. Optional automated Playwright smoke & QA verification against the live container
python tests/smoke_e2e.py --base-url http://localhost:3000
python tests/phase6_qa_e2e.py --base-url http://localhost:3000

# 6. Verify SQLite volume persistence across restart and recreate, then clean up
docker compose -p kg_post_push restart app
curl -f http://localhost:3000/api/orders
docker compose -p kg_post_push down -v
cd ..
rm -rf kaamgawah-clean-verify
```

Also verify the pushed `<PUBLIC_GITHUB_REPO_URL>` in a **logged-out / incognito browser window** to confirm the repository page, [`README.md`](../../README.md), and relative documentation links render cleanly without authentication.

---

## 5. Optional Live Hosting Security & Cost Note

A live public URL is **optional** for Round 2 submission; local Docker execution from the public GitHub repository is the primary startup contract. If the team chooses to deploy an optional live demo URL, observe these mandatory constraints:

1. **HTTPS Required for Browser Microphone Access:** Browser `SpeechRecognition` and `MediaRecorder` APIs require a secure origin (`https://` or `http://localhost`). Plain `http://` over a public IP/domain will block microphone permissions in Chromium/Chrome.
2. **Zero Private Worker Records on an Unauthenticated Demo Server:** Because KaamGawah intentionally ships without login/auth gates in this worker-owned prototype, **never** enter or store real worker names, phone numbers, wage disputes, or private audio clips on any shared public demo instance. Keep public deployments strictly populated with synthetic illustrative demo records (`ws_demo_default`, `is_demo = 1`) and periodically reset via `POST /api/demo/reset` if shared openly.
3. **No Paid Hosting Tier Without Explicit Team Sign-Off:** Do not provision paid cloud instances, managed databases, or external speech/LLM API billing keys unless the team explicitly approves the hosting tier, spend limit, and cleanup schedule in advance.

---

## 6. Cross-References

- [Repository README](../../README.md)
- [Build State Tracker](../BUILD_STATE.md)
- [Public Safety, Hygiene, LOC & Docker Release Audit](../qa/public-safety-and-release-audit.md)
- [Independent Teammate Cold-Start Reproduction Kit](../qa/independent-repro-kit.md)
- [F01–F18 Traceability Report](../qa/f01-f18-report.md)
- [Accessibility Audit](../qa/accessibility-audit.md)
- [Live Voice & Speaker Protocol](../qa/live-voice-and-speaker-protocol.md)
