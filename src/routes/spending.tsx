import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronLeft, ChevronRight, MapPin, Pencil } from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { FoodSticker } from "@/components/food-sticker";
import { RollingNumber } from "@/components/rolling-number";
import { useScrub } from "@/hooks/use-scrub";
import { playSound } from "@/lib/sound";
import { getAuthStatus } from "@/lib/auth";
import { toast } from "@/lib/feedback";
import { MEAL_TYPES, formatDateLabel, mealThumb, useMeals } from "@/lib/meals";
import {
  BUDGET_PRESETS,
  formatRupiah,
  getBudgetStatus,
  getMonthSpending,
  getMonthlyBudget,
  saveMonthlyBudget,
} from "@/lib/spending";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/spending")({
  head: () => ({
    meta: [
      { title: "Food spending | Nomory" },
      { name: "description", content: "See how much you spend on food and keep a monthly budget." },
    ],
  }),
  component: SpendingPage,
});

const TYPE_COLORS: Record<string, string> = {
  breakfast: "bg-accent",
  lunch: "bg-accent/75",
  dinner: "bg-accent/55",
  snack: "bg-accent/40",
  drink: "bg-accent/25",
};

function SpendingPage() {
  const navigate = useNavigate();
  const { meals, ready } = useMeals();
  const { data: auth } = useQuery({ queryKey: ["auth"], queryFn: getAuthStatus });
  const userId = auth?.user?.id ?? null;
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [direction, setDirection] = useState<"prev" | "next">("next");
  const [budget, setBudget] = useState(0);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");
  const [activeDay, setActiveDay] = useState<number | null>(null);

  useEffect(() => setBudget(getMonthlyBudget(userId)), [userId]);

  const spending = useMemo(
    () => getMonthSpending(meals, cursor.year, cursor.month),
    [meals, cursor.year, cursor.month],
  );
  const previous = useMemo(() => {
    const date = new Date(cursor.year, cursor.month - 1, 1);
    return getMonthSpending(meals, date.getFullYear(), date.getMonth());
  }, [meals, cursor.year, cursor.month]);
  const status = getBudgetStatus(budget, spending.total, cursor.year, cursor.month);
  const isCurrentMonth = cursor.year === now.getFullYear() && cursor.month === now.getMonth();
  const maxDaily = Math.max(1, ...spending.daily);
  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const change = previous.total > 0 ? (spending.total - previous.total) / previous.total : null;

  const scrub = useScrub({
    count: spending.daily.length,
    value: activeDay,
    onChange: setActiveDay,
  });

  const shiftMonth = (delta: number) => {
    playSound("swoosh");
    setDirection(delta < 0 ? "prev" : "next");
    setActiveDay(null);
    setCursor((prev) => {
      const date = new Date(prev.year, prev.month + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  };

  const applyBudget = (amount: number) => {
    if (!saveMonthlyBudget(amount, userId)) {
      toast.error("Couldn’t save your budget on this device.", { title: "Budget not saved" });
      return;
    }
    setBudget(amount > 0 ? amount : 0);
    setEditingBudget(false);
    toast.success(
      amount > 0 ? `Monthly budget set to ${formatRupiah(amount)}.` : "Budget removed.",
      { title: "Budget updated" },
    );
  };

  return (
    <AppShell>
      <Page>
        <PageHeader
          title="Spending"
          subtitle="What your meals cost each month."
          left={
            <button
              type="button"
              aria-label="Back"
              onClick={() => navigate({ to: "/memories" })}
              className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
            >
              <ArrowLeft className="size-[19px]" strokeWidth={1.9} />
            </button>
          }
        />

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-sound="none"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
          >
            <ChevronLeft className="size-5" />
          </button>
          <p
            key={`${cursor.year}-${cursor.month}`}
            className={cn(
              "font-display text-[20px] font-extrabold",
              direction === "next" ? "onboarding-step" : "enter-card",
            )}
          >
            {monthLabel}
          </p>
          <button
            type="button"
            data-sound="none"
            onClick={() => shiftMonth(1)}
            disabled={isCurrentMonth}
            aria-label="Next month"
            className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)] disabled:opacity-30"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>

        <section
          className="surface-card enter-card relative mt-6 overflow-hidden p-6"
          aria-label="Monthly total"
        >
          <p className="relative text-[13.5px] text-muted-foreground">Spent this month</p>
          <p className="relative mt-2 font-display text-[40px] leading-[1.1] font-medium tracking-[-0.035em]">
            <RollingNumber value={formatRupiah(spending.total)} />
          </p>
          <p className="relative mt-2 text-[13.5px] text-muted-foreground">
            {spending.paidMeals} {spending.paidMeals === 1 ? "meal" : "meals"} with a price
            {spending.paidMeals
              ? ` · avg ${formatRupiah(spending.total / spending.paidMeals)}`
              : ""}
            {change !== null ? (
              <span
                className={cn(
                  "ml-1 font-bold",
                  change > 0 ? "text-destructive" : "text-foreground",
                )}
              >
                · {change > 0 ? "▲" : "▼"} {Math.abs(Math.round(change * 100))}% vs last month
              </span>
            ) : null}
          </p>

          {status ? (
            <div className="relative mt-5">
              <div className="flex items-baseline justify-between text-[13px] font-semibold">
                <span className="text-muted-foreground">Budget {formatRupiah(status.budget)}</span>
                <span
                  className={cn(
                    status.tone === "over"
                      ? "text-destructive"
                      : status.tone === "watch"
                        ? "text-accent"
                        : "text-foreground",
                  )}
                >
                  {status.remaining >= 0
                    ? `${formatRupiah(status.remaining)} left`
                    : `${formatRupiah(-status.remaining)} over`}
                </span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-muted">
                <div
                  key={`${cursor.year}-${cursor.month}-${status.budget}`}
                  className={cn(
                    "fill-grow h-full rounded-full",
                    status.tone === "over"
                      ? "bg-destructive"
                      : status.tone === "watch"
                        ? "bg-accent"
                        : "bg-foreground",
                  )}
                  style={{ width: `${Math.min(100, status.ratio * 100)}%` }}
                />
              </div>
              {status.perDayLeft !== null ? (
                <p className="mt-2 text-[13px] text-muted-foreground">
                  You can spend about{" "}
                  <strong className="text-foreground">{formatRupiah(status.perDayLeft)}</strong> a
                  day for the {status.daysLeft} {status.daysLeft === 1 ? "day" : "days"} left.
                </p>
              ) : null}
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setBudgetInput(budget ? String(budget) : "");
              setEditingBudget((open) => !open);
            }}
            className="press relative mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-[13px] font-bold"
          >
            <Pencil className="size-3.5" />
            {budget ? "Edit monthly budget" : "Set a monthly budget"}
          </button>

          <div className="note-reveal" data-open={editingBudget}>
            <div>
              <div className="relative space-y-3 pt-4">
                <div className="flex flex-wrap gap-2">
                  {BUDGET_PRESETS.map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      className="chip"
                      aria-pressed={Number(budgetInput) === amount}
                      onClick={() => setBudgetInput(String(amount))}
                    >
                      {formatRupiah(amount, true)}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Monthly budget in rupiah</span>
                    <input
                      inputMode="numeric"
                      value={
                        budgetInput
                          ? new Intl.NumberFormat("id-ID").format(Number(budgetInput))
                          : ""
                      }
                      onChange={(e) =>
                        setBudgetInput(e.target.value.replace(/\D/g, "").slice(0, 11))
                      }
                      placeholder="e.g. 1.500.000"
                      className="input-soft block h-12 w-full px-4 text-[15px]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => applyBudget(Number(budgetInput) || 0)}
                    className="primary-button press h-12 rounded-full px-5 text-[14px] font-bold text-accent-foreground"
                  >
                    Save
                  </button>
                </div>
                {budget ? (
                  <button
                    type="button"
                    onClick={() => applyBudget(0)}
                    className="text-[13px] font-semibold text-muted-foreground underline underline-offset-2"
                  >
                    Remove budget
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {ready && spending.total === 0 ? (
          <div className="mt-4">
            <EmptyState
              kind="spending"
              compact
              title="No spending logged this month"
              description="Add a price when you save a meal and your spending shows up here."
            />
          </div>
        ) : null}

        {spending.total > 0 ? (
          <>
            <section className="surface-card enter-card mt-4 p-6" aria-label="Daily spending">
              <div className="flex items-baseline justify-between">
                <h2 className="text-[17px] font-bold">Day by day</h2>
                <p className="text-[13px] font-semibold text-muted-foreground tabular-nums">
                  {activeDay !== null
                    ? `${activeDay + 1} ${new Date(cursor.year, cursor.month, 1).toLocaleDateString(undefined, { month: "short" })} · ${formatRupiah(spending.daily[activeDay] ?? 0)}`
                    : "Drag to explore"}
                </p>
              </div>
              <div
                key={`${cursor.year}-${cursor.month}`}
                {...scrub}
                aria-label="Daily spending"
                aria-valuetext={
                  activeDay === null
                    ? "Use the arrow keys to read each day"
                    : `Day ${activeDay + 1}: ${formatRupiah(spending.daily[activeDay] ?? 0)}`
                }
                className="mt-6 flex h-36 cursor-pointer touch-pan-y items-end rounded-xl"
              >
                {spending.daily.map((amount, index) => (
                  <span key={index} className="flex h-full min-w-0 flex-1 items-end px-[1.5px]">
                    <span
                      className={cn(
                        "bar-grow block w-full rounded-t-[4px] transition-[background-color,opacity] duration-150",
                        activeDay === index
                          ? "bg-foreground"
                          : amount === 0
                            ? "bg-border"
                            : "bg-accent",
                        activeDay !== null && activeDay !== index && amount > 0 && "opacity-35",
                      )}
                      style={
                        {
                          "--i": index,
                          height: amount ? `${Math.max(6, (amount / maxDaily) * 100)}%` : "3px",
                        } as CSSProperties
                      }
                    />
                  </span>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[12px] text-subtle">
                <span>1</span>
                <span>{Math.ceil(spending.daily.length / 2)}</span>
                <span>{spending.daily.length}</span>
              </div>
            </section>

            <section className="surface-card enter-card mt-4 p-6" aria-label="By meal type">
              <h2 className="text-[17px] font-bold">By meal</h2>
              <div className="mt-4 space-y-3">
                {spending.byType.map((entry) => (
                  <div key={entry.type}>
                    <div className="flex justify-between text-[13.5px] font-semibold">
                      <span>{MEAL_TYPES.find((type) => type.value === entry.type)?.label}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {formatRupiah(entry.total)} ·{" "}
                        {Math.round((entry.total / spending.total) * 100)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn("fill-grow h-full rounded-full", TYPE_COLORS[entry.type])}
                        style={{ width: `${(entry.total / spending.total) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {spending.topPlaces.length ? (
              <section className="surface-card enter-card mt-4 p-6" aria-label="Top places">
                <h2 className="text-[17px] font-bold">Where it went</h2>
                <ol className="stagger-in mt-3 divide-y divide-border/70">
                  {spending.topPlaces.map((place, index) => (
                    <li
                      key={place.place}
                      style={{ "--i": index } as CSSProperties}
                      className="flex items-center gap-3 py-3"
                    >
                      <span className="location-icon-tile size-6">
                        <MapPin className="size-4" strokeWidth={2} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-bold">{place.place}</p>
                        <p className="text-[12.5px] text-muted-foreground">
                          {place.visits} {place.visits === 1 ? "visit" : "visits"}
                        </p>
                      </div>
                      <p className="text-[14px] font-bold tabular-nums">
                        {formatRupiah(place.total)}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            {spending.priciest.length ? (
              <section className="surface-card enter-card mt-4 p-6" aria-label="Priciest meals">
                <h2 className="text-[17px] font-bold">Biggest treats</h2>
                <div className="stagger-in mt-3 space-y-2">
                  {spending.priciest.map((meal, index) => (
                    <Link
                      key={meal.id}
                      to="/meal/$id"
                      params={{ id: meal.id }}
                      style={{ "--i": index } as CSSProperties}
                      className="press flex items-center gap-3 rounded-2xl p-1.5"
                    >
                      <FoodSticker
                        mealId={meal.id}
                        src={mealThumb(meal)}
                        shape={meal.stickerShape}
                        alt=""
                        className="size-12"
                        rounded="rounded-[14px]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-bold">
                          {meal.mealName || "Saved meal"}
                        </p>
                        <p className="text-[12.5px] text-muted-foreground">
                          {formatDateLabel(meal.mealDate, { day: "numeric", month: "short" })}
                        </p>
                      </div>
                      <p className="text-[14px] font-bold tabular-nums">
                        {formatRupiah(meal.price)}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        ) : null}
      </Page>
    </AppShell>
  );
}
