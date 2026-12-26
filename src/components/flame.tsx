import { cn } from "@/lib/utils";

/** The streak flame: folded layers around a pale core. Grey when the streak is out. */
export function Flame({
  lit = true,
  still = false,
  className,
}: {
  lit?: boolean;
  /** No movement, for the small ones in a row. */
  still?: boolean;
  className?: string;
}) {
  const colors = lit ? LIT : OUT;
  return (
    <svg
      viewBox="0 0 120 150"
      aria-hidden
      data-moving={lit && !still}
      className={cn("flame", className)}
    >
      <path
        className="flame-tip"
        fill={colors.tip}
        d="M58 3c0 15 7 23 15 32 9 10 13 20 8 33l-9 24H50c-9-13-13-26-7-39 6-14 15-27 15-50Z"
      />
      <path
        className="flame-right"
        fill={colors.right}
        d="M109 50c4 24 5 47-3 65-8 18-24 30-42 32l-12-20c2-24 6-40 18-49 12-10 30-9 39-28Z"
      />
      <path
        className="flame-left"
        fill={colors.left}
        d="M14 32c9 13 25 12 34 25 8 12 5 18 17 26 13 9 13 22 7 36-5 12-8 20-14 28-22 0-41-13-48-34-7-22-3-52 4-81Z"
      />
      <path
        fill={colors.fold}
        d="M48 57c8 12 5 18 17 26 13 9 13 22 7 36l-7 16c0-14 6-26 1-37-4-9-13-11-16-21-2-8 0-13-2-20Z"
      />
      <g className="flame-core">
        <path
          fill={colors.glow}
          d="M60 80c4 15 24 25 24 44 0 14-9 23-20 23-2-4-6-4-8 0-11 0-20-9-20-23 0-19 20-29 24-44Z"
        />
        <path
          fill={colors.warm}
          d="M60 99c3 9 16 18 16 31 0 10-6 17-12 17-2-4-6-4-8 0-6 0-12-7-12-17 0-13 13-22 16-31Z"
        />
        <path
          fill={colors.core}
          d="M60 113c2 6 10 12 10 21 0 8-3 13-6 13-2-4-6-4-8 0-3 0-6-5-6-13 0-9 8-15 10-21Z"
        />
      </g>
    </svg>
  );
}

const LIT = {
  tip: "#e34d18",
  right: "#f2611f",
  left: "#ff7a33",
  fold: "#d94415",
  glow: "#ffab45",
  warm: "#ffd58a",
  core: "#fff1cf",
};

const OUT: typeof LIT = {
  tip: "#74777d",
  right: "#7f8288",
  left: "#94979d",
  fold: "#696c72",
  glow: "#abaeb3",
  warm: "#c4c6ca",
  core: "#dcdde0",
};
