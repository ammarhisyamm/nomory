import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { MenuArt, type MenuArtName } from "@/components/menu-art";

const TILES: {
  to: "/recap" | "/spending" | "/map" | "/wishlist" | "/albums";
  label: string;
  hint: string;
  art: MenuArtName;
  tone: string;
}[] = [
  {
    to: "/recap",
    label: "Recap",
    hint: "Your month in food",
    art: "recap",
    tone: "bg-accent-soft",
  },
  {
    to: "/spending",
    label: "Spending",
    hint: "Budget & totals",
    art: "spending",
    tone: "bg-leaf-soft",
  },
  {
    to: "/map",
    label: "Food map",
    hint: "Places you’ve eaten",
    art: "food-map",
    tone: "bg-sky-soft",
  },
  {
    to: "/wishlist",
    label: "Want to try",
    hint: "Saved from socials",
    art: "want-to-try",
    tone: "bg-blush-soft",
  },
  {
    to: "/albums",
    label: "Shared albums",
    hint: "Food memories with friends",
    art: "shared-albums",
    tone: "bg-sunny-soft",
  },
];

/** Shortcuts to the diary's tools, shown on the Memories screen. */
export function ExploreTiles() {
  return (
    <nav aria-label="Explore your diary" className="stagger-in mt-4 grid grid-cols-2 gap-2.5">
      {TILES.map(({ to, label, hint, art, tone }, index) => (
        <Link
          key={to}
          to={to}
          style={{ "--i": index } as CSSProperties}
          className={`surface-card press group flex items-center gap-3 p-3 ${index === TILES.length - 1 && TILES.length % 2 ? "col-span-2" : ""}`}
        >
          <span className={`grid size-[52px] shrink-0 place-items-center rounded-[18px] ${tone}`}>
            <MenuArt
              name={art}
              className="menu-art size-[60px] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105 group-active:scale-90"
            />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[14.5px] font-bold">{label}</span>
            <span className="line-clamp-2 block text-[12px] leading-[1.3] text-muted-foreground">
              {hint}
            </span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
