import type { ParsedLocation } from "@tanstack/react-router";

type LocationChange = {
  fromLocation?: ParsedLocation;
  toLocation: ParsedLocation;
  pathChanged: boolean;
};

const TABS = ["/", "/calendar", "/memories", "/profile"];
const PHOTO_STYLE_ID = "meal-photo-transition";

const mealIdOf = (pathname: string) => /^\/meal\/([^/]+)$/.exec(pathname)?.[1];
const historyIndex = (location: ParsedLocation) =>
  (location.state as { __TSR_index?: number }).__TSR_index ?? 0;

/**
 * Pair the photo in a list with the photo on the meal page, so the browser
 * grows one into the other. Only the meal being opened or closed gets the
 * name, because a name used twice on one page cancels the transition.
 */
function pairMealPhoto(id: string | undefined) {
  let style = document.getElementById(PHOTO_STYLE_ID);
  if (!style) {
    style = document.createElement("style");
    style.id = PHOTO_STYLE_ID;
    document.head.append(style);
  }
  style.textContent = id
    ? `[data-meal-photo="${CSS.escape(decodeURIComponent(id))}"] { view-transition-name: meal-photo; }`
    : "";
}

/** Tabs slide sideways, pages open forwards and close backwards. Styled in styles.css. */
export const pageTransition = {
  types: ({ fromLocation, toLocation, pathChanged }: LocationChange): string[] | false => {
    if (!fromLocation || !pathChanged) return false;
    const from = fromLocation.pathname;
    const to = toLocation.pathname;
    if (from === "/website" || to === "/website") return false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;

    pairMealPhoto(mealIdOf(to) ?? mealIdOf(from));

    const fromTab = TABS.indexOf(from);
    const toTab = TABS.indexOf(to);
    if (fromTab >= 0 && toTab >= 0) return [toTab > fromTab ? "tab-next" : "tab-prev"];
    return [historyIndex(toLocation) < historyIndex(fromLocation) ? "page-back" : "page-open"];
  },
};
