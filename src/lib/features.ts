import { BookmarkPlus, GalleryVerticalEnd, MapPin, UsersRound, WalletMinimal } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type FeatureName = "recap" | "spending" | "food-map" | "want-to-try" | "shared-albums";

/** One line icon and one quiet accent colour per diary feature. */
export const FEATURES: Record<FeatureName, { icon: LucideIcon; tint: string }> = {
  recap: { icon: GalleryVerticalEnd, tint: "text-accent" },
  spending: { icon: WalletMinimal, tint: "text-leaf" },
  "food-map": { icon: MapPin, tint: "text-sky" },
  "want-to-try": { icon: BookmarkPlus, tint: "text-[oklch(0.6_0.17_8)]" },
  "shared-albums": { icon: UsersRound, tint: "text-[oklch(0.66_0.15_70)]" },
};
