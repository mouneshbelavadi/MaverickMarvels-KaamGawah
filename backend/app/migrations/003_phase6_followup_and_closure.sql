-- Phase 6 additive non-destructive schema migration:
-- follow-up links, explicit batch closure metadata, and work_lifecycle_events ledger.

ALTER TABLE work_orders
  ADD COLUMN closure_kind TEXT CHECK (closure_kind IS NULL OR closure_kind IN ('clean', 'unresolved'));

ALTER TABLE work_orders
  ADD COLUMN closure_reason TEXT;

ALTER TABLE work_orders
  ADD COLUMN closed_at_utc TEXT;

ALTER TABLE work_events
  ADD COLUMN follow_up_to_event_id TEXT;

CREATE TABLE IF NOT EXISTS work_lifecycle_events (
  id                       TEXT PRIMARY KEY,
  workspace_id             TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  order_id                 TEXT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
  bundle_id                TEXT,
  event_kind               TEXT NOT NULL CHECK (event_kind IN ('rework_resolved', 'order_closed', 'order_reopened')),
  status                   TEXT NOT NULL DEFAULT 'effective' CHECK (status IN ('effective', 'superseded')),
  supersedes_event_id      TEXT REFERENCES work_lifecycle_events(id) ON DELETE SET NULL,
  superseded_by_event_id   TEXT REFERENCES work_lifecycle_events(id) ON DELETE SET NULL,
  follow_up_to_event_id    TEXT,
  accepted_qty             INTEGER CHECK (accepted_qty IS NULL OR (accepted_qty >= 0 AND accepted_qty <= 1000000)),
  rejected_qty             INTEGER CHECK (rejected_qty IS NULL OR (rejected_qty >= 0 AND rejected_qty <= 1000000)),
  unaccounted_qty          INTEGER CHECK (unaccounted_qty IS NULL OR (unaccounted_qty >= 0 AND unaccounted_qty <= 1000000)),
  closure_kind             TEXT CHECK (closure_kind IS NULL OR closure_kind IN ('clean', 'unresolved')),
  closure_reason           TEXT,
  unresolved_snapshot_json TEXT,
  source                   TEXT NOT NULL DEFAULT 'worker_reported' CHECK (source IN ('worker_reported', 'contractor_acknowledged')),
  note                     TEXT,
  raw_transcript           TEXT,
  occurred_at_utc          TEXT NOT NULL,
  occurred_date_ist        TEXT NOT NULL,
  created_at_utc           TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_work_lifecycle_events_order_status
  ON work_lifecycle_events(order_id, status, occurred_at_utc);

CREATE INDEX IF NOT EXISTS idx_work_lifecycle_events_ws_date
  ON work_lifecycle_events(workspace_id, status, occurred_date_ist);
