import { cn } from "@/lib/utils";

export type MenuArtName = "recap" | "spending" | "food-map" | "want-to-try" | "shared-albums";

export function menuArtSrc(name: MenuArtName) {
  return `/illustrations/menu/${name}.webp`;
}

/** Nomory mascot illustration for a feature (menu tiles, teasers, empty states). */
export function MenuArt({ name, className }: { name: MenuArtName; className?: string }) {
  return (
    <img
      src={menuArtSrc(name)}
      alt=""
      aria-hidden
      width={384}
      height={384}
      decoding="async"
      draggable={false}
      className={cn("pointer-events-none max-w-none select-none object-contain", className)}
    />
  );
}
