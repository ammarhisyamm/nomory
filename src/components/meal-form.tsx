import { Check, Loader2, LocateFixed, MapPin, MessageSquarePlus, Star, X } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/feedback";
import { MEAL_TYPES, useMeals, type Meal, type MealType } from "@/lib/meals";

export type MenuItemFormValue = { name: string; price: string };

export type MealFormValues = {
  mealName: string;
  menuItems: MenuItemFormValue[];
  mealType: MealType;
  mealDate: string;
  mealTime: string;
  note: string;
  location: string;
  price: string;
  rating: number;
  /** Pinned map position for the food map; null when not pinned. */
  latitude: number | null;
  longitude: number | null;
};

export function mealToForm(meal: Meal): MealFormValues {
  const items = meal.menuItems?.length
    ? meal.menuItems
    : meal.mealName
      ? [{ name: meal.mealName, price: meal.price }]
      : [{ name: "", price: 0 }];
  return {
    mealName: meal.mealName,
    menuItems: items.map((item) => ({
      name: item.name,
      price: item.price ? String(item.price) : "",
    })),
    mealType: meal.mealType,
    mealDate: meal.mealDate,
    mealTime: meal.mealTime,
    note: meal.note,
    location: meal.location || "",
    price: meal.price ? String(meal.price) : "",
    rating: meal.rating || 0,
    latitude: meal.latitude ?? null,
    longitude: meal.longitude ?? null,
  };
}

const fieldClass = "input-soft block h-12 w-full min-w-0 max-w-full px-4 text-[15px]";

function formatPrice(value: string) {
  if (!value) return "";
  return new Intl.NumberFormat("id-ID").format(Number(value));
}

export function MealForm({
  values,
  onChange,
}: {
  values: MealFormValues;
  onChange: (next: MealFormValues) => void;
}) {
  const [showNote, setShowNote] = useState(Boolean(values.note));
  const [locating, setLocating] = useState(false);
  const { meals } = useMeals();
  const pinned = values.latitude !== null && values.longitude !== null;
  // Places used before, most frequent first, with their last pinned position.
  const knownPlaces = useMemo(() => {
    const places = new Map<
      string,
      { name: string; count: number; latitude: number | null; longitude: number | null }
    >();
    for (const meal of meals) {
      const name = meal.location.trim();
      if (!name) continue;
      const entry = places.get(name.toLowerCase()) ?? {
        name,
        count: 0,
        latitude: null,
        longitude: null,
      };
      entry.count += 1;
      if (entry.latitude === null && meal.latitude != null && meal.longitude != null) {
        entry.latitude = meal.latitude;
        entry.longitude = meal.longitude;
      }
      places.set(name.toLowerCase(), entry);
    }
    return [...places.values()].sort((a, b) => b.count - a.count).slice(0, 30);
  }, [meals]);

  const changeLocation = (location: string) => {
    const known = knownPlaces.find(
      (place) => place.name.toLowerCase() === location.trim().toLowerCase(),
    );
    if (known && known.latitude !== null && !pinned) {
      onChange({ ...values, location, latitude: known.latitude, longitude: known.longitude });
      return;
    }
    onChange({ ...values, location });
  };

  const pinCurrentLocation = () => {
    if (!("geolocation" in navigator)) {
      toast.error("This browser can’t share your location.", { title: "Location unavailable" });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        onChange({
          ...values,
          latitude: Math.round(position.coords.latitude * 1e6) / 1e6,
          longitude: Math.round(position.coords.longitude * 1e6) / 1e6,
        });
      },
      (error) => {
        setLocating(false);
        toast.error(
          error.code === error.PERMISSION_DENIED
            ? "Allow location access for Nomory in your browser settings, then try again."
            : "We couldn’t find your location. Try again in a moment.",
          { title: "Location not pinned" },
        );
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
    );
  };
  const set = <K extends keyof MealFormValues>(key: K, value: MealFormValues[K]) =>
    onChange({ ...values, [key]: value });
  const updateMenuItem = (index: number, key: keyof MenuItemFormValue, value: string) => {
    const menuItems = values.menuItems.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [key]: value } : item,
    );
    onChange({
      ...values,
      menuItems,
      price: String(menuItems.reduce((total, item) => total + Number(item.price || 0), 0)),
    });
  };

  return (
    <div className="w-full min-w-0 space-y-5">
      <Field label="Meal title">
        <input
          className={fieldClass}
          value={values.mealName}
          placeholder="Salmon bowl"
          onChange={(e) => set("mealName", e.target.value)}
        />
      </Field>

      <Field label="Menu items">
        <div className="space-y-2">
          {values.menuItems.map((item, index) => (
            <div key={index} className="grid min-w-0 grid-cols-[minmax(0,1fr)_40px] gap-2">
              <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  className={`${fieldClass} min-w-0`}
                  value={item.name}
                  placeholder={`Menu ${index + 1}`}
                  aria-label={`Menu item ${index + 1} name`}
                  onChange={(e) => updateMenuItem(index, "name", e.target.value)}
                />
                <input
                  className={`${fieldClass} min-w-0`}
                  inputMode="numeric"
                  type="text"
                  value={formatPrice(item.price)}
                  placeholder="Price"
                  aria-label={`Menu item ${index + 1} price`}
                  onChange={(e) =>
                    updateMenuItem(index, "price", e.target.value.replace(/\D/g, ""))
                  }
                />
              </div>
              <button
                type="button"
                aria-label={`Remove menu item ${index + 1}`}
                disabled={values.menuItems.length === 1}
                onClick={() => {
                  const menuItems = values.menuItems.filter((_, itemIndex) => itemIndex !== index);
                  onChange({
                    ...values,
                    menuItems,
                    price: String(
                      menuItems.reduce((total, entry) => total + Number(entry.price || 0), 0),
                    ),
                  });
                }}
                className="press rounded-[14px] bg-muted text-lg text-muted-foreground disabled:opacity-30"
              >
                −
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => set("menuItems", [...values.menuItems, { name: "", price: "" }])}
            className="press text-[13px] font-bold text-accent"
          >
            + Add another menu item
          </button>
          <p className="text-[12px] text-muted-foreground">
            Total: {formatPrice(values.price) || "0"}
          </p>
        </div>
      </Field>

      <Field label="Meal type">
        <div className="grid min-w-0 grid-cols-2 gap-2">
          {MEAL_TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              onClick={() => set("mealType", type.value)}
              data-selected={values.mealType === type.value}
              className={cn(
                "meal-type-option press relative text-[13.5px] font-semibold",
                values.mealType === type.value ? "text-accent" : "text-muted-foreground",
              )}
            >
              <span>{type.label}</span>
              {values.mealType === type.value ? (
                <Check className="absolute top-3 right-3 size-4 text-accent" strokeWidth={2.5} />
              ) : null}
            </button>
          ))}
        </div>
      </Field>

      <div className="grid w-full min-w-0 grid-cols-1 gap-5">
        <Field label="Date">
          <input
            type="date"
            className={fieldClass}
            value={values.mealDate}
            onChange={(e) => set("mealDate", e.target.value)}
          />
        </Field>
        <Field label="Time">
          <input
            type="time"
            className={fieldClass}
            value={values.mealTime}
            onChange={(e) => set("mealTime", e.target.value)}
          />
        </Field>
      </div>

      <div className="grid w-full min-w-0 grid-cols-1 gap-3">
        <Field label="Rating">
          <div
            className="flex h-12 items-center gap-1 rounded-[14px] border border-input bg-card px-3 shadow-[var(--shadow-card)]"
            role="radiogroup"
            aria-label="Rate this meal"
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                role="radio"
                data-sound={`note-${star}`}
                aria-checked={values.rating === star}
                aria-label={`${star} out of 5 stars`}
                onClick={() => set("rating", values.rating === star ? 0 : star)}
                className="press rounded-full p-1 text-foreground focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Star className="size-5" fill={star <= values.rating ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
        </Field>
      </div>

      <div>
        <button
          type="button"
          aria-expanded={showNote}
          onClick={() => setShowNote(!showNote)}
          className="press inline-flex h-10 items-center gap-2 rounded-full bg-muted px-4 text-[13.5px] font-semibold text-muted-foreground"
        >
          <MessageSquarePlus className="size-4" />
          {showNote ? "Hide note" : "Add a note"}
        </button>
        <div className="note-reveal" data-open={showNote} aria-hidden={!showNote}>
          <textarea
            rows={3}
            tabIndex={showNote ? 0 : -1}
            className="input-soft mt-3 block min-h-24 w-full min-w-0 max-w-full resize-y px-4 py-3 text-[15px] leading-[1.45]"
            placeholder="What do you want to remember?"
            value={values.note}
            onChange={(e) => set("note", e.target.value)}
          />
        </div>
      </div>

      <Field label="Location">
        <div className="relative w-full min-w-0">
          <span className="form-location-icon pointer-events-none absolute top-1/2 left-3 size-8 -translate-y-1/2 rounded-[10px]">
            <MapPin className="size-[16px]" strokeWidth={2.1} />
          </span>
          <input
            className={`${fieldClass} pl-11`}
            placeholder="Home, cafe, or restaurant"
            value={values.location}
            onChange={(e) => changeLocation(e.target.value)}
            maxLength={160}
            list="nomory-known-places"
            autoComplete="off"
          />
          <datalist id="nomory-known-places">
            {knownPlaces.map((place) => (
              <option key={place.name} value={place.name} />
            ))}
          </datalist>
        </div>
        <div className="mt-2 flex min-h-10 items-center">
          {pinned ? (
            <span className="pop-in inline-flex h-9 items-center gap-1.5 rounded-full bg-muted pl-3 pr-1 text-[13px] font-bold text-foreground">
              <Check className="size-4" strokeWidth={2.4} />
              Pinned on your food map
              <button
                type="button"
                aria-label="Remove map pin"
                onClick={() => onChange({ ...values, latitude: null, longitude: null })}
                className="press grid size-7 place-items-center rounded-full hover:bg-foreground/10"
              >
                <X className="size-3.5" strokeWidth={2.4} />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={pinCurrentLocation}
              disabled={locating}
              className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3 text-[13px] font-bold text-muted-foreground disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LocateFixed className="size-4" strokeWidth={2} />
              )}
              {locating ? "Finding you…" : "Pin my current location"}
            </button>
          )}
        </div>
      </Field>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="w-full min-w-0">
      <p className="mb-2 text-[13px] font-bold text-foreground">{label}</p>
      {children}
    </div>
  );
}
