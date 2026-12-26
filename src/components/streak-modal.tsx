import { useEffect, useState, type CSSProperties } from "react";
import { Share2 } from "lucide-react";
import { toast } from "@/lib/feedback";
import { playSound, type SoundName } from "@/lib/sound";
import { formatDateLabel, useMeals } from "@/lib/meals";
import { bestStreak, isStreakGoal, nextStreakGoal, streakStart } from "@/lib/streak";
import { Flame } from "./flame";
import { RollingNumber } from "./rolling-number";
import { Sheet } from "./sheet";
import { WeekFlames } from "./week-flames";

export function StreakModal() {
  const { meals } = useMeals();
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    const onStreak = (event: Event) => {
      const next = Number((event as CustomEvent<{ days: number }>).detail.days);
      if (Number.isFinite(next) && next > 0) setDays(next);
    };
    window.addEventListener("nomory:streak", onStreak);
    return () => window.removeEventListener("nomory:streak", onStreak);
  }, []);

  // One note per lit day, climbing towards today.
  useEffect(() => {
    if (days === null) return;
    const lit = Math.min(days, 5);
    const timers = Array.from({ length: lit }, (_, index) =>
      window.setTimeout(
        () => playSound(`note-${5 - lit + index + 1}` as SoundName),
        360 + index * 90,
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [days]);

  const close = () => setDays(null);
  const count = days ?? 0;
  const unit = count === 1 ? "day" : "days";

  const share = async () => {
    const text = `${count} ${unit} in a row on Nomory. Your meals, remembered.`;
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast.success("Paste it anywhere you like.", { title: "Streak copied" });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Couldn’t share your streak. Try again.", { title: "Not shared" });
    }
  };

  const { goal, previous, left, progress } = nextStreakGoal(count);
  const stats = [
    {
      label: "Started",
      value: formatDateLabel(streakStart(meals, count), { day: "numeric", month: "short" }),
    },
    { label: "Best streak", value: String(Math.max(bestStreak(meals), count)) },
    { label: "Days logged", value: String(new Set(meals.map((meal) => meal.mealDate)).size) },
  ];

  return (
    <Sheet open={days !== null} onClose={close} labelledBy="streak-title" layer="z-[110]">
      <div className="streak-panel streak-hero">
        <div className="streak-flame">
          <Flame className="w-[128px]" />
          {Array.from({ length: 9 }, (_, index) => (
            <i key={index} style={{ "--i": index } as CSSProperties} />
          ))}
        </div>
        <h2 id="streak-title" className="streak-count">
          <RollingNumber value={String(count)} />
          <span>Day streak</span>
        </h2>
        <dl className="streak-stats">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="surface-card mt-3 px-4 py-5">
        <WeekFlames meals={meals} />
      </div>

      <div className="surface-card mt-3 flex items-center gap-4 px-5 py-4">
        <GoalBadge days={previous || 1} lit />
        <div className="min-w-0 flex-1 text-center">
          <p className="text-[14.5px] font-semibold">
            {isStreakGoal(count) ? "Goal reached" : `${left} more ${left === 1 ? "day" : "days"}`}
          </p>
          <div className="streak-goal my-2.5">
            <span style={{ width: `${Math.max(progress * 100, 5)}%` }} />
          </div>
          <p className="text-[13px] text-muted-foreground">
            {isStreakGoal(count) ? `${left} more to reach ${goal}` : `to reach ${goal} days`}
          </p>
        </div>
        <GoalBadge days={goal} />
      </div>

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          aria-label="Share your streak"
          onClick={share}
          className="press grid size-14 shrink-0 place-items-center rounded-[18px] bg-card shadow-[var(--shadow-pill)]"
        >
          <Share2 className="size-5" strokeWidth={1.7} />
        </button>
        <button
          type="button"
          data-autofocus
          onClick={close}
          className="ink-button press h-14 flex-1 rounded-[18px] text-[16px] font-semibold"
        >
          Keep going
        </button>
      </div>
    </Sheet>
  );
}

function GoalBadge({ days, lit = false }: { days: number; lit?: boolean }) {
  return (
    <span className="goal-badge" data-lit={lit}>
      <Flame lit={lit} still className="w-[30px]" />
      <b>{days}</b>
    </span>
  );
}
