import { BookmarkPlus, GalleryVerticalEnd, MapPin, UsersRound, WalletMinimal } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type FeatureName = "recap" | "spending" | "food-map" | "want-to-try" | "shared-albums";

/** One line icon per diary feature, always drawn in the text colour. */
export const FEATURES: Record<FeatureName, LucideIcon> = {
  recap: GalleryVerticalEnd,
  spending: WalletMinimal,
  "food-map": MapPin,
  "want-to-try": BookmarkPlus,
  "shared-albums": UsersRound,
};
