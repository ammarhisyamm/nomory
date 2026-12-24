import { Link } from "@tanstack/react-router";
import { CalendarDays, Camera, Images, Search, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { FEATURES } from "@/lib/features";
import { PhotoStack } from "./photo-stack";

type EmptyStateKind =
  | "today"
  | "memories"
  | "calendar"
  | "profile"
  | "search"
  | "recap"
  | "spending"
  | "map"
  | "wishlist"
  | "albums";

const KIND_ICONS: Record<EmptyStateKind, LucideIcon> = {
  today: Camera,
  memories: Images,
  calendar: CalendarDays,
  profile: UserRound,
  search: Search,
  recap: FEATURES.recap.icon,
  spending: FEATURES.spending.icon,
  map: FEATURES["food-map"].icon,
  wishlist: FEATURES["want-to-try"].icon,
  albums: FEATURES["shared-albums"].icon,
};

export function EmptyState({
  title,
  description,
  cta,
  to = "/add",
  onCta,
  kind = "today",
  secondaryCta,
  onSecondary,
  compact = false,
}: {
  title: string;
  description: string;
  cta?: string;
  to?: "/" | "/add" | "/memories" | "/search";
  onCta?: () => void;
  kind?: EmptyStateKind;
  secondaryCta?: string;
  onSecondary?: () => void;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "enter-card flex w-full min-w-0 max-w-full flex-col items-center px-5 text-center",
        compact ? "py-8" : "py-10",
      )}
    >
      <PhotoStack size={compact ? 76 : 92}>
        {(() => {
          const Icon = KIND_ICONS[kind];
          return <Icon className="size-[34%]" strokeWidth={1.6} />;
        })()}
      </PhotoStack>
      <h3 className="mt-5 max-w-full break-words text-[20px] font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-[15px] leading-6 text-muted-foreground">{description}</p>
      {cta || secondaryCta ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {cta ? (
            onCta ? (
              <button
                type="button"
                onClick={onCta}
                className="primary-button press flex h-12 items-center rounded-full px-6 text-[15px] font-bold text-accent-foreground"
              >
                {cta}
              </button>
            ) : (
              <Link
                to={to}
                className="primary-button press flex h-12 items-center rounded-full px-6 text-[15px] font-bold text-accent-foreground"
              >
                {cta}
              </Link>
            )
          ) : null}
          {secondaryCta ? (
            <button
              type="button"
              onClick={onSecondary}
              className="press h-12 rounded-full bg-muted px-5 text-[14px] font-semibold text-muted-foreground"
            >
              {secondaryCta}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
