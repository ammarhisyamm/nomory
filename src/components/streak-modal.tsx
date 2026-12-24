import { useEffect, useState } from "react";
import { Share2 } from "lucide-react";
import { toast } from "@/lib/feedback";
import { Sheet } from "./sheet";

export function StreakModal() {
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    const onStreak = (event: Event) => {
      const next = Number((event as CustomEvent<{ days: number }>).detail.days);
      if (Number.isFinite(next) && next > 0) setDays(next);
    };
    window.addEventListener("nomory:streak", onStreak);
    return () => window.removeEventListener("nomory:streak", onStreak);
  }, []);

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

  // The last seven days, ending today.
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    return {
      label: date.toLocaleDateString(undefined, { weekday: "short" }),
      on: index >= 7 - Math.min(count, 7),
    };
  });

  return (
    <Sheet open={days !== null} onClose={close} labelledBy="streak-title" layer="z-[110]">
      <div className="pt-6 pb-7 text-center">
        <p className="text-[84px] leading-none font-medium tracking-[-0.05em] tabular-nums">
          {count}
        </p>
        <h2 id="streak-title" className="mt-3 text-[22px] font-semibold">
          {unit} in a row
        </h2>
        <p className="mx-auto mt-2 max-w-xs text-[15px] leading-6 text-muted-foreground">
          Come back tomorrow to keep it going.
        </p>
      </div>
      <div className="surface-card grid grid-cols-7 p-4" aria-hidden>
        {week.map((day, index) => (
          <span key={index} className="grid justify-items-center gap-3">
            <span className={`h-8 w-[3px] rounded-full ${day.on ? "bg-accent" : "bg-border"}`} />
            <span className="text-[11.5px] text-subtle">{day.label}</span>
          </span>
        ))}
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
