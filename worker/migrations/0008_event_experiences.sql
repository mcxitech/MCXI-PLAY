-- Event experiences: preserve the original single-gift order model while adding
-- a normalized list of guests for group invitations and celebrations.
ALTER TABLE orders ADD COLUMN order_kind TEXT NOT NULL DEFAULT 'single';
ALTER TABLE orders ADD COLUMN occasion TEXT;
ALTER TABLE orders ADD COLUMN duration_key TEXT;
ALTER TABLE orders ADD COLUMN shared_message TEXT;
ALTER TABLE orders ADD COLUMN cover_image TEXT;

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  template_id TEXT NOT NULL REFERENCES templates(id),
  recipient_name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '✦',
  personalization TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
