# NOTICE — Adaptation, Attribution, and Modification Notice

**PROMINENT MODIFICATION NOTICE (Apache License, Version 2.0, §4(b) and §4(c)):**
`SKILL.md` in this directory (`kaamgawah-verification`) is a modified derivative work adapted for the KaamGawah project from upstream Anthropic `webapp-testing` materials. It is **not** an unmodified copy of the upstream file. In accordance with Apache-2.0 §4(a)–(c), this directory retains the full Apache License 2.0 text in [LICENSE.txt](LICENSE.txt), preserves upstream copyright and attribution notices, and records all project modifications below.

## Upstream Source & Provenance

- **Upstream Repository:** `https://github.com/anthropics/skills`
- **Upstream Skill Path:** `skills/webapp-testing` (`skills/webapp-testing/SKILL.md`)
- **Pinned Commit:** `e4bb5d960d87126ff3b3a8af1a104b7db67560ba`
- **Reviewed File URL:** `https://github.com/anthropics/skills/blob/e4bb5d960d87126ff3b3a8af1a104b7db67560ba/skills/webapp-testing/SKILL.md`
- **Reviewed `SKILL.md` SHA-256:** `8bc27790f6e6dfc2bfa6692326d4518baacf6a31dcc646d963c729adad2f7e34`
- **Upstream License:** Apache License, Version 2.0 (`https://github.com/anthropics/skills/blob/e4bb5d960d87126ff3b3a8af1a104b7db67560ba/skills/webapp-testing/LICENSE.txt`)
- **Inspection Date:** 28 November 2026 (IST), as documented in `KaamGawah_Antigravity_Development_Playbook.md` (Section 4, Appendix A, Appendix B).
- **Additional Reference Guidance:** Playwright documentation (`https://playwright.dev/docs/best-practices`).

## Retained Upstream Copyright & License Notice (Apache-2.0 §4(c))

```text
Copyright 2026 Anthropic, PBC.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```

These notices apply solely to the upstream `webapp-testing` materials and this adapted skill. They do not relicense KaamGawah's project-authored specifications or code, and they do not imply upstream endorsement of KaamGawah.

## Summary of Project Modifications (Apache-2.0 §4(b))

`SKILL.md` was rewritten from the upstream `skills/webapp-testing/SKILL.md` into a concise, KaamGawah-specific verification skill (`kaamgawah-verification`) with the following modifications:

1. **Condition-based waits and user-facing locators:** Replaced generic universal network-idle waiting guidance with accessible user-facing locators, condition-based waits/assertions, and observation of real implementation and rendered state.
2. **Manual voice evidence separation:** Explicitly separated automated unit tests (ledger rules), browser integration tests (isolated synthetic data, persisted reload verification, error/fallback recovery, and test-scoped labeled mocks), and live human microphone/provider tests. Prohibited treating mocks as proof of speech accuracy or replacing production failures with canned success.
3. **KaamGawah failure modes, accessibility, and release gates:** Added project-specific coverage for confirm/cancel, stale drafts, duplicate callbacks, failed-save retry, denied mic, missing recognition/TTS, queue recovery, localized mobile/desktop layouts, keyboard focus, zoom/reflow, manual screen-reader checks distinct from automated scans, keyless cold start, public-safe files, video duration, PDF text and links, and non-self-certification of independent tester evidence and upload authorization.
4. **No bundled upstream scripts:** Only the concise rewritten `SKILL.md`, `LICENSE.txt`, and this `NOTICE.md` are materialized here; upstream scripts and assets from `anthropics/skills` are not bundled into this skill directory or the KaamGawah prototype.

## Original-Code Accounting Exclusion

In accordance with `KaamGawah_Antigravity_Development_Playbook.md` (Section 4 and Appendix A), this skill directory (`.agents/skills/kaamgawah-verification/`) and all adapted/upstream skill materials, license texts, and notices herein are **excluded from KaamGawah's original-code counts**. Upstream scripts from `https://github.com/anthropics/skills` are not bundled into the prototype or included in its original-code count.
