-- Reconcile the legacy rate_limits schema created by 0002_rate_limits.sql.
-- 0004 used CREATE TABLE IF NOT EXISTS, which does not alter an existing table.
-- Rate-limit state is intentionally reset: it is ephemeral and must not block
-- the application after an upgrade. This is safe for this non-business table.
DROP TABLE IF EXISTS rate_limits;
CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  reset_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON rate_limits(reset_at);
