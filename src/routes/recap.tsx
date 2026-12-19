import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  Loader2,
  MapPin,
  Pause,
  Play,
  Share2,
  Sparkles,
  Star,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { FoodSticker } from "@/components/food-sticker";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { useCountUp } from "@/hooks/use-count-up";
import { toast } from "@/lib/feedback";
import { MEAL_TYPES, formatDateLabel, mealImage, mealThumb, useMeals } from "@/lib/meals";
import { buildRecap, defaultRecapPeriod, type Recap, type RecapPeriod } from "@/lib/recap";
import { shareRecapCard } from "@/lib/share-card";
import { formatRupiah } from "@/lib/spending";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/recap")({
  head: () => ({
    meta: [
      { title: "Your food recap | Nomory" },
      { name: "description", content: "Your month and year in food, wrapped up." },
    ],
  }),
  component: RecapPage,
});

const SLIDE_MS = 5200;

function RecapPage() {
  const navigate = useNavigate();
  const { meals, ready } = useMeals();
  const [period, setPeriod] = useState<RecapPeriod | null>(null);
  const [playing, setPlaying] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    if (ready && !period) setPeriod(defaultRecapPeriod(meals));
  }, [ready, meals, period]);

  const recap = useMemo(() => (period ? buildRecap(meals, period) : null), [meals, period]);
  const now = new Date();
  const isLatest =
    !period ||
    (period.kind === "year"
      ? period.year >= now.getFullYear()
      : period.year === now.getFullYear() && period.month >= now.getMonth());

  const shift = (delta: number) => {
    if (!period) return;
    if (period.kind === "year") setPeriod({ kind: "year", year: period.year + delta });
    else {
      const date = new Date(period.year, period.month + delta, 1);
      setPeriod({ kind: "month", year: date.getFullYear(), month: date.getMonth() });
    }
  };

  const share = async () => {
    if (!recap) return;
    setSharing(true);
    try {
      const result = await shareRecapCard(recap);
      if (result === "downloaded")
        toast.success("Your recap card is saved to your downloads.", { title: "Card ready" });
    } catch {
      toast.error("Couldn’t create the recap card. Try again.", { title: "Card not created" });
    } finally {
      setSharing(false);
    }
  };

  return (
    <AppShell>
      <Page>
        <PageHeader
          title="Recap"
          subtitle="Your food story, wrapped up."
          left={
            <button
              type="button"
              aria-label="Back"
              onClick={() => navigate({ to: "/memories" })}
              className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
            >
              <ChevronLeft className="size-5" />
            </button>
          }
        />
        <SegmentedTabs
          label="Recap period"
          value={period?.kind ?? "month"}
          onChange={(kind) => {
            const base = period ?? defaultRecapPeriod(meals);
            setPeriod(
              kind === "year"
                ? { kind: "year", year: base.year }
                : {
                    kind: "month",
                    year: base.year,
                    month: base.year === now.getFullYear() ? now.getMonth() : 11,
                  },
            );
          }}
          options={[
            { value: "month", label: "Month" },
            { value: "year", label: "Year" },
          ]}
        />
        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Previous"
            className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
          >
            <ChevronLeft className="size-5" />
          </button>
          <p key={recap?.label} className="enter-card font-display text-[20px] font-extrabold">
            {recap?.label ?? "…"}
          </p>
          <button
            type="button"
            onClick={() => shift(1)}
            disabled={isLatest}
            aria-label="Next"
            className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)] disabled:opacity-30"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>

        {!recap ? (
          <div className="grid place-items-center py-16">
            <Loader2 className="size-6 animate-spin text-accent" />
          </div>
        ) : recap.totalMeals === 0 ? (
          <div className="mt-4">
            <EmptyState
              kind="memories"
              compact
              title={`Nothing saved in ${recap.label}`}
              description="Pick another period, or save a few meals and come back for your recap."
            />
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="press enter-card relative mt-5 block w-full overflow-hidden rounded-[30px] bg-foreground p-6 text-left text-background shadow-[var(--shadow-card)]"
            >
              <div
                aria-hidden
                className="absolute -right-8 -top-10 size-44 rounded-full bg-accent/70 blur-3xl"
              />
              <div
                aria-hidden
                className="absolute -bottom-12 left-6 size-40 rounded-full bg-sunny/40 blur-3xl"
              />
              <div className="relative flex -space-x-5">
                {recap.collage.slice(0, 4).map((meal, index) => (
                  <FoodSticker
                    key={meal.id}
                    src={mealThumb(meal)}
                    alt=""
                    className={cn(
                      "size-16 border-2 border-foreground",
                      index % 2 ? "rotate-6" : "-rotate-6",
                    )}
                    rounded="rounded-[18px]"
                  />
                ))}
              </div>
              <p className="relative mt-5 text-[12px] font-bold tracking-[0.16em] text-sunny uppercase">
                Your story is ready
              </p>
              <p className="relative mt-1 font-display text-[30px] leading-[1.05] font-extrabold">
                {recap.label} in food
              </p>
              <span className="relative mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-background px-5 text-[14px] font-bold text-foreground">
                <Play className="size-4" fill="currentColor" /> Play recap
              </span>
            </button>

            <section className="stagger-in mt-4 grid grid-cols-2 gap-3" aria-label="Highlights">
              <StatTile
                index={0}
                icon={UtensilsCrossed}
                label="Meals saved"
                value={recap.totalMeals}
              />
              <StatTile
                index={1}
                icon={CalendarDays}
                label="Days logged"
                value={recap.daysLogged}
              />
              <StatTile
                index={2}
                icon={Flame}
                label="Best streak"
                value={recap.longestStreak}
                suffix=" days"
              />
              <StatTile index={3} icon={Heart} label="Favourites" value={recap.favorites} />
            </section>

            <section className="stagger-in mt-3 space-y-3">
              {recap.topDish ? (
                <InsightRow
                  index={0}
                  icon={Sparkles}
                  label="Can’t stop eating"
                  value={recap.topDish.name}
                  detail={`${recap.topDish.count}×`}
                />
              ) : null}
              {recap.topPlace ? (
                <InsightRow
                  index={1}
                  icon={MapPin}
                  label="Go-to spot"
                  value={recap.topPlace.place}
                  detail={`${recap.topPlace.count} ${recap.topPlace.count === 1 ? "visit" : "visits"}`}
                />
              ) : null}
              {recap.topType ? (
                <InsightRow
                  index={2}
                  icon={UtensilsCrossed}
                  label="Most logged"
                  value={MEAL_TYPES.find((type) => type.value === recap.topType?.type)?.label ?? ""}
                  detail={`${recap.topType.count}×`}
                />
              ) : null}
              {recap.topHour ? (
                <InsightRow
                  index={3}
                  icon={Clock}
                  label="Favourite time to eat"
                  value={recap.topHour.label}
                  detail={`${recap.topHour.count} meals`}
                />
              ) : null}
              {recap.totalSpent ? (
                <InsightRow
                  index={4}
                  icon={Wallet}
                  label="Spent on food"
                  value={formatRupiah(recap.totalSpent)}
                  detail={`avg ${formatRupiah(recap.avgSpent, true)}`}
                />
              ) : null}
            </section>

            <button
              type="button"
              onClick={share}
              disabled={sharing}
              className="primary-button press mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold text-accent-foreground disabled:opacity-60"
            >
              {sharing ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <Share2 className="size-5" />
              )}
              {sharing ? "Making your card…" : "Share recap card"}
            </button>
          </>
        )}

        {playing && recap ? (
          <RecapStories recap={recap} onClose={() => setPlaying(false)} onShare={share} />
        ) : null}
      </Page>
    </AppShell>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  suffix = "",
  index,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  suffix?: string;
  index: number;
}) {
  const animated = useCountUp(value);
  return (
    <div className="surface-card p-4" style={{ "--i": index } as CSSProperties}>
      <Icon className="size-5 text-accent" strokeWidth={2} />
      <p className="mt-3 font-display text-[30px] leading-none font-extrabold tabular-nums">
        {Math.round(animated)}
        <span className="text-[15px] font-bold text-muted-foreground">{suffix}</span>
      </p>
      <p className="mt-1 text-[13px] font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}

function InsightRow({
  icon: Icon,
  label,
  value,
  detail,
  index,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  index: number;
}) {
  return (
    <div
      className="surface-card flex items-center gap-3 p-4"
      style={{ "--i": index } as CSSProperties}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-accent-soft text-accent">
        <Icon className="size-5" strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-semibold text-muted-foreground">{label}</p>
        <p className="truncate text-[16px] font-bold">{value}</p>
      </div>
      <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-[12.5px] font-bold text-muted-foreground">
        {detail}
      </span>
    </div>
  );
}

type Slide = { key: string; tone: string; content: ReactNode };

function buildSlides(recap: Recap): Slide[] {
  const slides: Slide[] = [
    {
      key: "intro",
      tone: "from-accent to-[oklch(0.72_0.19_55)]",
      content: (
        <>
          <p className="text-[14px] font-bold tracking-[0.18em] uppercase opacity-85">
            Nomory recap
          </p>
          <h2 className="mt-3 font-display text-[44px] leading-[1.02] font-extrabold">
            {recap.label}
            <br />
            in food
          </h2>
          <div className="float-soft mt-8 flex -space-x-6">
            {recap.collage.slice(0, 3).map((meal, index) => (
              <FoodSticker
                key={meal.id}
                src={mealThumb(meal)}
                alt=""
                shape={meal.stickerShape}
                className={cn("size-24", index === 1 ? "-translate-y-3 rotate-3" : "-rotate-6")}
              />
            ))}
          </div>
          <p className="mt-8 text-[18px] font-semibold opacity-90">Tap to see how it went →</p>
        </>
      ),
    },
    {
      key: "count",
      tone: "from-[oklch(0.3_0.04_50)] to-[oklch(0.22_0.03_45)]",
      content: (
        <>
          <p className="text-[18px] font-semibold opacity-85">You saved</p>
          <BigNumber value={recap.totalMeals} />
          <p className="text-[22px] font-bold">
            {recap.totalMeals === 1 ? "food memory" : "food memories"}
          </p>
          <p className="mt-6 text-[17px] opacity-85">
            across <strong>{recap.daysLogged}</strong> {recap.daysLogged === 1 ? "day" : "days"},
            with a best streak of <strong>{recap.longestStreak}</strong>{" "}
            {recap.longestStreak === 1 ? "day" : "days"} in a row.
          </p>
        </>
      ),
    },
  ];

  if (recap.topDish || recap.topType) {
    const typeLabel = MEAL_TYPES.find((type) => type.value === recap.topType?.type)?.label;
    slides.push({
      key: "dish",
      tone: "from-[oklch(0.8_0.16_85)] to-[oklch(0.74_0.17_60)]",
      content: (
        <>
          <p className="text-[18px] font-semibold opacity-85">
            {recap.topDish ? "You couldn’t stop eating" : "You logged the most"}
          </p>
          <h2 className="mt-3 font-display text-[42px] leading-[1.04] font-extrabold break-words">
            {recap.topDish?.name ?? typeLabel}
          </h2>
          <p className="mt-3 text-[20px] font-bold">
            {recap.topDish ? `${recap.topDish.count} times` : `${recap.topType?.count} times`}
          </p>
          {recap.topHour ? (
            <p className="mt-8 text-[17px] opacity-90">
              Your favourite time to eat? <strong>{recap.topHour.label}</strong>.
            </p>
          ) : null}
        </>
      ),
    });
  }

  if (recap.topPlace) {
    slides.push({
      key: "place",
      tone: "from-[oklch(0.62_0.17_250)] to-[oklch(0.5_0.15_265)]",
      content: (
        <>
          <MapPin className="size-12" strokeWidth={1.8} />
          <p className="mt-4 text-[18px] font-semibold opacity-85">Your go-to spot</p>
          <h2 className="mt-2 font-display text-[40px] leading-[1.05] font-extrabold break-words">
            {recap.topPlace.place}
          </h2>
          <p className="mt-3 text-[20px] font-bold">
            {recap.topPlace.count} {recap.topPlace.count === 1 ? "visit" : "visits"}
          </p>
        </>
      ),
    });
  }

  if (recap.topRated) {
    const meal = recap.topRated;
    slides.push({
      key: "best",
      tone: "from-[oklch(0.8_0.11_5)] to-[oklch(0.68_0.16_10)]",
      content: (
        <>
          <p className="text-[18px] font-semibold opacity-90">Best bite of {recap.label}</p>
          <FoodSticker
            src={mealImage(meal)}
            alt={meal.mealName || "Top rated meal"}
            shape={meal.stickerShape}
            className="float-soft mt-6 size-52"
            rounded="rounded-[36px]"
          />
          <h2 className="mt-6 font-display text-[34px] leading-[1.05] font-extrabold break-words">
            {meal.mealName || "A meal to remember"}
          </h2>
          <div className="mt-2 flex gap-1 text-sunny">
            {Array.from({ length: 5 }, (_, index) => (
              <Star
                key={index}
                className="size-6"
                fill={index < meal.rating ? "currentColor" : "none"}
                strokeWidth={1.8}
              />
            ))}
          </div>
          <p className="mt-2 text-[15px] opacity-90">
            {formatDateLabel(meal.mealDate, { day: "numeric", month: "long" })}
            {meal.location ? ` · ${meal.location}` : ""}
          </p>
        </>
      ),
    });
  }

  if (recap.totalSpent) {
    slides.push({
      key: "spend",
      tone: "from-[oklch(0.72_0.17_155)] to-[oklch(0.56_0.15_165)]",
      content: (
        <>
          <Wallet className="size-12" strokeWidth={1.8} />
          <p className="mt-4 text-[18px] font-semibold opacity-90">You spent</p>
          <p className="mt-1 font-display text-[46px] leading-none font-extrabold tabular-nums">
            {formatRupiah(recap.totalSpent)}
          </p>
          <p className="mt-3 text-[18px] font-bold">
            on food · avg {formatRupiah(recap.avgSpent)} a meal
          </p>
          {recap.priciest ? (
            <p className="mt-8 text-[17px] opacity-90">
              Biggest treat: <strong>{recap.priciest.mealName || "a special meal"}</strong> at{" "}
              {formatRupiah(recap.priciest.price)}.
            </p>
          ) : null}
        </>
      ),
    });
  }

  slides.push({
    key: "outro",
    tone: "from-accent to-[oklch(0.62_0.2_25)]",
    content: (
      <>
        <p className="text-[18px] font-semibold opacity-90">That’s a wrap on</p>
        <h2 className="mt-1 font-display text-[40px] leading-[1.04] font-extrabold">
          {recap.label}
        </h2>
        <div className="mt-6 grid grid-cols-3 gap-2">
          {recap.collage.slice(0, 9).map((meal, index) => (
            <FoodSticker
              key={meal.id}
              src={mealThumb(meal)}
              alt=""
              className={cn("aspect-square size-auto w-full", index % 2 ? "rotate-2" : "-rotate-2")}
              rounded="rounded-[18px]"
            />
          ))}
        </div>
        <p className="mt-6 text-[17px] opacity-90">
          Good food, brighter days. See you next {recap.period.kind}!
        </p>
      </>
    ),
  });
  return slides;
}

function BigNumber({ value }: { value: number }) {
  const animated = useCountUp(value, 1100);
  return (
    <p className="font-display text-[110px] leading-[0.95] font-extrabold tabular-nums">
      {Math.round(animated)}
    </p>
  );
}

function RecapStories({
  recap,
  onClose,
  onShare,
}: {
  recap: Recap;
  onClose: () => void;
  onShare: () => void;
}) {
  const slides = useMemo(() => buildSlides(recap), [recap]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const holdRef = useRef<number | null>(null);
  const heldRef = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const next = useCallback(() => {
    setIndex((current) => {
      if (current >= slides.length - 1) return current;
      return current + 1;
    });
  }, [slides.length]);
  const prev = useCallback(() => setIndex((current) => Math.max(0, current - 1)), []);
  const last = index === slides.length - 1;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") prev();
      if (event.key === " ") {
        event.preventDefault();
        setPaused((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [next, prev, onClose]);

  useEffect(() => {
    if (paused || last) return;
    const timer = window.setTimeout(next, SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, last, next]);

  const pressStart = () => {
    heldRef.current = false;
    holdRef.current = window.setTimeout(() => {
      heldRef.current = true;
      setPaused(true);
    }, 280);
  };
  const pressEnd = () => {
    if (holdRef.current) window.clearTimeout(holdRef.current);
    holdRef.current = null;
    if (heldRef.current) setPaused(false);
  };
  const tap = (action: () => void) => () => {
    if (heldRef.current) {
      heldRef.current = false;
      return;
    }
    action();
  };

  const slide = slides[index]!;

  return (
    <div
      className="modal-backdrop-in fixed inset-0 z-[120] flex items-center justify-center bg-foreground/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${recap.label} recap`}
    >
      <div
        className={cn(
          "sheet-in relative flex h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-gradient-to-br text-white transition-[background] sm:h-[min(820px,94dvh)] sm:rounded-[32px]",
          slide.tone,
        )}
      >
        <div className="relative z-20 flex gap-1.5 px-4 pt-[max(14px,env(safe-area-inset-top))]">
          {slides.map((item, itemIndex) => (
            <span key={item.key} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
              {itemIndex < index ? <span className="block h-full w-full bg-white" /> : null}
              {itemIndex === index ? (
                <span
                  key={`${item.key}-${paused}`}
                  className={cn(
                    "block h-full w-full bg-white",
                    !last && !paused && "story-progress",
                  )}
                  style={{ "--story-duration": `${SLIDE_MS}ms` } as CSSProperties}
                />
              ) : null}
            </span>
          ))}
        </div>
        <div className="relative z-20 flex items-center justify-between px-4 pt-3">
          <p className="text-[13px] font-bold opacity-90">nomory · {recap.label}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? "Play" : "Pause"}
              className="grid size-10 place-items-center rounded-full bg-white/20 backdrop-blur"
            >
              {paused ? (
                <Play className="size-4" fill="currentColor" />
              ) : (
                <Pause className="size-4" fill="currentColor" />
              )}
            </button>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close recap"
              className="grid size-10 place-items-center rounded-full bg-white/20 backdrop-blur"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div
          key={slide.key}
          className="story-slide relative z-0 flex flex-1 flex-col justify-center px-7 pb-24"
        >
          {slide.content}
        </div>

        {/* Tap zones: left goes back, right goes forward, hold to pause. */}
        <button
          type="button"
          aria-label="Previous slide"
          className="absolute inset-y-24 left-0 z-10 w-1/3"
          onClick={tap(prev)}
          onPointerDown={pressStart}
          onPointerUp={pressEnd}
          onPointerLeave={pressEnd}
        />
        <button
          type="button"
          aria-label="Next slide"
          className="absolute inset-y-24 right-0 z-10 w-2/3"
          onClick={tap(next)}
          onPointerDown={pressStart}
          onPointerUp={pressEnd}
          onPointerLeave={pressEnd}
        />

        <div className="absolute inset-x-0 bottom-0 z-20 flex gap-2 px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
          {last ? (
            <>
              <button
                type="button"
                onClick={onShare}
                className="press pop-in flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-bold text-foreground"
              >
                <Share2 className="size-5" /> Share
              </button>
              <Link
                to="/memories"
                onClick={onClose}
                className="press pop-in flex min-h-12 flex-1 items-center justify-center rounded-full bg-white/20 text-[15px] font-bold backdrop-blur"
              >
                See memories
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
