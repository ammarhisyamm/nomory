import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import {
  addMealsToAlbum,
  canViewSharedMeal,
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
} from "../src/lib/albums-db.ts";
import { ensureMealColumns, upsertMeal } from "../src/lib/nomory-db.ts";

function createTestDb() {
  const sqlite = new DatabaseSync(":memory:");
  for (const migration of [
    "0001_init.sql",
    "0003_add_location.sql",
    "0003_thumbnail.sql",
    "0004_add_price_rating.sql",
    "0007_menu_items.sql",
  ]) {
    sqlite.exec(readFileSync(new URL(`../migrations/${migration}`, import.meta.url), "utf8"));
  }
  return {
    close: () => sqlite.close(),
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      return {
        bind(...values) {
          return {
            run: async () => ({ success: true, meta: statement.run(...values) }),
            first: async () => statement.get(...values) ?? null,
            all: async () => ({ results: statement.all(...values) }),
          };
        },
      };
    },
  };
}

function meal(id, overrides = {}) {
  return {
    id,
    originalImage: "",
    processedImage: `https://nomory.site/media/meals/x/${id}-processed.jpg`,
    thumbnailImage: "",
    useOriginal: false,
    mealName: `Meal ${id}`,
    menuItems: [],
    mealType: "lunch",
    note: "",
    location: "",
    price: 0,
    rating: 0,
    mealDate: "2026-12-01",
    mealTime: "12:00",
    stickerShape: "heart",
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

const alice = { id: "alice", name: "Alice A" };
const bob = { id: "bob", name: "Bob B" };
const eve = { id: "eve", name: "Eve" };

test("albums: create, invite, join, share and view photos only as a member", async () => {
  const db = createTestDb();
  try {
    await ensureAlbumTables(db);
    await ensureMealColumns(db);
    await upsertMeal(db, "alice", meal("a1"));
    await upsertMeal(db, "bob", meal("b1"));
    await upsertMeal(db, "eve", meal("e1"));

    const albumId = await createAlbum(db, alice, "Kulineran", "🍜");
    const owned = await getAlbum(db, "alice", albumId);
    assert.equal(owned.isOwner, true);
    assert.match(owned.inviteCode, /^[a-zA-Z0-9]{12}$/);

    // Strangers can't read the album or its photos.
    assert.equal(await getAlbum(db, "bob", albumId), null);
    assert.equal(await addMealsToAlbum(db, "bob", albumId, ["b1"]), null);

    const preview = await previewInvite(db, "bob", owned.inviteCode);
    assert.equal(preview.name, "Kulineran");
    assert.equal(preview.ownerName, "Alice A");
    assert.equal(preview.alreadyMember, false);
    assert.deepEqual(await joinAlbum(db, bob, owned.inviteCode), { ok: true, id: albumId });

    // Only your own meals can be shared.
    assert.equal(await addMealsToAlbum(db, "bob", albumId, ["b1", "a1", "e1"]), 1);
    assert.equal(await addMealsToAlbum(db, "alice", albumId, ["a1"]), 1);

    const forBob = await getAlbum(db, "bob", albumId);
    assert.equal(forBob.inviteCode, "", "members don't get the invite code");
    assert.equal(forBob.meals.length, 2);
    assert.equal(forBob.meals.find((m) => m.id === "a1").addedByName, "Alice A");
    assert.equal(forBob.meals.find((m) => m.id === "a1").stickerShape, "heart");
    assert.equal(await canViewSharedMeal(db, "a1", "bob"), true);
    assert.equal(await canViewSharedMeal(db, "a1", "eve"), false);
    assert.equal(await canViewSharedMeal(db, "e1", "alice"), false);

    const [summary] = await listAlbums(db, "bob");
    assert.equal(summary.memberCount, 2);
    assert.equal(summary.mealCount, 2);

    // Bob can't remove Alice's meal, but Alice (owner) can remove Bob's.
    await removeMealFromAlbum(db, "bob", albumId, "a1");
    assert.equal((await getAlbum(db, "alice", albumId)).meals.length, 2);
    await removeMealFromAlbum(db, "alice", albumId, "b1");
    assert.equal((await getAlbum(db, "alice", albumId)).meals.length, 1);

    // Resetting the link invalidates the old one.
    const newCode = await resetInvite(db, "alice", albumId);
    assert.equal(await resetInvite(db, "bob", albumId), null);
    assert.equal((await joinAlbum(db, eve, owned.inviteCode)).ok, false);
    assert.equal((await joinAlbum(db, eve, newCode)).ok, true);

    // Owner removes a member; that member loses access.
    assert.equal(await removeMember(db, "bob", albumId, "eve"), false);
    assert.equal(await removeMember(db, "alice", albumId, "eve"), true);
    assert.equal(await getAlbum(db, "eve", albumId), null);

    // A member leaving takes their meals; the owner leaving deletes the album.
    await addMealsToAlbum(db, "bob", albumId, ["b1"]);
    assert.deepEqual(await leaveAlbum(db, "bob", albumId), { ok: true, deleted: false });
    assert.equal(await canViewSharedMeal(db, "a1", "bob"), false);
    assert.equal((await getAlbum(db, "alice", albumId)).meals.length, 1);
    assert.deepEqual(await leaveAlbum(db, "alice", albumId), { ok: true, deleted: true });
    assert.equal((await listAlbums(db, "alice")).length, 0);
  } finally {
    db.close();
  }
});

test("canViewSharedMeal is false before album tables exist", async () => {
  const db = createTestDb();
  try {
    assert.equal(await canViewSharedMeal(db, "a1", "bob"), false);
  } finally {
    db.close();
  }
});
