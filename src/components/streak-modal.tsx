import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Share2 } from "lucide-react";
import { toast } from "@/lib/feedback";
import { playSound, type SoundName } from "@/lib/sound";
import { useMeals } from "@/lib/meals";
import { isStreakGoal, nextStreakGoal } from "@/lib/streak";
import { Flame } from "./flame";
import { RollingNumber } from "./rolling-number";
import { Sheet } from "./sheet";
import { WeekPhotos, lastWeek } from "./week-photos";

export function StreakModal() {
  const { meals } = useMeals();
  const [days, setDays] = useState<number | null>(null);
  const week = useMemo(() => lastWeek(meals), [meals]);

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

  const { goal, left } = nextStreakGoal(count);

  return (
    <Sheet open={days !== null} onClose={close} labelledBy="streak-title" layer="z-[110]">
      <div className="pt-5 pb-8 text-center">
        <div className="streak-flame">
          <Flame className="w-[132px]" />
          <span className="streak-flame-number" data-long={count > 99}>
            <RollingNumber value={String(count)} />
          </span>
          {Array.from({ length: 7 }, (_, index) => (
            <i key={index} style={{ "--i": index } as CSSProperties} />
          ))}
        </div>
        <h2 id="streak-title" className="mt-6 text-[25px] font-semibold">
          {isStreakGoal(count) ? `${count} days, goal reached` : `${count} ${unit} in a row`}
        </h2>
        <p className="mx-auto mt-2 max-w-xs text-[15px] leading-6 text-muted-foreground">
          {left} more {left === 1 ? "day" : "days"} to your {goal}-day goal.
        </p>
      </div>
      <div className="surface-card px-4 py-5" data-stamp aria-hidden>
        <WeekPhotos days={week} />
      </div>
      <div className="mt-5 flex gap-2.5">
        <button
          type="button"
          aria-label="Share your streak"
          onClick={share}
          className="press grid size-14 shrink-0 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
        >
          <Share2 className="size-5" strokeWidth={1.7} />
        </button>
        <button
          type="button"
          data-autofocus
          onClick={close}
          className="press h-14 flex-1 rounded-full bg-foreground text-[15px] font-semibold text-background"
        >
          Keep going
        </button>
      </div>
    </Sheet>
  );
}
