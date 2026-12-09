-- Allow one gift per order item while preserving existing single-order gifts.
-- Existing rows are copied with a NULL order_item_id; new event gifts reference
-- exactly one order_items row through the partial unique index.
PRAGMA foreign_keys = OFF;

CREATE TABLE gifts_new (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  order_item_id TEXT REFERENCES order_items(id),
  public_slug TEXT UNIQUE NOT NULL,
  buyer_token TEXT UNIQUE NOT NULL,
  config TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  play_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT INTO gifts_new (id, order_id, order_item_id, public_slug, buyer_token, config, active, play_count, created_at, updated_at)
SELECT id, order_id, NULL, public_slug, buyer_token, config, active, play_count, created_at, updated_at
FROM gifts;

DROP TABLE gifts;
ALTER TABLE gifts_new RENAME TO gifts;

CREATE INDEX IF NOT EXISTS idx_gifts_order ON gifts(order_id);
CREATE INDEX IF NOT EXISTS idx_gifts_order_item ON gifts(order_item_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_gifts_order_item_unique ON gifts(order_item_id) WHERE order_item_id IS NOT NULL;

PRAGMA foreign_keys = ON;
