import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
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
  RotateCw,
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
import { RECAP_SURFACES, RecapSurface, type RecapSurfaceName } from "@/components/recap-surface";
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

  const perDay = recap?.daysLogged
    ? (recap.totalMeals / recap.daysLogged).toFixed(1).replace(/\.0$/, "")
    : "0";
  const coverage =
    recap && period ? Math.min(100, Math.round((recap.daysLogged / periodDays(period)) * 100)) : 0;

  const tilt = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    const px = (event.clientX - box.left) / box.width - 0.5;
    const py = (event.clientY - box.top) / box.height - 0.5;
    el.classList.add("is-tracking");
    el.style.setProperty("--ry", `${(px * 10).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-py * 8).toFixed(2)}deg`);
  };
  const untilt = (event: PointerEvent<HTMLElement>) => {
    const el = event.currentTarget;
    el.classList.remove("is-tracking");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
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
              kind="recap"
              compact
              title={`Nothing saved in ${recap.label}`}
              description="Pick another period, or save a few meals and come back for your recap."
            />
          </div>
        ) : (
          <>
            <RecapCover
              recap={recap}
              onPlay={() => setPlaying(true)}
              onTilt={tilt}
              onUntilt={untilt}
            />

            <section className="stagger-in mt-4 grid grid-cols-2 gap-3" aria-label="Highlights">
              <StatTile
                index={0}
                icon={UtensilsCrossed}
                label="Meals saved"
                value={recap.totalMeals}
                detail={
                  recap.busiestDay && recap.busiestDay.count > 1
                    ? `Busiest day was ${formatDateLabel(recap.busiestDay.date, { day: "numeric", month: "short" })}, with ${recap.busiestDay.count} meals.`
                    : `About ${perDay} ${perDay === "1" ? "meal" : "meals"} on each day you logged.`
                }
              />
              <StatTile
                index={1}
                icon={CalendarDays}
                label="Days logged"
                value={recap.daysLogged}
                detail={`You showed up on ${coverage}% of the days in ${recap.label}.`}
              />
              <StatTile
                index={2}
                icon={Flame}
                label="Best streak"
                value={recap.longestStreak}
                suffix=" days"
                detail={
                  recap.longestStreak > 1
                    ? `${recap.longestStreak} days in a row without missing a meal memory.`
                    : "Log two days in a row to start a streak."
                }
              />
              <StatTile
                index={3}
                icon={Heart}
                label="Favourites"
                value={recap.favorites}
                detail={
                  recap.favorites
                    ? `${Math.round((recap.favorites / recap.totalMeals) * 100)}% of your meals earned a heart.`
                    : "Tap the heart on a meal you loved to keep it here."
                }
              />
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

/** The recap card: your best photo, full bleed, with the period set large like a magazine cover. */
function RecapCover({
  recap,
  onPlay,
  onTilt,
  onUntilt,
}: {
  recap: Recap;
  onPlay: () => void;
  onTilt: (event: PointerEvent<HTMLElement>) => void;
  onUntilt: (event: PointerEvent<HTMLElement>) => void;
}) {
  const { heading, year } = periodWords(recap);
  const hero = recap.topRated ?? recap.collage[0];
  return (
    <button
      type="button"
      onClick={onPlay}
      onPointerMove={onTilt}
      onPointerLeave={onUntilt}
      aria-label={`Play your ${recap.label} recap`}
      className="recap-cover tilt-card enter-card relative mt-5 flex aspect-[4/5] w-full flex-col overflow-hidden rounded-[30px] bg-[#161412] p-6 text-left text-white shadow-[var(--shadow-card)]"
    >
      {hero ? (
        <img
          src={mealImage(hero)}
          alt=""
          decoding="async"
          draggable={false}
          className="recap-cover-photo absolute inset-0 size-full object-cover"
        />
      ) : null}
      <span aria-hidden className="absolute inset-0 bg-black/35" />
      <span className="relative flex items-start justify-between gap-3">
        <span className="recap-label">Nomory recap</span>
        <span className="recap-label text-right">
          {recap.totalMeals} {recap.totalMeals === 1 ? "meal" : "meals"}
          <br />
          {recap.daysLogged} {recap.daysLogged === 1 ? "day" : "days"}
        </span>
      </span>
      <span className="relative mt-auto block">
        <span className="recap-serif block text-[64px] leading-[0.86] break-words">{heading}</span>
        <span className="recap-serif block text-[64px] leading-[0.86] text-accent italic">
          {year}
        </span>
      </span>
      <span className="relative mt-5 flex items-center justify-between gap-4 border-t border-white/30 pt-4">
        <span className="text-[13.5px] leading-5 font-medium text-white/85">
          Your story is ready.
          <br />
          Tap to play it.
        </span>
        <span className="recap-play grid size-14 shrink-0 place-items-center rounded-full bg-white text-[#161412]">
          <Play className="ml-0.5 size-5" fill="currentColor" strokeWidth={0} />
        </span>
      </span>
    </button>
  );
}

function periodWords(recap: Recap) {
  const { period } = recap;
  return {
    heading:
      period.kind === "month"
        ? new Date(period.year, period.month, 1).toLocaleDateString(undefined, { month: "long" })
        : "The year",
    year: String(period.year),
  };
}

function periodDays(period: RecapPeriod) {
  const today = new Date();
  if (period.kind === "month") {
    const isNow = period.year === today.getFullYear() && period.month === today.getMonth();
    return isNow ? today.getDate() : new Date(period.year, period.month + 1, 0).getDate();
  }
  const start = new Date(period.year, 0, 1);
  const end = period.year === today.getFullYear() ? today : new Date(period.year, 11, 31);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
}

function StatTile({
  icon: Icon,
  label,
  value,
  suffix = "",
  detail,
  index,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  suffix?: string;
  detail: string;
  index: number;
}) {
  const animated = useCountUp(value);
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={flipped}
      aria-label={`${label}: ${value}${suffix}. ${flipped ? detail : "Tap for detail."}`}
      onClick={() => setFlipped((current) => !current)}
      className={cn("flip-tile block text-left", flipped && "is-flipped")}
      style={{ "--i": index } as CSSProperties}
    >
      <span className="flip-tile-inner">
        <span className="flip-face surface-card relative block p-4">
          <RotateCw
            aria-hidden
            className="absolute top-4 right-4 size-3.5 text-muted-foreground/50"
            strokeWidth={2.4}
          />
          <Icon className="size-5" strokeWidth={1.6} />
          <span className="recap-figure mt-3 block text-[30px]">
            {Math.round(animated)}
            <span className="ml-0.5 font-sans text-[14px] font-bold tracking-normal text-muted-foreground">
              {suffix}
            </span>
          </span>
          <span className="mt-1 block text-[13px] font-semibold text-muted-foreground">
            {label}
          </span>
        </span>
        <span className="flip-face flip-face-back relative block overflow-hidden rounded-lg bg-accent p-4 text-accent-foreground shadow-[var(--shadow-card)]">
          <span className="relative flex h-full flex-col justify-between gap-2">
            <span className="recap-eyebrow">{label}</span>
            <span className="text-[14px] leading-snug font-semibold">{detail}</span>
          </span>
        </span>
      </span>
    </button>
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
      <span className="grid size-8 shrink-0 place-items-center">
        <Icon className="size-5" strokeWidth={1.6} />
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

type Slide = {
  key: string;
  surface: RecapSurfaceName;
  /** Full-bleed photo behind the slide; text on it is always light. */
  photo?: string | undefined;
  /** Several photos tiled behind the slide instead of one. */
  mosaic?: string[] | undefined;
  ring?: "top" | "bottom" | "none";
  content: ReactNode;
};

const shortDate = (date: string) => formatDateLabel(date, { day: "numeric", month: "short" });

function buildSlides(recap: Recap): Slide[] {
  const { heading, year } = periodWords(recap);
  const hero = recap.topRated ?? recap.collage[0];
  const slides: Slide[] = [
    {
      key: "intro",
      surface: "ink",
      photo: hero ? mealImage(hero) : undefined,
      content: (
        <>
          <p className="recap-label">Your {recap.period.kind} in food</p>
          <div className="mt-auto">
            <h2 className="recap-serif text-[84px] leading-[0.84] break-words">{heading}</h2>
            <p className="recap-serif text-[84px] leading-[0.84] text-accent italic">{year}</p>
            <div className="mt-7 flex flex-wrap gap-2">
              <span className="recap-glass">
                {recap.totalMeals} {recap.totalMeals === 1 ? "meal" : "meals"}
              </span>
              <span className="recap-glass">
                {recap.daysLogged} {recap.daysLogged === 1 ? "day" : "days"}
              </span>
              <span className="recap-glass">{recap.longestStreak}-day best streak</span>
            </div>
          </div>
        </>
      ),
    },
    {
      key: "count",
      surface: "paper",
      ring: "top",
      content: (
        <>
          <p className="recap-label">The count</p>
          <div className="mt-auto">
            <p className="recap-serif text-[34px] leading-none">You saved</p>
            <BigNumber value={recap.totalMeals} />
            <p className="recap-serif text-[34px] leading-none">
              food <span className="text-accent italic">memories</span>
            </p>
            <p className="recap-body mt-4">
              Across {recap.daysLogged} {recap.daysLogged === 1 ? "day" : "days"}, with a best
              streak of {recap.longestStreak} in a row.
            </p>
          </div>
          <div className="mt-auto grid grid-cols-3 gap-2.5 pt-8">
            {recap.collage.slice(0, 3).map((meal) => (
              <figure key={meal.id} className="min-w-0">
                <img
                  src={mealThumb(meal)}
                  alt=""
                  className="aspect-[3/4] w-full rounded-[14px] object-cover"
                />
                <figcaption className="recap-label mt-2 truncate">
                  {shortDate(meal.mealDate)}
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      ),
    },
  ];

  if (recap.topDish || recap.topType) {
    const typeLabel = MEAL_TYPES.find((type) => type.value === recap.topType?.type)?.label;
    const times = recap.topDish?.count ?? recap.topType?.count ?? 0;
    slides.push({
      key: "dish",
      surface: "orange",
      ring: "none",
      content: (
        <>
          <p className="recap-label">On repeat</p>
          <div className="my-auto grid place-items-center">
            <div className="recap-ring">
              <span className="recap-figure text-[96px]">{times}×</span>
              <span className="recap-label mt-2">
                {recap.topDish ? "and counting" : "most logged"}
              </span>
            </div>
          </div>
          <p className="recap-serif text-[30px] leading-none opacity-90">
            {recap.topDish ? "You couldn’t stop eating" : "You logged the most"}
          </p>
          <h2 className="recap-serif mt-2 text-[58px] leading-[0.9] break-words italic">
            {recap.topDish?.name ?? typeLabel}
          </h2>
          {recap.topHour ? (
            <p className="recap-body mt-4">Usually around {recap.topHour.label.toLowerCase()}.</p>
          ) : null}
        </>
      ),
    });
  }

  if (recap.topPlace) {
    const place = recap.topPlace.place;
    const there = recap.collage.find((meal) => meal.location === place) ?? recap.collage[1];
    slides.push({
      key: "place",
      surface: "ink",
      photo: there ? mealImage(there) : undefined,
      content: (
        <>
          <p className="recap-label">Your go-to spot</p>
          <div className="recap-glass-card mt-auto">
            <MapPin className="size-6" strokeWidth={1.6} />
            <h2 className="recap-serif mt-4 text-[52px] leading-[0.9] break-words">{place}</h2>
            <div className="mt-5 flex items-center justify-between border-t border-white/25 pt-4 text-[14px] font-medium">
              <span>
                {recap.topPlace.count} {recap.topPlace.count === 1 ? "visit" : "visits"}
              </span>
              <span className="opacity-75">
                {Math.round((recap.topPlace.count / recap.totalMeals) * 100)}% of your meals
              </span>
            </div>
          </div>
        </>
      ),
    });
  }

  if (recap.topRated) {
    const meal = recap.topRated;
    slides.push({
      key: "best",
      surface: "white",
      ring: "none",
      content: (
        <>
          <p className="recap-label">Best bite</p>
          <div className="my-auto grid place-items-center">
            <div className="recap-best">
              <span aria-hidden className="recap-best-ring" />
              <img src={mealImage(meal)} alt={meal.mealName || "Top rated meal"} />
              <span className="recap-callout" data-at="left">
                {"★".repeat(Math.max(1, meal.rating))}
              </span>
              <span className="recap-callout" data-at="right">
                {shortDate(meal.mealDate)}
              </span>
            </div>
          </div>
          <h2 className="recap-serif text-[48px] leading-[0.92] break-words">
            {meal.mealName || "A meal to remember"}
          </h2>
          <p className="recap-body mt-3">
            The one you rated highest{meal.location ? `, at ${meal.location}` : ""}.
          </p>
        </>
      ),
    });
  }

  if (recap.totalSpent) {
    const rows: [string, string][] = [
      ["Average meal", formatRupiah(recap.avgSpent)],
      ...(recap.priciest
        ? ([
            [
              `Biggest treat · ${recap.priciest.mealName || "a special meal"}`,
              formatRupiah(recap.priciest.price),
            ],
          ] as [string, string][])
        : []),
    ];
    slides.push({
      key: "spend",
      surface: "peach",
      ring: "top",
      content: (
        <>
          <p className="recap-label">The bill</p>
          <div className="mt-auto">
            <p className="recap-serif text-[34px] leading-none">You spent</p>
            <p className="recap-figure mt-3 text-[56px] tracking-[-0.04em] text-accent">
              {formatRupiah(recap.totalSpent)}
            </p>
            <p className="recap-serif mt-1 text-[34px] leading-none italic">on good food.</p>
          </div>
          <dl className="mt-auto pt-8">
            {rows.map(([label, value]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-4 border-t border-[#1b1511]/15 py-3.5"
              >
                <dt className="min-w-0 truncate text-[14px] opacity-70">{label}</dt>
                <dd className="shrink-0 text-[15px] font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      ),
    });
  }

  slides.push({
    key: "outro",
    surface: "ink",
    mosaic: recap.collage.slice(0, 12).map((meal) => mealThumb(meal)),
    content: (
      <>
        <p className="recap-label">
          {heading} {year}
        </p>
        <div className="mt-auto pb-16">
          <h2 className="recap-serif text-[80px] leading-[0.84]">
            That’s
            <br />a <span className="text-accent italic">wrap.</span>
          </h2>
          <p className="recap-body mt-5">
            Good food, brighter days. See you next {recap.period.kind}.
          </p>
        </div>
      </>
    ),
  });
  return slides;
}

function BigNumber({ value }: { value: number }) {
  const animated = useCountUp(value, 1100);
  return (
    <p className="recap-figure my-2 text-[168px] leading-[0.82] text-accent">
      {Math.round(animated)}
    </p>
  );
}

function DeckCard({
  slide,
  position,
  total,
  className,
}: {
  slide: Slide;
  position: number;
  total: number;
  className?: string;
}) {
  const light = slide.photo || slide.mosaic || RECAP_SURFACES[slide.surface].ink === "light";
  return (
    <div className={cn("deck-card", className)}>
      <RecapSurface
        surface={slide.surface}
        ring={slide.photo || slide.mosaic ? "none" : (slide.ring ?? "top")}
      />
      {slide.photo ? (
        <>
          <img src={slide.photo} alt="" className="recap-photo" decoding="async" />
          <span aria-hidden className="absolute inset-0 bg-black/40" />
        </>
      ) : null}
      {slide.mosaic ? (
        <>
          <div aria-hidden className="recap-mosaic">
            {slide.mosaic.map((src, index) => (
              <img
                key={`${src}-${index}`}
                src={src}
                alt=""
                style={{ "--i": index } as CSSProperties}
              />
            ))}
          </div>
          <span aria-hidden className="absolute inset-0 bg-black/50" />
        </>
      ) : null}
      <div
        className={cn(
          "story-slide relative flex h-full flex-col px-7 pt-28 pb-28",
          light ? "text-white" : "text-[#1b1511]",
        )}
      >
        {slide.content}
      </div>
      <span
        className={cn(
          "recap-label absolute top-28 right-7 z-10",
          light ? "text-white" : "text-[#1b1511]",
        )}
      >
        {String(position + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </span>
      <span className="deck-shade" />
    </div>
  );
}

const DECK_MS = 700;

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
  const [deck, setDeck] = useState({ index: 0, from: -1, dir: 1 as 1 | -1, n: 0 });
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const holdRef = useRef<number | null>(null);
  const heldRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const index = deck.index;

  const go = useCallback(
    (dir: 1 | -1) =>
      setDeck((current) => {
        const to = current.index + dir;
        if (to < 0 || to >= slides.length) return current;
        return { index: to, from: current.index, dir, n: current.n + 1 };
      }),
    [slides.length],
  );
  const next = useCallback(() => go(1), [go]);
  const prev = useCallback(() => go(-1), [go]);
  const last = index === slides.length - 1;

  // Drop the card that flipped away once its animation is over.
  useEffect(() => {
    if (deck.from < 0) return;
    const n = deck.n;
    const timer = window.setTimeout(
      () => setDeck((current) => (current.n === n ? { ...current, from: -1 } : current)),
      DECK_MS,
    );
    return () => window.clearTimeout(timer);
  }, [deck.n, deck.from]);

  useEffect(() => {
    dialogRef.current?.focus();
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
      setHeld(true);
      setPaused(true);
    }, 280);
  };
  const pressEnd = () => {
    if (holdRef.current) window.clearTimeout(holdRef.current);
    holdRef.current = null;
    setHeld(false);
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
  const ink = slide.photo || slide.mosaic ? "light" : RECAP_SURFACES[slide.surface].ink;
  const cardClass = (itemIndex: number) => {
    if (itemIndex === deck.from)
      return cn("is-leaving", deck.dir > 0 ? "deck-flip-out" : "deck-sink");
    if (deck.from < 0) return "";
    return deck.dir > 0 ? "deck-rise" : "deck-flip-in";
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="modal-backdrop-in fixed inset-0 z-[120] flex items-center justify-center bg-black/80 outline-none backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`${recap.label} recap`}
    >
      <div className="deck-open deck-stage relative h-[100dvh] w-full max-w-[430px] sm:h-[min(820px,94dvh)]">
        <div className={cn("deck-hold absolute inset-0", held && "is-held")}>
          {slides.map((item, itemIndex) =>
            itemIndex === index || itemIndex === deck.from ? (
              <DeckCard
                key={item.key}
                slide={item}
                position={itemIndex}
                total={slides.length}
                className={cardClass(itemIndex)}
              />
            ) : null,
          )}
        </div>

        <div
          className={cn(
            "deck-chrome pointer-events-none absolute inset-x-0 top-0 z-30",
            ink === "light" ? "deck-ink-light" : "deck-ink-dark",
          )}
        >
          <div className="flex gap-1.5 px-4 pt-[max(14px,env(safe-area-inset-top))]">
            {slides.map((item, itemIndex) => (
              <span
                key={item.key}
                className="h-1 flex-1 overflow-hidden rounded-full transition-colors duration-500"
                style={{ backgroundColor: "var(--deck-track)" }}
              >
                {itemIndex < index ? (
                  <span className="block h-full w-full" style={{ background: "var(--deck-bar)" }} />
                ) : null}
                {itemIndex === index ? (
                  <span
                    key={`${item.key}-${paused}`}
                    className={cn("block h-full w-full", !last && !paused && "story-progress")}
                    style={
                      {
                        background: "var(--deck-bar)",
                        "--story-duration": `${SLIDE_MS}ms`,
                      } as CSSProperties
                    }
                  />
                ) : null}
              </span>
            ))}
          </div>
          <div className="flex items-center justify-between px-4 pt-3">
            <p className="text-[12px] font-semibold tracking-[0.01em] opacity-75">nomory</p>
            <div className="pointer-events-auto flex gap-2">
              <button
                type="button"
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? "Play" : "Pause"}
                className="deck-chip press grid size-10 place-items-center rounded-full backdrop-blur"
              >
                {paused ? (
                  <Play className="size-4" fill="currentColor" />
                ) : (
                  <Pause className="size-4" fill="currentColor" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close recap"
                className="deck-chip press grid size-10 place-items-center rounded-full backdrop-blur"
              >
                <X className="size-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Tap zones: left goes back, right goes forward, hold to pause. */}
        <button
          type="button"
          aria-label="Previous slide"
          className="absolute inset-y-24 left-0 z-20 w-1/3"
          onClick={tap(prev)}
          onPointerDown={pressStart}
          onPointerUp={pressEnd}
          onPointerLeave={pressEnd}
        />
        <button
          type="button"
          aria-label="Next slide"
          className="absolute inset-y-24 right-0 z-20 w-2/3"
          onClick={tap(next)}
          onPointerDown={pressStart}
          onPointerUp={pressEnd}
          onPointerLeave={pressEnd}
        />

        <div className="absolute inset-x-0 bottom-0 z-30 flex gap-2 px-6 pb-[max(24px,env(safe-area-inset-bottom))]">
          {last ? (
            <>
              <button
                type="button"
                onClick={onShare}
                className="press pop-in flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-bold text-[#1b1511]"
              >
                <Share2 className="size-5" /> Share
              </button>
              <Link
                to="/memories"
                onClick={onClose}
                className="press pop-in flex min-h-12 flex-1 items-center justify-center rounded-full bg-accent text-[15px] font-bold text-accent-foreground"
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
