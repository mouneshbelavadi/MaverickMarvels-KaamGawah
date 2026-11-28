# KaamGawah — Final Submission Checklist & Judge Readiness (`M8`)

**Project:** KaamGawah — Bolti Passbook (*"Every piece counts. Every rupee matters."*)  
**Submission Readiness Verdict:** **`NOT READY`** *(Verified local application, Docker build, tests, and readable PDF pass; blocked strictly by external human/team publishing & recording actions listed in §3.)*  
**Verified Release Code & PDF Commit Baseline:** `279d19f` (`main`, local isolated repository)  
**Supplied Hackathon Deadline:** `30 November 2026, 11:59 PM IST` *(Authenticated dashboard wording; public webpage displayed `29 November` — team lead must confirm live portal clock before pressing Submit.)*  
**Separate Round 2 Brief Compatibility:** **`UNVERIFIED`** *(Proceeded with KaamGawah under user instruction; no new official organizer statement was available inside this workspace.)*

---

## 1. Audited Organizer & Engineering Gate Checklist

*Separates verified software checks (`PASS`) cleanly from pending external/human actions (`PENDING MANUAL ACTION`).*

| ID / Requirement | Status | Observed Evidence or Blocking Gap |
|---|---|---|
| **Root `docker-compose.yml` & Exposed App (`ORG-02`, `ORG-03`)** | `PASS` *(Software Verified)* | [docker-compose.yml](../../docker-compose.yml) at repo root maps `3000:8000` (`app` service); clean `git clone` of `279d19f` booted `KaamGawah — Bolti Passbook` UI at `http://localhost:3000` (SPA + FastAPI single origin). |
| **Keyless No-`.env`/No-Key Startup & `.env.example` (`ORG-04`, `ORG-05`)** | `PASS` *(Software Verified)* | `HAS_ENV=False` verified on clean clone; container runs keyless (`SPEECH_PROVIDER=browser`), zero `.env`/secrets in Git, [`.env.example`](../../.env.example) documents optional placeholders only; `/api/voice/transcribe` cleanly returns `503 PROVIDER_UNAVAILABLE`. |
| **Original Substantive Code (`ORG-06`, >=300 LOC)** | `PASS` *(Software Verified)* | Refreshed `1074b93` `git ls-files`: `59` original app files (`28,935` total / `26,534` non-blank LOC) + `16` test/fixture files (`4,469` / `3,981` LOC) + `12` config files (`368` / `338` LOC), cleanly excluding `.agents/skills/` (`13` files MIT/Apache-2.0), `package-lock.json`, `dist/`, and docs (`279d19f` added PDF/capture test helpers). |
| **Selectable-Text PDF Pitch Deck (`ORG-08`, All 4 Topics)** | `PASS` *(Software Verified; Team Name Pending)* | [docs/submission/kaamgawah-pitch-deck.pdf](../submission/kaamgawah-pitch-deck.pdf) (`7` pages, `1,420,504` bytes, SHA-256 `aa65837821c22e26eaab0aaf1ec342e5cb4064c3e3031c96246a1cd80f2586a2`). Extracted `1,139–2,499` Unicode chars/page, `0` `U+FFFD` glyphs, verified visually & covers problem/evidence (`WIEGO`/`Cividep`), voice solution + real screenshots, bounded market/beneficiaries, architecture + cost formula (`~1,733` min/mo illustrative assumption), launch/targets, & honest limits. *Note: Slide 1 currently displays `Team Identity: PENDING TEAM DETAILS`.* |
| **Automated Tests, `F01–F18` Traceability & A11y Audit** | `PASS` *(Automated / Mocked Where Labeled)* | `59/59 pytest`, `tsc --noEmit` + Vite build (`0` chunk warnings), `smoke_e2e.py`, `phase3_ui_e2e.py`, `phase4_voice_e2e.py` `[MOCKED_BROWSER_SPEECH_API]`, `phase5_resilience_e2e.py` `[MOCKED_MEDIA_AND_SHARE_APIS]`, `phase6_qa_e2e.py` (`F01–F14, F17–F18`; `F15` `NOT APPLICABLE`), and clean-clone `279d19f` Docker `restart` persistence (`F16`) all passed. |
| **Public GitHub Repository URL (`ORG-01`)** | **`PENDING MANUAL ACTION`** | Zero remote configured locally (`git remote -v` empty); public push withheld pending team authorization ([repo-publication.md](../submission/repo-publication.md)). |
| **`<=180s` Public/Unlisted YouTube Demo (`ORG-07`)** | **`PENDING MANUAL ACTION`** | Timed `2:50` (`170s`) script & capture guide complete in [demo-video-script-and-guide.md](../submission/demo-video-script-and-guide.md), but live speaker audio + screen recording + YouTube upload are **incomplete** (`ffmpeg`/mic/live speaker unavailable). |
| **Independent Clean-Clone Verification by Teammate (`P0-01`)** | **`PENDING MANUAL ACTION`** | Local clean-clone Docker rehearsals passed (`1074b93` & `279d19f`), but separate-host teammate execution slot in [independent-repro-kit.md](../qa/independent-repro-kit.md) remains `PENDING INDEPENDENT REPORT`. |
| **Live Human Speaker Mic & Manual TalkBack/NVDA Runs** | **`NOT RUN` (Known Gap)** | Consenting `hi-IN` & `ta-IN` human noisy-room mic tests ([live-voice-and-speaker-protocol.md](../qa/live-voice-and-speaker-protocol.md)) and Android TalkBack / NVDA sessions ([accessibility-audit.md](../qa/accessibility-audit.md)) remain `NOT RUN`. |
| **Optional Live Hosting URL (`EXCL-07` / Bonus)** | **`OMITTED`** | Not requested or provisioned; `docker compose up --build` is the authoritative judge path (`no penalty if omitted`, per Playbook/Handoff). |
| **Final Portal Inspection & Single Submission (`ORG-09`–`ORG-11`)** | **`BLOCKED UNTIL ITEMS ABOVE COMPLETE`** | **Do NOT submit** until Round 2 statement compatibility & portal deadline (`29` vs `30 Nov`) are rechecked live and GitHub/YouTube/PDF/teammate items are complete. |

---

## 2. Rehearsed Judge Walkthrough & Short Troubleshooting Guide

### Golden Judge Path (Observed Working on Clean Clone `279d19f`)
1. Run `docker compose up --build` from repository root (zero `.env` or API keys).
2. Open **`http://localhost:3000`** in Chrome / Edge / Chromium -> lands directly on **KaamGawah — Bolti Passbook** (`Speak`).
3. Switch language (`English (India)` / `हिन्दी / Hinglish` / provisional `தமிழ்`) cleanly; run `/api/health` (`ready`) check visibly in Diagnostics if desired.
4. Enter spoken/typed batch (`100` pairs stitching @ `₹18`, `Ramesh`) -> review Step 2 draft -> **Confirm & Save**.
5. Log `35` completed + `₹40` thread expense -> check `/earnings` negative pre-acceptance net (`-₹40`), log `+65` (`100/100`), split delivery `80 / 15 / 0 / 5`, record `₹1,000` payment -> inspect **`₹1,440`** earned, **`₹1,000`** received, **`₹440`** outstanding, **`₹1,400`** net earned, **`₹960`** net cash, and conditional **`₹270`** rework / **`₹90`** unaccounted.
6. Test voice fallback cleanly: type/paste or trigger `Tap to Speak`; notice `NOT RUN` live-mic & keyless offline blob STT disclosures clearly accessible in **Settings** (`Language & Honest Scope` + `Audio Retention & Volume Limits`).

### Evaluator / Teammate Troubleshooting Reference

| Issue | Observed App Behavior & Recovery Step |
|---|---|
| **Browser Microphone Permission Denied (`not-allowed`)** | App transitions cleanly to `error_recovery` with localized guidance, keeps form safe, triggers touch/text fallback after 2 voice failures, and offers the manual transcript box + quick touch entry buttons without losing work. Re-enable microphone permission in Chrome site settings (`localhost:3000`) or continue via typing/touch. |
| **Missing Browser TTS Voice for `hi-IN` / `ta-IN`** | App **never** speaks Hindi/Tamil numbers using a mismatched English voice; `SpeechReadbackBar` surfaces `"Speech playback voice is unavailable for this language on this device"` (`voice_unavailable_for_locale`) while keeping all rupee totals readable on screen. Install OS speech voice packs or switch UI display locale to `en-IN`. |
| **Host Port `3000` Already In Use** | Free the conflicting local service (`docker ps` / process on `3000`), or override port mapping in a local Compose command (`ports: ["3001:8000"]` without committing `.env`). Note Web Speech mic works on `http://localhost:<port>` (`127.0.0.1` / `localhost` secure context). |
| **Optional Upload STT Outage / Absent Key (`503`)** | In default keyless mode (`SPEECH_PROVIDER=browser`) or if a configured optional cloud key errors (`429`/`503`/timeout), `/api/voice/transcribe` returns `503 PROVIDER_UNAVAILABLE`. Recorded IndexedDB clips stay intact for local **Play Clip** playback + **Type Transcript** or **Re-dictate**, with zero ledger corruption. |

---

## 3. Minimal Remaining Actions Before Team-Lead Single Submission

1. **Record & Upload Demo Video (`<= 180s`):** Run `POST /api/demo/reset` (`seed_mode: "empty"`), record live browser mic + screen capture following [demo-video-script-and-guide.md](../submission/demo-video-script-and-guide.md) (`2:50`), verify duration `<= 180s`, upload to YouTube (`Unlisted` or `Public`), and confirm logged-out playback.
2. **Insert Team Identity & Refresh PDF (`Optional before push`):** Replace `PENDING TEAM DETAILS` in [kaamgawah-deck.html](../submission/kaamgawah-deck.html), run `python tests/build_submission_pdf.py`, and re-record the new `pdf_sha256` in [submission-manifest.json](submission/submission-manifest.json).
3. **Publish GitHub Repository & Run Teammate Clone Check:** Push `main` publicly (`git remote add ... && git push -u origin main`), confirm logged-out clean clone (`GIT_TERMINAL_PROMPT=0`), and have a teammate log their cold-start result in [independent-repro-kit.md](../qa/independent-repro-kit.md).
4. **Live Portal Verification & Team-Lead Single Submit:** Log into the hackathon portal, confirm the actual Round 2 problem statement vs KaamGawah and live deadline (`29 Nov` vs `30 Nov`), fill `repository_url` & `youtube_url` into [submission-manifest.json](submission/submission-manifest.json), verify all links in an incognito browser, and have the **team lead submit once**.
