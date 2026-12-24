import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Soft, grainy mesh gradients (think film grain over blurred colour fields)
 * instead of flat two-stop linear gradients. Blobs morph smoothly when the
 * palette changes, and drift very slowly while on screen.
 */
type Blob = { color: string; x: number; y: number; size: number };
export type GrainPalette = { base: string; ink: "light" | "dark"; blobs: [Blob, Blob, Blob] };

export const GRAIN_PALETTES = {
  ember: {
    base: "#24120d",
    ink: "light",
    blobs: [
      { color: "#e8622c", x: 48, y: 38, size: 95 },
      { color: "#f3a764", x: 70, y: 18, size: 60 },
      { color: "#4a1a12", x: 0, y: 78, size: 90 },
    ],
  },
  midnight: {
    base: "#15151d",
    ink: "light",
    blobs: [
      { color: "#c6a8de", x: -10, y: -6, size: 80 },
      { color: "#5c5cf0", x: 30, y: 26, size: 80 },
      { color: "#101018", x: 40, y: 66, size: 110 },
    ],
  },
  glow: {
    base: "#f4f2ef",
    ink: "dark",
    blobs: [
      { color: "#ec5a2e", x: 30, y: 4, size: 70 },
      { color: "#f4ad5c", x: 18, y: 30, size: 70 },
      { color: "#f6f3ef", x: 30, y: 70, size: 100 },
    ],
  },
  sea: {
    base: "#0f2a33",
    ink: "light",
    blobs: [
      { color: "#2c6e78", x: -20, y: -10, size: 90 },
      { color: "#d6edf2", x: 0, y: 66, size: 110 },
      { color: "#0b1d26", x: 20, y: 20, size: 70 },
    ],
  },
  bloom: {
    base: "#f7f1f3",
    ink: "dark",
    blobs: [
      { color: "#a89ad8", x: -30, y: -20, size: 100 },
      { color: "#ec9ed3", x: 40, y: 0, size: 80 },
      { color: "#f8f3ef", x: 0, y: 62, size: 110 },
    ],
  },
  moss: {
    base: "#22342a",
    ink: "light",
    blobs: [
      { color: "#a4ae8c", x: 20, y: -18, size: 90 },
      { color: "#38513f", x: 0, y: 40, size: 100 },
      { color: "#1a2a22", x: 30, y: 70, size: 90 },
    ],
  },
  cobalt: {
    base: "#04050a",
    ink: "light",
    blobs: [
      { color: "#000000", x: -20, y: -20, size: 110 },
      { color: "#2453e8", x: 30, y: 40, size: 90 },
      { color: "#e3e9f5", x: 0, y: 78, size: 120 },
    ],
  },
} satisfies Record<string, GrainPalette>;

export type GrainName = keyof typeof GRAIN_PALETTES;

export function GrainGradient({
  palette,
  className,
  drift = true,
}: {
  palette: GrainName;
  className?: string;
  drift?: boolean;
}) {
  const { base, blobs } = GRAIN_PALETTES[palette];
  return (
    <div
      aria-hidden
      className={cn("grain-gradient", drift && "grain-drift", className)}
      style={{ backgroundColor: base }}
    >
      {blobs.map((blob, index) => (
        <span
          key={index}
          className="grain-blob"
          style={
            {
              "--x": blob.x,
              "--y": blob.y,
              "--s": blob.size,
              "--blob-color": blob.color,
            } as CSSProperties
          }
        />
      ))}
      <span className="grain-noise" />
    </div>
  );
}
