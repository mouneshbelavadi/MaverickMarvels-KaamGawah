---
name: kaamgawah-verification
description: Verify KaamGawah's integrated journey, browser failures, accessibility and release evidence. Use for phase gates and QA, not screenshot approval alone.
---

Read acceptance criteria and inspect real implementation/rendered state. Choose accessible user-facing locators and condition-based waits. Observe outcomes rather than implementation details alone.

Use isolated synthetic data. Run the complete cycle and refresh persisted results. Unit tests prove ledger rules; browser tests prove integration; live human tests prove the microphone/provider route. Keep evidence types distinct.

Cover confirm/cancel, stale drafts, duplicate callbacks, failed-save retry, denied mic, missing recognition/TTS and queue recovery. Scope mocks to tests and label them. Do not replace production failures with canned success.

Inspect localized mobile/desktop layouts, keyboard focus, zoom/reflow and screen-reader behavior. Automated accessibility checks do not prove complete compliance.

Record commands, environment, revision, results and unrun checks. At release verify keyless cold start, public-safe files, original-code accounting, video duration, PDF text and links. Independent tester evidence and upload authorization cannot be self-certified.

Adapted from anthropics/skills webapp-testing (Apache-2.0) and Playwright documentation, with project-specific waits and manual voice requirements.
