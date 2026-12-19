import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getAuthStatus } from "./auth";
import { deleteWishlistCloud, listWishlistCloud, saveWishlistCloud } from "./wishlist-cloud";
import type { WishlistItem } from "./wishlist-shared";

export * from "./wishlist-shared";

type WishlistSnapshot = { cloud: boolean; items: WishlistItem[] };

const localKey = (userId: string | null) => `nomory.wishlist.${userId ?? "guest"}`;

function readLocal(userId: string | null): WishlistItem[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(localKey(userId)) ?? "[]");
    return Array.isArray(parsed) ? (parsed as WishlistItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(userId: string | null, items: WishlistItem[]) {
  try {
    window.localStorage.setItem(localKey(userId), JSON.stringify(items));
  } catch {
    // Storage full or blocked — the in-memory list still updates.
  }
}

const sortItems = (items: WishlistItem[]) => [...items].sort((a, b) => b.createdAt - a.createdAt);

/**
 * "Want to try" list. Signed-in accounts store it in D1 so it follows the
 * user across devices; without cloud it lives in this browser.
 */
export function useWishlist() {
  const queryClient = useQueryClient();
  const { data: auth } = useQuery({ queryKey: ["auth"], queryFn: getAuthStatus });
  const userId = auth?.user?.id ?? null;
  const queryKey = useMemo(() => ["wishlist", userId] as const, [userId]);

  const { data, isFetched } = useQuery({
    queryKey,
    enabled: auth !== undefined,
    queryFn: async (): Promise<WishlistSnapshot> => {
      if (userId) {
        try {
          const res = await listWishlistCloud();
          if (res.cloud) return { cloud: true, items: sortItems(res.items) };
        } catch {
          // Offline: fall back to this device's copy below.
        }
      }
      return { cloud: false, items: sortItems(readLocal(userId)) };
    },
    staleTime: 30_000,
  });

  const items = useMemo(() => data?.items ?? [], [data]);
  const cloud = data?.cloud ?? false;

  const setItems = useCallback(
    (update: (items: WishlistItem[]) => WishlistItem[]) => {
      queryClient.setQueryData<WishlistSnapshot>(queryKey, (prev) => ({
        cloud: prev?.cloud ?? false,
        items: sortItems(update(prev?.items ?? [])),
      }));
    },
    [queryClient, queryKey],
  );

  const saveItem = useCallback(
    async (item: WishlistItem) => {
      if (cloud) {
        const res = await saveWishlistCloud({ data: item });
        if (!res.cloud) throw new Error(res.error ?? "Couldn’t save");
      } else {
        writeLocal(userId, sortItems([...readLocal(userId).filter((i) => i.id !== item.id), item]));
      }
      setItems((prev) => [...prev.filter((i) => i.id !== item.id), item]);
    },
    [cloud, userId, setItems],
  );

  const removeItem = useCallback(
    async (id: string) => {
      if (cloud) {
        const res = await deleteWishlistCloud({ data: { id } });
        if (!res.cloud) throw new Error("Couldn’t delete");
      } else {
        writeLocal(
          userId,
          readLocal(userId).filter((i) => i.id !== id),
        );
      }
      setItems((prev) => prev.filter((i) => i.id !== id));
    },
    [cloud, userId, setItems],
  );

  return { items, ready: isFetched, cloud, saveItem, removeItem };
}
