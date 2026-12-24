import { cn } from "@/lib/utils";
import { FEATURES, type FeatureName } from "@/lib/features";

export type { FeatureName };

/** Line icon for a feature inside a soft neutral circle (menu tiles, teasers, empty states). */
export function FeatureIcon({
  name,
  className,
  iconClassName,
  tinted = true,
}: {
  name: FeatureName;
  className?: string;
  iconClassName?: string;
  tinted?: boolean;
}) {
  const { icon: Icon, tint } = FEATURES[name];
  return (
    <span
      aria-hidden
      className={cn(
        "feature-icon grid size-11 shrink-0 place-items-center rounded-full bg-muted",
        className,
      )}
    >
      <Icon
        className={cn("size-[45%]", tinted ? tint : "text-current", iconClassName)}
        strokeWidth={1.8}
      />
    </span>
  );
}
