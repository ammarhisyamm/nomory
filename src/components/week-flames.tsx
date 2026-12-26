import type { CSSProperties } from "react";
import { Flame } from "@/components/flame";
import { toDateKey, type Meal } from "@/lib/meals";

/** Monday to Sunday: a flame for each day with a meal, a dashed ring for the rest. */
export function WeekFlames({ meals }: { meals: Meal[] }) {
  const now = new Date();
  const today = toDateKey(now);
  const logged = new Set(meals.map((meal) => meal.mealDate));
  const monday = now.getDate() - ((now.getDay() + 6) % 7);
  return (
    <ol className="week-flames">
      {Array.from({ length: 7 }, (_, index) => {
        const day = new Date(now.getFullYear(), now.getMonth(), monday + index);
        const key = toDateKey(day);
        const lit = logged.has(key);
        const name = day.toLocaleDateString("en", { weekday: "long" });
        return (
          <li
            key={key}
            data-today={key === today}
            data-later={key > today}
            style={{ "--i": index } as CSSProperties}
            aria-label={`${name}, ${lit ? "logged" : key > today ? "still to come" : "no meal"}`}
          >
            <small aria-hidden>{name.slice(0, 3)}</small>
            {lit ? <Flame still className="week-flame" /> : <span className="week-gap" />}
          </li>
        );
      })}
    </ol>
  );
}
