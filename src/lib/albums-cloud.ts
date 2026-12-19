// Shared albums (D1). Members join with an invite code; each member can add
// their own meals and see everyone's. Photos of shared meals are served to
// members through /media (see server.ts), never made public.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getCloudEnv } from "./cloud-env";
import {
  addMealsToAlbum,
  createAlbum,
  ensureAlbumTables,
  getAlbum,
  joinAlbum,
  leaveAlbum,
  listAlbums,
  previewInvite,
  removeMealFromAlbum,
  removeMember,
  resetInvite,
} from "./albums-db";
import { getSessionUser } from "./auth-server";
import { enforceRateLimit } from "./rate-limit";
import { ensureMealColumns } from "./nomory-db";
import type { AlbumDetail, AlbumSummary, InvitePreview } from "./albums-shared";

const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const codeSchema = z.string().regex(/^[a-zA-Z0-9]{6,32}$/);

async function context() {
  const env = getCloudEnv();
  const user = await getSessionUser();
  if (!env.DB || !user) return null;
  await ensureAlbumTables(env.DB);
  await ensureMealColumns(env.DB);
  return { db: env.DB, user };
}

async function allowed(scope: string, userId: string, limit: number) {
  const env = getCloudEnv();
  return env.DB
    ? (await enforceRateLimit(env.DB, scope, userId, limit, 10 * 60_000)).allowed
    : false;
}

export const listAlbumsCloud = createServerFn().handler(
  async (): Promise<{ cloud: boolean; albums: AlbumSummary[] }> => {
    const ctx = await context();
    if (!ctx) return { cloud: false, albums: [] };
    return { cloud: true, albums: await listAlbums(ctx.db, ctx.user.id) };
  },
);

export const createAlbumCloud = createServerFn({ method: "POST" })
  .validator(
    z.object({
      name: z.string().trim().min(1).max(60),
      emoji: z.string().min(1).max(16).default("🍜"),
    }),
  )
  .handler(async ({ data }): Promise<{ ok: boolean; id?: string; error?: string }> => {
    const ctx = await context();
    if (!ctx) return { ok: false, error: "Sign in with cloud sync to create albums." };
    if (!(await allowed("album-create", ctx.user.id, 20)))
      return { ok: false, error: "Too many albums at once. Try again later." };
    return { ok: true, id: await createAlbum(ctx.db, ctx.user, data.name, data.emoji) };
  });

export const getAlbumCloud = createServerFn()
  .validator(z.object({ id: idSchema }))
  .handler(async ({ data }): Promise<{ ok: boolean; album: AlbumDetail | null }> => {
    const ctx = await context();
    if (!ctx) return { ok: false, album: null };
    const album = await getAlbum(ctx.db, ctx.user.id, data.id);
    return { ok: Boolean(album), album };
  });

export const previewInviteCloud = createServerFn()
  .validator(z.object({ code: codeSchema }))
  .handler(async ({ data }): Promise<{ ok: boolean; preview: InvitePreview | null }> => {
    const ctx = await context();
    if (!ctx || !(await allowed("album-preview", ctx.user.id, 60)))
      return { ok: false, preview: null };
    return { ok: true, preview: await previewInvite(ctx.db, ctx.user.id, data.code) };
  });

export const joinAlbumCloud = createServerFn({ method: "POST" })
  .validator(z.object({ code: codeSchema }))
  .handler(async ({ data }): Promise<{ ok: boolean; id?: string; error?: string }> => {
    const ctx = await context();
    if (!ctx) return { ok: false, error: "Sign in with cloud sync to join albums." };
    if (!(await allowed("album-join", ctx.user.id, 30)))
      return { ok: false, error: "Too many tries. Try again in a few minutes." };
    return joinAlbum(ctx.db, ctx.user, data.code);
  });

export const addMealsToAlbumCloud = createServerFn({ method: "POST" })
  .validator(z.object({ albumId: idSchema, mealIds: z.array(idSchema).min(1).max(50) }))
  .handler(async ({ data }): Promise<{ ok: boolean; added: number; error?: string }> => {
    const ctx = await context();
    if (!ctx) return { ok: false, added: 0, error: "Sign in with cloud sync to share meals." };
    if (!(await allowed("album-add", ctx.user.id, 120)))
      return { ok: false, added: 0, error: "Too many changes. Try again in a few minutes." };
    const added = await addMealsToAlbum(ctx.db, ctx.user.id, data.albumId, data.mealIds);
    return added === null
      ? { ok: false, added: 0, error: "You’re not in this album." }
      : { ok: true, added };
  });

export const removeMealFromAlbumCloud = createServerFn({ method: "POST" })
  .validator(z.object({ albumId: idSchema, mealId: idSchema }))
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const ctx = await context();
    if (!ctx) return { ok: false };
    return { ok: await removeMealFromAlbum(ctx.db, ctx.user.id, data.albumId, data.mealId) };
  });

export const leaveAlbumCloud = createServerFn({ method: "POST" })
  .validator(z.object({ albumId: idSchema }))
  .handler(async ({ data }): Promise<{ ok: boolean; deleted: boolean }> => {
    const ctx = await context();
    if (!ctx) return { ok: false, deleted: false };
    return leaveAlbum(ctx.db, ctx.user.id, data.albumId);
  });

export const resetInviteCloud = createServerFn({ method: "POST" })
  .validator(z.object({ albumId: idSchema }))
  .handler(async ({ data }): Promise<{ ok: boolean; code?: string }> => {
    const ctx = await context();
    if (!ctx) return { ok: false };
    const code = await resetInvite(ctx.db, ctx.user.id, data.albumId);
    return code ? { ok: true, code } : { ok: false };
  });

export const removeMemberCloud = createServerFn({ method: "POST" })
  .validator(z.object({ albumId: idSchema, userId: z.string().min(1).max(128) }))
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const ctx = await context();
    if (!ctx) return { ok: false };
    return { ok: await removeMember(ctx.db, ctx.user.id, data.albumId, data.userId) };
  });
