import { cn } from "@/lib/utils";

/**
 * Flat recap backgrounds in the app's own colours: no gradients, no grain.
 * Each one carries a thin "plate" ring, Nomory's one decorative shape, and
 * says whether text on top should be light or dark.
 */
export type RecapSurfaceStyle = { background: string; ring: string; ink: "light" | "dark" };

export const RECAP_SURFACES = {
  orange: { background: "var(--color-accent)", ring: "rgb(255 255 255 / 0.38)", ink: "light" },
  paper: { background: "#f5f3f0", ring: "rgb(27 21 17 / 0.1)", ink: "dark" },
  white: { background: "#ffffff", ring: "rgb(27 21 17 / 0.09)", ink: "dark" },
  ink: { background: "#161412", ring: "rgb(255 255 255 / 0.1)", ink: "light" },
  peach: { background: "var(--color-accent-soft)", ring: "rgb(255 107 53 / 0.3)", ink: "dark" },
} satisfies Record<string, RecapSurfaceStyle>;

export type RecapSurfaceName = keyof typeof RECAP_SURFACES;

export function RecapSurface({
  surface,
  ring = "top",
  className,
}: {
  surface: RecapSurfaceName;
  /** Where the plate ring sits, so neighbouring slides don't repeat it. */
  ring?: "top" | "bottom" | "none";
  className?: string;
}) {
  const style = RECAP_SURFACES[surface];
  return (
    <div
      aria-hidden
      className={cn("recap-surface", className)}
      style={{ backgroundColor: style.background, color: style.ring }}
    >
      {ring !== "none" ? <span className="recap-plate" data-at={ring} /> : null}
    </div>
  );
}
