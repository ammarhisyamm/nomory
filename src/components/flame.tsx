import { cn } from "@/lib/utils";

/** The streak flame. It sways while the streak is alive and turns grey when there is none. */
export function Flame({ lit = true, className }: { lit?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 100 120" aria-hidden data-lit={lit} className={cn("flame", className)}>
      <path
        className="flame-outer"
        d="M53 4c3 17-6 26-15 36-2-5-5-9-9-11C27 45 10 55 10 78c0 23 18 38 40 38s40-15 40-39C90 45 63 32 53 4Z"
      />
      <path
        className="flame-inner"
        d="M52 56c1 11-7 15-12 22-1-3-3-5-5-6-2 6-7 11-7 20 0 13 10 21 22 21s22-8 22-21c0-17-15-22-20-36Z"
      />
    </svg>
  );
}
