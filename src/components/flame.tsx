import { useId } from "react";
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
  const id = useId();
  const paint = (name: string) => `url(#${id}${name})`;
  const stops = lit ? LIT : OUT;
  return (
    <svg
      viewBox="0 0 120 150"
      aria-hidden
      data-moving={lit && !still}
      className={cn("flame", className)}
    >
      <defs>
        {Object.entries(stops).map(([name, [from, to]]) => (
          <linearGradient key={name} id={`${id}${name}`} x1="0.35" y1="0" x2="0.6" y2="1">
            <stop offset="0.25" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        ))}
      </defs>
      <path
        className="flame-tip"
        fill={paint("tip")}
        d="M58 3c0 15 7 23 15 32 9 10 13 20 8 33l-9 24H50c-9-13-13-26-7-39 6-14 15-27 15-50Z"
      />
      <path
        className="flame-right"
        fill={paint("right")}
        d="M109 50c4 24 5 47-3 65-8 18-24 30-42 32l-12-20c2-24 6-40 18-49 12-10 30-9 39-28Z"
      />
      <path
        className="flame-left"
        fill={paint("left")}
        d="M14 32c9 13 25 12 34 25 8 12 5 18 17 26 13 9 13 22 7 36-5 12-8 20-14 28-22 0-41-13-48-34-7-22-3-52 4-81Z"
      />
      <path
        fill={paint("fold")}
        d="M48 57c8 12 5 18 17 26 13 9 13 22 7 36l-7 16c0-14 6-26 1-37-4-9-13-11-16-21-2-8 0-13-2-20Z"
      />
      <g className="flame-core">
        <path
          fill={paint("glow")}
          d="M60 80c4 15 24 25 24 44 0 14-9 23-20 23-2-4-6-4-8 0-11 0-20-9-20-23 0-19 20-29 24-44Z"
        />
        <path
          fill={paint("warm")}
          d="M60 99c3 9 16 18 16 31 0 10-6 17-12 17-2-4-6-4-8 0-6 0-12-7-12-17 0-13 13-22 16-31Z"
        />
        <path
          fill={paint("core")}
          d="M60 113c2 6 10 12 10 21 0 8-3 13-6 13-2-4-6-4-8 0-3 0-6-5-6-13 0-9 8-15 10-21Z"
        />
      </g>
    </svg>
  );
}

const LIT = {
  tip: ["#ff7a35", "#dd4517"],
  right: ["#ff7430", "#dc4416"],
  left: ["#ff7b33", "#f05a1f"],
  fold: ["#e9571f", "#d94415"],
  glow: ["#fb8a3c", "#f7bd55"],
  warm: ["#fbd08a", "#fbd58f"],
  core: ["#fdeec6", "#fdeec6"],
};

const OUT: typeof LIT = {
  tip: ["#8b8e94", "#6f7278"],
  right: ["#85888e", "#6a6d73"],
  left: ["#94979d", "#7d8086"],
  fold: ["#74777d", "#65686e"],
  glow: ["#a0a3a8", "#b0b3b8"],
  warm: ["#bfc1c5", "#c6c8cc"],
  core: ["#dcdde0", "#dcdde0"],
};
