import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { PhotoStack } from "@/components/photo-stack";
import { FEATURES, type FeatureName } from "@/lib/features";

const TILES: {
  to: "/spending" | "/map" | "/wishlist" | "/albums";
  label: string;
  /** Full name, for screen readers. */
  name: string;
  feature: FeatureName;
}[] = [
  { to: "/spending", label: "Spending", name: "Spending", feature: "spending" },
  { to: "/map", label: "Map", name: "Food map", feature: "food-map" },
  { to: "/wishlist", label: "To try", name: "Want to try", feature: "want-to-try" },
  { to: "/albums", label: "Albums", name: "Shared albums", feature: "shared-albums" },
];

/** Shortcuts to the diary's tools, shown on the Memories screen. */
export function ExploreTiles({ photos }: { photos: string[] }) {
  return (
    <nav aria-label="Explore your diary" className="stagger-in mt-8 grid grid-cols-2 gap-3">
      <Link
        to="/recap"
        style={{ "--i": 0 } as CSSProperties}
        className="surface-card press relative col-span-2 flex items-center overflow-hidden py-3 pl-5"
      >
        <span className="relative min-w-0 flex-1">
          <span className="block text-[18px] font-semibold tracking-[-0.02em]">Recap</span>
          <span className="mt-0.5 block text-[13px] text-muted-foreground">Your month in food</span>
        </span>
        <PhotoStack photos={photos} size={74} className="mx-0 shrink-0" />
      </Link>
      <div className="col-span-2 mt-4 grid grid-cols-4" style={{ "--i": 1 } as CSSProperties}>
        {TILES.map(({ to, label, name, feature }) => {
          const Icon = FEATURES[feature];
          return (
            <Link
              key={to}
              to={to}
              aria-label={name}
              className="press flex flex-col items-center gap-2.5 text-[13px] font-medium"
            >
              <span className="grid size-[60px] place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]">
                <Icon aria-hidden className="size-[22px]" strokeWidth={1.5} />
              </span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
