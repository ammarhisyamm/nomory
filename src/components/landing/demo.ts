import { useEffect, useState, type CSSProperties } from "react";

export const food = (name: string) => `/website/food-${name}.webp`;
export const vars = (v: Record<string, string | number>) => v as CSSProperties;

/** December 2026: what was eaten on each day, by photo name. */
export const calendarMeals: Record<number, string> = {
  2: "pasta",
  4: "chickpea",
  5: "salmon",
  7: "croissant",
  8: "eggbowl",
  10: "salad",
  11: "pancakes",
  12: "noodles",
  14: "pasta",
  15: "granola",
  17: "salmon",
  18: "chickpea",
  19: "croissant",
  21: "salad",
  22: "pancakes",
  23: "pasta",
  24: "noodles",
  25: "salmon",
};
export const filledDays = Object.keys(calendarMeals).map(Number);

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Progress 0..1 that loops every `ms` while `running`. Reduced motion pins it to the end. */
export function useLoop(ms: number, running: boolean) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setT(1);
      return;
    }
    if (!running) return;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (now - last > 33) {
        last = now;
        setT(((now - start) % ms) / ms);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ms, running]);
  return t;
}
