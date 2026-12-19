// Server functions for the "Want to try" list (D1). When D1 isn't bound
// (local dev / preview) every function reports `cloud: false` and the
// client keeps the list on this device instead.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getCloudEnv, type D1Database } from "./cloud-env";
import { getSessionUser } from "./auth-server";
import { enforceRateLimit } from "./rate-limit";
import { WISHLIST_PLATFORMS, type WishlistItem } from "./wishlist-shared";

type WishlistRow = {
  id: string;
  url: string;
  title: string;
  place: string;
  note: string;
  platform: string;
  status: string;
  image: string | null;
  created_at: number;
  updated_at: number;
};

let tableReady: Promise<void> | null = null;

/** Creates the table on first use so the feature works before migrations run. */
function ensureTable(db: D1Database) {
  if (!tableReady) {
    tableReady = (async () => {
      await db
        .prepare(
          `CREATE TABLE IF NOT EXISTS wishlist_items (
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
           )`,
        )
        .run();
      await db
        .prepare(
          `CREATE INDEX IF NOT EXISTS idx_wishlist_user_created
             ON wishlist_items (user_id, created_at DESC)`,
        )
        .run();
      // Added after the first release: link preview thumbnails.
      await db
        .prepare(`ALTER TABLE wishlist_items ADD COLUMN image TEXT NOT NULL DEFAULT ''`)
        .run()
        .catch((error: unknown) => {
          if (!String(error).toLowerCase().includes("duplicate column")) throw error;
        });
    })().catch((error) => {
      tableReady = null;
      throw error;
    });
  }
  return tableReady;
}

function rowToItem(row: WishlistRow): WishlistItem {
  return {
    id: row.id,
    url: row.url,
    title: row.title,
    place: row.place,
    note: row.note,
    platform: (WISHLIST_PLATFORMS as string[]).includes(row.platform)
      ? (row.platform as WishlistItem["platform"])
      : "link",
    status: row.status === "tried" ? "tried" : "want",
    image: row.image && /^https:\/\//i.test(row.image) ? row.image : "",
    createdAt: Number(row.created_at) || 0,
    updatedAt: Number(row.updated_at) || 0,
  };
}

const itemSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
    url: z
      .string()
      .max(2000)
      .refine((value) => value === "" || /^https?:\/\//i.test(value), "Only web links")
      .default(""),
    title: z.string().trim().max(160).default(""),
    place: z.string().trim().max(160).default(""),
    note: z.string().trim().max(1000).default(""),
    platform: z.enum(WISHLIST_PLATFORMS as [string, ...string[]]).default("link"),
    status: z.enum(["want", "tried"]).default("want"),
    image: z
      .string()
      .max(2000)
      .refine((value) => value === "" || /^https:\/\//i.test(value), "Only https images")
      .default(""),
    createdAt: z.number().default(() => Date.now()),
    updatedAt: z.number().default(() => Date.now()),
  })
  .refine((item) => item.url || item.title || item.place, "Add a link or a name");

export const listWishlistCloud = createServerFn().handler(
  async (): Promise<{ cloud: boolean; items: WishlistItem[] }> => {
    const env = getCloudEnv();
    const user = await getSessionUser();
    if (!env.DB || !user) return { cloud: false, items: [] };
    await ensureTable(env.DB);
    const { results } = await env.DB.prepare(
      `SELECT id, url, title, place, note, platform, status, image, created_at, updated_at
         FROM wishlist_items WHERE user_id = ? ORDER BY created_at DESC LIMIT 500`,
    )
      .bind(user.id)
      .all<WishlistRow>();
    return { cloud: true, items: results.map(rowToItem) };
  },
);

export const saveWishlistCloud = createServerFn({ method: "POST" })
  .validator(itemSchema)
  .handler(async ({ data }): Promise<{ cloud: boolean; error?: string }> => {
    const env = getCloudEnv();
    const user = await getSessionUser();
    if (!env.DB) return { cloud: false, error: "Cloud sync is unavailable." };
    if (!user) return { cloud: false, error: "Your session expired. Sign in again." };
    if (!(await enforceRateLimit(env.DB, "wishlist-write", user.id, 120, 10 * 60_000)).allowed)
      return { cloud: false, error: "Too many saves. Try again in a few minutes." };
    await ensureTable(env.DB);
    await env.DB.prepare(
      `INSERT INTO wishlist_items (id, user_id, url, title, place, note, platform, status, image, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           url=excluded.url, title=excluded.title, place=excluded.place, note=excluded.note,
           platform=excluded.platform, status=excluded.status, image=excluded.image,
           updated_at=excluded.updated_at
         WHERE wishlist_items.user_id = ?`,
    )
      .bind(
        data.id,
        user.id,
        data.url,
        data.title,
        data.place,
        data.note,
        data.platform,
        data.status,
        data.image,
        data.createdAt,
        data.updatedAt,
        user.id,
      )
      .run();
    return { cloud: true };
  });

export const deleteWishlistCloud = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/) }))
  .handler(async ({ data }): Promise<{ cloud: boolean }> => {
    const env = getCloudEnv();
    const user = await getSessionUser();
    if (!env.DB || !user) return { cloud: false };
    if (!(await enforceRateLimit(env.DB, "wishlist-delete", user.id, 120, 10 * 60_000)).allowed)
      return { cloud: false };
    await ensureTable(env.DB);
    await env.DB.prepare(`DELETE FROM wishlist_items WHERE id = ? AND user_id = ?`)
      .bind(data.id, user.id)
      .run();
    return { cloud: true };
  });
