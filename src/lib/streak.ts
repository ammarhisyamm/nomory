import { toDateKey } from "./meals";

const GOALS = [3, 7, 14, 30, 50, 100, 200, 365];

/** The last goal reached, the next one, and how far along the way between them. */
export function nextStreakGoal(streak: number) {
  const goal = GOALS.find((days) => days > streak) ?? (Math.floor(streak / 365) + 1) * 365;
  const last = Math.max(0, ...GOALS.filter((days) => days <= streak));
  const previous = Math.max(last, goal > 365 ? goal - 365 : 0);
  return {
    goal,
    previous,
    left: goal - streak,
    progress: (streak - previous) / (goal - previous),
  };
}

/** True on the day a goal is reached. */
export function isStreakGoal(streak: number) {
  return GOALS.includes(streak) || (streak > 0 && streak % 365 === 0);
}

const dayNumber = (key: string) => Math.round(Date.parse(`${key}T00:00:00Z`) / 86_400_000);

/** The longest run of days with a meal, ever. */
export function bestStreak(meals: { mealDate: string }[]) {
  const days = [...new Set(meals.map((meal) => dayNumber(meal.mealDate)))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  days.forEach((day, index) => {
    run = index > 0 && day - days[index - 1]! === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/** The first day of a streak that is alive today. */
export function streakStart(meals: { mealDate: string }[], streak: number, now = new Date()) {
  const loggedToday = meals.some((meal) => meal.mealDate === toDateKey(now));
  const back = streak - (loggedToday ? 1 : 0);
  return toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back));
}
