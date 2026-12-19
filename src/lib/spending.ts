import type { Meal, MealType } from "./meals";

const budgetKey = (userId?: string | null) => `nomory.monthly-budget.${userId ?? "guest"}`;

export const BUDGET_PRESETS = [500_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000];

export function getMonthlyBudget(userId?: string | null) {
  if (typeof window === "undefined") return 0;
  try {
    const saved = Number(window.localStorage.getItem(budgetKey(userId)));
    return Number.isFinite(saved) && saved > 0 ? Math.round(saved) : 0;
  } catch {
    return 0;
  }
}

export function saveMonthlyBudget(amount: number, userId?: string | null) {
  try {
    if (amount > 0) window.localStorage.setItem(budgetKey(userId), String(Math.round(amount)));
    else window.localStorage.removeItem(budgetKey(userId));
    return true;
  } catch {
    return false;
  }
}

export function formatRupiah(value: number, compact = false) {
  if (compact && value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `Rp${millions.toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`;
  }
  if (compact && value >= 1_000) {
    return `Rp${Math.round(value / 1_000).toLocaleString("id-ID")}rb`;
  }
  return `Rp${new Intl.NumberFormat("id-ID").format(Math.round(value))}`;
}

/** "2026-12" style key. */
export function monthKey(year: number, monthIndex: number) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

export function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export type MonthSpending = {
  total: number;
  paidMeals: number;
  meals: Meal[];
  daily: number[];
  byType: { type: MealType; total: number }[];
  topPlaces: { place: string; total: number; visits: number }[];
  priciest: Meal[];
};

export function getMonthSpending(meals: Meal[], year: number, monthIndex: number): MonthSpending {
  const prefix = `${monthKey(year, monthIndex)}-`;
  const inMonth = meals.filter((meal) => meal.mealDate.startsWith(prefix));
  const daily = Array.from({ length: daysInMonth(year, monthIndex) }, () => 0);
  const byType = new Map<MealType, number>();
  const places = new Map<string, { place: string; total: number; visits: number }>();
  let total = 0;
  let paidMeals = 0;
  for (const meal of inMonth) {
    const price = meal.price || 0;
    const day = Number(meal.mealDate.slice(8, 10));
    if (day >= 1 && day <= daily.length) daily[day - 1] = (daily[day - 1] ?? 0) + price;
    total += price;
    if (price > 0) paidMeals += 1;
    byType.set(meal.mealType, (byType.get(meal.mealType) ?? 0) + price);
    const place = meal.location.trim();
    if (place) {
      const key = place.toLowerCase();
      const entry = places.get(key) ?? { place, total: 0, visits: 0 };
      entry.total += price;
      entry.visits += 1;
      places.set(key, entry);
    }
  }
  return {
    total,
    paidMeals,
    meals: inMonth,
    daily,
    byType: [...byType.entries()]
      .map(([type, value]) => ({ type, total: value }))
      .filter((entry) => entry.total > 0)
      .sort((a, b) => b.total - a.total),
    topPlaces: [...places.values()]
      .filter((entry) => entry.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5),
    priciest: [...inMonth]
      .filter((meal) => meal.price > 0)
      .sort((a, b) => b.price - a.price)
      .slice(0, 3),
  };
}

export type BudgetStatus = {
  budget: number;
  spent: number;
  remaining: number;
  ratio: number;
  /** Suggested spend per remaining day (current month only). */
  perDayLeft: number | null;
  daysLeft: number;
  tone: "calm" | "watch" | "over";
};

export function getBudgetStatus(
  budget: number,
  spent: number,
  year: number,
  monthIndex: number,
  now = new Date(),
): BudgetStatus | null {
  if (budget <= 0) return null;
  const isCurrent = now.getFullYear() === year && now.getMonth() === monthIndex;
  const daysLeft = isCurrent ? daysInMonth(year, monthIndex) - now.getDate() + 1 : 0;
  const remaining = budget - spent;
  const ratio = spent / budget;
  return {
    budget,
    spent,
    remaining,
    ratio,
    daysLeft,
    perDayLeft: isCurrent && remaining > 0 ? Math.floor(remaining / Math.max(daysLeft, 1)) : null,
    tone: ratio > 1 ? "over" : ratio >= 0.8 ? "watch" : "calm",
  };
}
