# Phase 8 Execution Report (`M8`: Final Rehearsal & Single-Submission Readiness)

**Project:** KaamGawah — Bolti Passbook (*"Every piece counts. Every rupee matters."*)  
**Date:** 2026-11-28 (IST)  
**Scope:** Rehearse the exact candidate revision (`279d19f`), repair any final parity/documentation defects (`0` feature expansion), compute verified artifact manifests, document troubleshooting, and deliver an honest **`NOT READY`** team-lead handoff stopping strictly before external uploads or portal `Submit`.

---

## 1. Phase 8 Audits & Defect Repairs Executed

1. **README-to-Code Parity Audit (`submission-auditor`, `3a119083`):**
   - Identified 3 concrete API/field naming mismatches in `README.md` (`week/month` -> `all/today/this_month/custom`; `DELETE /api/orders` -> `GET /api/orders` & `GET/DELETE /api/orders/{id}`; `expected_version` -> `expected_order_version`), plus clarified the `/api/demo/reset` alias (`"Ramesh (Sample)"`). All repaired in [README.md](../../README.md).
   - Verified Docker port (`3000:8000`), keyless `SPEECH_PROVIDER=browser`, `503 PROVIDER_UNAVAILABLE`, 3-locale boundary, offline SW/IndexedDB limits, canonical math, test commands, and `docs/qa/*` links match source code 1:1.
2. **Public Safety, License, PDF & Deadline Compliance Audit (`submission-auditor`, `b80a1765`):**
   - Verified zero `.env`, API keys, SQLite DBs, raw audio files, or local machine paths across config, tests, scripts, skills, and docs; verified all 13 files across `.agents/skills/*` retain MIT/Apache-2.0 attribution and clean LOC exclusions; verified `30 Nov 2026` vs `29 Nov` conflict, `UNVERIFIED` Round 2 brief note, `F15 NOT APPLICABLE`, and `PENDING TEAM DETAILS` consistency across every submission artifact.
   - Repaired stale reminder text in [phase-7-report.md](phase-7-report.md) noting post-edit verification passed.
3. **Final Clean-Clone Judge-Path Rehearsal on Revision `279d19f`:**
   - Verified PDF integrity without modifying committed file: `docs/submission/kaamgawah-pitch-deck.pdf` (`1,420,504` bytes, `7` pages, SHA-256 `aa65837821c22e26eaab0aaf1ec342e5cb4064c3e3031c96246a1cd80f2586a2`, `0` `U+FFFD` glyphs in `pymupdf`).
   - Built & started clean `git clone --no-hardlinks` (`279d19f`, `HAS_ENV=False`) via `docker compose -p kg_m8_rehearsal up --build -d` (Docker `29.4.3`), verified `http://localhost:3000` `/api/health`, `/api/capabilities` (`keyless_mode: true`), `/favicon.ico`, `smoke_e2e.py`, `phase6_qa_e2e.py`, container `restart` SQLite persistence (`count=3`), and clean `down -v` teardown.

---

## 2. Final Readiness Verdict & Team-Lead Handoff

- **Created Artifacts:** [docs/submission-checklist.md](../submission-checklist.md) and [docs/submission/submission-manifest.json](../submission/submission-manifest.json).
- **Verdict:** **`NOT READY`** — software engineering, cold-start Docker, and readable PDF deliverables pass locally; external publishing (`GitHub`), live speaker recording/upload (`YouTube`), team identity insertion on Slide 1, independent separate-host teammate clone verification, live mic/TalkBack human tests, and live portal brief/deadline recheck remain pending human/team-lead action.
- **No portal Submit, GitHub push, or YouTube upload was executed.**
