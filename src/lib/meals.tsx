import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { dbClear, dbDelete, dbGetAll, dbPut } from "./db";
import { getAuthStatus } from "./auth";
import { clearMealsCloud, deleteMealCloud, listMealsCloud, saveMealCloud } from "./meals-cloud";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack" | "drink";

export type MenuItem = { name: string; price: number };

/** Frame used to display the meal photo. Older meals default to "rounded". */
export type StickerShape = "rounded" | "circle" | "blob" | "arch" | "leaf" | "heart" | "flower";

export const STICKER_SHAPES: { value: StickerShape; label: string }[] = [
  { value: "rounded", label: "Classic" },
  { value: "circle", label: "Circle" },
  { value: "blob", label: "Blob" },
  { value: "arch", label: "Arch" },
  { value: "leaf", label: "Leaf" },
  { value: "heart", label: "Heart" },
  { value: "flower", label: "Flower" },
];

export type Meal = {
  id: string;
  originalImage: string;
  processedImage: string;
  /** 240px variant for list views; empty on meals saved before it existed. */
  thumbnailImage: string;
  useOriginal: boolean;
  mealName: string;
  menuItems: MenuItem[];
  mealType: MealType;
  note: string;
  location: string;
  price: number;
  rating: number;
  /** yyyy-mm-dd */
  mealDate: string;
  /** HH:mm */
  mealTime: string;
  /** Marked as a favourite memory. Optional for meals cached before it existed. */
  favorite?: boolean;
  stickerShape?: StickerShape;
  /** Where the meal was eaten, when the user pinned it. */
  latitude?: number | null;
  longitude?: number | null;
  createdAt: number;
  updatedAt: number;
};

export const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
  { value: "drink", label: "Drink" },
];

export function suggestMealType(time: string): MealType {
  const hour = Number(time.slice(0, 2));
  if (hour >= 5 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 16) return "lunch";
  if (hour >= 16 && hour < 22) return "dinner";
  return "snack";
}

export function toDateKey(d: Date) {
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function toTimeKey(d: Date) {
  return `${`${d.getHours()}`.padStart(2, "0")}:${`${d.getMinutes()}`.padStart(2, "0")}`;
}

/** Normalises any stored image URL for display (handles the old R2 host). */
export function displayImage(value: string) {
  return rewriteLegacyHost(value);
}

function rewriteLegacyHost(value: string) {
  const legacyHost = "https://pub-9ac9781ada9641ffb736141d7132a2eb.r2.dev/";
  return value.startsWith(legacyHost)
    ? `https://nomory.site/media/${value.slice(legacyHost.length)}`
    : value;
}

export function mealImage(meal: Meal) {
  return rewriteLegacyHost(meal.useOriginal ? meal.originalImage : meal.processedImage);
}

/** The full, uncropped photo (used by Crop & style). */
export function mealImageOriginal(meal: Meal) {
  return rewriteLegacyHost(meal.originalImage || meal.processedImage);
}

export function mealImageFallback(meal: Meal) {
  const primary = meal.useOriginal ? meal.originalImage : meal.processedImage;
  const fallback = meal.useOriginal ? meal.processedImage : meal.originalImage;
  return rewriteLegacyHost(primary === fallback ? "" : fallback);
}

/** Small 240px variant for grids/lists — falls back gracefully for old meals. */
export function mealThumb(meal: Meal) {
  return rewriteLegacyHost(meal.thumbnailImage || meal.processedImage || meal.originalImage);
}

export function mealThumbFallback(meal: Meal) {
  const primary = meal.thumbnailImage || meal.processedImage || meal.originalImage;
  const fallback = meal.processedImage || meal.originalImage;
  return rewriteLegacyHost(primary === fallback ? "" : fallback);
}

export function formatDateLabel(dateKey: string, opts?: Intl.DateTimeFormatOptions) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return date.toLocaleDateString(
    undefined,
    opts ?? { weekday: "long", month: "short", day: "numeric" },
  );
}

export function formatTimeLabel(time: string) {
  const [h, m] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(h ?? 0, m ?? 0);
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function calculateStreak(meals: Pick<Meal, "mealDate">[], now = new Date()) {
  const days = new Set(meals.map((meal) => meal.mealDate));
  let count = 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(toDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(toDateKey(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

type MealsContextValue = {
  meals: Meal[];
  ready: boolean;
  /** True when signed in + D1 bound: writes also go to the cloud. */
  cloudEnabled: boolean;
  syncing: boolean;
  saveMeal: (meal: Meal) => Promise<void>;
  removeMeal: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  getMeal: (id: string) => Meal | undefined;
  mealsByDate: (dateKey: string) => Meal[];
  streak: number;
  /** Pull latest from cloud and merge (cloud wins on conflict). */
  syncNow: () => Promise<void>;
};

const MealsContext = createContext<MealsContextValue | null>(null);

const sortMeals = (list: Meal[]) =>
  [...list].sort((a, b) =>
    a.mealDate === b.mealDate
      ? b.mealTime.localeCompare(a.mealTime)
      : b.mealDate.localeCompare(a.mealDate),
  );

export function MealsProvider({ children }: { children: ReactNode }) {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [ready, setReady] = useState(false);
  const [cloudEnabled, setCloudEnabled] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const cloudRef = useRef(false);
  const mutationVersionRef = useRef(0);
  const { data: auth } = useQuery({ queryKey: ["auth"], queryFn: getAuthStatus });
  const userId = auth?.user?.id ?? null;
  const userIdRef = useRef<string | null>(null);
  userIdRef.current = userId;

  // Load the on-device cache for the current account. The cache is
  // namespaced per user id so accounts never see each other's offline
  // meals on a shared device.
  useEffect(() => {
    let alive = true;
    setReady(false);
    setMeals([]);
    cloudRef.current = false;
    setCloudEnabled(false);
    const ns = userId ?? undefined;
    (async () => {
      try {
        const rows = await dbGetAll<Meal>(ns);
        // A signed-in screen waits for the authoritative cloud snapshot;
        // cached rows are used only as an offline fallback in syncNow.
        if (alive && !userId) setMeals(sortMeals(rows));
      } catch {
        // Empty cache — cloud sync below still runs when signed in.
      } finally {
        if (alive && !userId) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId]);

  const syncNow = useCallback(async () => {
    if (!userId) return;
    const syncVersion = mutationVersionRef.current;
    setSyncing(true);
    try {
      const res = await listMealsCloud();
      if (res.cloud) {
        cloudRef.current = true;
        setCloudEnabled(true);
        // Reconcile edits made on a device after the cloud copy. We do not
        // auto-upload rows that only exist locally: old cache rows have no
        // reliable outbox marker and could otherwise appear as phantom meals.
        const localRows = await dbGetAll<Meal>(userId).catch(() => [] as Meal[]);
        const cloudById = new Map(res.meals.map((meal) => [meal.id, meal]));
        const newerLocalEdits = localRows.filter((meal) => {
          const cloudMeal = cloudById.get(meal.id);
          // Also retry local edits that happened after the cloud copy. This
          // repairs updates made by an older build whose cloud write was
          // still fire-and-forget when the user changed a photo.
          return Boolean(cloudMeal && meal.updatedAt > cloudMeal.updatedAt);
        });
        const uploaded = await Promise.all(
          newerLocalEdits.map(async (meal) => {
            try {
              const saved = await saveMealCloud({ data: meal });
              return saved.cloud && saved.meal ? saved.meal : null;
            } catch {
              return null;
            }
          }),
        );
        const authoritative = new Map(res.meals.map((meal) => [meal.id, meal]));
        for (const meal of uploaded) if (meal) authoritative.set(meal.id, meal);
        const snapshot = sortMeals([...authoritative.values()]);
        // Signed-in accounts use D1 as their source of truth. IndexedDB is
        // only an offline cache, so stale/local-only rows must not survive
        // and later appear as phantom meals in one browser.
        // Never let a slower refresh overwrite a save/delete that started
        // after this snapshot request.
        if (syncVersion === mutationVersionRef.current) {
          setMeals(snapshot);
          try {
            await dbClear(userId);
            await Promise.all(snapshot.map((meal) => dbPut(meal, userId)));
          } catch (error) {
            console.warn("meal_cache_sync_failed", error);
          }
        }
      } else {
        cloudRef.current = false;
        setCloudEnabled(false);
        const cached = await dbGetAll<Meal>(userId).catch(() => [] as Meal[]);
        setMeals(sortMeals(cached));
      }
    } catch {
      // Offline fallback: show the last complete cloud snapshot cached on
      // this device, without trying to upload or reinterpret its contents.
      const cached = await dbGetAll<Meal>(userId).catch(() => [] as Meal[]);
      setMeals(sortMeals(cached));
    } finally {
      setSyncing(false);
      setReady(true);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      cloudRef.current = false;
      setCloudEnabled(false);
      return;
    }
    void syncNow();
    const refreshWhenActive = () => {
      if (document.visibilityState === "visible") void syncNow();
    };
    window.addEventListener("focus", refreshWhenActive);
    document.addEventListener("visibilitychange", refreshWhenActive);
    const syncInterval = window.setInterval(refreshWhenActive, 30_000);
    return () => {
      window.removeEventListener("focus", refreshWhenActive);
      document.removeEventListener("visibilitychange", refreshWhenActive);
      window.clearInterval(syncInterval);
    };
  }, [userId, syncNow]);

  const saveMeal = useCallback(
    async (meal: Meal) => {
      mutationVersionRef.current += 1;
      const ns = userId ?? undefined;
      if (userId) {
        const res = await saveMealCloud({ data: meal });
        if (!res.cloud || !res.meal) {
          cloudRef.current = false;
          setCloudEnabled(false);
          throw new Error(res.error ?? "Cloud sync unavailable");
        }
        cloudRef.current = true;
        setCloudEnabled(true);
        setMeals((prev) => sortMeals([...prev.filter((m) => m.id !== meal.id), res.meal!]));
        try {
          await dbPut(res.meal, ns);
        } catch (error) {
          console.warn("meal_cache_write_failed", error);
        }
        return;
      }
      await dbPut(meal, ns);
      setMeals((prev) => sortMeals([...prev.filter((m) => m.id !== meal.id), meal]));
    },
    [userId],
  );

  const removeMeal = useCallback(
    async (id: string) => {
      mutationVersionRef.current += 1;
      if (userId) {
        const result = await deleteMealCloud({ data: { id } });
        if (!result.cloud) throw new Error("Cloud delete unavailable");
      }
      if (!userId) await dbDelete(id);
      setMeals((prev) => prev.filter((m) => m.id !== id));
      if (userId) {
        try {
          await dbDelete(id, userId);
        } catch (error) {
          console.warn("meal_cache_delete_failed", error);
        }
      }
    },
    [userId],
  );

  const clearAll = useCallback(async () => {
    mutationVersionRef.current += 1;
    if (userIdRef.current) {
      const result = await clearMealsCloud();
      if (!result.cloud) throw new Error("Cloud clear unavailable");
    }
    const accountId = userIdRef.current;
    if (!accountId) await dbClear();
    setMeals([]);
    if (accountId) {
      try {
        await dbClear(accountId);
      } catch (error) {
        console.warn("meal_cache_clear_failed", error);
      }
    }
  }, []);

  const streak = useMemo(() => calculateStreak(meals), [meals]);

  const value = useMemo<MealsContextValue>(
    () => ({
      meals,
      ready,
      cloudEnabled,
      syncing,
      saveMeal,
      removeMeal,
      clearAll,
      streak,
      syncNow,
      getMeal: (id) => meals.find((m) => m.id === id),
      mealsByDate: (dateKey) =>
        meals
          .filter((m) => m.mealDate === dateKey)
          .sort((a, b) => a.mealTime.localeCompare(b.mealTime)),
    }),
    [meals, ready, cloudEnabled, syncing, saveMeal, removeMeal, clearAll, streak, syncNow],
  );

  return <MealsContext.Provider value={value}>{children}</MealsContext.Provider>;
}

export function useMeals() {
  const ctx = useContext(MealsContext);
  if (!ctx) throw new Error("useMeals must be used inside MealsProvider");
  return ctx;
}

/** Draft passed from the capture step to the preview step. */
export type MealDraft = {
  original: string;
  processed: string;
  thumbnail: string;
};

let draft: MealDraft | null = null;
export const mealDraft = {
  set(value: MealDraft | null) {
    draft = value;
  },
  get() {
    return draft;
  },
};
