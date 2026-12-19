// Fetches a pasted food link on the server and suggests a title, place,
// note and thumbnail for the "Want to try" form. Best effort: any failure
// just returns no suggestion and the user fills the form in by hand.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getCloudEnv } from "./cloud-env";
import { getSessionUser } from "./auth-server";
import { enforceRateLimit } from "./rate-limit";
import { detectPlatform, normalizeUrl } from "./wishlist-shared";
import { parseHtmlMeta, suggestFromMeta, type LinkMeta, type LinkSuggestion } from "./link-preview";

const USER_AGENT = "Mozilla/5.0 (compatible; NomoryLinkPreview/1.0; +https://nomory.site)";
const TIMEOUT_MS = 6000;
const MAX_HTML_BYTES = 600_000;

/** Only public web hosts; no IP literals, localhost or internal names. */
function isPublicHost(url: URL) {
  const host = url.hostname.toLowerCase();
  if (!host.includes(".")) return false;
  if (/^\d+(\.\d+){3}$/.test(host) || host.includes(":") || host.startsWith("[")) return false;
  return !/(^|\.)(localhost|local|internal|lan|home|corp)$/.test(host);
}

async function readText(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  while (bytes < MAX_HTML_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    text += decoder.decode(value, { stream: true });
    // The tags we need live in <head>.
    if (text.includes("</head>")) break;
  }
  await reader.cancel().catch(() => undefined);
  return text;
}

async function fetchPage(url: string) {
  const response = await fetch(url, {
    redirect: "follow",
    headers: { "user-agent": USER_AGENT, accept: "text/html,application/xhtml+xml" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const type = response.headers.get("content-type") ?? "";
  const html = response.ok && type.includes("html") ? await readText(response) : "";
  if (!html) await response.body?.cancel().catch(() => undefined);
  return { finalUrl: response.url || url, html };
}

type OEmbed = { title?: string; author_name?: string; thumbnail_url?: string };

async function fetchOEmbed(endpoint: string, url: string): Promise<LinkMeta | null> {
  const response = await fetch(`${endpoint}${encodeURIComponent(url)}`, {
    headers: { "user-agent": USER_AGENT, accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as OEmbed;
  if (!data.title && !data.thumbnail_url) return null;
  return {
    title: data.title ?? "",
    description: data.title ?? "",
    image: data.thumbnail_url ?? "",
    siteName: "",
    author: data.author_name ?? "",
  };
}

const OEMBED: Partial<Record<ReturnType<typeof detectPlatform>, string>> = {
  tiktok: "https://www.tiktok.com/oembed?url=",
  youtube: "https://www.youtube.com/oembed?format=json&url=",
};

async function preview(url: string): Promise<LinkSuggestion | null> {
  const platform = detectPlatform(url);
  const endpoint = OEMBED[platform];
  if (endpoint) {
    const direct = await fetchOEmbed(endpoint, url).catch(() => null);
    if (direct) return suggestFromMeta(direct, platform, url);
  }
  const page = await fetchPage(url);
  // Short links (vt.tiktok.com, youtu.be, maps.app.goo.gl) resolve to the
  // full URL first; oEmbed often only knows the full one.
  if (endpoint && page.finalUrl !== url) {
    const resolved = await fetchOEmbed(endpoint, page.finalUrl).catch(() => null);
    if (resolved) return suggestFromMeta(resolved, platform, page.finalUrl);
  }
  if (!page.html && platform !== "maps") return null;
  const suggestion = suggestFromMeta(parseHtmlMeta(page.html), platform, page.finalUrl);
  return suggestion.title || suggestion.place || suggestion.note || suggestion.image
    ? suggestion
    : null;
}

export const previewLinkCloud = createServerFn({ method: "POST" })
  .validator(z.object({ url: z.string().max(2000) }))
  .handler(async ({ data }): Promise<{ suggestion: LinkSuggestion | null }> => {
    const user = await getSessionUser();
    if (!user) return { suggestion: null };
    const normalized = normalizeUrl(data.url);
    if (!normalized) return { suggestion: null };
    const url = new URL(normalized);
    if (!isPublicHost(url)) return { suggestion: null };
    const env = getCloudEnv();
    if (
      env.DB &&
      !(await enforceRateLimit(env.DB, "link-preview", user.id, 60, 10 * 60_000)).allowed
    )
      return { suggestion: null };
    try {
      return { suggestion: await preview(url.toString()) };
    } catch {
      return { suggestion: null };
    }
  });
