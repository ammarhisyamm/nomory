import type { CSSProperties } from "react";
import { mealThumb, toDateKey, type Meal } from "@/lib/meals";

export type WeekDay = { key: string; letter: string; date: number; meals: Meal[] };

/** The last seven days, ending today. */
export function lastWeek(meals: Meal[], now = new Date()): WeekDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index));
    const key = toDateKey(day);
    return {
      key,
      letter: day.toLocaleDateString("en", { weekday: "narrow" }),
      date: day.getDate(),
      meals: meals.filter((meal) => meal.mealDate === key),
    };
  });
}

/** One round photo per day, ringed on the days with a meal. */
export function WeekPhotos({ days, active }: { days: WeekDay[]; active?: number | null }) {
  return (
    <div className="week-photos">
      {days.map((day, index) => {
        const meal = day.meals[0];
        return (
          <span
            key={day.key}
            data-on={Boolean(meal)}
            data-today={index === days.length - 1}
            data-active={index === active}
            style={{ "--i": index } as CSSProperties}
          >
            <small>{day.letter}</small>
            <span className="week-photo">
              {meal ? <img src={mealThumb(meal)} alt="" draggable={false} /> : day.date}
            </span>
          </span>
        );
      })}
    </div>
  );
}
