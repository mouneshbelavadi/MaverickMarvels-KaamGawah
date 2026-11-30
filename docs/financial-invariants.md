# KaamGawah — Deterministic Financial Invariants (Phase 1 Pure Domain)

**Package:** `backend/app/domain/` (`errors.py`, `money.py`, `events.py`, `reconciliation.py`)  
**Scope:** Framework-free deterministic money, unit, quantity, and reconciliation arithmetic (zero UI, speech, LLM, FastAPI, Pydantic, or SQLite imports).

---

## 1. Core Currency & Arithmetic Rules

1. **Integer Paise Only:** Every monetary quantity and intermediate computation uses exact Python `int` paise (`1 INR = 100 paise`). IEEE-754 `float` inputs and `bool` values are strictly rejected with `DomainValidationError(code="INVALID_CURRENCY", subcode="FLOAT_NOT_ALLOWED" | "BOOLEAN_NOT_ALLOWED")`.
2. **Exact Decimal Input Parsing (`parse_rupees_to_paise`):** Accepts exact `int`, finite `Decimal`, or INR numeric strings (`"18"`, `"18.50"`, `"₹1,440.50"`) with at most 2 decimal places; rejects scientific notation (`e`/`E`), `NaN`/`Infinity`, malformed digit grouping, negative values, and `> 2` decimal places.
3. **Effective Hourly Rounding Only (`_compute_hourly`):** Division happens only for display/summary hourly rate when `recorded_minutes > 0` and `net_earned_paise is not None`, using `Decimal(net_earned_paise * 60) / Decimal(recorded_minutes)` with `ROUND_HALF_UP`.

---

## 2. Explicit Quantity & Event State Separation

The pure domain layer strictly separates nine independent concepts:

| Concept | Field / Event | Semantics Mode (`EVENT_VALUE_SEMANTICS`) | Financial Effect |
|---|---|---|---|
| **Assigned work** | `assigned_qty` (`order_created`) | `initial_assignment` | Defines `conditional_order_value_paise = assigned_qty * agreed_rate_paise` (never debt) |
| **Completed work** | `completed_qty` (`progress_added`) | `delta` or `cumulative_snapshot` | Tracks stitched/completed count vs `assigned_qty`; never creates contractor debt |
| **Delivered work** | `delivered_qty` (`delivery_classified`) | `classification_snapshot` | Physical batch sent (`delivered_qty <= assigned_qty`) |
| **Accepted work** | `accepted_qty` | `classification_snapshot` + `transfer_delta` | Only bucket counted in `accepted_gross_paise` |
| **Returned for rework** | `rework_qty` | `classification_snapshot` - `transfer_delta` | Tracked conditionally in `rework_potential_paise`; excluded from `accepted_gross_paise` & `outstanding_paise` |
| **Rejected work** | `rejected_qty` | `classification_snapshot` + `transfer_delta` | Permanently excluded from earnings and rework pool |
| **Unaccounted work** | `unaccounted_qty` | `classification_snapshot` + `transfer_delta` | Segregated in `unaccounted_potential_paise` + `UNACCOUNTED_PIECES` caution flag; excluded from debt |
| **Payments & refunds** | `gross_received_paise`, `total_refunded_paise`, `net_received_paise` | `delta` | Reconciles against `accepted_gross_paise` |
| **Worker-paid expenses** | `expenses_paise` (`expense_recorded`) | `delta` | Deducted in `net_earned_paise` and `net_cash_paise`; **never reduces what the contractor owes (`outstanding_paise`)** |

---

## 3. Quantity & No-Double-Counting Invariants

1. **Physical Delivery Conservation:**
   \[
   \text{delivered\_qty} = \text{accepted\_qty} + \text{rework\_qty} + \text{rejected\_qty} + \text{unaccounted\_qty}
   \]
   with \(\text{delivered\_qty} \ge 1\) and \(\text{delivered\_qty} \le \text{assigned\_qty}\). Violations raise `DomainValidationError(code="INCONSISTENT_QUANTITIES", subcode="QUANTITY_CONSERVATION_ERROR" | "DELIVERED_EXCEEDS_ASSIGNED", clarification_needed=True)`.
2. **Delta vs Cumulative Progress Non-Mixing & Idempotency:**
   - `mode="delta"`: requires strictly positive `quantity`; accumulates into `completed_qty` with `completed_qty <= assigned_qty`.
   - `mode="cumulative_snapshot"`: validates `quantity >= running_completed` (rejecting regressions via `DECREASED_CUMULATIVE_PROGRESS`) and `quantity <= assigned_qty`. Repeating an identical cumulative report (`quantity == running_completed`) is a **no-op**, preventing double-counting.
3. **Later Rework Resolution (`rework_resolved`):**
   - Strictly `transfer_delta`: shifts pieces out of pending `rework_qty` into `accepted_qty`, `rejected_qty`, and/or `unaccounted_qty`.
   - Enforces `1 <= resolved_delta <= rework_qty` (`REWORK_RESOLUTION_EXCEEDS_PENDING`).
   - Preserves historical `delivery_rate_paise`, never increments `delivered_qty` or `assigned_qty`, and in `compute_workspace_summary` credits only the incremental `acc_delta * delivery_rate_paise` on the `rework_resolved` event's `occurred_date_ist`.
4. **Ambiguous `"returned"` Guard (`classify_returned_term`):**
   - Bare `"returned"`, `"return"`, `"wapas"`, `"wapasi"`, `"vaapas"`, and `"returned back"` are rejected with `DomainValidationError(code="AMBIGUOUS_RETURNED_STATUS", clarification_needed=True, clarification_options=("rework", "rejected", "delivery_return"))` until explicitly clarified.

---

## 4. Financial Equations & Semantic Distinctions

Given known `delivery_rate_paise`:

- \(\text{expected\_gross\_paise} = \text{conditional\_order\_value\_paise} = \text{assigned\_qty} \times \text{agreed\_rate\_paise}\)
- \(\text{accepted\_gross\_paise} = \text{accepted\_qty} \times \text{delivery\_rate\_paise}\)
- \(\text{net\_received\_paise} = \text{gross\_received\_paise} - \text{total\_refunded\_paise}\) (with \(\text{total\_refunded\_paise} \le \text{gross\_received\_paise}\))
- \(\text{raw\_balance\_paise} = \text{accepted\_gross\_paise} - \text{net\_received\_paise}\)
- \(\text{outstanding\_paise} = \max(\text{raw\_balance\_paise}, 0)\)
- \(\text{advance\_or\_credit\_paise} = \max(-\text{raw\_balance\_paise}, 0)\)
- \(\text{net\_earned\_paise} = \text{accepted\_gross\_paise} - \text{expenses\_paise}\) *(signed — negative values preserved without clamping)*
- \(\text{net\_cash\_paise} = \text{net\_received\_paise} - \text{expenses\_paise}\) *(signed — negative values preserved without clamping)*
- **Workspace Non-Netting (`compute_workspace_summary`):** Sums `outstanding_paise` and `advance_or_credit_paise` independently across batches; never offsets an advance on batch B against an unpaid balance on batch A.

### Missing Rate vs Zero Values vs Explicit Zero Rate

- **Missing rate (`agreed_rate_paise=None`, no delivery `unit_rate_paise`):** `rate_status="unknown"`; `expected_gross_paise`, `accepted_gross_paise`, `outstanding_paise`, `advance_or_credit_paise`, `net_earned_paise`, `rework_potential_paise`, and `unaccounted_potential_paise` all remain `None` (never coerced to `0`), `hourly_status="rate_unknown"` if hours exist, and a `MISSING_RATE` flag is emitted. Meanwhile `net_received_paise`, `expenses_paise`, and `net_cash_paise` remain exact integer paise.
- **Explicit zero rate (`agreed_rate_paise=0` / `"0"`):** Rejected with `DomainValidationError(code="INVALID_RATE", subcode="ZERO_RATE_NOT_ALLOWED", clarification_needed=True)`.
- **Valid zeros with known rate:** `accepted_qty=0`, `net_received_paise=0`, `expenses_paise=0` produce concrete `int` `0` across earned/balance/cash metrics.

### Unit Compatibility Rules

- Canonical units: `"piece"`, `"pair"`, `"dozen"`, `"bundle"` (aliases e.g. `jodi`/`jode` -> `pair`, `nag`/`pcs`/`pc` -> `piece`, `darjan` -> `dozen`).
- `validate_compatible_unit` rejects mismatches (e.g. `piece` vs `pair`, `pair` vs `dozen`) with `DomainValidationError(code="UNIT_MISMATCH", clarification_needed=True)` unless an explicit positive integer `conversion_rule` mapping `(observed_unit, order_unit) -> multiplier` is supplied.

---

## 5. Persisted Schema & API Conflicts (Requiring Decision Before DB Edits)

Per Phase 1 instructions and `ADR-008`, no SQLite migrations or API contract changes were made without confirmation:

1. **Missing `agreed_rate_paise` Persistence vs `001_initial_schema.sql` (`NOT NULL CHECK >= 1`):** The pure domain supports `agreed_rate_paise=None` cleanly (`rate_status="unknown"`), whereas SQLite `work_orders` and `OrderCreatedOp` require `agreed_rate_paise >= 1`. Decision needed before allowing rate-pending orders in SQLite/API.
2. **`rework_resolved` Persistence (`F15`) vs `ADR-008` Single-Delivery Boundary:** The pure domain implements non-double-counting `rework_resolved` state transitions and workspace period accounting, whereas SQLite/API (`ledger.py`, `schemas_ledger.py`, `idx_one_effective_delivery_per_order`) still confine orders to `ADR-008` single classified delivery + correction. Decision needed before adding a `rework_resolved` API operation / migration.
