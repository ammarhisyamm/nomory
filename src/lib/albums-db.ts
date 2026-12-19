// Shared album tables and the media permission check. No server-function
// imports here so the worker entry (server.ts) can use it directly.
import type { D1Database } from "./cloud-env";
import type { AlbumDetail, AlbumMeal, AlbumSummary, InvitePreview } from "./albums-shared";
import type { MealType, StickerShape } from "./meals";

const tablesReady = new WeakMap<D1Database, Promise<void>>();

const TABLE_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS albums (
     id TEXT PRIMARY KEY,
     owner_id TEXT NOT NULL,
     name TEXT NOT NULL,
     emoji TEXT NOT NULL DEFAULT '🍜',
     invite_code TEXT NOT NULL UNIQUE,
     created_at INTEGER NOT NULL,
     updated_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS album_members (
     album_id TEXT NOT NULL,
     user_id TEXT NOT NULL,
     display_name TEXT NOT NULL DEFAULT '',
     joined_at INTEGER NOT NULL,
     PRIMARY KEY (album_id, user_id)
   )`,
  `CREATE INDEX IF NOT EXISTS idx_album_members_user ON album_members (user_id)`,
  `CREATE TABLE IF NOT EXISTS album_meals (
     album_id TEXT NOT NULL,
     meal_id TEXT NOT NULL,
     added_by TEXT NOT NULL,
     added_at INTEGER NOT NULL,
     PRIMARY KEY (album_id, meal_id)
   )`,
  `CREATE INDEX IF NOT EXISTS idx_album_meals_meal ON album_meals (meal_id)`,
];

/** Creates the album tables on first use so no manual migration is needed. */
export function ensureAlbumTables(db: D1Database): Promise<void> {
  let ready = tablesReady.get(db);
  if (!ready) {
    ready = (async () => {
      for (const statement of TABLE_STATEMENTS) await db.prepare(statement).bind().run();
    })().catch((error) => {
      tablesReady.delete(db);
      throw error;
    });
    tablesReady.set(db, ready);
  }
  return ready;
}

/** True when `userId` may see the photo of `mealId` through a shared album. */
export async function canViewSharedMeal(db: D1Database, mealId: string, userId: string) {
  try {
    const row = await db
      .prepare(
        `SELECT 1 AS found FROM album_meals am
           JOIN album_members m ON m.album_id = am.album_id
          WHERE am.meal_id = ? AND m.user_id = ? LIMIT 1`,
      )
      .bind(mealId, userId)
      .first<{ found: number }>();
    return Boolean(row);
  } catch {
    // Tables not created yet — nothing is shared.
    return false;
  }
}

export type AlbumUser = { id: string; name?: string; username?: string };

const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const MAX_ALBUM_MEMBERS = 50;

export function newInviteCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

function displayName(user: AlbumUser) {
  return (user.name || user.username || "Friend").slice(0, 60);
}

export async function isAlbumMember(db: D1Database, albumId: string, userId: string) {
  const row = await db
    .prepare(`SELECT 1 AS found FROM album_members WHERE album_id = ? AND user_id = ? LIMIT 1`)
    .bind(albumId, userId)
    .first<{ found: number }>();
  return Boolean(row);
}

async function albumOwner(db: D1Database, albumId: string) {
  const row = await db
    .prepare(`SELECT owner_id FROM albums WHERE id = ?`)
    .bind(albumId)
    .first<{ owner_id: string }>();
  return row?.owner_id ?? null;
}

export async function createAlbum(
  db: D1Database,
  user: AlbumUser,
  name: string,
  emoji: string,
  now = Date.now(),
) {
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO albums (id, owner_id, name, emoji, invite_code, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, user.id, name, emoji, newInviteCode(), now, now)
    .run();
  await db
    .prepare(
      `INSERT INTO album_members (album_id, user_id, display_name, joined_at) VALUES (?, ?, ?, ?)`,
    )
    .bind(id, user.id, displayName(user), now)
    .run();
  return id;
}

export async function listAlbums(db: D1Database, userId: string): Promise<AlbumSummary[]> {
  const { results } = await db
    .prepare(
      `SELECT a.id, a.name, a.emoji, a.owner_id, a.updated_at,
              (SELECT COUNT(*) FROM album_members x WHERE x.album_id = a.id) AS member_count,
              (SELECT COUNT(*) FROM album_meals y JOIN meals z ON z.id = y.meal_id AND z.user_id = y.added_by
                WHERE y.album_id = a.id) AS meal_count
         FROM albums a JOIN album_members m ON m.album_id = a.id
        WHERE m.user_id = ?
        ORDER BY a.updated_at DESC LIMIT 100`,
    )
    .bind(userId)
    .all<{
      id: string;
      name: string;
      emoji: string;
      owner_id: string;
      updated_at: number;
      member_count: number;
      meal_count: number;
    }>();
  const albums: AlbumSummary[] = [];
  for (const row of results ?? []) {
    const covers = await db
      .prepare(
        `SELECT z.thumbnail_image, z.processed_image FROM album_meals y
           JOIN meals z ON z.id = y.meal_id AND z.user_id = y.added_by
          WHERE y.album_id = ? ORDER BY y.added_at DESC LIMIT 4`,
      )
      .bind(row.id)
      .all<{ thumbnail_image: string; processed_image: string }>();
    albums.push({
      id: row.id,
      name: row.name,
      emoji: row.emoji,
      isOwner: row.owner_id === userId,
      memberCount: Number(row.member_count) || 0,
      mealCount: Number(row.meal_count) || 0,
      covers: (covers.results ?? []).map((c) => c.thumbnail_image || c.processed_image),
      updatedAt: Number(row.updated_at) || 0,
    });
  }
  return albums;
}

type AlbumMealRow = {
  id: string;
  meal_name: string;
  meal_type: string;
  meal_date: string;
  meal_time: string;
  note: string;
  location: string;
  rating: number;
  processed_image: string;
  original_image: string;
  thumbnail_image: string;
  use_original: number;
  sticker_shape: string | null;
  added_by: string;
  added_at: number;
};

/** Album with members and meals, or null when the user isn't a member. */
export async function getAlbum(
  db: D1Database,
  userId: string,
  albumId: string,
): Promise<AlbumDetail | null> {
  if (!(await isAlbumMember(db, albumId, userId))) return null;
  const album = await db
    .prepare(`SELECT id, name, emoji, owner_id, invite_code FROM albums WHERE id = ?`)
    .bind(albumId)
    .first<{ id: string; name: string; emoji: string; owner_id: string; invite_code: string }>();
  if (!album) return null;
  const members = await db
    .prepare(
      `SELECT user_id, display_name FROM album_members WHERE album_id = ? ORDER BY joined_at ASC`,
    )
    .bind(albumId)
    .all<{ user_id: string; display_name: string }>();
  const names = new Map((members.results ?? []).map((m) => [m.user_id, m.display_name]));
  // Joining on user_id = added_by guarantees only the adder's own meals appear.
  const meals = await db
    .prepare(
      `SELECT z.id, z.meal_name, z.meal_type, z.meal_date, z.meal_time, z.note, z.location, z.rating,
              z.processed_image, z.original_image, z.thumbnail_image, z.use_original, z.sticker_shape,
              y.added_by, y.added_at
         FROM album_meals y JOIN meals z ON z.id = y.meal_id AND z.user_id = y.added_by
        WHERE y.album_id = ?
        ORDER BY z.meal_date DESC, z.meal_time DESC LIMIT 500`,
    )
    .bind(albumId)
    .all<AlbumMealRow>();
  const isOwner = album.owner_id === userId;
  return {
    id: album.id,
    name: album.name,
    emoji: album.emoji,
    isOwner,
    // Only the owner can hand out the invite link.
    inviteCode: isOwner ? album.invite_code : "",
    members: (members.results ?? []).map((m) => ({
      userId: m.user_id,
      name: m.display_name || "Friend",
      isOwner: m.user_id === album.owner_id,
      isYou: m.user_id === userId,
    })),
    meals: (meals.results ?? []).map((row): AlbumMeal => ({
      id: row.id,
      mealName: row.meal_name,
      mealType: row.meal_type as MealType,
      mealDate: row.meal_date,
      mealTime: row.meal_time,
      note: row.note,
      location: row.location,
      rating: Number(row.rating) || 0,
      image:
        (row.use_original === 1 ? row.original_image : row.processed_image) ||
        row.processed_image ||
        row.original_image,
      thumbnail: row.thumbnail_image || row.processed_image || row.original_image,
      stickerShape: (row.sticker_shape || "rounded") as StickerShape,
      addedBy: row.added_by,
      addedByName: names.get(row.added_by) || "Friend",
      addedAt: Number(row.added_at) || 0,
      isYours: row.added_by === userId,
    })),
  };
}

export async function previewInvite(
  db: D1Database,
  userId: string,
  code: string,
): Promise<InvitePreview | null> {
  const album = await db
    .prepare(`SELECT id, name, emoji, owner_id FROM albums WHERE invite_code = ?`)
    .bind(code)
    .first<{ id: string; name: string; emoji: string; owner_id: string }>();
  if (!album) return null;
  const owner = await db
    .prepare(`SELECT display_name FROM album_members WHERE album_id = ? AND user_id = ?`)
    .bind(album.id, album.owner_id)
    .first<{ display_name: string }>();
  const count = await db
    .prepare(`SELECT COUNT(*) AS n FROM album_members WHERE album_id = ?`)
    .bind(album.id)
    .first<{ n: number }>();
  return {
    albumId: album.id,
    name: album.name,
    emoji: album.emoji,
    ownerName: owner?.display_name || "A friend",
    memberCount: Number(count?.n) || 0,
    alreadyMember: await isAlbumMember(db, album.id, userId),
  };
}

export async function joinAlbum(
  db: D1Database,
  user: AlbumUser,
  code: string,
  now = Date.now(),
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const album = await db
    .prepare(`SELECT id FROM albums WHERE invite_code = ?`)
    .bind(code)
    .first<{ id: string }>();
  if (!album) return { ok: false, error: "This invite link is no longer valid." };
  if (!(await isAlbumMember(db, album.id, user.id))) {
    const count = await db
      .prepare(`SELECT COUNT(*) AS n FROM album_members WHERE album_id = ?`)
      .bind(album.id)
      .first<{ n: number }>();
    if (Number(count?.n) >= MAX_ALBUM_MEMBERS) return { ok: false, error: "This album is full." };
  }
  await db
    .prepare(
      `INSERT INTO album_members (album_id, user_id, display_name, joined_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(album_id, user_id) DO UPDATE SET display_name = excluded.display_name`,
    )
    .bind(album.id, user.id, displayName(user), now)
    .run();
  return { ok: true, id: album.id };
}

/** Shares the user's own meals with an album. Returns how many were added. */
export async function addMealsToAlbum(
  db: D1Database,
  userId: string,
  albumId: string,
  mealIds: string[],
  now = Date.now(),
) {
  if (!(await isAlbumMember(db, albumId, userId))) return null;
  let added = 0;
  for (const mealId of mealIds) {
    const owned = await db
      .prepare(`SELECT 1 AS found FROM meals WHERE id = ? AND user_id = ? LIMIT 1`)
      .bind(mealId, userId)
      .first<{ found: number }>();
    if (!owned) continue;
    await db
      .prepare(
        `INSERT INTO album_meals (album_id, meal_id, added_by, added_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(album_id, meal_id) DO NOTHING`,
      )
      .bind(albumId, mealId, userId, now)
      .run();
    added += 1;
  }
  await db.prepare(`UPDATE albums SET updated_at = ? WHERE id = ?`).bind(now, albumId).run();
  return added;
}

/** You can remove meals you added; the owner can remove any. */
export async function removeMealFromAlbum(
  db: D1Database,
  userId: string,
  albumId: string,
  mealId: string,
) {
  const owner = await albumOwner(db, albumId);
  if (!owner || !(await isAlbumMember(db, albumId, userId))) return false;
  await db
    .prepare(
      `DELETE FROM album_meals WHERE album_id = ? AND meal_id = ? AND (added_by = ? OR ? = 1)`,
    )
    .bind(albumId, mealId, userId, owner === userId ? 1 : 0)
    .run();
  return true;
}

/** Leaving as the owner deletes the album for everyone. */
export async function leaveAlbum(db: D1Database, userId: string, albumId: string) {
  const owner = await albumOwner(db, albumId);
  if (!owner) return { ok: false, deleted: false };
  if (owner === userId) {
    await db.prepare(`DELETE FROM album_meals WHERE album_id = ?`).bind(albumId).run();
    await db.prepare(`DELETE FROM album_members WHERE album_id = ?`).bind(albumId).run();
    await db.prepare(`DELETE FROM albums WHERE id = ?`).bind(albumId).run();
    return { ok: true, deleted: true };
  }
  await db
    .prepare(`DELETE FROM album_meals WHERE album_id = ? AND added_by = ?`)
    .bind(albumId, userId)
    .run();
  await db
    .prepare(`DELETE FROM album_members WHERE album_id = ? AND user_id = ?`)
    .bind(albumId, userId)
    .run();
  return { ok: true, deleted: false };
}

export async function resetInvite(db: D1Database, userId: string, albumId: string) {
  if ((await albumOwner(db, albumId)) !== userId) return null;
  const code = newInviteCode();
  await db
    .prepare(`UPDATE albums SET invite_code = ?, updated_at = ? WHERE id = ? AND owner_id = ?`)
    .bind(code, Date.now(), albumId, userId)
    .run();
  return code;
}

export async function removeMember(
  db: D1Database,
  ownerId: string,
  albumId: string,
  memberId: string,
) {
  if (memberId === ownerId || (await albumOwner(db, albumId)) !== ownerId) return false;
  await db
    .prepare(`DELETE FROM album_meals WHERE album_id = ? AND added_by = ?`)
    .bind(albumId, memberId)
    .run();
  await db
    .prepare(`DELETE FROM album_members WHERE album_id = ? AND user_id = ?`)
    .bind(albumId, memberId)
    .run();
  return true;
}
