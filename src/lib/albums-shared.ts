// Client-safe album types.
import type { MealType, StickerShape } from "./meals";

export const ALBUM_EMOJIS = [
  "🍜",
  "🍣",
  "🍕",
  "🥐",
  "🍰",
  "☕",
  "🍢",
  "🌶️",
  "🥗",
  "🍔",
  "🧋",
  "🍱",
];

export type AlbumSummary = {
  id: string;
  name: string;
  emoji: string;
  isOwner: boolean;
  memberCount: number;
  mealCount: number;
  covers: string[];
  updatedAt: number;
};

export type AlbumMember = { userId: string; name: string; isOwner: boolean; isYou: boolean };

export type AlbumMeal = {
  id: string;
  mealName: string;
  mealType: MealType;
  mealDate: string;
  mealTime: string;
  note: string;
  location: string;
  rating: number;
  image: string;
  thumbnail: string;
  stickerShape: StickerShape;
  addedBy: string;
  addedByName: string;
  addedAt: number;
  isYours: boolean;
};

export type AlbumDetail = {
  id: string;
  name: string;
  emoji: string;
  isOwner: boolean;
  inviteCode: string;
  members: AlbumMember[];
  meals: AlbumMeal[];
};

export type InvitePreview = {
  albumId: string;
  name: string;
  emoji: string;
  ownerName: string;
  memberCount: number;
  alreadyMember: boolean;
};

export const PENDING_JOIN_KEY = "nomory.pending-join";

export function inviteUrl(code: string) {
  const origin = typeof window === "undefined" ? "https://nomory.site" : window.location.origin;
  return `${origin}/join/${code}`;
}
