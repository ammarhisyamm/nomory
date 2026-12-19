import assert from "node:assert/strict";
import test from "node:test";
import { getOnThisDay } from "../src/lib/on-this-day.ts";
import { buildRecap } from "../src/lib/recap.ts";
import { getBudgetStatus, getMonthSpending } from "../src/lib/spending.ts";
import { buildPins, groupPlaces } from "../src/lib/places.ts";
import { detectPlatform, normalizeUrl, parseSharedText } from "../src/lib/wishlist-shared.ts";

let seq = 0;
function meal(overrides = {}) {
  seq += 1;
  return {
    id: `m${seq}`,
    originalImage: "",
    processedImage: "",
    thumbnailImage: "",
    useOriginal: false,
    mealName: "",
    menuItems: [],
    mealType: "lunch",
    note: "",
    location: "",
    price: 0,
    rating: 0,
    mealDate: "2026-12-01",
    mealTime: "12:00",
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

test("on this day prefers past years, then months, then last week", () => {
  const now = new Date(2026, 11, 19);
  const lastYear = meal({ mealDate: "2025-12-19", mealName: "Soto" });
  const lastMonth = meal({ mealDate: "2026-11-19" });
  const lastWeek = meal({ mealDate: "2026-12-12" });
  assert.equal(getOnThisDay([lastWeek, lastMonth, lastYear], now)?.label, "1 year ago");
  assert.equal(getOnThisDay([lastWeek, lastMonth], now)?.label, "1 month ago");
  assert.equal(getOnThisDay([lastWeek], now)?.label, "1 week ago");
  assert.equal(getOnThisDay([meal({ mealDate: "2026-12-18" })], now), null);
  // The 31st has no match in a 30-day month and must not throw.
  assert.equal(getOnThisDay([meal({ mealDate: "2026-11-30" })], new Date(2026, 11, 31)), null);
});

test("recap summarises a month", () => {
  const meals = [
    meal({
      mealDate: "2026-11-01",
      mealName: "Mie ayam",
      location: "Bakmi GM",
      price: 30000,
      rating: 4,
    }),
    meal({
      mealDate: "2026-11-02",
      mealName: "Mie ayam",
      location: "Bakmi GM",
      price: 30000,
      rating: 5,
      favorite: true,
    }),
    meal({ mealDate: "2026-11-03", mealName: "Salad", mealType: "dinner", mealTime: "19:00" }),
    meal({ mealDate: "2026-11-10", mealName: "Soto" }),
    meal({ mealDate: "2026-10-31", mealName: "Outside" }),
  ];
  const recap = buildRecap(meals, { kind: "month", year: 2026, month: 10 });
  assert.equal(recap.totalMeals, 4);
  assert.equal(recap.daysLogged, 4);
  assert.equal(recap.longestStreak, 3);
  assert.equal(recap.topDish?.name, "Mie ayam");
  assert.equal(recap.topPlace?.place, "Bakmi GM");
  assert.equal(recap.topRated?.rating, 5);
  assert.equal(recap.totalSpent, 60000);
  assert.equal(recap.avgSpent, 30000);
  assert.equal(recap.favorites, 1);
});

test("spending totals and budget status", () => {
  const meals = [
    meal({ mealDate: "2026-12-01", price: 50000, location: "Warung A" }),
    meal({ mealDate: "2026-12-01", price: 25000, mealType: "drink", location: "warung a" }),
    meal({ mealDate: "2026-12-05", price: 0 }),
    meal({ mealDate: "2026-11-30", price: 99999 }),
  ];
  const month = getMonthSpending(meals, 2026, 11);
  assert.equal(month.total, 75000);
  assert.equal(month.paidMeals, 2);
  assert.equal(month.daily[0], 75000);
  assert.equal(month.daily.length, 31);
  assert.equal(month.topPlaces[0]?.visits, 2);
  const status = getBudgetStatus(100000, 75000, 2026, 11, new Date(2026, 11, 22));
  assert.equal(status?.remaining, 25000);
  assert.equal(status?.daysLeft, 10);
  assert.equal(status?.perDayLeft, 2500);
  assert.equal(status?.tone, "calm");
  assert.equal(getBudgetStatus(100000, 120000, 2026, 11)?.tone, "over");
  assert.equal(getBudgetStatus(0, 1, 2026, 11), null);
});

test("places group by name and pins merge nearby meals", () => {
  const a = meal({ location: "Home", latitude: -6.2, longitude: 106.8, rating: 4 });
  const b = meal({ location: "home", latitude: -6.20001, longitude: 106.80001, rating: 2 });
  const c = meal({ location: "Cafe", latitude: null, longitude: null });
  const places = groupPlaces([a, b, c]);
  assert.equal(places[0]?.name, "Home");
  assert.equal(places[0]?.visits, 2);
  assert.equal(places[0]?.avgRating, 3);
  assert.equal(buildPins([a, b, c]).length, 1);
  assert.equal(buildPins([a, b, c])[0]?.meals.length, 2);
});

test("shared links are parsed and classified", () => {
  assert.deepEqual(parseSharedText("Wajib coba!! https://vt.tiktok.com/ZS1/ #fyp"), {
    url: "https://vt.tiktok.com/ZS1/",
    caption: "Wajib coba!!",
  });
  assert.equal(detectPlatform("https://www.instagram.com/reel/abc"), "instagram");
  assert.equal(detectPlatform("https://youtu.be/abc"), "youtube");
  assert.equal(detectPlatform("https://not-tiktok.com/x"), "link");
  assert.equal(normalizeUrl("javascript:alert(1)"), "");
  assert.equal(normalizeUrl("tiktok.com/@a"), "https://tiktok.com/@a");
});
