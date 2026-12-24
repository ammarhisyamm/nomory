import { cn } from "@/lib/utils";

/**
 * Recap backgrounds: grainy gradient images generated with Codex, with a
 * matching base colour shown while the image loads. `ink` says whether text
 * on top should be light or dark.
 */
export type GrainPalette = { base: string; ink: "light" | "dark" };

export const GRAIN_PALETTES = {
  ember: {
    base: "#24120d",
    ink: "light",
  },
  midnight: {
    base: "#15151d",
    ink: "light",
  },
  glow: {
    base: "#f4f2ef",
    ink: "dark",
  },
  sea: {
    base: "#0f2a33",
    ink: "light",
  },
  bloom: {
    base: "#f7f1f3",
    ink: "dark",
  },
  moss: {
    base: "#22342a",
    ink: "light",
  },
  cobalt: {
    base: "#04050a",
    ink: "light",
  },
} satisfies Record<string, GrainPalette>;

export type GrainName = keyof typeof GRAIN_PALETTES;

/** Codex-generated grain gradient backgrounds, one per palette. */
const grainImage = (palette: GrainName) => `/recap-bg/bg-${palette}.jpg`;

export function GrainGradient({
  palette,
  className,
  drift = true,
}: {
  palette: GrainName;
  className?: string;
  drift?: boolean;
}) {
  const { base } = GRAIN_PALETTES[palette];
  return (
    <div
      aria-hidden
      className={cn("grain-gradient", drift && "grain-drift", className)}
      style={{ backgroundColor: base }}
    >
      <img src={grainImage(palette)} alt="" decoding="async" className="grain-image" />
    </div>
  );
}
