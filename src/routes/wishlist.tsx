import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  Check,
  ClipboardPaste,
  AtSign,
  ExternalLink,
  Facebook,
  Instagram,
  Link2,
  Loader2,
  MapPin,
  Map as MapIcon,
  Music2,
  Plus,
  Sparkles,
  Trash2,
  Twitter,
  Undo2,
  UtensilsCrossed,
  Youtube,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { z } from "zod";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { SegmentedTabs } from "@/components/segmented-tabs";
import { toast } from "@/lib/feedback";
import { requestAddMeal } from "@/lib/add-meal";
import { cn } from "@/lib/utils";
import { previewLinkCloud } from "@/lib/link-preview-cloud";
import type { LinkSuggestion } from "@/lib/link-preview";
import {
  PLATFORM_LABELS,
  detectPlatform,
  linkHostLabel,
  normalizeUrl,
  parseSharedText,
  useWishlist,
  type WishlistItem,
  type WishlistPlatform,
} from "@/lib/wishlist";

const searchSchema = z.object({
  title: z.string().optional(),
  text: z.string().optional(),
  url: z.string().optional(),
});

export const Route = createFileRoute("/wishlist")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: "Want to try | Nomory" },
      {
        name: "description",
        content: "Save food and places you find on social media so you never forget them.",
      },
    ],
  }),
  component: WishlistPage,
});

const PLATFORM_STYLES: Record<WishlistPlatform, string> = {
  tiktok: "bg-foreground text-background",
  instagram: "bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white",
  youtube: "bg-[#FF0000] text-white",
  x: "bg-foreground text-background",
  facebook: "bg-[#1877F2] text-white",
  threads: "bg-foreground text-background",
  maps: "bg-leaf text-white",
  link: "bg-sky-soft text-sky",
};

const PLATFORM_ICONS: Record<WishlistPlatform, LucideIcon> = {
  tiktok: Music2,
  instagram: Instagram,
  youtube: Youtube,
  x: Twitter,
  facebook: Facebook,
  threads: AtSign,
  maps: MapIcon,
  link: Link2,
};

type Filter = "want" | "tried";

type PreviewState = { url: string; status: "loading" | "done" | "empty" };
type FilledField = "title" | "place" | "note";

async function fetchSuggestion(url: string): Promise<LinkSuggestion | null> {
  try {
    const res = await previewLinkCloud({ data: { url } });
    return res.suggestion;
  } catch {
    return null;
  }
}

function emptyDraft() {
  return { url: "", title: "", place: "", note: "", image: "" };
}

function WishlistPage() {
  const navigate = useNavigate();
  const shared = Route.useSearch();
  const { items, ready, saveItem, removeItem } = useWishlist();
  const [draft, setDraft] = useState(emptyDraft);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<Filter>("want");
  const [leaving, setLeaving] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [filled, setFilled] = useState<Set<FilledField>>(new Set());
  const [enriching, setEnriching] = useState<Set<string>>(new Set());
  const urlRef = useRef<HTMLInputElement>(null);

  // Prefill from the share sheet (PWA share target) or a deep link.
  useEffect(() => {
    const joined = [shared.text, shared.url].filter(Boolean).join(" ");
    if (!joined && !shared.title) return;
    const parsed = parseSharedText(joined);
    setDraft({
      url: parsed.url || normalizeUrl(shared.url ?? ""),
      title: (shared.title || parsed.caption).slice(0, 160),
      place: "",
      note: "",
      image: "",
    });
    setFormOpen(true);
    void navigate({ to: "/wishlist", search: {}, replace: true });
  }, [shared.text, shared.url, shared.title, navigate]);

  const counts = useMemo(
    () => ({
      want: items.filter((item) => item.status === "want").length,
      tried: items.filter((item) => item.status === "tried").length,
    }),
    [items],
  );
  const visible = items.filter((item) => item.status === filter);
  const draftUrl = normalizeUrl(draft.url);
  const draftPlatform = draftUrl ? detectPlatform(draftUrl) : null;
  const canSave = Boolean(draftUrl || draft.title.trim() || draft.place.trim());

  // Read the link's title, caption and thumbnail once it looks complete, and
  // fill only the fields the user hasn't typed in yet.
  useEffect(() => {
    if (!formOpen || !draftUrl) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setPreview({ url: draftUrl, status: "loading" });
      const suggestion = await fetchSuggestion(draftUrl);
      if (cancelled) return;
      if (!suggestion) {
        setPreview({ url: draftUrl, status: "empty" });
        return;
      }
      const changed = new Set<FilledField>();
      setDraft((prev) => {
        if (normalizeUrl(prev.url) !== draftUrl) return prev;
        const next = { ...prev, image: suggestion.image || prev.image };
        for (const field of ["title", "place", "note"] as const) {
          if (!prev[field].trim() && suggestion[field]) {
            next[field] = suggestion[field];
            changed.add(field);
          }
        }
        return next;
      });
      setFilled(changed);
      setPreview({ url: draftUrl, status: "done" });
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [draftUrl, formOpen]);

  useEffect(() => {
    if (filled.size === 0) return;
    const timer = window.setTimeout(() => setFilled(new Set()), 1400);
    return () => window.clearTimeout(timer);
  }, [filled]);

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast.info("Your clipboard is empty. Copy a link first.", { title: "Nothing to paste" });
        return;
      }
      const parsed = parseSharedText(text);
      setDraft((prev) => ({
        ...prev,
        url: parsed.url || prev.url,
        title: prev.title || parsed.caption.slice(0, 160),
      }));
      setFormOpen(true);
    } catch {
      setFormOpen(true);
      urlRef.current?.focus();
      toast.info("Long-press the link field and choose Paste.", { title: "Paste manually" });
    }
  };

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    const now = Date.now();
    const item: WishlistItem = {
      id: crypto.randomUUID(),
      url: draftUrl,
      title: draft.title.trim().slice(0, 160),
      place: draft.place.trim().slice(0, 160),
      note: draft.note.trim().slice(0, 1000),
      platform: draftUrl ? detectPlatform(draftUrl) : "link",
      status: "want",
      image: draftUrl ? draft.image : "",
      createdAt: now,
      updatedAt: now,
    };
    try {
      await saveItem(item);
      setDraft(emptyDraft());
      setFormOpen(false);
      setFilter("want");
      toast.success("We’ll keep it here until you try it.", { title: "Saved to Want to try" });
    } catch {
      toast.error("Couldn’t save this spot. Try again.", { title: "Not saved" });
    } finally {
      setSaving(false);
    }
  };

  const animateOut = (id: string, then: () => Promise<void>) => {
    setLeaving((prev) => new Set(prev).add(id));
    window.setTimeout(async () => {
      try {
        await then();
      } finally {
        setLeaving((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    }, 200);
  };

  const toggleTried = (item: WishlistItem) => {
    const nextStatus = item.status === "want" ? "tried" : "want";
    animateOut(item.id, async () => {
      try {
        await saveItem({ ...item, status: nextStatus, updatedAt: Date.now() });
        if (nextStatus === "tried") {
          toast.success("Nice! Add a photo to remember how it tasted.", {
            title: "Marked as tried",
          });
        }
      } catch {
        toast.error("Couldn’t update this spot. Try again.", { title: "Not updated" });
      }
    });
  };

  const enrich = async (item: WishlistItem) => {
    setEnriching((prev) => new Set(prev).add(item.id));
    try {
      const suggestion = await fetchSuggestion(item.url);
      if (!suggestion) {
        toast.info("This link doesn’t share its details. Add a name yourself.", {
          title: "Nothing to fill in",
        });
        return;
      }
      await saveItem({
        ...item,
        title: item.title || suggestion.title,
        place: item.place || suggestion.place,
        note: item.note || suggestion.note,
        image: suggestion.image || item.image || "",
        updatedAt: Date.now(),
      });
    } catch {
      toast.error("Couldn’t update this spot. Try again.", { title: "Not updated" });
    } finally {
      setEnriching((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const remove = (item: WishlistItem) => {
    animateOut(item.id, async () => {
      try {
        await removeItem(item.id);
      } catch {
        toast.error("Couldn’t remove this spot. Try again.", { title: "Not removed" });
      }
    });
  };

  return (
    <AppShell>
      <Page>
        <PageHeader
          title="Want to try"
          subtitle="Food you spotted online, saved before you forget."
          left={
            <button
              type="button"
              aria-label="Back"
              onClick={() =>
                window.history.length > 1 ? window.history.back() : navigate({ to: "/" })
              }
              className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
            >
              <ArrowLeft className="size-[19px]" strokeWidth={1.9} />
            </button>
          }
        />

        <section
          className="surface-card enter-card overflow-hidden p-4"
          aria-label="Save a new spot"
        >
          <div className="flex gap-2">
            <button
              type="button"
              onClick={pasteFromClipboard}
              className="primary-button press flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-[15px] font-bold text-accent-foreground"
            >
              <ClipboardPaste className="size-[18px]" strokeWidth={2} />
              Paste link
            </button>
            <button
              type="button"
              aria-expanded={formOpen}
              aria-controls="wishlist-form"
              onClick={() => {
                setFormOpen((open) => !open);
                if (!formOpen) window.setTimeout(() => urlRef.current?.focus(), 80);
              }}
              className="press grid size-12 shrink-0 place-items-center rounded-full bg-muted text-foreground"
              aria-label={formOpen ? "Hide form" : "Type it in"}
            >
              <Plus
                className={cn("size-5 transition-transform duration-300", formOpen && "rotate-45")}
                strokeWidth={2.2}
              />
            </button>
          </div>
          <p className="mt-3 text-center text-[12.5px] text-subtle">
            Tip: on your phone, tap Share on TikTok or Instagram and pick Nomory.
          </p>

          <div id="wishlist-form" className="note-reveal" data-open={formOpen}>
            <div>
              <div className="space-y-3 pt-4">
                <label className="block">
                  <span className="mb-1.5 flex items-center justify-between text-[13px] font-semibold text-muted-foreground">
                    Link
                    {draftPlatform ? (
                      <span
                        className={cn(
                          "pop-in rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                          PLATFORM_STYLES[draftPlatform],
                        )}
                      >
                        {PLATFORM_LABELS[draftPlatform]}
                      </span>
                    ) : null}
                  </span>
                  <input
                    ref={urlRef}
                    value={draft.url}
                    onChange={(event) => setDraft({ ...draft, url: event.target.value })}
                    onPaste={(event) => {
                      const text = event.clipboardData.getData("text");
                      const parsed = parseSharedText(text);
                      if (parsed.url && parsed.caption) {
                        event.preventDefault();
                        setDraft((prev) => ({
                          ...prev,
                          url: parsed.url,
                          title: prev.title || parsed.caption.slice(0, 160),
                        }));
                      }
                    }}
                    inputMode="url"
                    placeholder="https://vt.tiktok.com/…"
                    className="input-soft block h-12 w-full px-4 text-[15px]"
                  />
                </label>
                {preview && preview.url === draftUrl ? (
                  <LinkPreviewStrip
                    status={preview.status}
                    image={draft.image}
                    filledCount={filled.size}
                  />
                ) : null}
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold text-muted-foreground">
                    What looks good?
                  </span>
                  <input
                    value={draft.title}
                    maxLength={160}
                    onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                    placeholder="Mie gacoan level 3, croissant almond…"
                    className={cn(
                      "input-soft block h-12 w-full px-4 text-[15px]",
                      filled.has("title") && "field-filled",
                    )}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold text-muted-foreground">
                    Where
                  </span>
                  <input
                    value={draft.place}
                    maxLength={160}
                    onChange={(event) => setDraft({ ...draft, place: event.target.value })}
                    placeholder="Cafe name or area"
                    className={cn(
                      "input-soft block h-12 w-full px-4 text-[15px]",
                      filled.has("place") && "field-filled",
                    )}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold text-muted-foreground">
                    Note
                  </span>
                  <textarea
                    value={draft.note}
                    maxLength={1000}
                    onChange={(event) => setDraft({ ...draft, note: event.target.value })}
                    placeholder="Open till late, must order the sambal…"
                    rows={2}
                    className={cn(
                      "input-soft block w-full resize-none px-4 py-3 text-[15px]",
                      filled.has("note") && "field-filled",
                    )}
                  />
                </label>
                <button
                  type="button"
                  onClick={save}
                  disabled={!canSave || saving}
                  className="press flex h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground text-[15px] font-bold text-background disabled:opacity-40"
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Check className="size-4" />
                  )}
                  Save to list
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-6">
          <SegmentedTabs
            value={filter}
            onChange={setFilter}
            options={[
              { value: "want", label: `Want to try · ${counts.want}` },
              { value: "tried", label: `Tried · ${counts.tried}` },
            ]}
          />
        </div>

        <div className="mt-4 space-y-3" aria-live="polite">
          {!ready ? (
            <div className="grid place-items-center py-10">
              <Loader2 className="size-6 animate-spin text-accent" />
            </div>
          ) : null}
          {ready && visible.length === 0 ? (
            <EmptyState
              kind="wishlist"
              compact
              title={filter === "want" ? "Nothing saved yet" : "No tried spots yet"}
              description={
                filter === "want"
                  ? "Found something tasty on your feed? Paste the link here so you don’t forget it."
                  : "When you try a saved spot, tap “Tried it” and it moves here."
              }
            />
          ) : null}
          <ul className="stagger-in space-y-3" key={filter}>
            {visible.map((item, index) => (
              <li
                key={item.id}
                style={{ "--i": index } as CSSProperties}
                className={cn(leaving.has(item.id) && "list-item-out")}
              >
                <WishlistCard
                  item={item}
                  enriching={enriching.has(item.id)}
                  onEnrich={() => void enrich(item)}
                  onToggle={() => toggleTried(item)}
                  onRemove={() => remove(item)}
                />
              </li>
            ))}
          </ul>
        </div>
      </Page>
    </AppShell>
  );
}

function LinkPreviewStrip({
  status,
  image,
  filledCount,
}: {
  status: PreviewState["status"];
  image: string;
  filledCount: number;
}) {
  return (
    <div
      className="pop-in flex items-center gap-3 rounded-[18px] bg-muted/70 px-3 py-2.5"
      role="status"
      aria-live="polite"
    >
      {status === "loading" ? (
        <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-card">
          <Loader2 className="size-4 animate-spin text-accent" />
        </span>
      ) : image ? (
        <LinkThumb src={image} className="size-11 rounded-[12px]" />
      ) : (
        <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-card text-accent">
          <Sparkles className="size-4" strokeWidth={2} />
        </span>
      )}
      <p className="min-w-0 text-[13px] leading-snug text-muted-foreground">
        {status === "loading"
          ? "Reading the link…"
          : status === "empty"
            ? "This link doesn’t share its details. Fill them in below."
            : filledCount > 0
              ? "Filled in from the link. Edit anything you like."
              : "Got the link’s preview."}
      </p>
    </div>
  );
}

/** Remote thumbnails can expire or be blocked; hide them when they fail. */
function LinkThumb({ src, className }: { src: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("shrink-0 bg-muted object-cover", className)}
    />
  );
}

function WishlistCard({
  item,
  enriching,
  onEnrich,
  onToggle,
  onRemove,
}: {
  item: WishlistItem;
  enriching: boolean;
  onEnrich: () => void;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => {
    if (!confirmDelete) return;
    const timer = window.setTimeout(() => setConfirmDelete(false), 2600);
    return () => window.clearTimeout(timer);
  }, [confirmDelete]);
  const host = item.url ? linkHostLabel(item.url) : "";
  const PlatformIcon = PLATFORM_ICONS[item.platform];
  const tried = item.status === "tried";

  return (
    <article className="surface-card p-4">
      <div className="flex items-start gap-3">
        {item.image && !thumbFailed ? (
          <span className="relative shrink-0" aria-hidden>
            <img
              src={item.image}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setThumbFailed(true)}
              className="size-16 rounded-[16px] bg-muted object-cover"
            />
            <span
              className={cn(
                "absolute -bottom-1.5 -right-1.5 grid size-6 place-items-center rounded-full border-2 border-card",
                PLATFORM_STYLES[item.platform],
              )}
            >
              <PlatformIcon className="size-3" strokeWidth={2.4} />
            </span>
          </span>
        ) : (
          <span
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-[14px] text-[11px] font-extrabold",
              PLATFORM_STYLES[item.platform],
            )}
            aria-hidden
          >
            <PlatformIcon className="size-[20px]" strokeWidth={2} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className={cn("text-[16px] font-bold leading-snug", tried && "text-muted-foreground")}>
            {item.title || item.place || host || "Saved spot"}
          </p>
          {item.place && item.title ? (
            <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" strokeWidth={2} />
              <span className="truncate">{item.place}</span>
            </p>
          ) : null}
          {item.note ? (
            <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-snug text-muted-foreground">
              {item.note}
            </p>
          ) : null}
          <p className="mt-1.5 text-[12px] text-subtle">
            {PLATFORM_LABELS[item.platform]}
            {host ? ` · ${host}` : ""} ·{" "}
            {new Date(item.createdAt).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
            })}
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {item.url ? (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-[13.5px] font-bold text-foreground"
          >
            <ExternalLink className="size-4" strokeWidth={2} />
            Open
          </a>
        ) : null}
        {item.url && !item.title && !item.image ? (
          <button
            type="button"
            onClick={onEnrich}
            disabled={enriching}
            className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-sunny-soft px-4 text-[13.5px] font-bold text-foreground disabled:opacity-60"
          >
            {enriching ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" strokeWidth={2} />
            )}
            Get details
          </button>
        ) : null}
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            "press inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-bold",
            tried ? "bg-muted text-foreground" : "bg-leaf-soft text-leaf",
          )}
        >
          {tried ? <Undo2 className="size-4" /> : <Check className="size-4" strokeWidth={2.4} />}
          {tried ? "Not yet" : "Tried it"}
        </button>
        {tried ? (
          <button
            type="button"
            onClick={requestAddMeal}
            className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-[13.5px] font-bold text-accent"
          >
            <UtensilsCrossed className="size-4" strokeWidth={2} />
            Log meal
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => (confirmDelete ? onRemove() : setConfirmDelete(true))}
          aria-label={confirmDelete ? "Tap again to remove" : "Remove"}
          className={cn(
            "press ml-auto inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold transition-all duration-200",
            confirmDelete ? "bg-destructive px-4 text-destructive-foreground" : "text-subtle",
          )}
        >
          <Trash2 className="size-4" strokeWidth={2} />
          {confirmDelete ? "Remove?" : null}
        </button>
      </div>
    </article>
  );
}
