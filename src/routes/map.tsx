import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import maplibreCss from "maplibre-gl/dist/maplibre-gl.css?url";
import {
  ArrowLeft,
  ChevronDown,
  LocateFixed,
  MapPin,
  Navigation,
  Plus,
  Star,
  X,
} from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { FoodSticker } from "@/components/food-sticker";
import { MenuArt } from "@/components/menu-art";
import { requestAddMeal } from "@/lib/add-meal";
import { toast } from "@/lib/feedback";
import { formatDateLabel, mealThumb, toDateKey, useMeals, type Meal } from "@/lib/meals";
import { buildPins, groupPlaces, type MapPin as Pin, type Place } from "@/lib/places";
import { formatRupiah } from "@/lib/spending";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Food map | Nomory" },
      { name: "description", content: "See every place you’ve eaten on one map." },
    ],
    links: [{ rel: "stylesheet", href: maplibreCss }],
  }),
  component: MapPage,
});

type Range = "all" | "month" | "favorites";

// OpenFreeMap: free vector tiles from OpenStreetMap data, no API key or sign-up.
// https://openfreemap.org
const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";
// [longitude, latitude], roughly the middle of Indonesia.
const DEFAULT_CENTER: [number, number] = [118, -2.5];
const MAP_LOAD_TIMEOUT = 12_000;

function MapPage() {
  const navigate = useNavigate();
  const { meals, ready } = useMeals();
  const [range, setRange] = useState<Range>("all");
  const [activePin, setActivePin] = useState<Pin | null>(null);
  const [openPlace, setOpenPlace] = useState<string | null>(null);
  // Hide the map entirely if the device can't draw it or the tiles don't load;
  // the places list below still works on its own.
  const [mapAvailable, setMapAvailable] = useState(true);

  const filtered = useMemo(() => {
    if (range === "favorites") return meals.filter((meal) => meal.favorite);
    if (range === "month") {
      const prefix = toDateKey(new Date()).slice(0, 8);
      return meals.filter((meal) => meal.mealDate.startsWith(prefix));
    }
    return meals;
  }, [meals, range]);
  const pins = useMemo(() => buildPins(filtered), [filtered]);
  const places = useMemo(() => groupPlaces(filtered), [filtered]);

  return (
    <AppShell>
      <Page>
        <PageHeader
          title="Food map"
          subtitle="Every place your meals have taken you."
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

        <div
          className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
          role="group"
          aria-label="Show"
        >
          {(
            [
              ["all", "All time"],
              ["month", "This month"],
              ["favorites", "Favourites"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className="chip"
              aria-pressed={range === value}
              onClick={() => {
                setRange(value);
                setActivePin(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {mapAvailable ? (
          <FoodMap
            pins={pins}
            activePin={activePin}
            onSelect={setActivePin}
            onUnavailable={() => setMapAvailable(false)}
          />
        ) : null}

        {activePin ? <PinSheet pin={activePin} onClose={() => setActivePin(null)} /> : null}

        <section className="mt-6" aria-labelledby="places-title">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="places-title" className="text-[22px] font-bold">
              Your places
            </h2>
            <span className="text-[13px] font-semibold text-muted-foreground">
              {places.length} {places.length === 1 ? "place" : "places"}
            </span>
          </div>
          {ready && places.length === 0 ? (
            <EmptyState
              kind="map"
              compact
              title="No places yet"
              description="Add a location when you save a meal and your favourite spots collect here."
            />
          ) : null}
          <ul className="stagger-in space-y-3">
            {places.map((place, index) => (
              <li key={place.key} style={{ "--i": index } as CSSProperties}>
                <PlaceRow
                  place={place}
                  open={openPlace === place.key}
                  onToggle={() => setOpenPlace(openPlace === place.key ? null : place.key)}
                  onShowOnMap={() => {
                    const pin = pins.find((item) =>
                      item.meals.some((meal) => place.meals.includes(meal)),
                    );
                    if (pin) {
                      setActivePin(pin);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      </Page>
    </AppShell>
  );
}

function FoodMap({
  pins,
  activePin,
  onSelect,
  onUnavailable,
}: {
  pins: Pin[];
  activePin: Pin | null;
  onSelect: (pin: Pin) => void;
  onUnavailable: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const libRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = useRef<Map<string, Marker>>(new Map());
  const [loaded, setLoaded] = useState(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onUnavailableRef = useRef(onUnavailable);
  onUnavailableRef.current = onUnavailable;

  // MapLibre needs `window` and WebGL, so it is loaded only in the browser.
  useEffect(() => {
    let cancelled = false;
    let ready = false;
    const markers = markersRef.current;
    const giveUp = () => {
      if (cancelled || ready) return;
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      onUnavailableRef.current();
    };
    const timer = window.setTimeout(giveUp, MAP_LOAD_TIMEOUT);
    void import("maplibre-gl")
      .then((module) => {
        const maplibregl = (module.default ?? module) as typeof import("maplibre-gl");
        if (cancelled || !containerRef.current || mapRef.current) return;
        libRef.current = maplibregl;
        const map = new maplibregl.Map({
          container: containerRef.current,
          style: MAP_STYLE,
          center: DEFAULT_CENTER,
          zoom: 3.4,
          attributionControl: { compact: true },
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          cooperativeGestures: false,
        });
        map.touchZoomRotate.disableRotation();
        mapRef.current = map;
        map.once("load", () => {
          if (cancelled) return;
          ready = true;
          window.clearTimeout(timer);
          setLoaded(true);
        });
        // A style or tile failure before the first load means the map can't be shown.
        map.on("error", () => {
          if (!ready) giveUp();
        });
      })
      .catch(giveUp);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      for (const marker of markers.values()) marker.remove();
      markers.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync markers with pins.
  useEffect(() => {
    const maplibregl = libRef.current;
    const map = mapRef.current;
    if (!maplibregl || !map || !loaded) return;
    for (const marker of markersRef.current.values()) marker.remove();
    markersRef.current.clear();
    pins.forEach((pin, index) => {
      // MapLibre positions the outer element with a transform, so the pin's own
      // drop-in animation and active scale live on an inner element.
      const wrapper = document.createElement("div");
      wrapper.className = "food-pin-anchor";
      const label = pin.name || pin.meals[0]?.mealName || "Meal";
      wrapper.setAttribute("role", "button");
      wrapper.setAttribute("tabindex", "0");
      wrapper.setAttribute("aria-label", label);
      const element = document.createElement("div");
      element.className = "food-pin food-pin-in";
      element.style.setProperty("--i", String(index));
      const img = document.createElement("img");
      img.src = mealThumb(pin.meals[0]!);
      img.alt = "";
      element.appendChild(img);
      if (pin.meals.length > 1) {
        const count = document.createElement("span");
        count.className = "food-pin-count";
        count.textContent = String(pin.meals.length);
        element.appendChild(count);
      }
      wrapper.appendChild(element);
      wrapper.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelectRef.current(pin);
      });
      wrapper.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelectRef.current(pin);
        }
      });
      const marker = new maplibregl.Marker({ element: wrapper, anchor: "bottom" })
        .setLngLat([pin.longitude, pin.latitude])
        .addTo(map);
      markersRef.current.set(pin.key, marker);
    });
    if (pins.length === 1) {
      map.jumpTo({ center: [pins[0]!.longitude, pins[0]!.latitude], zoom: 15 });
    } else if (pins.length > 1) {
      const bounds = new maplibregl.LngLatBounds();
      for (const pin of pins) bounds.extend([pin.longitude, pin.latitude]);
      // Pins hang above their point, so leave more room at the top.
      map.fitBounds(bounds, {
        padding: { top: 84, bottom: 36, left: 48, right: 72 },
        maxZoom: 15,
        duration: 0,
      });
    } else {
      map.jumpTo({ center: DEFAULT_CENTER, zoom: 3.4 });
    }
  }, [pins, loaded]);

  // Highlight and fly to the active pin.
  useEffect(() => {
    const map = mapRef.current;
    for (const [key, marker] of markersRef.current) {
      const active = activePin?.key === key;
      const wrapper = marker.getElement();
      wrapper.style.zIndex = active ? "2" : "";
      const element = wrapper.querySelector<HTMLElement>(".food-pin");
      if (element) element.dataset["active"] = String(active);
    }
    if (map && loaded && activePin) {
      map.flyTo({
        center: [activePin.longitude, activePin.latitude],
        zoom: Math.max(map.getZoom(), 15),
        duration: 600,
      });
    }
  }, [activePin, loaded]);

  const locate = () => {
    const map = mapRef.current;
    if (!map || !("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (position) =>
        map.flyTo({
          center: [position.coords.longitude, position.coords.latitude],
          zoom: 15,
          duration: 800,
        }),
      () =>
        toast.error("Allow location access to see where you are.", {
          title: "Location unavailable",
        }),
      { timeout: 10_000 },
    );
  };

  return (
    <div className="food-map enter-card relative mt-4 overflow-hidden rounded-[28px] border border-border shadow-[var(--shadow-card)]">
      <div ref={containerRef} className="h-[52dvh] min-h-[320px] w-full" aria-label="Food map" />
      {!loaded ? (
        <div className="absolute inset-0 grid place-items-center bg-muted">
          <MapPin className="size-8 animate-bounce text-accent" />
        </div>
      ) : null}
      <div className="absolute right-3 top-3 z-[5] flex flex-col gap-2">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label="Zoom in"
          className="press grid size-10 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
        >
          <Plus className="size-4" />
        </button>
        <button
          type="button"
          onClick={locate}
          aria-label="Show my location"
          className="press grid size-10 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
        >
          <LocateFixed className="size-4" />
        </button>
      </div>
      {loaded && pins.length === 0 ? (
        <div className="pop-in absolute inset-x-4 bottom-4 z-[5] rounded-[22px] bg-card/95 p-4 text-center shadow-[var(--shadow-card)] backdrop-blur">
          <MenuArt name="food-map" className="float-soft mx-auto -mt-1 mb-1 size-16" />
          <p className="text-[15px] font-bold">No pins here yet</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Tap “Pin my current location” when you save a meal and it shows up on your map.
          </p>
          <button
            type="button"
            onClick={requestAddMeal}
            className="primary-button press mt-3 inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold text-accent-foreground"
          >
            <Plus className="size-4" /> Add a meal
          </button>
        </div>
      ) : null}
    </div>
  );
}

function PinSheet({ pin, onClose }: { pin: Pin; onClose: () => void }) {
  return (
    <section
      key={pin.key}
      className="surface-card sheet-in relative mt-3 p-4"
      aria-label={pin.name || "Selected place"}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="press absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-muted"
      >
        <X className="size-4" />
      </button>
      <p className="pr-10 text-[17px] font-bold">{pin.name || "Pinned spot"}</p>
      <p className="text-[13px] text-muted-foreground">
        {pin.meals.length} {pin.meals.length === 1 ? "meal" : "meals"} · last{" "}
        {formatDateLabel(pin.meals[0]!.mealDate, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </p>
      <MealStrip meals={pin.meals} />
      <a
        href={`https://www.google.com/maps/dir/?api=1&destination=${pin.latitude},${pin.longitude}`}
        target="_blank"
        rel="noopener noreferrer"
        className="press mt-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-[13px] font-bold"
      >
        <Navigation className="size-4" /> Directions
      </a>
    </section>
  );
}

function MealStrip({ meals }: { meals: Meal[] }) {
  return (
    <div className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1">
      {meals.slice(0, 12).map((meal) => (
        <Link
          key={meal.id}
          to="/meal/$id"
          params={{ id: meal.id }}
          className="press w-20 shrink-0 text-center"
        >
          <FoodSticker
            src={mealThumb(meal)}
            alt={meal.mealName || "Saved meal"}
            shape={meal.stickerShape}
            className="size-20"
            rounded="rounded-[20px]"
          />
          <p className="mt-1.5 truncate text-[12px] font-semibold">{meal.mealName || "Meal"}</p>
        </Link>
      ))}
    </div>
  );
}

function PlaceRow({
  place,
  open,
  onToggle,
  onShowOnMap,
}: {
  place: Place;
  open: boolean;
  onToggle: () => void;
  onShowOnMap: () => void;
}) {
  const pinned = place.latitude !== null;
  return (
    <article className="surface-card overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="press flex w-full items-center gap-3 p-4 text-left"
      >
        <span className="location-icon-tile size-11 shrink-0 rounded-[14px]">
          <MapPin className="size-5" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-bold">{place.name}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted-foreground">
            <span>
              {place.visits} {place.visits === 1 ? "visit" : "visits"}
            </span>
            {place.avgRating ? (
              <span className="inline-flex items-center gap-0.5">
                <Star className="size-3 text-sunny" fill="currentColor" />
                {place.avgRating.toFixed(1)}
              </span>
            ) : null}
            {place.totalSpent ? <span>{formatRupiah(place.totalSpent, true)}</span> : null}
          </p>
        </div>
        <ChevronDown
          className={cn(
            "size-5 shrink-0 text-subtle transition-transform duration-300",
            open && "rotate-180",
          )}
        />
      </button>
      <div className="note-reveal" data-open={open}>
        <div>
          <div className="border-t border-border/70 px-4 pb-4">
            <MealStrip meals={place.meals} />
            {pinned ? (
              <button
                type="button"
                onClick={onShowOnMap}
                className="press mt-2 inline-flex h-10 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-[13px] font-bold text-accent"
              >
                <MapPin className="size-4" /> Show on map
              </button>
            ) : (
              <p className="mt-2 text-[12.5px] text-subtle">
                Not pinned yet — edit a meal here and tap “Pin my current location”.
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
