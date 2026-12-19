import type { Meal } from "./meals";

export type OnThisDayMemory = {
  /** yyyy-mm-dd of the remembered day. */
  date: string;
  /** Human label such as "1 year ago" or "Last month". */
  label: string;
  meals: Meal[];
};

function dateKey(year: number, monthIndex: number, day: number) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * Finds the most meaningful past day to resurface on the Today screen.
 * Same calendar day in earlier years wins, then the same day in earlier
 * months, then exactly one week ago. Days that don't exist in a shorter
 * month (e.g. the 31st) are skipped instead of guessed.
 */
export function getOnThisDay(meals: Meal[], now = new Date()): OnThisDayMemory | null {
  if (meals.length === 0) return null;
  const byDate = new Map<string, Meal[]>();
  for (const meal of meals) {
    byDate.set(meal.mealDate, [...(byDate.get(meal.mealDate) ?? []), meal]);
  }
  const pick = (key: string, label: string): OnThisDayMemory | null => {
    const found = byDate.get(key);
    if (!found?.length) return null;
    return {
      date: key,
      label,
      meals: [...found].sort((a, b) => a.mealTime.localeCompare(b.mealTime)),
    };
  };

  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const oldestYear = Math.min(...meals.map((meal) => Number(meal.mealDate.slice(0, 4)) || year));

  for (let back = 1; year - back >= oldestYear; back += 1) {
    if (day > daysInMonth(year - back, month)) continue;
    const memory = pick(
      dateKey(year - back, month, day),
      back === 1 ? "1 year ago" : `${back} years ago`,
    );
    if (memory) return memory;
  }

  for (let back = 1; back <= 11; back += 1) {
    const target = new Date(year, month - back, 1);
    if (day > daysInMonth(target.getFullYear(), target.getMonth())) continue;
    const memory = pick(
      dateKey(target.getFullYear(), target.getMonth(), day),
      back === 1 ? "1 month ago" : `${back} months ago`,
    );
    if (memory) return memory;
  }

  const lastWeek = new Date(year, month, day - 7);
  return pick(
    dateKey(lastWeek.getFullYear(), lastWeek.getMonth(), lastWeek.getDate()),
    "1 week ago",
  );
}
