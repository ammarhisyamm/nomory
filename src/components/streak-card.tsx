import { ChevronRight } from "lucide-react";
import { Flame } from "@/components/flame";
import { RollingNumber } from "@/components/rolling-number";
import { WeekFlames } from "@/components/week-flames";
import { toDateKey, type Meal } from "@/lib/meals";
import { nextStreakGoal } from "@/lib/streak";

/** The streak at a glance. Tap it for the full story. */
export function StreakCard({ meals, streak }: { meals: Meal[]; streak: number }) {
  const today = toDateKey(new Date());
  const loggedToday = meals.some((meal) => meal.mealDate === today);
  const { goal, left } = nextStreakGoal(streak);
  const lit = streak > 0;

  const summary = (
    <>
      <Flame lit={lit} className="w-[62px] shrink-0" />
      <span className="min-w-0 flex-1">
        {lit ? (
          <>
            <span className="block text-[40px] leading-none font-bold tracking-[-0.045em]">
              <RollingNumber value={String(streak)} />
            </span>
            <span className="mt-2 block text-[15px] font-semibold">Day streak</span>
          </>
        ) : (
          <span className="block text-[23px] leading-tight font-semibold">Start a streak</span>
        )}
        <span className="mt-0.5 block text-[13.5px] text-muted-foreground">
          {!lit
            ? "One meal a day keeps it lit."
            : loggedToday
              ? `${left} more ${left === 1 ? "day" : "days"} to reach ${goal}`
              : "Log today to keep it."}
        </span>
      </span>
    </>
  );

  return (
    <section className="surface-card p-7" aria-label="Daily streak">
      {lit ? (
        <button
          type="button"
          aria-label={`${streak} day streak, see details`}
          onClick={() =>
            window.dispatchEvent(new CustomEvent("nomory:streak", { detail: { days: streak } }))
          }
          className="press flex w-full items-center gap-5 text-left"
        >
          {summary}
          <ChevronRight className="size-5 shrink-0 text-subtle" strokeWidth={1.8} />
        </button>
      ) : (
        <div className="flex items-center gap-5">{summary}</div>
      )}

      <div className="mt-7 border-t border-border pt-6">
        <WeekFlames meals={meals} />
      </div>
    </section>
  );
}
