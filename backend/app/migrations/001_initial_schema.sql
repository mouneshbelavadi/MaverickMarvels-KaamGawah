-- 1. Schema version tracking (forward-only migrations; never wipes data)
CREATE TABLE IF NOT EXISTS schema_migrations (
  version         INTEGER PRIMARY KEY,
  name            TEXT NOT NULL,
  applied_at_utc  TEXT NOT NULL
);

-- 2. Worker workspace (single local synthetic workspace in prototype; multi-tenant auth is P2)
CREATE TABLE workspaces (
  id              TEXT PRIMARY KEY,
  display_name    TEXT NOT NULL,
  locale          TEXT NOT NULL DEFAULT 'hi-IN',
  is_demo         INTEGER NOT NULL DEFAULT 1 CHECK (is_demo IN (0, 1)),
  version         INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc  TEXT NOT NULL,
  updated_at_utc  TEXT NOT NULL
);

-- 3. Optional contractor aliases (no contractor login or compulsory contact)
CREATE TABLE contractors (
  id              TEXT PRIMARY KEY,
  workspace_id    TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  alias           TEXT NOT NULL,
  contact_note    TEXT,
  created_at_utc  TEXT NOT NULL,
  deleted_at_utc  TEXT
);

-- 4. Piece-rate work orders (batch header + optimistic concurrency version)
CREATE TABLE work_orders (
  id                     TEXT PRIMARY KEY,
  workspace_id           TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  contractor_id          TEXT REFERENCES contractors(id) ON DELETE SET NULL,
  contractor_alias_snap  TEXT,
  work_type              TEXT NOT NULL,
  unit                   TEXT NOT NULL,
  assigned_qty           INTEGER NOT NULL CHECK (assigned_qty >= 1 AND assigned_qty <= 1000000),
  agreed_rate_paise      INTEGER NOT NULL CHECK (agreed_rate_paise >= 1 AND agreed_rate_paise <= 10000000),
  delivery_due_date_ist  TEXT, -- Nullable YYYY-MM-DD (Asia/Kolkata)
  payment_due_date_ist   TEXT, -- Nullable YYYY-MM-DD (Asia/Kolkata); NULL = explicitly unknown
  status                 TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'closed')),
  is_demo_seed           INTEGER NOT NULL DEFAULT 0 CHECK (is_demo_seed IN (0, 1)),
  version                INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc         TEXT NOT NULL,
  updated_at_utc         TEXT NOT NULL
);

-- 5. Single authoritative append-and-supersede event ledger
CREATE TABLE work_events (
  id                     TEXT PRIMARY KEY,
  workspace_id           TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  order_id               TEXT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
  bundle_id              TEXT, -- Shared UUID for atomic multi-action confirmations
  event_kind             TEXT NOT NULL CHECK (event_kind IN (
                           'order_created',
                           'order_amended',
                           'progress_added',
                           'delivery_classified',
                           'payment_received',
                           'payment_refunded',
                           'expense_recorded',
                           'work_time_recorded',
                           'discrepancy_noted'
                         )),
  status                 TEXT NOT NULL DEFAULT 'effective' CHECK (status IN ('effective', 'superseded')),
  supersedes_event_id    TEXT REFERENCES work_events(id) ON DELETE SET NULL,
  superseded_by_event_id TEXT REFERENCES work_events(id) ON DELETE SET NULL,

  -- Quantity fields (used by order_created / order_amended / progress_added)
  quantity               INTEGER CHECK (quantity IS NULL OR (quantity >= 1 AND quantity <= 1000000)),

  -- Delivery classification fields (all 5 required & conserved when event_kind='delivery_classified')
  delivered_qty          INTEGER CHECK (delivered_qty IS NULL OR (delivered_qty >= 1 AND delivered_qty <= 1000000)),
  accepted_qty           INTEGER CHECK (accepted_qty IS NULL OR (accepted_qty >= 0 AND accepted_qty <= 1000000)),
  rework_qty             INTEGER CHECK (rework_qty IS NULL OR (rework_qty >= 0 AND rework_qty <= 1000000)),
  rejected_qty           INTEGER CHECK (rejected_qty IS NULL OR (rejected_qty >= 0 AND rejected_qty <= 1000000)),
  unaccounted_qty        INTEGER CHECK (unaccounted_qty IS NULL OR (unaccounted_qty >= 0 AND unaccounted_qty <= 1000000)),

  -- Financial & rate fields (integer paise only)
  amount_paise           INTEGER CHECK (amount_paise IS NULL OR (amount_paise >= 1 AND amount_paise <= 100000000)),
  unit_rate_paise        INTEGER CHECK (unit_rate_paise IS NULL OR (unit_rate_paise >= 1 AND unit_rate_paise <= 10000000)),
  payment_kind           TEXT CHECK (payment_kind IS NULL OR payment_kind IN ('advance', 'partial', 'final', 'refund')),

  -- Optional working time (minutes)
  duration_minutes       INTEGER CHECK (duration_minutes IS NULL OR (duration_minutes >= 1 AND duration_minutes <= 100000)),

  -- Provenance & timestamps
  source                 TEXT NOT NULL DEFAULT 'worker_reported' CHECK (source IN ('worker_reported', 'contractor_acknowledged')),
  note                   TEXT,
  raw_transcript         TEXT, -- NULL unless explicit user transcript-retention consent
  occurred_at_utc        TEXT NOT NULL,
  occurred_date_ist      TEXT NOT NULL, -- YYYY-MM-DD in Asia/Kolkata
  created_at_utc         TEXT NOT NULL,

  CHECK (
    event_kind != 'delivery_classified' OR (
      delivered_qty IS NOT NULL AND accepted_qty IS NOT NULL AND rework_qty IS NOT NULL AND
      rejected_qty IS NOT NULL AND unaccounted_qty IS NOT NULL AND
      delivered_qty = accepted_qty + rework_qty + rejected_qty + unaccounted_qty
    )
  ),
  CHECK (
    event_kind != 'payment_received' OR (
      amount_paise IS NOT NULL AND payment_kind IN ('advance', 'partial', 'final')
    )
  ),
  CHECK (
    event_kind != 'payment_refunded' OR (
      amount_paise IS NOT NULL AND payment_kind = 'refund'
    )
  ),
  CHECK (
    event_kind != 'expense_recorded' OR amount_paise IS NOT NULL
  )
);

-- Enforce MVP boundary: at most ONE effective order_created and ONE effective delivery classification per order
CREATE UNIQUE INDEX idx_one_effective_order_created_per_order
  ON work_events(order_id)
  WHERE event_kind = 'order_created' AND status = 'effective';

CREATE UNIQUE INDEX idx_one_effective_delivery_per_order
  ON work_events(order_id)
  WHERE event_kind = 'delivery_classified' AND status = 'effective';

-- Prevent concurrent split corrections on the same target event
CREATE UNIQUE INDEX idx_unique_supersedes_target
  ON work_events(supersedes_event_id)
  WHERE supersedes_event_id IS NOT NULL;

CREATE INDEX idx_work_events_order_status ON work_events(order_id, status, occurred_at_utc);
CREATE INDEX idx_work_events_ws_date ON work_events(workspace_id, status, occurred_date_ist);

-- 6. Idempotency deduplication & conflict store
CREATE TABLE idempotency_records (
  workspace_id    TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  operation_name  TEXT NOT NULL, -- 'events_confirm' | 'event_correct'
  idempotency_key TEXT NOT NULL,
  request_hash    TEXT NOT NULL, -- SHA-256 hex of canonicalized request payload
  response_status INTEGER NOT NULL,
  response_body   TEXT NOT NULL, -- JSON snapshot returned on identical retry
  order_id        TEXT,          -- Optional reference for scoped cleanup on order deletion
  target_event_id TEXT,          -- Optional reference for scoped cleanup on event deletion
  created_at_utc  TEXT NOT NULL,
  PRIMARY KEY (workspace_id, operation_name, idempotency_key)
);
