import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

const LAYOUTS = [
  { x: -54, y: 10, r: -9 },
  { x: 54, y: 6, r: 8 },
  { x: 0, y: -6, r: -2 },
  { x: -28, y: -30, r: 5 },
  { x: 30, y: -26, r: -6 },
];

/**
 * Loose pile of instant-photo prints. With photos it shows real food; without,
 * blank prints hold `children` (an icon) on the top print, for empty states.
 */
export function PhotoStack({
  photos = [],
  count = 3,
  size = 104,
  className,
  children,
}: {
  photos?: string[];
  count?: number;
  size?: number;
  className?: string;
  children?: ReactNode;
}) {
  const prints = Math.min(photos.length || count, LAYOUTS.length);
  const order = Array.from({ length: prints }, (_, i) => i);
  return (
    <div
      aria-hidden
      className={cn("photo-stack relative mx-auto", className)}
      style={{ width: size * 2.2, height: size * 1.45 } as CSSProperties}
    >
      {order.map((i) => {
        const layout = LAYOUTS[i]!;
        const top = i === prints - 1;
        const src = photos[i];
        return (
          <span
            key={i}
            className="photo-print absolute left-1/2 top-1/2"
            style={
              {
                width: size,
                "--x": `${(layout.x * size) / 104}px`,
                "--y": `${(layout.y * size) / 104}px`,
                "--r": `${layout.r}deg`,
                "--i": i,
              } as CSSProperties
            }
          >
            <span className="photo-print-image">
              {src ? (
                <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />
              ) : top && children ? (
                <span className="grid size-full place-items-center text-muted-foreground">
                  {children}
                </span>
              ) : null}
            </span>
          </span>
        );
      })}
    </div>
  );
}
