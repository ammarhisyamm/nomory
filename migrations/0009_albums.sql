-- Shared albums: friends join with an invite link and add their own meals.
-- The app also creates these tables on first use (see albums-cloud.ts).
CREATE TABLE IF NOT EXISTS albums (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '🍜',
  invite_code TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS album_members (
  album_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (album_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_album_members_user ON album_members (user_id);

CREATE TABLE IF NOT EXISTS album_meals (
  album_id TEXT NOT NULL,
  meal_id TEXT NOT NULL,
  added_by TEXT NOT NULL,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (album_id, meal_id)
);

CREATE INDEX IF NOT EXISTS idx_album_meals_meal ON album_meals (meal_id);
