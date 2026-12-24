import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { GrainGradient } from "@/components/grain-gradient";
import { PhotoStack } from "@/components/photo-stack";
import { FEATURES, type FeatureName } from "@/lib/features";

const TILES: {
  to: "/spending" | "/map" | "/wishlist" | "/albums";
  label: string;
  hint: string;
  feature: FeatureName;
}[] = [
  { to: "/spending", label: "Spending", hint: "Budget & totals", feature: "spending" },
  { to: "/map", label: "Food map", hint: "Places you’ve eaten", feature: "food-map" },
  { to: "/wishlist", label: "Want to try", hint: "Saved from socials", feature: "want-to-try" },
  { to: "/albums", label: "Shared albums", hint: "Meals with friends", feature: "shared-albums" },
];

/** Shortcuts to the diary's tools, shown on the Memories screen. */
export function ExploreTiles({ photos }: { photos: string[] }) {
  return (
    <nav aria-label="Explore your diary" className="stagger-in mt-8 grid grid-cols-2 gap-3">
      <Link
        to="/recap"
        style={{ "--i": 0 } as CSSProperties}
        className="press relative col-span-2 flex items-center overflow-hidden rounded-[26px] bg-card py-3 pl-5 shadow-[var(--shadow-card)]"
      >
        <GrainGradient palette="glow" drift={false} className="opacity-60" />
        <span className="relative min-w-0 flex-1">
          <span className="block text-[18px] font-semibold tracking-[-0.02em]">Recap</span>
          <span className="mt-0.5 block text-[13px] text-foreground/60">Your month in food</span>
        </span>
        <PhotoStack photos={photos} size={74} className="mx-0 shrink-0" />
      </Link>
      {TILES.map(({ to, label, hint, feature }, index) => {
        const Icon = FEATURES[feature];
        return (
          <Link
            key={to}
            to={to}
            style={{ "--i": index + 1 } as CSSProperties}
            className="surface-card press flex min-h-[124px] flex-col justify-between p-4.5"
          >
            <span className="min-w-0">
              <span className="block truncate text-[15.5px] font-semibold tracking-[-0.01em]">
                {label}
              </span>
              <span className="mt-0.5 block truncate text-[12.5px] text-muted-foreground">
                {hint}
              </span>
            </span>
            <Icon aria-hidden className="size-[21px]" strokeWidth={1.5} />
          </Link>
        );
      })}
    </nav>
  );
}
