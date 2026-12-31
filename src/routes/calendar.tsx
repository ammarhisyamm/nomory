import { createFileRoute, Link } from "@tanstack/react-router";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { FoodSticker } from "@/components/food-sticker";
import { playSound } from "@/lib/sound";
import {
  FLICK,
  SMOOTH,
  VelocityTracker,
  animateSpring,
  project,
  type SpringHandle,
} from "@/lib/spring";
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
/** Movement before a touch on the month counts as a swipe and not a tap on a day. */
const SWIPE_SLOP = 10;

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
  const gridRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number; grab: number; moved: boolean } | null>(null);
  const offset = useRef(0);
  const spring = useRef<SpringHandle | null>(null);
  const tracker = useRef(new VelocityTracker());
  const swallowClick = useRef(false);
  // Set when a swipe changes the month, so the new one arrives with the throw.
  const enter = useRef<{ from: number; velocity: number } | null>(null);
  const todayKey = toDateKey(today);
  const isCurrentMonth =
    cursor.getFullYear() === today.getFullYear() && cursor.getMonth() === today.getMonth();
  const isFuture = selected > todayKey;
  const shift = (delta: number, swiped = false) => {
    playSound("swoosh");
    setDirection(swiped ? null : delta < 0 ? "prev" : "next");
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

  const place = (x: number) => {
    offset.current = x;
    const grid = gridRef.current;
    if (!grid) return;
    const width = grid.offsetWidth || 360;
    grid.style.transform = x ? `translateX(${x}px)` : "";
    grid.style.opacity = x ? `${Math.max(0, 1 - Math.abs(x) / width)}` : "";
  };

  const monthKey = toDateKey(cursor);
  useLayoutEffect(() => {
    const from = enter.current;
    enter.current = null;
    if (!from) return;
    place(from.from);
    spring.current = animateSpring({
      ...SMOOTH,
      from: from.from,
      to: 0,
      velocity: from.velocity,
      onUpdate: place,
      onComplete: () => (spring.current = null),
    });
  }, [monthKey]);
  useEffect(() => () => void spring.current?.stop(), []);

  // The month follows the finger, and a flick decides from where it's heading.
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    swallowClick.current = false;
    if (event.button !== 0) return;
    const live = spring.current?.stop();
    spring.current = null;
    if (live) place(live.value);
    swipe.current = {
      x: event.clientX,
      y: event.clientY,
      grab: event.clientX - offset.current,
      moved: false,
    };
    tracker.current.reset();
    tracker.current.add(offset.current);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    if (!start) return;
    if (!start.moved) {
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.abs(dx) < SWIPE_SLOP && Math.abs(dy) < SWIPE_SLOP) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        swipe.current = null;
        if (offset.current) settle(0);
        return;
      }
      start.moved = true;
      start.grab = event.clientX - offset.current;
      swallowClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    place(event.clientX - start.grab);
    tracker.current.add(offset.current);
  };
  const settle = (velocity: number) => {
    spring.current = animateSpring({
      ...FLICK,
      from: offset.current,
      to: 0,
      velocity,
      onUpdate: place,
      onComplete: () => (spring.current = null),
    });
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start?.moved) {
      if (offset.current) settle(0);
      return;
    }
    const velocity = tracker.current.velocity();
    const width = event.currentTarget.offsetWidth || 360;
    const resting = offset.current + project(velocity);
    if (event.type === "pointerup" && Math.abs(resting) > width * 0.3) {
      // The next month comes in from the side the finger is pushing away from.
      const delta = resting < 0 ? 1 : -1;
      enter.current = {
        from: offset.current + delta * width * 0.6,
        velocity,
      };
      shift(delta, true);
      return;
    }
    settle(velocity);
  };
  const onClickCapture = (event: MouseEvent) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.preventDefault();
    event.stopPropagation();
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
            ref={gridRef}
            data-direction={direction}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClickCapture={onClickCapture}
            onDragStart={(event) => event.preventDefault()}
            className="calendar-month select-none grid min-w-0 touch-pan-y grid-cols-7 gap-x-2 gap-y-2"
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
