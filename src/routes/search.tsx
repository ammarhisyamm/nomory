import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type CSSProperties } from "react";
import { Heart, Search as SearchIcon, SlidersHorizontal, Star, X } from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { FoodSticker } from "@/components/food-sticker";
import { EmptyState } from "@/components/empty-state";
import {
  MEAL_TYPES,
  formatDateLabel,
  formatTimeLabel,
  mealThumb,
  useMeals,
  type Meal,
  type MealType,
} from "@/lib/meals";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search your meals | Nomory" },
      {
        name: "description",
        content: "Find a saved meal by name, note or location in your visual food diary.",
      },
      { property: "og:title", content: "Search your meals" },
      {
        property: "og:description",
        content: "Find a saved meal by name, note or location in your visual food diary.",
      },
    ],
  }),
  component: SearchPage,
});

type Sort = "newest" | "oldest" | "rating" | "price";

const SORTS: { value: Sort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "rating", label: "Top rated" },
  { value: "price", label: "Priciest" },
];

type Filters = {
  favorites: boolean;
  types: MealType[];
  minRating: number;
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
  sort: Sort;
};

const EMPTY_FILTERS: Filters = {
  favorites: false,
  types: [],
  minRating: 0,
  from: "",
  to: "",
  minPrice: "",
  maxPrice: "",
  sort: "newest",
};

function activeFilterCount(filters: Filters) {
  return (
    Number(filters.favorites) +
    filters.types.length +
    Number(filters.minRating > 0) +
    Number(Boolean(filters.from || filters.to)) +
    Number(Boolean(filters.minPrice || filters.maxPrice))
  );
}

function matches(meal: Meal, q: string, filters: Filters) {
  if (q) {
    const haystack = [
      meal.mealName,
      meal.note,
      meal.location || "",
      ...(meal.menuItems ?? []).map((item) => item.name),
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  if (filters.favorites && !meal.favorite) return false;
  if (filters.types.length && !filters.types.includes(meal.mealType)) return false;
  if (filters.minRating && (meal.rating || 0) < filters.minRating) return false;
  if (filters.from && meal.mealDate < filters.from) return false;
  if (filters.to && meal.mealDate > filters.to) return false;
  const minPrice = Number(filters.minPrice) || 0;
  const maxPrice = Number(filters.maxPrice) || 0;
  if (minPrice && (meal.price || 0) < minPrice) return false;
  if (maxPrice && (meal.price || 0) > maxPrice) return false;
  return true;
}

function sortMeals(list: Meal[], sort: Sort) {
  const byDate = (a: Meal, b: Meal) =>
    `${b.mealDate} ${b.mealTime}`.localeCompare(`${a.mealDate} ${a.mealTime}`);
  const sorted = [...list];
  if (sort === "oldest") sorted.sort((a, b) => byDate(b, a));
  else if (sort === "rating")
    sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0) || byDate(a, b));
  else if (sort === "price") sorted.sort((a, b) => (b.price || 0) - (a.price || 0) || byDate(a, b));
  else sorted.sort(byDate);
  return sorted;
}

function SearchPage() {
  const { meals } = useMeals();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [moreOpen, setMoreOpen] = useState(false);
  const q = query.trim().toLowerCase();
  const thisYear = String(new Date().getFullYear());
  const filterCount = activeFilterCount(filters);
  const searching = Boolean(q) || filterCount > 0;

  const results = useMemo(
    () =>
      searching
        ? sortMeals(
            meals.filter((meal) => matches(meal, q, filters)),
            filters.sort,
          )
        : [],
    [meals, q, filters, searching],
  );

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value }));
  const toggleType = (type: MealType) =>
    set(
      "types",
      filters.types.includes(type)
        ? filters.types.filter((item) => item !== type)
        : [...filters.types, type],
    );
  const resetAll = () => {
    setQuery("");
    setFilters(EMPTY_FILTERS);
  };

  return (
    <AppShell>
      <Page>
        <PageHeader title="Search" subtitle="Find a meal by name, place, rating, price or date." />

        <label htmlFor="meal-search" className="sr-only">
          Search meals
        </label>
        <div className="surface-card flex h-14 items-center gap-3 px-5 transition-colors focus-within:border-accent">
          <SearchIcon className="size-[19px] text-subtle" strokeWidth={1.9} />
          <input
            id="meal-search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ramen, coffee, homemade…"
            className="h-full w-full bg-transparent text-[15px] outline-none placeholder:text-subtle"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="press pop-in rounded-full px-3 py-2 text-[13px] font-semibold text-muted-foreground"
            >
              Clear
            </button>
          ) : null}
        </div>

        <div
          className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1"
          role="group"
          aria-label="Quick filters"
        >
          <button
            type="button"
            className="chip"
            aria-pressed={moreOpen || filterCount > 0}
            onClick={() => setMoreOpen((open) => !open)}
          >
            <SlidersHorizontal className="size-4" strokeWidth={2} />
            Filters{filterCount ? ` · ${filterCount}` : ""}
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={filters.favorites}
            onClick={() => set("favorites", !filters.favorites)}
          >
            <Heart
              className={cn("size-4", filters.favorites && "heart-pop")}
              fill={filters.favorites ? "currentColor" : "none"}
              strokeWidth={2}
            />
            Favourites
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={filters.minRating >= 4}
            onClick={() => set("minRating", filters.minRating >= 4 ? 0 : 4)}
          >
            <Star
              className="size-4"
              fill={filters.minRating >= 4 ? "currentColor" : "none"}
              strokeWidth={2}
            />
            4+ stars
          </button>
          {MEAL_TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              className="chip"
              aria-pressed={filters.types.includes(type.value)}
              onClick={() => toggleType(type.value)}
            >
              {type.label}
            </button>
          ))}
        </div>

        <div className="note-reveal" data-open={moreOpen}>
          <div>
            <section className="surface-card mt-3 space-y-4 p-4" aria-label="More filters">
              <div>
                <p className="mb-2 text-[13px] font-semibold text-muted-foreground">Sort by</p>
                <div className="flex flex-wrap gap-2">
                  {SORTS.map((sort) => (
                    <button
                      key={sort.value}
                      type="button"
                      className="chip"
                      aria-pressed={filters.sort === sort.value}
                      onClick={() => set("sort", sort.value)}
                    >
                      {sort.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-[13px] font-semibold text-muted-foreground">
                  Minimum rating
                </p>
                <div className="flex gap-1" role="radiogroup" aria-label="Minimum rating">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={filters.minRating === value}
                      aria-label={`${value} stars and up`}
                      onClick={() => set("minRating", filters.minRating === value ? 0 : value)}
                      className="press grid size-10 place-items-center rounded-full text-foreground"
                    >
                      <Star
                        className={cn(
                          "size-6 transition-transform duration-200",
                          value <= filters.minRating && "scale-110",
                        )}
                        fill={value <= filters.minRating ? "currentColor" : "none"}
                        strokeWidth={1.8}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block min-w-0">
                  <span className="mb-1.5 block text-[13px] font-semibold text-muted-foreground">
                    From
                  </span>
                  <input
                    type="date"
                    value={filters.from}
                    max={filters.to || undefined}
                    onChange={(e) => set("from", e.target.value)}
                    className="input-soft block h-12 w-full min-w-0 px-3 text-[14px]"
                  />
                </label>
                <label className="block min-w-0">
                  <span className="mb-1.5 block text-[13px] font-semibold text-muted-foreground">
                    To
                  </span>
                  <input
                    type="date"
                    value={filters.to}
                    min={filters.from || undefined}
                    onChange={(e) => set("to", e.target.value)}
                    className="input-soft block h-12 w-full min-w-0 px-3 text-[14px]"
                  />
                </label>
                <label className="block min-w-0">
                  <span className="mb-1.5 block text-[13px] font-semibold text-muted-foreground">
                    Min price (Rp)
                  </span>
                  <input
                    inputMode="numeric"
                    value={filters.minPrice}
                    onChange={(e) => set("minPrice", e.target.value.replace(/\D/g, ""))}
                    placeholder="0"
                    className="input-soft block h-12 w-full min-w-0 px-3 text-[14px]"
                  />
                </label>
                <label className="block min-w-0">
                  <span className="mb-1.5 block text-[13px] font-semibold text-muted-foreground">
                    Max price (Rp)
                  </span>
                  <input
                    inputMode="numeric"
                    value={filters.maxPrice}
                    onChange={(e) => set("maxPrice", e.target.value.replace(/\D/g, ""))}
                    placeholder="Any"
                    className="input-soft block h-12 w-full min-w-0 px-3 text-[14px]"
                  />
                </label>
              </div>
              {filterCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })}
                  className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-[13px] font-bold text-muted-foreground"
                >
                  <X className="size-4" /> Reset filters
                </button>
              ) : null}
            </section>
          </div>
        </div>

        <div className="mt-6 space-y-3" aria-live="polite">
          {!searching ? (
            <EmptyState
              kind="search"
              compact
              title="What are you looking for?"
              description="Type a meal or place, or tap a filter — like Favourites or 4+ stars."
            />
          ) : null}
          {searching && results.length === 0 ? (
            <EmptyState
              kind="search"
              compact
              title={q ? `No matches for “${query.trim()}”` : "No meals match these filters"}
              description="Try a shorter word, fewer filters, or browse all your memories."
              cta="Browse memories"
              to="/memories"
              secondaryCta="Clear search"
              onSecondary={resetAll}
            />
          ) : null}
          {searching && results.length > 0 ? (
            <p className="section-label pb-1">
              {results.length} {results.length === 1 ? "memory" : "memories"} found
            </p>
          ) : null}
          <div className="stagger-in space-y-3">
            {results.slice(0, 120).map((meal, index) => (
              <Link
                key={meal.id}
                to="/meal/$id"
                params={{ id: meal.id }}
                style={{ "--i": index } as CSSProperties}
                className="surface-card press flex items-center gap-4 p-4"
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
                  <p className="flex items-center gap-1.5 truncate text-[16px] font-bold">
                    <span className="truncate">{meal.mealName || "Saved meal"}</span>
                    {meal.favorite ? (
                      <Heart
                        className="size-3.5 shrink-0 text-[oklch(0.62_0.2_15)]"
                        fill="currentColor"
                      />
                    ) : null}
                  </p>
                  <p className="mt-1 truncate text-[13px] text-muted-foreground">
                    {formatDateLabel(meal.mealDate, {
                      month: "short",
                      day: "numeric",
                      ...(meal.mealDate.slice(0, 4) !== thisYear ? { year: "numeric" } : {}),
                    })}{" "}
                    · {formatTimeLabel(meal.mealTime)}
                    {meal.rating ? ` · ${"★".repeat(meal.rating)}` : ""}
                    {meal.price ? ` · Rp${new Intl.NumberFormat("id-ID").format(meal.price)}` : ""}
                    {meal.location ? ` · ${meal.location}` : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </Page>
    </AppShell>
  );
}
