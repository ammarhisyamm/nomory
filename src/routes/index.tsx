import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  ChevronRight,
  Flame,
  History,
  Images,
  Link2,
  Plus,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { NomoryLogo, NomoryMark } from "@/components/nomory-logo";
import { EmptyState } from "@/components/empty-state";
import { MealCard } from "@/components/meal-card";
import { PageLoadingState } from "@/components/loading-state";
import { getAuthStatus } from "@/lib/auth";
import { FoodSticker } from "@/components/food-sticker";
import { formatDateLabel, mealThumb, mealThumbFallback, toDateKey, useMeals } from "@/lib/meals";
import { getOnThisDay, type OnThisDayMemory } from "@/lib/on-this-day";
import { buildRecap } from "@/lib/recap";
import { useWishlist } from "@/lib/wishlist";
import { requestAddMeal } from "@/lib/add-meal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nomory — Your meals, remembered" },
      {
        name: "description",
        content:
          "Nomory helps you remember what you eat, one photo at a time. Good food, brighter days.",
      },
      { property: "og:title", content: "Nomory — Your meals, remembered" },
      {
        property: "og:description",
        content: "Capture meals. Remember what you ate. Look back on your food memories.",
      },
    ],
  }),
  component: TodayPage,
});

function TodayPage() {
  const navigate = useNavigate();
  const { meals, ready, mealsByDate, streak } = useMeals();
  const { data: auth } = useQuery({ queryKey: ["auth"], queryFn: getAuthStatus });
  const user = auth?.user ?? null;
  const todayKey = toDateKey(new Date());
  const todayMeals = mealsByDate(todayKey);
  const onThisDay = useMemo(() => (ready ? getOnThisDay(meals) : null), [meals, ready]);
  // In the first week of a month, invite the user to last month's recap.
  const recapTeaser = useMemo(() => {
    const now = new Date();
    if (!ready || now.getDate() > 7) return null;
    const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const recap = buildRecap(meals, {
      kind: "month",
      year: last.getFullYear(),
      month: last.getMonth(),
    });
    return recap.totalMeals >= 3 ? recap : null;
  }, [meals, ready]);
  const [greeting, setGreeting] = useState("Good morning");
  useEffect(() => {
    if (typeof window === "undefined" || auth === undefined || !auth.user) return;
    // Migrate the old Morsel flag forward.
    if (localStorage.getItem("morsel.onboarded") && !localStorage.getItem("nomory.onboarded")) {
      localStorage.setItem("nomory.onboarded", "1");
    }
    if (!localStorage.getItem("nomory.onboarded")) {
      navigate({ to: "/onboarding" });
    }
  }, [auth, navigate]);

  useEffect(() => {
    const updateGreeting = () => setGreeting(getTimeGreeting(new Date()));
    updateGreeting();
    const interval = window.setInterval(updateGreeting, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const displayName = formatDisplayName(user?.name || "there");

  // Keep the public entry point stable while auth is resolving. This prevents
  // the signed-in shell (and its onboarding redirect) from mounting for a
  // moment on a logged-out direct visit to "/".
  if (!auth || !user) return <PublicNomoryHome />;

  return (
    <AppShell>
      <Page>
        <p className="section-label mb-2">Nomory</p>
        <PageHeader title={`${greeting}, ${displayName}.`} />

        <p className="mt-1 max-w-3xl text-[19px] leading-[1.45] text-muted-foreground">
          You&apos;ve captured{" "}
          <InlineStat
            icon={Images}
            value={`${todayMeals.length} ${todayMeals.length === 1 ? "memory" : "memories"}`}
          />{" "}
          today, saved{" "}
          <InlineStat
            icon={Bookmark}
            value={`${meals.length} ${meals.length === 1 ? "meal" : "meals"}`}
          />
          , and built a <InlineStat icon={Flame} value={`${streak} day streak`} />.
        </p>
        <WeekStreak meals={meals} streak={streak} />
        {recapTeaser ? (
          <RecapTeaser label={recapTeaser.label} count={recapTeaser.totalMeals} />
        ) : null}
        {onThisDay ? <OnThisDayCard memory={onThisDay} /> : null}
        <WishlistTeaser />
        <section className="mt-9">
          <h2 className="mb-4 text-[22px] font-bold">Today</h2>
          <div className="space-y-4">
            {!ready ? <PageLoadingState label="Loading today's meals…" rows={2} /> : null}
            {todayMeals.map((meal) => (
              <MealCard key={meal.id} meal={meal} />
            ))}

            {ready && todayMeals.length > 0 ? (
              <button
                type="button"
                onClick={requestAddMeal}
                className="press flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-dashed border-accent/35 bg-accent-soft/55 px-5 text-[15px] font-bold text-accent"
              >
                <Plus className="size-5" strokeWidth={2.2} />
                Add another meal
              </button>
            ) : null}

            {ready && todayMeals.length === 0 ? (
              <EmptyState
                kind="today"
                title="Ready for your first bite?"
                description="Capture your next meal. We’ll remember the date and time for you."
                cta="Add your first meal"
                onCta={requestAddMeal}
              />
            ) : null}
          </div>
        </section>
      </Page>
    </AppShell>
  );
}

function getTimeGreeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function PublicNomoryHome() {
  return (
    <div className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-[430px] flex-col justify-between">
        <div>
          <NomoryLogo className="text-[32px]" />
          <div className="mt-16">
            <NomoryMark className="size-24 text-[76px]" />
            <h1 className="mt-7 font-display text-[38px] leading-[1.04] font-extrabold tracking-tight">
              Your meals, remembered.
            </h1>
            <p className="mt-4 max-w-sm text-[18px] leading-7 text-muted-foreground">
              Nomory is a private food memory diary for saving meal photos, notes, places, and the
              little moments around what you eat.
            </p>
          </div>
        </div>
        <Link
          to="/login"
          className="primary-button press mt-12 flex h-14 items-center justify-center rounded-full px-6 text-base font-bold text-accent-foreground"
        >
          Sign in to Nomory
        </Link>
      </div>
    </div>
  );
}

function formatDisplayName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] || "there";
  return `${parts[0]} ${parts[parts.length - 1]?.charAt(0).toUpperCase()}.`;
}

function InlineStat({ icon: Icon, value }: { icon: LucideIcon; value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-bold text-foreground">
      <Icon className="inline size-5 text-accent" strokeWidth={2.1} />
      {value}
    </span>
  );
}

function WeekStreak({ meals, streak }: { meals: { mealDate: string }[]; streak: number }) {
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const loggedDays = new Set(meals.map((meal) => meal.mealDate));
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return {
      key: toDateKey(date),
      label: date.toLocaleDateString(undefined, { weekday: "short" }),
      active: loggedDays.has(toDateKey(date)),
      today: toDateKey(date) === toDateKey(today),
    };
  });

  return (
    <section
      className="mt-7 rounded-[28px] border border-border bg-card/65 px-4 py-5 shadow-[var(--shadow-card)]"
      aria-label="Daily streak"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold tracking-[0.14em] text-accent uppercase">
            Daily streak
          </p>
          <p className="mt-1 text-[18px] font-bold">
            {streak > 0 ? `${streak} ${streak === 1 ? "day" : "days"} in a row` : "Start today"}
          </p>
        </div>
        <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent">
          <Flame className="size-6" fill="currentColor" strokeWidth={1.8} />
        </span>
      </div>
      <div className="mt-5 grid grid-cols-7 gap-1.5">
        {days.map((day) => (
          <div key={day.key} className="min-w-0 text-center">
            <p
              className={`mb-2 text-[11px] font-bold ${day.today ? "text-accent" : "text-subtle"}`}
            >
              {day.label}
            </p>
            <span
              className={`mx-auto grid size-9 place-items-center rounded-full ${day.active ? "bg-accent text-accent-foreground shadow-[var(--shadow-pill)]" : "border border-border bg-background text-subtle"}`}
              aria-label={`${day.label}: ${day.active ? "meal logged" : "no meal logged"}`}
            >
              {day.active ? <Flame className="size-4 fill-current" strokeWidth={2} /> : null}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function OnThisDayCard({ memory }: { memory: OnThisDayMemory }) {
  const previews = memory.meals.slice(0, 3);
  const names = memory.meals
    .map((meal) => meal.mealName)
    .filter(Boolean)
    .slice(0, 2)
    .join(" & ");
  return (
    <Link
      to="/memories/$date"
      params={{ date: memory.date }}
      className="surface-card press enter-card mt-4 flex items-center gap-4 p-4"
      aria-label={`On this day, ${memory.label}: open ${formatDateLabel(memory.date)}`}
    >
      <div className="flex shrink-0 -space-x-6">
        {previews.map((meal, index) => (
          <FoodSticker
            key={meal.id}
            src={mealThumb(meal)}
            fallbackSrc={mealThumbFallback(meal)}
            alt=""
            className="size-16 border-2 border-card"
            rounded={index === 0 ? "rounded-[20px]" : "rounded-[18px]"}
          />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[12px] font-bold tracking-[0.14em] text-accent uppercase">
          <History className="size-3.5" strokeWidth={2.2} />
          On this day
        </p>
        <p className="mt-1 text-[16px] font-bold">{memory.label}</p>
        <p className="mt-0.5 truncate text-[13.5px] text-muted-foreground">
          {names || `${memory.meals.length} ${memory.meals.length === 1 ? "meal" : "meals"} saved`}
          {" · "}
          {formatDateLabel(memory.date, { month: "short", day: "numeric", year: "numeric" })}
        </p>
      </div>
      <ChevronRight className="size-[18px] shrink-0 text-subtle" strokeWidth={2} />
    </Link>
  );
}

function RecapTeaser({ label, count }: { label: string; count: number }) {
  return (
    <Link
      to="/recap"
      className="press enter-card relative mt-4 flex items-center gap-4 overflow-hidden rounded-[26px] bg-foreground p-4 text-background shadow-[var(--shadow-card)]"
    >
      <span
        aria-hidden
        className="absolute -right-6 -top-8 size-28 rounded-full bg-accent/70 blur-2xl"
      />
      <span className="float-soft relative grid size-12 shrink-0 place-items-center rounded-[16px] bg-accent text-accent-foreground">
        <Sparkles className="size-6" strokeWidth={2} />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-[12px] font-bold tracking-[0.14em] text-sunny uppercase">
          Recap ready
        </span>
        <span className="block truncate text-[16px] font-bold">Your {label} in food</span>
        <span className="block text-[13px] opacity-75">{count} memories wrapped up for you</span>
      </span>
      <ChevronRight className="relative size-5 shrink-0 opacity-70" />
    </Link>
  );
}

function WishlistTeaser() {
  const { items, ready } = useWishlist();
  if (!ready) return null;
  const waiting = items.filter((item) => item.status === "want");
  return (
    <Link
      to="/wishlist"
      className="press mt-4 flex items-center gap-3 rounded-[22px] border border-dashed border-accent/35 bg-accent-soft/45 px-4 py-3.5"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-accent shadow-[var(--shadow-pill)]">
        <Link2 className="size-[18px]" strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold">Want to try</p>
        <p className="truncate text-[13px] text-muted-foreground">
          {waiting.length > 0
            ? `${waiting.length} ${waiting.length === 1 ? "spot" : "spots"} saved from your feed`
            : "Save food you find on TikTok, Instagram & more"}
        </p>
      </div>
      <ChevronRight className="size-[18px] shrink-0 text-subtle" strokeWidth={2} />
    </Link>
  );
}
