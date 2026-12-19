import type { Meal, MealType } from "./meals";

export type RecapPeriod =
  { kind: "month"; year: number; month: number } | { kind: "year"; year: number };

export type Recap = {
  period: RecapPeriod;
  label: string;
  meals: Meal[];
  totalMeals: number;
  daysLogged: number;
  longestStreak: number;
  topType: { type: MealType; count: number } | null;
  topHour: { label: string; count: number } | null;
  topPlace: { place: string; count: number } | null;
  topDish: { name: string; count: number } | null;
  topRated: Meal | null;
  favorites: number;
  totalSpent: number;
  avgSpent: number;
  priciest: Meal | null;
  busiestDay: { date: string; count: number } | null;
  collage: Meal[];
};

export function periodLabel(period: RecapPeriod) {
  if (period.kind === "year") return String(period.year);
  return new Date(period.year, period.month, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

function inPeriod(meal: Meal, period: RecapPeriod) {
  if (period.kind === "year") return meal.mealDate.startsWith(`${period.year}-`);
  return meal.mealDate.startsWith(`${period.year}-${String(period.month + 1).padStart(2, "0")}-`);
}

function topEntry<K>(counts: Map<K, number>) {
  let best: { key: K; count: number } | null = null;
  for (const [key, count] of counts) {
    if (!best || count > best.count) best = { key, count };
  }
  return best;
}

function longestRun(dates: string[]) {
  const sorted = [...new Set(dates)].sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const key of sorted) {
    const [y, m, d] = key.split("-").map(Number);
    const date = new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
    if (prev && Math.round((date.getTime() - prev.getTime()) / 86_400_000) === 1) run += 1;
    else run = 1;
    best = Math.max(best, run);
    prev = date;
  }
  return best;
}

function hourBucket(time: string) {
  const hour = Number(time.slice(0, 2));
  if (hour >= 5 && hour < 11) return "Morning";
  if (hour >= 11 && hour < 15) return "Midday";
  if (hour >= 15 && hour < 18) return "Afternoon";
  if (hour >= 18 && hour < 22) return "Evening";
  return "Late night";
}

export function buildRecap(allMeals: Meal[], period: RecapPeriod): Recap {
  const meals = allMeals.filter((meal) => inPeriod(meal, period));
  const types = new Map<MealType, number>();
  const hours = new Map<string, number>();
  const places = new Map<string, { place: string; count: number }>();
  const dishes = new Map<string, { name: string; count: number }>();
  const days = new Map<string, number>();
  let totalSpent = 0;
  let paid = 0;

  for (const meal of meals) {
    types.set(meal.mealType, (types.get(meal.mealType) ?? 0) + 1);
    hours.set(hourBucket(meal.mealTime), (hours.get(hourBucket(meal.mealTime)) ?? 0) + 1);
    days.set(meal.mealDate, (days.get(meal.mealDate) ?? 0) + 1);
    const place = meal.location.trim();
    if (place) {
      const entry = places.get(place.toLowerCase()) ?? { place, count: 0 };
      entry.count += 1;
      places.set(place.toLowerCase(), entry);
    }
    const names = new Set(
      [meal.mealName, ...(meal.menuItems ?? []).map((item) => item.name)]
        .map((name) => name.trim())
        .filter(Boolean),
    );
    for (const name of names) {
      const entry = dishes.get(name.toLowerCase()) ?? { name, count: 0 };
      entry.count += 1;
      dishes.set(name.toLowerCase(), entry);
    }
    if (meal.price > 0) {
      totalSpent += meal.price;
      paid += 1;
    }
  }

  const type = topEntry(types);
  const hour = topEntry(hours);
  const busiest = topEntry(days);
  const topPlace = [...places.values()].sort((a, b) => b.count - a.count)[0] ?? null;
  const topDish = [...dishes.values()].sort((a, b) => b.count - a.count)[0] ?? null;
  const rated = meals.filter((meal) => meal.rating > 0);
  const topRated =
    [...rated].sort(
      (a, b) =>
        b.rating - a.rating ||
        Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)) ||
        b.mealDate.localeCompare(a.mealDate),
    )[0] ?? null;
  const priciest = [...meals].filter((meal) => meal.price > 0).sort((a, b) => b.price - a.price)[0];

  // Prefer favourites and higher ratings for the photo collage.
  const collage = [...meals]
    .sort(
      (a, b) =>
        Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)) ||
        (b.rating || 0) - (a.rating || 0) ||
        b.mealDate.localeCompare(a.mealDate),
    )
    .slice(0, 9);

  return {
    period,
    label: periodLabel(period),
    meals,
    totalMeals: meals.length,
    daysLogged: days.size,
    longestStreak: longestRun(meals.map((meal) => meal.mealDate)),
    topType: type ? { type: type.key, count: type.count } : null,
    topHour: hour ? { label: hour.key, count: hour.count } : null,
    topPlace,
    topDish: topDish && topDish.count > 1 ? topDish : null,
    topRated,
    favorites: meals.filter((meal) => meal.favorite).length,
    totalSpent,
    avgSpent: paid ? Math.round(totalSpent / paid) : 0,
    priciest: priciest ?? null,
    busiestDay: busiest && busiest.count > 1 ? { date: busiest.key, count: busiest.count } : null,
    collage,
  };
}

/** The most recent month with meals, preferring last month early in a new month. */
export function defaultRecapPeriod(meals: Meal[], now = new Date()): RecapPeriod {
  const current = { kind: "month" as const, year: now.getFullYear(), month: now.getMonth() };
  const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const previous = { kind: "month" as const, year: last.getFullYear(), month: last.getMonth() };
  if (now.getDate() <= 7 && buildRecap(meals, previous).totalMeals > 0) return previous;
  return current;
}
