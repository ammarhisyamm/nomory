import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";
import { Flame } from "@/components/flame";
import { RollingNumber } from "@/components/rolling-number";
import { WeekPhotos, lastWeek } from "@/components/week-photos";
import { useScrub } from "@/hooks/use-scrub";
import { requestAddMeal } from "@/lib/add-meal";
import { formatDateLabel, type Meal } from "@/lib/meals";
import { nextStreakGoal } from "@/lib/streak";

const REST_MS = 1800;

/** The streak, this week's meals as photos, and the next goal. Drag the photos to look back. */
export function StreakCard({ meals, streak }: { meals: Meal[]; streak: number }) {
  const [active, setActive] = useState<number | null>(null);
  const rest = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(rest.current), []);

  const days = useMemo(() => lastWeek(meals), [meals]);
  const loggedToday = Boolean(days[6]?.meals.length);
  const { goal, left, progress } = nextStreakGoal(streak);

  const letGo = () => {
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(() => setActive(null), REST_MS);
  };
  const scrub = useScrub({
    count: days.length,
    value: active,
    onChange: (index) => {
      window.clearTimeout(rest.current);
      setActive(index);
    },
    onEnd: letGo,
  });

  const day = active === null ? null : days[active];
  const dayTitle = day
    ? day.meals.length === 0
      ? "No meals"
      : day.meals.length === 1
        ? day.meals[0]!.mealName || "1 meal"
        : `${day.meals.length} meals`
    : "";
  const dayLabel = day
    ? formatDateLabel(day.key, { weekday: "long", day: "numeric", month: "short" })
    : "";

  return (
    <section className="surface-card p-6" aria-label="Daily streak">
      <div className="flex items-center gap-4">
        <Flame lit={streak > 0} className="w-11 shrink-0" />
        <div key={day?.key ?? "streak"} className="swap-in min-w-0 flex-1">
          <p className="truncate text-[25px] leading-[1.2] font-medium tracking-[-0.03em]">
            {day ? (
              dayTitle
            ) : streak > 0 ? (
              <>
                <RollingNumber value={String(streak)} /> {streak === 1 ? "day" : "days"}
              </>
            ) : (
              "Start a streak"
            )}
          </p>
          <p className="mt-0.5 truncate text-[14px] text-muted-foreground">
            {day
              ? dayLabel
              : streak === 0
                ? "Save a meal today to light it."
                : loggedToday
                  ? "Today’s meal is in."
                  : "Not logged today yet."}
          </p>
        </div>
        <Link
          to="/calendar"
          aria-label="Open calendar"
          className="press -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground"
        >
          <ChevronRight className="size-5" strokeWidth={1.8} />
        </Link>
      </div>

      <div
        {...scrub}
        aria-label="Look back over the last 7 days"
        aria-valuetext={day ? `${dayLabel}, ${dayTitle}` : "Today, drag to look back"}
        onBlur={letGo}
        className="week-scrub mt-6"
      >
        <WeekPhotos days={days} active={active} />
      </div>

      {streak > 0 && !loggedToday ? (
        <button
          type="button"
          onClick={() => requestAddMeal()}
          className="press mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-muted text-[14.5px] font-semibold"
        >
          <Plus className="size-[18px]" strokeWidth={1.9} />
          Add today’s meal
        </button>
      ) : (
        <div className="mt-6">
          <div className="streak-goal">
            <span style={{ width: `${Math.max(progress * 100, 4)}%` }} />
          </div>
          <div className="mt-3 flex justify-between gap-3 text-[13px] text-muted-foreground">
            <span>
              {left} {left === 1 ? "day" : "days"} to go
            </span>
            <span>{goal}-day goal</span>
          </div>
        </div>
      )}
    </section>
  );
}
