// Client-safe wishlist types and helpers (no server imports).

export type WishlistPlatform =
  "tiktok" | "instagram" | "youtube" | "x" | "facebook" | "threads" | "maps" | "link";

export type WishlistStatus = "want" | "tried";

export type WishlistItem = {
  id: string;
  url: string;
  title: string;
  place: string;
  note: string;
  platform: WishlistPlatform;
  status: WishlistStatus;
  /** Thumbnail from the link's preview (https only). */
  image?: string;
  createdAt: number;
  updatedAt: number;
};

export const WISHLIST_PLATFORMS: WishlistPlatform[] = [
  "tiktok",
  "instagram",
  "youtube",
  "x",
  "facebook",
  "threads",
  "maps",
  "link",
];

export const PLATFORM_LABELS: Record<WishlistPlatform, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  x: "X",
  facebook: "Facebook",
  threads: "Threads",
  maps: "Maps",
  link: "Link",
};

/** Normalises a pasted link; returns "" when it isn't an http(s) URL. */
export function normalizeUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    if (!url.hostname.includes(".")) return "";
    return url.toString();
  } catch {
    return "";
  }
}

export function detectPlatform(url: string): WishlistPlatform {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "link";
  }
  const is = (...domains: string[]) =>
    domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
  if (is("tiktok.com")) return "tiktok";
  if (is("instagram.com", "instagr.am")) return "instagram";
  if (is("youtube.com", "youtu.be")) return "youtube";
  if (is("x.com", "twitter.com")) return "x";
  if (is("facebook.com", "fb.watch", "fb.com")) return "facebook";
  if (is("threads.net", "threads.com")) return "threads";
  if (is("maps.app.goo.gl", "goo.gl") || (is("google.com") && url.includes("/maps"))) return "maps";
  return "link";
}

/**
 * Splits text shared from another app (e.g. a TikTok caption followed by
 * its link) into the first URL and the remaining caption.
 */
export function parseSharedText(text: string): { url: string; caption: string } {
  const match = /https?:\/\/[^\s]+/i.exec(text);
  if (!match) return { url: "", caption: text.trim() };
  const url = normalizeUrl(match[0].replace(/[),.]+$/, ""));
  const caption = `${text.slice(0, match.index)} ${text.slice(match.index + match[0].length)}`
    // Hashtags and mentions are noise for a "what looks good" title.
    .replace(/(^|\s)[#@][^\s#@]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return { url, caption };
}

export function linkHostLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
