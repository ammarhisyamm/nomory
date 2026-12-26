import {
  Coffee,
  Cookie,
  CupSoda,
  Loader2,
  LocateFixed,
  MapPin,
  Moon,
  Plus,
  Star,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import {
  DateField,
  FieldGroup,
  FormSection,
  NoteField,
  PriceField,
  TextField,
  TimeField,
  formatDigits,
} from "@/components/field";
import { SuccessSeal } from "@/components/success-seal";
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

const TYPE_ICONS: Record<MealType, LucideIcon> = {
  breakfast: Coffee,
  lunch: Sun,
  dinner: Moon,
  snack: Cookie,
  drink: CupSoda,
};

const RATING_WORDS = ["Tap a star", "Not for me", "It was okay", "Good", "Really good", "Loved it"];

export function MealForm({
  values,
  onChange,
}: {
  values: MealFormValues;
  onChange: (next: MealFormValues) => void;
}) {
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

  const removeMenuItem = (index: number) => {
    const menuItems = values.menuItems.filter((_, itemIndex) => itemIndex !== index);
    onChange({
      ...values,
      menuItems,
      price: String(menuItems.reduce((total, item) => total + Number(item.price || 0), 0)),
    });
  };

  // Usual places first; once something is typed, only the ones that match it.
  const typed = values.location.trim().toLowerCase();
  const suggestions = knownPlaces
    .filter(({ name }) => name.toLowerCase() !== typed && name.toLowerCase().includes(typed))
    .slice(0, 5);

  return (
    <div className="w-full min-w-0 space-y-7">
      <TextField
        label="What did you eat?"
        value={values.mealName}
        placeholder="Salmon bowl"
        autoComplete="off"
        clearable
        onValueChange={(mealName) => set("mealName", mealName)}
      />

      <FormSection title="Which meal?">
        <div
          className="meal-types"
          role="radiogroup"
          aria-label="Meal type"
          style={
            {
              "--at": MEAL_TYPES.findIndex((type) => type.value === values.mealType),
            } as CSSProperties
          }
        >
          {MEAL_TYPES.map(({ value, label }) => {
            const Icon = TYPE_ICONS[value];
            return (
              <button
                key={value}
                type="button"
                role="radio"
                data-sound="tab"
                aria-checked={values.mealType === value}
                onClick={() => set("mealType", value)}
              >
                <Icon className="size-[21px]" strokeWidth={1.6} aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </FormSection>

      <FormSection title="How was it?" aside={RATING_WORDS[values.rating]}>
        <div className="star-input" role="radiogroup" aria-label="Rate this meal">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              role="radio"
              data-sound={`note-${star}`}
              data-on={star <= values.rating}
              aria-checked={values.rating === star}
              aria-label={`${star} out of 5 stars`}
              style={{ "--i": star } as CSSProperties}
              onClick={() => set("rating", values.rating === star ? 0 : star)}
            >
              <Star fill={star <= values.rating ? "currentColor" : "none"} strokeWidth={1.5} />
            </button>
          ))}
        </div>
      </FormSection>

      <FieldGroup columns>
        <DateField
          label="Date"
          value={values.mealDate}
          placeholder="Pick a day"
          onValueChange={(mealDate) => set("mealDate", mealDate)}
        />
        <TimeField
          label="Time"
          value={values.mealTime}
          placeholder="Pick a time"
          onValueChange={(mealTime) => set("mealTime", mealTime)}
        />
      </FieldGroup>

      <div>
        <TextField
          label="Where"
          icon={<MapPin className="size-[19px]" strokeWidth={1.7} />}
          placeholder="Home, cafe or restaurant"
          value={values.location}
          onValueChange={changeLocation}
          maxLength={160}
          autoComplete="off"
          clearable
        />
        <div className="no-scrollbar -mx-1 mt-2 flex gap-2 overflow-x-auto p-1">
          {pinned ? (
            <span className="pop-in inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-muted pr-1 pl-3 text-[13.5px] font-medium">
              <SuccessSeal animated className="size-[18px]" />
              On your food map
              <button
                type="button"
                aria-label="Remove map pin"
                onClick={() => onChange({ ...values, latitude: null, longitude: null })}
                className="press grid size-8 place-items-center rounded-full text-muted-foreground"
              >
                <X className="size-3.5" strokeWidth={2} />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={pinCurrentLocation}
              disabled={locating}
              className="chip !min-h-10"
            >
              {locating ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LocateFixed className="size-4" strokeWidth={1.7} />
              )}
              {locating ? "Finding you…" : "Pin where I am"}
            </button>
          )}
          {suggestions.map((place) => (
            <button
              key={place.name}
              type="button"
              className="chip !min-h-10"
              onClick={() => changeLocation(place.name)}
            >
              {place.name}
            </button>
          ))}
        </div>
      </div>

      <FormSection
        title="What did you order?"
        aside={Number(values.price) > 0 ? `Total Rp${formatDigits(values.price)}` : "Optional"}
      >
        <FieldGroup>
          {values.menuItems.map((item, index) => (
            <div key={index} className="menu-row">
              <TextField
                label={`Item ${index + 1}`}
                value={item.name}
                placeholder="Dish or drink"
                autoComplete="off"
                onValueChange={(name) => updateMenuItem(index, "name", name)}
              />
              <PriceField
                label="Price"
                value={item.price}
                placeholder="0"
                onValueChange={(price) => updateMenuItem(index, "price", price)}
              />
              {values.menuItems.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Remove menu item ${index + 1}`}
                  data-sound="remove"
                  onClick={() => removeMenuItem(index)}
                  className="field-button self-center"
                >
                  <X className="size-4" strokeWidth={1.9} />
                </button>
              ) : null}
            </div>
          ))}
          <button
            type="button"
            onClick={() => set("menuItems", [...values.menuItems, { name: "", price: "" }])}
            className="field-add"
          >
            <Plus className="size-[18px]" strokeWidth={1.8} />
            Add another item
          </button>
        </FieldGroup>
      </FormSection>

      <NoteField
        label="Note"
        placeholder="What do you want to remember?"
        value={values.note}
        onValueChange={(note) => set("note", note)}
      />
    </div>
  );
}
