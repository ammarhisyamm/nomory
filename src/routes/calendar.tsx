import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState, type CSSProperties, type TouchEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { FoodSticker } from "@/components/food-sticker";
import { playSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { requestAddMealOn } from "@/lib/add-meal";
import {
  MEAL_TYPES,
  formatDateLabel,
  formatTimeLabel,
  mealThumb,
  toDateKey,
  useMeals,
} from "@/lib/meals";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar — Your meals by day | Nomory" },
      {
        name: "description",
        content: "See your meal photos laid out across the month and revisit any day.",
      },
      { property: "og:title", content: "Calendar — Your meals by day" },
      {
        property: "og:description",
        content: "See your meal photos laid out across the month and revisit any day.",
      },
    ],
  }),
  component: CalendarPage,
});

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function CalendarPage() {
  const { meals, mealsByDate } = useMeals();
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(toDateKey(today));

  const cells = useMemo(() => {
    const firstDay = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const lead = firstDay.getDay();
    const list: (string | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= daysInMonth; d++) {
      list.push(toDateKey(new Date(cursor.getFullYear(), cursor.getMonth(), d)));
    }
    return list;
  }, [cursor]);

  const byDate = useMemo(() => {
    const map = new Map<string, typeof meals>();
    for (const meal of meals) map.set(meal.mealDate, [...(map.get(meal.mealDate) ?? []), meal]);
    return map;
  }, [meals]);

  const dayMeals = mealsByDate(selected);
  const [direction, setDirection] = useState<"prev" | "next" | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const todayKey = toDateKey(today);
  const isCurrentMonth =
    cursor.getFullYear() === today.getFullYear() && cursor.getMonth() === today.getMonth();
  const isFuture = selected > todayKey;
  const shift = (delta: number) => {
    playSound("swoosh");
    setDirection(delta < 0 ? "prev" : "next");
    const next = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
    setCursor(next);
    // Land on today, or else the latest day with a photo, so the list below isn't empty.
    const month = toDateKey(next).slice(0, 7);
    const lastLogged = [...byDate.keys()]
      .filter((key) => key.startsWith(month))
      .sort()
      .at(-1);
    setSelected(month === todayKey.slice(0, 7) ? todayKey : (lastLogged ?? toDateKey(next)));
  };
  const onTouchStart = (event: TouchEvent) => {
    const point = event.touches[0];
    touch.current = point ? { x: point.clientX, y: point.clientY } : null;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const start = touch.current;
    const point = event.changedTouches[0];
    touch.current = null;
    if (!start || !point) return;
    const dx = point.clientX - start.x;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(point.clientY - start.y) * 1.6)
      shift(dx < 0 ? 1 : -1);
  };
  const goToday = () => {
    setDirection(cursor > today ? "prev" : "next");
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(toDateKey(today));
  };

  return (
    <AppShell>
      <Page>
        <PageHeader title="Calendar" subtitle="Your meals, day by day." />

        <div className="min-w-0 max-w-full">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2
              key={toDateKey(cursor)}
              className="swap-in font-display text-[18px] font-semibold capitalize"
            >
              {cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </h2>
            <div className="flex items-center gap-2">
              {!isCurrentMonth ? (
                <button
                  type="button"
                  onClick={goToday}
                  className="press pop-in h-11 rounded-full bg-card px-4 text-[13.5px] font-medium shadow-[var(--shadow-pill)]"
                >
                  Today
                </button>
              ) : null}
              <button
                type="button"
                data-sound="none"
                aria-label="Previous month"
                onClick={() => shift(-1)}
                className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
              >
                <ChevronLeft className="size-[18px]" strokeWidth={2} />
              </button>
              <button
                type="button"
                data-sound="none"
                aria-label="Next month"
                onClick={() => shift(1)}
                className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
              >
                <ChevronRight className="size-[18px]" strokeWidth={2} />
              </button>
            </div>
          </div>

          <div className="mb-3 grid grid-cols-7 text-center text-[11.5px] font-medium text-subtle">
            {WEEKDAYS.map((d, i) => (
              <span key={`${d}-${i}`}>{d}</span>
            ))}
          </div>

          <div
            key={toDateKey(cursor)}
            data-direction={direction}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            className="calendar-month grid min-w-0 touch-pan-y grid-cols-7 gap-x-1.5 gap-y-2.5"
          >
            {cells.map((key, i) => {
              if (!key) return <span key={`empty-${i}`} />;
              const items = byDate.get(key) ?? [];
              const isSelected = key === selected;
              const first = items[0];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelected(key)}
                  data-sound="tick"
                  aria-pressed={isSelected}
                  aria-label={`${formatDateLabel(key)}, ${items.length} ${items.length === 1 ? "meal" : "meals"}`}
                  className={cn(
                    "press relative grid aspect-square min-w-0 place-items-center rounded-full text-[13.5px] font-medium",
                    first
                      ? "text-white"
                      : "bg-card text-muted-foreground shadow-[inset_0_0_0_1px_var(--color-border)]",
                    !first && key === todayKey && "text-accent",
                    isSelected &&
                      "ring-[1.5px] ring-foreground ring-offset-2 ring-offset-background",
                  )}
                >
                  {first ? (
                    <span className="absolute inset-0 overflow-hidden rounded-full after:absolute after:inset-0 after:bg-black/10">
                      <FoodSticker
                        src={mealThumb(first)}
                        fallbackSrc={first.processedImage || first.originalImage}
                        alt=""
                        className="size-full !border-0 object-cover !shadow-none"
                        rounded="rounded-full"
                      />
                    </span>
                  ) : null}
                  <span
                    className={cn(
                      "relative",
                      first && "[text-shadow:0_0_6px_rgb(0_0_0/0.55),0_1px_2px_rgb(0_0_0/0.4)]",
                    )}
                  >
                    {Number(key.slice(-2))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <section key={selected} className="mt-12" aria-live="polite">
          <h2 className="swap-in mb-5 text-[19px] font-semibold">{formatDateLabel(selected)}</h2>
          {dayMeals.length === 0 ? (
            <EmptyState
              kind="calendar"
              compact
              title="Nothing saved on this day"
              description={
                isFuture
                  ? "This day hasn’t happened yet. Pick a day with a photo to look back."
                  : "Add a meal for this date, or pick another day with a photo."
              }
              {...(isFuture ? {} : { cta: "Add a meal", onCta: () => requestAddMealOn(selected) })}
            />
          ) : (
            <div className="space-y-3">
              {dayMeals.map((meal, index) => (
                <Link
                  key={meal.id}
                  to="/meal/$id"
                  params={{ id: meal.id }}
                  style={{ "--i": index + 1 } as CSSProperties}
                  className="surface-card press swap-in flex items-center gap-4 p-4"
                >
                  <FoodSticker
                    mealId={meal.id}
                    src={mealThumb(meal)}
                    shape={meal.stickerShape}
                    alt={meal.mealName || "Saved meal"}
                    className="size-16"
                    rounded="rounded-[18px]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-subtle">
                      {MEAL_TYPES.find((t) => t.value === meal.mealType)?.label}
                    </p>
                    <p className="truncate text-[16px] font-bold">
                      {meal.mealName || "Saved meal"}
                    </p>
                  </div>
                  <span className="text-[13px] font-medium text-subtle">
                    {formatTimeLabel(meal.mealTime)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </Page>
    </AppShell>
  );
}
