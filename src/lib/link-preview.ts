// Turns a food link (TikTok, Instagram, Threads, YouTube, Maps, any page)
// into suggestions for the "Want to try" form. Pure helpers only, so they
// run on the server and in tests.
import type { WishlistPlatform } from "./wishlist-shared";

export type LinkMeta = {
  title: string;
  description: string;
  image: string;
  siteName: string;
  /** Account or channel name, when the source tells us (oEmbed). */
  author: string;
};

export type LinkSuggestion = {
  title: string;
  place: string;
  note: string;
  image: string;
};

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  "#39": "'",
};

export function decodeEntities(value: string) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    const lower = code.toLowerCase();
    if (lower.startsWith("#x")) return safeCodePoint(parseInt(lower.slice(2), 16), match);
    if (lower.startsWith("#")) return safeCodePoint(parseInt(lower.slice(1), 10), match);
    return ENTITIES[lower] ?? match;
  });
}

function safeCodePoint(code: number, fallback: string) {
  try {
    return Number.isFinite(code) ? String.fromCodePoint(code) : fallback;
  } catch {
    return fallback;
  }
}

function attr(tag: string, name: string) {
  const match = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return match ? decodeEntities(match[2] ?? match[3] ?? match[4] ?? "") : "";
}

/** Reads Open Graph / Twitter / standard meta tags from a page's HTML. */
export function parseHtmlMeta(html: string): LinkMeta {
  const head = html.slice(0, 400_000);
  const values = new Map<string, string>();
  for (const [tag] of head.matchAll(/<meta\b[^>]*>/gi)) {
    const key = (attr(tag, "property") || attr(tag, "name")).toLowerCase();
    const content = attr(tag, "content").trim();
    if (key && content && !values.has(key)) values.set(key, content);
  }
  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? "";
  const pick = (...keys: string[]) => keys.map((key) => values.get(key) ?? "").find(Boolean) ?? "";
  return {
    title: clean(pick("og:title", "twitter:title") || decodeEntities(titleTag)),
    description: clean(pick("og:description", "twitter:description", "description")),
    image: pick("og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"),
    siteName: clean(pick("og:site_name")),
    author: "",
  };
}

function clean(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

/** Drops hashtags, mentions and emoji-only noise from a caption. */
export function cleanCaption(value: string) {
  return value
    .replace(/(^|\s)[#@][^\s#@]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—|:•·]+|[\s\-–—|:•·]+$/g, "")
    .trim();
}

/** A short, title-like first line from a longer caption. */
export function captionTitle(caption: string, max = 80) {
  const text = cleanCaption(caption);
  if (!text) return "";
  const firstLine = text.split(/(?<=[.!?])\s|\s[|•]\s/)[0] ?? text;
  const candidate = firstLine.length >= 8 ? firstLine : text;
  if (candidate.length <= max) return candidate.replace(/[.!]+$/, "");
  const cut = candidate.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trim()}…`;
}

/** Place name from a Google Maps URL (…/maps/place/Name/@… or ?q=Name). */
export function mapsPlaceFromUrl(url: string) {
  try {
    const parsed = new URL(url);
    const place = /\/maps\/place\/([^/@]+)/.exec(parsed.pathname)?.[1];
    const raw = place ?? parsed.searchParams.get("q") ?? parsed.searchParams.get("query") ?? "";
    const name = decodeURIComponent(raw.replace(/\+/g, " ")).trim();
    // Coordinates alone ("-6.2,106.8") aren't a useful name.
    if (!name || /^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(name)) return "";
    return name.split(",")[0]!.trim().slice(0, 160);
  } catch {
    return "";
  }
}

/**
 * Social sites put the account in the title ("Ana (@ana) on Threads") and
 * the post text in the description. Returns the post text when it can.
 */
function postText(meta: LinkMeta) {
  const quoted = /[:"“]\s*["“]([\s\S]+?)["”]\s*\.?$/.exec(meta.description)?.[1];
  if (quoted) return quoted;
  const titleQuoted = /on (?:Instagram|Threads|X|Facebook)\s*:\s*["“]([\s\S]+?)["”]/i.exec(
    meta.title,
  )?.[1];
  if (titleQuoted) return titleQuoted;
  return meta.description;
}

const ACCOUNT_TITLE =
  /\bon (Instagram|Threads|TikTok|X|Twitter|Facebook)\b|^(Instagram|TikTok|Threads|Facebook|X)$|\(@[^)]+\)/i;
const GENERIC_TITLE = /^(Instagram|TikTok|Threads|Facebook|X|YouTube|Google Maps|Login|Log in)\b/i;

export function suggestFromMeta(
  meta: LinkMeta,
  platform: WishlistPlatform,
  finalUrl = "",
): LinkSuggestion {
  const image = /^https:\/\//i.test(meta.image) ? meta.image.slice(0, 2000) : "";

  if (platform === "maps") {
    const fromUrl = mapsPlaceFromUrl(finalUrl);
    const fromTitle = meta.title.replace(/\s*[·-]\s*Google Maps$/i, "").split(" · ")[0] ?? "";
    const place = fromUrl || (GENERIC_TITLE.test(fromTitle) ? "" : fromTitle.trim());
    const note = meta.description && meta.description !== place ? meta.description : "";
    return { title: "", place: place.slice(0, 160), note: note.slice(0, 300), image };
  }

  const social = platform !== "link" && platform !== "youtube";
  const text =
    social && (ACCOUNT_TITLE.test(meta.title) || !meta.title) ? postText(meta) : meta.title;
  const title = GENERIC_TITLE.test(text) && text.length < 24 ? "" : captionTitle(text);
  const fullCaption = cleanCaption(social ? postText(meta) : meta.description);
  // The note keeps the rest of the caption without repeating the title.
  const titleBase = title.replace(/…$/, "");
  const rest =
    titleBase && fullCaption.startsWith(titleBase)
      ? fullCaption.slice(titleBase.length).replace(/^[\s.!?,:;–—-]+/, "")
      : fullCaption;
  const note = rest.length >= 10 ? rest.slice(0, 300) : "";
  return { title: title.slice(0, 160), place: "", note, image };
}
