-- 2. Local worker profiles and saved voice preferences (no external OAuth or OTP secrets)
CREATE TABLE worker_profiles (
  id                 TEXT PRIMARY KEY,
  workspace_id       TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name               TEXT NOT NULL,
  phone              TEXT,
  pin_hash           TEXT,
  preferred_locale   TEXT NOT NULL DEFAULT 'en-IN',
  default_work_type  TEXT,
  default_unit       TEXT,
  default_rate_paise INTEGER CHECK (default_rate_paise IS NULL OR (default_rate_paise >= 1 AND default_rate_paise <= 10000000)),
  default_contractor TEXT,
  is_active          INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0, 1)),
  created_at_utc     TEXT NOT NULL,
  updated_at_utc     TEXT NOT NULL
);

CREATE INDEX idx_worker_profiles_workspace_active
  ON worker_profiles(workspace_id, is_active, updated_at_utc DESC);
