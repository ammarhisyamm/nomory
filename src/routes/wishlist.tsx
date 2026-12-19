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

function emptyDraft() {
  return { url: "", title: "", place: "", note: "" };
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
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold text-muted-foreground">
                    What looks good?
                  </span>
                  <input
                    value={draft.title}
                    maxLength={160}
                    onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                    placeholder="Mie gacoan level 3, croissant almond…"
                    className="input-soft block h-12 w-full px-4 text-[15px]"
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
                    className="input-soft block h-12 w-full px-4 text-[15px]"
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
                    className="input-soft block w-full resize-none px-4 py-3 text-[15px]"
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

function WishlistCard({
  item,
  onToggle,
  onRemove,
}: {
  item: WishlistItem;
  onToggle: () => void;
  onRemove: () => void;
}) {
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
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-[14px] text-[11px] font-extrabold",
            PLATFORM_STYLES[item.platform],
          )}
          aria-hidden
        >
          <PlatformIcon className="size-[20px]" strokeWidth={2} />
        </span>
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
