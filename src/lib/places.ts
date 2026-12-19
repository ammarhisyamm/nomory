import type { Meal } from "./meals";

export type Place = {
  key: string;
  name: string;
  meals: Meal[];
  visits: number;
  avgRating: number;
  totalSpent: number;
  lastVisit: string;
  latitude: number | null;
  longitude: number | null;
};

export type MapPin = {
  key: string;
  latitude: number;
  longitude: number;
  meals: Meal[];
  name: string;
};

/** Groups meals by their typed location, newest visit first. */
export function groupPlaces(meals: Meal[]): Place[] {
  const map = new Map<string, Place>();
  for (const meal of meals) {
    const name = meal.location.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const place =
      map.get(key) ??
      ({
        key,
        name,
        meals: [],
        visits: 0,
        avgRating: 0,
        totalSpent: 0,
        lastVisit: meal.mealDate,
        latitude: null,
        longitude: null,
      } satisfies Place);
    place.meals.push(meal);
    place.visits += 1;
    place.totalSpent += meal.price || 0;
    if (meal.mealDate > place.lastVisit) place.lastVisit = meal.mealDate;
    if (place.latitude === null && meal.latitude != null && meal.longitude != null) {
      place.latitude = meal.latitude;
      place.longitude = meal.longitude;
    }
    map.set(key, place);
  }
  for (const place of map.values()) {
    const rated = place.meals.filter((meal) => meal.rating > 0);
    place.avgRating = rated.length
      ? rated.reduce((sum, meal) => sum + meal.rating, 0) / rated.length
      : 0;
    place.meals.sort((a, b) => b.mealDate.localeCompare(a.mealDate));
  }
  return [...map.values()].sort(
    (a, b) => b.visits - a.visits || b.lastVisit.localeCompare(a.lastVisit),
  );
}

/**
 * Builds map pins from meals that have coordinates. Meals within ~50m of
 * each other share one pin so a favourite warung shows as a single stack.
 */
export function buildPins(meals: Meal[]): MapPin[] {
  const pins: MapPin[] = [];
  for (const meal of meals) {
    if (meal.latitude == null || meal.longitude == null) continue;
    const near = pins.find(
      (pin) =>
        Math.abs(pin.latitude - meal.latitude!) < 0.0005 &&
        Math.abs(pin.longitude - meal.longitude!) < 0.0005,
    );
    if (near) {
      near.meals.push(meal);
      if (!near.name && meal.location.trim()) near.name = meal.location.trim();
    } else {
      pins.push({
        key: meal.id,
        latitude: meal.latitude,
        longitude: meal.longitude,
        meals: [meal],
        name: meal.location.trim(),
      });
    }
  }
  for (const pin of pins) pin.meals.sort((a, b) => b.mealDate.localeCompare(a.mealDate));
  return pins;
}
