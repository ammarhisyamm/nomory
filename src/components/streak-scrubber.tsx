import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { RollingNumber } from "@/components/rolling-number";
import { useScrub } from "@/hooks/use-scrub";
import { formatDateLabel, mealThumb, toDateKey, type Meal } from "@/lib/meals";

const DAYS = 30;
const REST_MS = 1600;

/** The last thirty days as marks. Drag along them to look back at any day. */
export function StreakScrubber({ meals, streak }: { meals: Meal[]; streak: number }) {
  const [active, setActive] = useState<number | null>(null);
  const rest = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(rest.current), []);

  const today = toDateKey(new Date());
  const days = useMemo(() => {
    const byDate = new Map<string, Meal[]>();
    for (const meal of meals)
      byDate.set(meal.mealDate, [...(byDate.get(meal.mealDate) ?? []), meal]);
    const [year, month, day] = today.split("-").map(Number) as [number, number, number];
    return Array.from({ length: DAYS }, (_, index) => {
      const key = toDateKey(new Date(year, month - 1, day - (DAYS - 1 - index)));
      return { key, meals: byDate.get(key) ?? [] };
    });
  }, [meals, today]);

  const letGo = () => {
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(() => setActive(null), REST_MS);
  };
  const scrub = useScrub({
    count: DAYS,
    value: active,
    onChange: (index) => {
      window.clearTimeout(rest.current);
      setActive(index);
    },
    onEnd: letGo,
  });

  const day = active === null ? null : days[active];
  const mealCount = (count: number) =>
    count === 0 ? "No meals" : `${count} ${count === 1 ? "meal" : "meals"}`;
  const dayLabel = (key: string) =>
    formatDateLabel(key, { weekday: "short", day: "numeric", month: "short" });
  const logged = days.filter((item) => item.meals.length > 0).length;

  return (
    <section className="surface-card px-6 pt-6 pb-5" aria-label="Daily streak">
      <div className="flex h-[62px] items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[14px] text-muted-foreground">
            {day ? dayLabel(day.key) : "Daily streak"}
          </p>
          <p className="mt-1.5 text-[28px] leading-[1.15] font-medium tracking-[-0.03em]">
            {day ? (
              mealCount(day.meals.length)
            ) : streak > 0 ? (
              <>
                <RollingNumber value={String(streak)} /> {streak === 1 ? "day" : "days"}
              </>
            ) : (
              "Start today"
            )}
          </p>
        </div>
        {day ? (
          <span key={day.key} className="scrub-photos" aria-hidden>
            {day.meals.slice(0, 3).map((meal) => (
              <img key={meal.id} src={mealThumb(meal)} alt="" draggable={false} />
            ))}
          </span>
        ) : (
          <Link
            to="/calendar"
            aria-label="Open calendar"
            className="press -mt-1 -mr-2 grid size-11 place-items-center rounded-full text-muted-foreground"
          >
            <ChevronRight className="size-5" strokeWidth={1.8} />
          </Link>
        )}
      </div>

      <div
        {...scrub}
        aria-label="Look back over the last 30 days"
        aria-valuetext={
          day ? `${dayLabel(day.key)}, ${mealCount(day.meals.length)}` : "Today, drag to look back"
        }
        onBlur={letGo}
        className="streak-ticks mt-5"
        data-active={active !== null}
      >
        {days.map((item, index) => {
          const distance = active === null ? 99 : Math.abs(index - active);
          return (
            <span
              key={item.key}
              data-on={item.meals.length > 0}
              data-current={distance === 0}
              style={
                {
                  "--i": index,
                  "--lift": Math.exp(-(distance * distance) / 5).toFixed(3),
                } as CSSProperties
              }
            />
          );
        })}
      </div>
      <div className="mt-3 flex justify-between text-[12.5px] text-subtle">
        <span>30 days ago</span>
        <span>{logged} days logged</span>
        <span>Today</span>
      </div>
    </section>
  );
}
