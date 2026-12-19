import { Link } from "@tanstack/react-router";
import { Bookmark, Map as MapIcon, Sparkles, Users, Wallet } from "lucide-react";
import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";

const TILES: {
  to: "/recap" | "/spending" | "/map" | "/wishlist" | "/albums";
  label: string;
  hint: string;
  icon: LucideIcon;
  tone: string;
}[] = [
  {
    to: "/recap",
    label: "Recap",
    hint: "Your month in food",
    icon: Sparkles,
    tone: "bg-accent-soft text-accent",
  },
  {
    to: "/spending",
    label: "Spending",
    hint: "Budget & totals",
    icon: Wallet,
    tone: "bg-leaf-soft text-leaf",
  },
  {
    to: "/map",
    label: "Food map",
    hint: "Places you’ve eaten",
    icon: MapIcon,
    tone: "bg-sky-soft text-sky",
  },
  {
    to: "/wishlist",
    label: "Want to try",
    hint: "Saved from socials",
    icon: Bookmark,
    tone: "bg-blush-soft text-[oklch(0.6_0.17_10)]",
  },
  {
    to: "/albums",
    label: "Shared albums",
    hint: "Food memories with friends",
    icon: Users,
    tone: "bg-sunny-soft text-[oklch(0.6_0.13_70)]",
  },
];

/** Shortcuts to the diary's tools, shown on the Memories screen. */
export function ExploreTiles() {
  return (
    <nav aria-label="Explore your diary" className="stagger-in mt-4 grid grid-cols-2 gap-2.5">
      {TILES.map(({ to, label, hint, icon: Icon, tone }, index) => (
        <Link
          key={to}
          to={to}
          style={{ "--i": index } as CSSProperties}
          className={`surface-card press group flex items-center gap-3 p-3.5 ${index === TILES.length - 1 && TILES.length % 2 ? "col-span-2" : ""}`}
        >
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-[14px] transition-transform duration-300 group-hover:-rotate-6 group-active:scale-90 ${tone}`}
          >
            <Icon className="size-5" strokeWidth={2} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[14.5px] font-bold">{label}</span>
            <span className="block truncate text-[12px] text-muted-foreground">{hint}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
