# Phase 7 Execution Report (`M7`: Repository, Demo Script & Selectable-Text PDF Deck)

**Project:** KaamGawah — Bolti Passbook (*"Every piece counts. Every rupee matters."*)  
**Date:** 2026-11-28 (IST)  
**Scope:** Finalize submission-grade `README.md`, public-repo publication pack, `<=180`-second demo video script/capture guide, real UI screenshot assets, editable HTML deck source + verified selectable-text 7-slide PDF deck, and Phase 7 continuity updates — stopping strictly before external GitHub/YouTube uploads or portal submission (`M8`) without authorization.

---

## 1. Deliverables Created & Updated

| Artifact | Purpose & Status | Verification Notes |
|---|---|---|
| [README.md](../../README.md) | `FINALIZED` | Covers problem/audience, Actual vs Proposed scope, Track 05 + `UNVERIFIED` Round 2 brief & `30 Nov` vs `29 Nov` deadline conflict, architecture, `docker compose up --build` (`3000:8000`), keyless `SPEECH_PROVIDER=browser` behavior, tested browser/locale matrix (`en-IN`, `hi-IN`, provisional `ta-IN`; live human mic & TalkBack/NVDA `NOT RUN`), offline/storage limits, canonical demo & `/api/demo/reset`, verified test commands, refreshed original LOC accounting (`59` app source files / `26,534` non-blank LOC), WIEGO & Cividep citations, and `.agents/skills/` attributions. |
| [docs/submission/repo-publication.md](../submission/repo-publication.md) | `READY — PENDING TEAM AUTHORIZATION & GITHUB PUSH` | Zero `.env`/keys/DBs/raw audio/PII confirmed via `git ls-files`; lists exact untracked planning briefs excluded from Git; documents GitHub push & logged-out clean-clone commands and optional HTTPS hosting constraints (`git remote -v` currently empty; no URL fabricated). |
| [docs/submission/demo-video-script-and-guide.md](../submission/demo-video-script-and-guide.md) | `INCOMPLETE — SCRIPT & GUIDE READY (RECORDING/UPLOAD PENDING)` | Strict `2:50` (`170s <= 180s` hard limit) 8-segment timed script covering canonical voice order -> `35+65` + `₹40` thread expense -> `80/15/0/5` split -> `₹1,000` payment -> `Read Balance` (`₹440`, zero autoplay) -> `"100 nahi, 120 jodi"` correction / recovery + `"Sample Fallback — Non-Live Input"` disclosure rule. Headless environment lacks `ffmpeg`, physical mic, and consenting human speaker; no video/URL fabricated. |
| [docs/submission/assets/*.png](../submission/assets/) + [capture_submission_assets.py](../../tests/capture_submission_assets.py) | `CAPTURED` (`6` PNGs) | Genuine screenshots rendered cleanly from built `frontend/dist` (`speak-home-hi-desktop.png`, `work-passbook-en-desktop.png`, `draft-review-en-desktop.png`, `earnings-en-desktop.png`, `settings-en-desktop.png`, `work-passbook-en-mobile.png`). Fixed a flexbox height stretch (`flexDirection: "row"`) in `App.tsx` spotted during visual screenshot review. |
| [docs/submission/kaamgawah-deck.html](../submission/kaamgawah-deck.html) & [kaamgawah-pitch-deck.pdf](../submission/kaamgawah-pitch-deck.pdf) + [build_submission_pdf.py](../../tests/build_submission_pdf.py) | `PASS` (`7` slides, `1.42 MB`) | Selectable-text `13.333×7.5in` PDF rendered cleanly via Playwright Chromium and audited page-by-page via `pymupdf`: verified `0` `U+FFFD` replacement glyphs, all `Slide 1 / 7`..`Slide 7 / 7` footers intact, embedded Hindi + English typography (`Nirmala UI`), WIEGO vs Cividep bounds, `100` / `10,000` labeled as targets, implemented services only, transparent cost formula (`~1,733` input-audio min/month explicitly labeled illustrative assumption), and `Team Identity: PENDING TEAM DETAILS`. |

---

## 2. Verification Checks Executed After Final Edits

- **Frontend build & re-captured screenshots (`App.tsx` flexbox fix):** `cd frontend && npm run typecheck && npm run build` (`PASS`, `335ms`, `44` modules, `0` chunk warnings) + `python tests/capture_submission_assets.py` (`PASS`).
- **PDF export, text extraction & visual PNG review:** `python tests/build_submission_pdf.py` (`PASS`: `7` pages, `1,139–2,499` extracted chars/page, `0` `U+FFFD` glyphs, all required citations/numbers/tokens verified) + all rendered PNG pages inspected visually (`slide_1`..`slide_7` clean, Slide 5 overflow & Slide 3/Mobile crop issues fixed & re-verified).
- **Independent subagent audit (`submission-auditor`):** Verified factual fidelity, zero fabricated claims/URLs, honest `NOT RUN`/`INCOMPLETE`/`PENDING` labels, exact `170s` script math, LOC accuracy, and flagged Slide 5 overflow & wrapped hyphen `\ufffd` extraction (both fixed & re-verified afterwards).
- **Post-edit App Regression Verification (`App.tsx` flex-direction tweak):** Re-ran `cd frontend && npm run typecheck && npm run build` (`PASS`), `python -m pytest backend/tests -v` (`59 passed, 0 failed`), `python tests/smoke_e2e.py` (`PASS`), `python tests/phase6_qa_e2e.py` (`PASS`), and clean-clone `279d19f` Docker judge rehearsal (`PASS` in `M8`).

---

## 3. Unfinished Human / External Actions Prior to `M8` Submission

1. Execute consenting `hi-IN` & `ta-IN` live human speaker & OBS/screen-recorder capture (`<= 180s`) following `demo-video-script-and-guide.md`.
2. Fill team identity (`PENDING TEAM DETAILS`) and re-run `python tests/build_submission_pdf.py` if replacing placeholder badge before final portal upload.
3. Authorize and push public GitHub repository (`git remote add origin ... && git push -u origin main`), verify logged-out visibility & remote teammate clean clone (`independent-repro-kit.md`), and upload & verify logged-out YouTube Public/Unlisted video playback.
4. Perform final live hackathon portal deadline (`29 Nov` vs `30 Nov`) & Round 2 statement check (`M8`), keeping strictly **before** final single submission.
