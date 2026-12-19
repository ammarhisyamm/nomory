import { useQuery } from "@tanstack/react-query";
import { getAlbumCloud, listAlbumsCloud } from "./albums-cloud";

export * from "./albums-shared";
export {
  addMealsToAlbumCloud,
  createAlbumCloud,
  joinAlbumCloud,
  leaveAlbumCloud,
  previewInviteCloud,
  removeMealFromAlbumCloud,
  removeMemberCloud,
  resetInviteCloud,
} from "./albums-cloud";

export function useAlbums() {
  return useQuery({
    queryKey: ["albums"],
    queryFn: () => listAlbumsCloud(),
    staleTime: 20_000,
  });
}

export function useAlbum(id: string) {
  return useQuery({
    queryKey: ["album", id],
    queryFn: () => getAlbumCloud({ data: { id } }),
    staleTime: 10_000,
    refetchInterval: 30_000,
  });
}
