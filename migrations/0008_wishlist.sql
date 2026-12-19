-- "Want to try" list: food and places saved from social media links.
-- The app also creates this table on first use (see wishlist-cloud.ts),
-- so the feature works even before this migration is applied.
CREATE TABLE IF NOT EXISTS wishlist_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  url TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  place TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL DEFAULT 'link',
  status TEXT NOT NULL DEFAULT 'want',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wishlist_user_created
  ON wishlist_items (user_id, created_at DESC);
