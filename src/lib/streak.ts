const GOALS = [3, 7, 14, 30, 50, 100, 200, 365];

/** The next streak worth reaching, and how far along it is. */
export function nextStreakGoal(streak: number) {
  const goal = GOALS.find((days) => days > streak) ?? (Math.floor(streak / 365) + 1) * 365;
  return { goal, left: goal - streak, progress: streak / goal };
}

/** True on the day a goal is reached. */
export function isStreakGoal(streak: number) {
  return GOALS.includes(streak) || (streak > 0 && streak % 365 === 0);
}
