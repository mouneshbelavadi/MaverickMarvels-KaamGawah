---
name: kaamgawah-voice-transactions
description: Implement or debug KaamGawah capture, localized parsing, clarification, confirmation and pending audio. Financial arithmetic belongs to the ledger.
---

Use explicit voice states and session IDs. Separate recognition, extraction, review, confirm, query and speech output. API presence does not prove locale support.

Handle start/stop/cancel, denial, no speech, timeout and unsupported voice. Release tracks/listeners, ignore stale callbacks and pause recognition during TTS. Spoken confirmation applies only to the currently reviewed draft.

Distinguish quantity, unit, rate, total, payment and expense. Preserve reply language under code mixing. Ask about ambiguous orders. Correct draft fields by replacement. Read critical values back. Silence/uncertain assent never saves. Multi-event utterances require atomic review/confirmation.

After repeated failure offer touch/text correction. Samples are labeled. Never fake live transcription or silently play the wrong TTS language.

Persist raw audio only with consent. Queued audio is pending input, not earned money. Browser recognition is not a generic blob-transcription API. Use a working upload provider or disclose manual/re-dictation recovery. Provide delete/retry and a retention policy.

Separate automated parser/state results from real human microphone evidence; record device, browser, locale, provider, expected/observed fields and outcome. No mock proves speech accuracy.

Project-authored from the master handoff and MDN references in the playbook.
