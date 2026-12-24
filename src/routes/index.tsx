import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Heart, Plus } from "lucide-react";
import { AppShell, Page } from "@/components/app-shell";
import { NomoryLogo, NomoryMark } from "@/components/nomory-logo";
import { EmptyState } from "@/components/empty-state";
import { PageLoadingState } from "@/components/loading-state";
import { getAuthStatus } from "@/lib/auth";
import { FoodSticker } from "@/components/food-sticker";
import {
  MEAL_TYPES,
  formatDateLabel,
  formatTimeLabel,
  mealImage,
  mealImageFallback,
  mealThumb,
  mealThumbFallback,
  toDateKey,
  useMeals,
  type Meal,
} from "@/lib/meals";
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
        <header className="flex items-start justify-between gap-4 pt-10 pb-12">
          <h1 className="min-w-0 text-[32px] leading-[1.12] font-medium break-words">
            <span className="block text-[oklch(0.66_0_0)]">{greeting}</span>
            {displayName}
          </h1>
          <Link
            to="/profile"
            aria-label="Open your profile"
            className="press relative mt-1 grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-card text-[15px] font-semibold shadow-[var(--shadow-pill)]"
          >
            {user.picture ? (
              <img
                src={user.picture}
                alt=""
                referrerPolicy="no-referrer"
                className="size-full object-cover"
              />
            ) : (
              <>
                <span className="relative">{displayName.charAt(0).toUpperCase()}</span>
              </>
            )}
          </Link>
        </header>
        <StreakCard meals={meals} streak={streak} />
        <div className="stat-row mt-7 px-1">
          <HomeStat label="Today" value={todayMeals.length} />
          <HomeStat label="Meals saved" value={meals.length} />
          <HomeStat label="Days logged" value={new Set(meals.map((m) => m.mealDate)).size} />
        </div>
        {recapTeaser ? (
          <RecapTeaser label={recapTeaser.label} count={recapTeaser.totalMeals} />
        ) : null}
        {onThisDay ? <OnThisDayCard memory={onThisDay} /> : null}
        <WishlistTeaser />
        <section className="mt-10">
          <h2 className="mb-4 text-[21px] font-semibold">Today</h2>
          <div className="space-y-4">
            {!ready ? <PageLoadingState label="Loading today's meals…" rows={2} /> : null}
            {todayMeals.length > 0 ? <TodayCarousel meals={todayMeals} /> : null}

            {ready && todayMeals.length > 0 ? (
              <button
                type="button"
                onClick={requestAddMeal}
                className="press flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-card px-5 text-[15px] font-semibold shadow-[var(--shadow-pill)]"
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

function HomeStat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="truncate text-[13px] text-muted-foreground">{label}</p>
      <p className="mt-4 text-[27px] leading-none font-medium tracking-[-0.03em] tabular-nums">
        {value}
      </p>
    </div>
  );
}

const STREAK_DAYS = 30;

function StreakCard({ meals, streak }: { meals: { mealDate: string }[]; streak: number }) {
  const today = new Date();
  const loggedDays = new Set(meals.map((meal) => meal.mealDate));
  const days = Array.from({ length: STREAK_DAYS }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    date.setDate(date.getDate() - (STREAK_DAYS - 1 - index));
    return toDateKey(date);
  });
  const logged = days.filter((day) => loggedDays.has(day)).length;

  return (
    <Link
      to="/calendar"
      className="surface-card press block p-5"
      aria-label={`Daily streak: ${streak} ${streak === 1 ? "day" : "days"}. Meals logged on ${logged} of the last ${STREAK_DAYS} days. Open calendar`}
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-[15.5px] font-semibold">Daily streak</p>
        <span className="rounded-full bg-muted px-3.5 py-1.5 text-[13px] font-medium">
          {streak > 0 ? `${streak} ${streak === 1 ? "day" : "days"}` : "Start today"}
        </span>
      </div>
      <div className="streak-ticks mt-5" aria-hidden>
        {days.map((day, index) => (
          <span key={day} data-on={loggedDays.has(day)} style={{ "--i": index } as CSSProperties} />
        ))}
      </div>
    </Link>
  );
}

/** Today's meals side by side, with dots that follow the swipe and jump on tap. */
function TodayCarousel({ meals }: { meals: Meal[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const current = Math.min(index, meals.length - 1);

  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const end = track.scrollWidth - track.clientWidth;
    setIndex(end > 0 ? Math.round((track.scrollLeft / end) * (meals.length - 1)) : 0);
  };
  const goTo = (target: number) => {
    const track = trackRef.current;
    if (!track) return;
    const end = track.scrollWidth - track.clientWidth;
    track.scrollTo({ left: (end * target) / (meals.length - 1), behavior: "smooth" });
  };

  return (
    <div>
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="no-scrollbar -mx-4 -my-6 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 py-6"
      >
        {meals.map((meal) => (
          <TodayPhotoCard key={meal.id} meal={meal} wide={meals.length === 1} />
        ))}
      </div>
      {meals.length > 1 ? (
        <div className="mt-2 flex justify-center">
          {meals.map((meal, dot) => (
            <button
              key={meal.id}
              type="button"
              aria-label={`Show meal ${dot + 1} of ${meals.length}`}
              aria-current={dot === current}
              onClick={() => goTo(dot)}
              className="carousel-dot"
            >
              <span />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** One of today's meals as a large print: photo first, a quiet caption below. */
function TodayPhotoCard({ meal, wide }: { meal: Meal; wide: boolean }) {
  const type = MEAL_TYPES.find((t) => t.value === meal.mealType)?.label ?? "Meal";
  const framed = meal.stickerShape && meal.stickerShape !== "rounded";
  return (
    <Link
      to="/meal/$id"
      params={{ id: meal.id }}
      className={`surface-card press enter-card shrink-0 snap-start !rounded-[30px] p-2.5 ${wide ? "w-full" : "w-[80%]"}`}
    >
      <span className="relative grid aspect-[5/4] place-items-center overflow-hidden rounded-[22px] bg-accent-soft">
        <FoodSticker
          src={mealImage(meal)}
          fallbackSrc={mealImageFallback(meal)}
          alt={meal.mealName || "Saved meal"}
          shape={meal.stickerShape}
          rounded="rounded-none"
          className={
            framed ? "size-[74%] !w-auto aspect-square" : "size-full !border-0 !shadow-none"
          }
        />
        {meal.favorite ? (
          <span
            aria-label="Favourite"
            className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-card/85 backdrop-blur"
          >
            <Heart className="size-4" fill="currentColor" strokeWidth={2} />
          </span>
        ) : null}
      </span>
      <span className="block px-2.5 pt-3.5 pb-2">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-[17px] font-semibold tracking-[-0.02em]">
            {meal.mealName || type}
          </span>
          <span className="shrink-0 text-[13px] text-subtle">{formatTimeLabel(meal.mealTime)}</span>
        </span>
        <span className="mt-1 block truncate text-[13.5px] text-muted-foreground">
          {[type, meal.location].filter(Boolean).join(" · ")}
        </span>
        {meal.note ? (
          <span className="mt-1 block truncate text-[13.5px] text-muted-foreground">
            {meal.note}
          </span>
        ) : null}
      </span>
    </Link>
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
        <p className="text-[13.5px] text-subtle">On this day</p>
        <p className="mt-0.5 text-[16px] font-semibold">{memory.label}</p>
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
      className="press enter-card relative mt-4 flex items-center gap-4 surface-card p-5"
    >
      <span className="relative min-w-0 flex-1">
        <span className="block text-[13.5px] text-muted-foreground">Your recap is ready</span>
        <span className="mt-0.5 block truncate text-[16px] font-semibold">{label} in food</span>
        <span className="mt-0.5 block text-[13px] text-muted-foreground">{count} memories</span>
      </span>
      <OpenPill />
    </Link>
  );
}

function WishlistTeaser() {
  const { items, ready } = useWishlist();
  if (!ready) return null;
  const waiting = items.filter((item) => item.status === "want");
  return (
    <Link to="/wishlist" className="surface-card press mt-7 flex items-center gap-4 p-5">
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] text-subtle">Want to try</span>
        <span className="mt-0.5 block text-[15.5px] leading-snug font-semibold">
          {waiting.length > 0
            ? `${waiting.length} ${waiting.length === 1 ? "spot" : "spots"} saved from your feed`
            : "Save food from your feed"}
        </span>
      </span>
      <OpenPill />
    </Link>
  );
}

function OpenPill() {
  return (
    <span className="relative shrink-0 rounded-full bg-foreground px-4.5 py-2 text-[13px] font-medium text-background">
      Open
    </span>
  );
}
