---
name: kaamgawah-ledger-integrity
description: Implement and verify KaamGawah events, exact paise calculations, quantities, corrections and idempotency whenever saved work or money can change.
---

One server ledger is authoritative. Parse/query never writes. Confirmation validates reviewed payload, workspace and order version, saving bundles atomically. Use integer paise and reject malformed/ambiguous/out-of-range input.

Enforce physical quantity conservation. Cumulative progress differs from a delta. Rework changes existing piece status, not physical batch size. Reject unsupported lifecycles. Preserve historical rate terms and explicit amendment scope.

Keep accepted gross, receipts/refunds, outstanding, credit/advance, expenses, net earned and net cash distinct. Expenses do not lower payment due. Conditional value is not income. Overdue needs a known date; hourly earnings need comparable nonzero hours.

Use unique operation IDs and payload identity. Retry once without duplication; changed payload under the same ID conflicts. Equal real payments may both exist. Superseding corrections count once. Guard stale confirmations and partial commits.

Test every canonical amount plus invalid classifications, cancellation, decimals, overpayment/refund, retries, real repeated payments, corrections, dates, rate scope and persistence. Report execution evidence, not merely written tests.

Project-authored from the master handoff. Records do not establish legal liability.
