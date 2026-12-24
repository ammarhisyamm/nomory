import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { FoodSticker } from "@/components/food-sticker";
import { cn } from "@/lib/utils";
import { requestAddMeal } from "@/lib/add-meal";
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
  const shift = (delta: number) => {
    const next = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
    setCursor(next);
    setSelected(toDateKey(next));
  };
  const goToday = () => {
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(toDateKey(today));
  };

  return (
    <AppShell>
      <Page>
        <PageHeader title="Calendar" subtitle="Your meals, day by day." />

        <div className="min-w-0 max-w-full">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="font-display text-[18px] font-semibold capitalize">
              {cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToday}
                className="press hidden h-11 rounded-full bg-muted px-4 text-[13px] font-semibold text-muted-foreground"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shift(-1)}
                className="press grid size-10 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
              >
                <ChevronLeft className="size-[18px]" strokeWidth={2} />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shift(1)}
                className="press grid size-10 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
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

          <div className="grid min-w-0 grid-cols-7 gap-1.5">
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
                  aria-pressed={isSelected}
                  aria-label={`${formatDateLabel(key)}, ${items.length} ${items.length === 1 ? "meal" : "meals"}`}
                  className={cn(
                    "press relative grid aspect-square min-w-0 place-items-center rounded-full text-[13.5px] font-medium transition-shadow",
                    first ? "text-white" : "bg-card text-muted-foreground",
                    !first && key === toDateKey(today) && "text-accent",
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

        <section className="mt-10">
          <h2 className="mb-4 text-[19px] font-semibold">{formatDateLabel(selected)}</h2>
          {dayMeals.length === 0 ? (
            <EmptyState
              kind="calendar"
              compact
              title="Nothing saved on this day"
              description="Add a meal for this date, or pick another day with a photo in the calendar."
              cta="Add a meal"
              onCta={requestAddMeal}
            />
          ) : (
            <div className="space-y-3">
              {dayMeals.map((meal) => (
                <Link
                  key={meal.id}
                  to="/meal/$id"
                  params={{ id: meal.id }}
                  className="surface-card press enter-card flex items-center gap-4 p-4"
                >
                  <FoodSticker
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
