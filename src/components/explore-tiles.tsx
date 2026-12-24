import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import { FeatureIcon, type FeatureName } from "@/components/feature-icon";

const TILES: {
  to: "/recap" | "/spending" | "/map" | "/wishlist" | "/albums";
  label: string;
  hint: string;
  feature: FeatureName;
}[] = [
  { to: "/recap", label: "Recap", hint: "Your month in food", feature: "recap" },
  { to: "/spending", label: "Spending", hint: "Budget & totals", feature: "spending" },
  { to: "/map", label: "Food map", hint: "Places you’ve eaten", feature: "food-map" },
  { to: "/wishlist", label: "Want to try", hint: "Saved from socials", feature: "want-to-try" },
  {
    to: "/albums",
    label: "Shared albums",
    hint: "Food memories with friends",
    feature: "shared-albums",
  },
];

/** Shortcuts to the diary's tools, shown on the Memories screen. */
export function ExploreTiles() {
  return (
    <nav aria-label="Explore your diary" className="stagger-in mt-4 grid grid-cols-2 gap-2.5">
      {TILES.map(({ to, label, hint, feature }, index) => {
        const wide = index === TILES.length - 1 && TILES.length % 2 === 1;
        return (
          <Link
            key={to}
            to={to}
            style={{ "--i": index } as CSSProperties}
            className={`explore-tile surface-card press group relative flex p-4 ${wide ? "col-span-2 flex-row items-center gap-3" : "min-h-[112px] flex-col justify-between"}`}
          >
            <FeatureIcon
              name={feature}
              className="size-10 transition-transform duration-300 group-active:scale-90"
            />
            <span className={`min-w-0 ${wide ? "flex-1" : "mt-4"}`}>
              <span className="block truncate text-[15px] font-semibold tracking-[-0.01em]">
                {label}
              </span>
              <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-[1.3] text-muted-foreground">
                {hint}
              </span>
            </span>
            <ArrowUpRight
              aria-hidden
              className={`size-4 text-subtle transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${wide ? "" : "absolute right-4 top-4"}`}
              strokeWidth={1.8}
            />
          </Link>
        );
      })}
    </nav>
  );
}
