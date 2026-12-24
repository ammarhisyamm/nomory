import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Loader2,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Share2,
  Star,
  Trash2,
  UserMinus,
  X,
} from "lucide-react";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { FoodSticker } from "@/components/food-sticker";
import {
  addMealsToAlbumCloud,
  inviteUrl,
  leaveAlbumCloud,
  removeMealFromAlbumCloud,
  removeMemberCloud,
  resetInviteCloud,
  useAlbum,
  type AlbumMeal,
} from "@/lib/albums";
import { toast } from "@/lib/feedback";
import { displayImage, formatDateLabel, mealThumb, useMeals } from "@/lib/meals";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/albums_/$id")({
  head: () => ({ meta: [{ title: "Shared album | Nomory" }] }),
  component: AlbumPage,
});

const AVATAR_TONES = [
  "bg-[oklch(0.93_0.05_50)]",
  "bg-[oklch(0.94_0.035_350)]",
  "bg-[oklch(0.95_0.03_80)]",
  "bg-[oklch(0.93_0.02_260)]",
  "bg-[oklch(0.94_0.025_160)]",
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

function AlbumPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading } = useAlbum(id);
  const album = data?.album ?? null;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selected, setSelected] = useState<AlbumMeal | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["album", id] }),
      queryClient.invalidateQueries({ queryKey: ["albums"] }),
    ]);

  const visibleMeals = useMemo(
    () => (album?.meals ?? []).filter((meal) => !filter || meal.addedBy === filter),
    [album, filter],
  );
  const toneFor = (userId: string) =>
    AVATAR_TONES[
      Math.max(0, album?.members.findIndex((member) => member.userId === userId) ?? 0) %
        AVATAR_TONES.length
    ]!;

  const leave = async () => {
    if (!album) return;
    const result = await leaveAlbumCloud({ data: { albumId: album.id } });
    if (!result.ok) {
      toast.error("Couldn’t leave this album. Try again.", { title: "Still here" });
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["albums"] });
    toast.success(result.deleted ? "The album was deleted for everyone." : "You left the album.", {
      title: result.deleted ? "Album deleted" : "Left album",
    });
    navigate({ to: "/albums" });
  };

  if (isLoading) {
    return (
      <AppShell>
        <Page>
          <div className="grid place-items-center py-24">
            <Loader2 className="size-7 animate-spin text-accent" />
          </div>
        </Page>
      </AppShell>
    );
  }

  if (!album) {
    return (
      <AppShell>
        <Page>
          <PageHeader title="Album" />
          <EmptyState
            kind="memories"
            title="Album not found"
            description="It may have been deleted, or you’re no longer a member."
            cta="Back to albums"
            to="/memories"
          />
        </Page>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Page>
        <PageHeader
          title={album.name}
          subtitle={`${album.members.length} ${album.members.length === 1 ? "member" : "members"} · ${album.meals.length} ${album.meals.length === 1 ? "meal" : "meals"}`}
          eyebrow={<p className="pop-in mb-1 text-[30px] leading-none">{album.emoji}</p>}
          left={
            <button
              type="button"
              aria-label="Back"
              onClick={() => navigate({ to: "/albums" })}
              className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
            >
              <ArrowLeft className="size-[19px]" strokeWidth={1.9} />
            </button>
          }
        />

        <section className="surface-card enter-card p-4" aria-label="Members">
          <div className="flex items-center justify-between gap-3">
            <div className="flex -space-x-2">
              {album.members.slice(0, 6).map((member, index) => (
                <span
                  key={member.userId}
                  title={member.name}
                  style={{ "--i": index } as CSSProperties}
                  className={cn(
                    "pop-in grid size-10 place-items-center rounded-full border-2 border-card text-[13px] font-semibold text-foreground",
                    toneFor(member.userId),
                  )}
                >
                  {initials(member.name)}
                </span>
              ))}
              {album.members.length > 6 ? (
                <span className="grid size-10 place-items-center rounded-full border-2 border-card bg-muted text-[12px] font-bold">
                  +{album.members.length - 6}
                </span>
              ) : null}
            </div>
            {album.isOwner ? (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-[13.5px] font-bold text-background"
              >
                <Share2 className="size-4" /> Invite
              </button>
            ) : null}
          </div>
          <div
            className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4"
            role="group"
            aria-label="Show meals from"
          >
            <button
              type="button"
              className="chip"
              aria-pressed={filter === null}
              onClick={() => setFilter(null)}
            >
              Everyone
            </button>
            {album.members.map((member) => (
              <button
                key={member.userId}
                type="button"
                className="chip"
                aria-pressed={filter === member.userId}
                onClick={() => setFilter(filter === member.userId ? null : member.userId)}
              >
                {member.isOwner ? <Crown className="size-3.5" /> : null}
                {member.isYou ? "You" : member.name.split(" ")[0]}
              </button>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="primary-button press mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold text-accent-foreground"
        >
          <Plus className="size-5" strokeWidth={2.2} /> Add my meals
        </button>

        {visibleMeals.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              kind="memories"
              compact
              title="No meals here yet"
              description="Add a few of your meals — everyone in the album will see them."
            />
          </div>
        ) : (
          <div className="stagger-in mt-5 grid grid-cols-3 gap-2.5" key={filter ?? "all"}>
            {visibleMeals.map((meal, index) => (
              <button
                key={meal.id}
                type="button"
                onClick={() => setSelected(meal)}
                style={{ "--i": index } as CSSProperties}
                className="press relative aspect-square min-w-0 text-left"
                aria-label={`${meal.mealName || "Meal"} by ${meal.addedByName}`}
              >
                <FoodSticker
                  src={displayImage(meal.thumbnail)}
                  alt=""
                  shape={meal.stickerShape}
                  className="size-full"
                  rounded="rounded-[20px]"
                />
                <span
                  className={cn(
                    "absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full border-2 border-card text-[10px] font-extrabold text-white",
                    toneFor(meal.addedBy),
                  )}
                >
                  {initials(meal.addedByName)}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => (confirmLeave ? void leave() : setConfirmLeave(true))}
            className={cn(
              "press inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-bold transition-colors",
              confirmLeave ? "bg-destructive text-destructive-foreground" : "text-muted-foreground",
            )}
          >
            {album.isOwner ? <Trash2 className="size-4" /> : <LogOut className="size-4" />}
            {confirmLeave
              ? album.isOwner
                ? "Tap again to delete for everyone"
                : "Tap again to leave"
              : album.isOwner
                ? "Delete album"
                : "Leave album"}
          </button>
        </div>

        {selected ? (
          <SharedMealSheet
            meal={selected}
            canRemove={selected.isYours || album.isOwner}
            onClose={() => setSelected(null)}
            onRemove={async () => {
              const result = await removeMealFromAlbumCloud({
                data: { albumId: album.id, mealId: selected.id },
              });
              if (result.ok) {
                setSelected(null);
                await refresh();
                toast.success("Removed from the album. It’s still in your diary.", {
                  title: "Removed",
                });
              } else {
                toast.error("Couldn’t remove it. Try again.", { title: "Not removed" });
              }
            }}
          />
        ) : null}

        {pickerOpen ? (
          <MealPicker
            alreadyShared={new Set(album.meals.map((meal) => meal.id))}
            onClose={() => setPickerOpen(false)}
            onAdd={async (mealIds) => {
              const result = await addMealsToAlbumCloud({ data: { albumId: album.id, mealIds } });
              if (!result.ok) {
                toast.error(result.error ?? "Try again.", { title: "Not added" });
                return;
              }
              setPickerOpen(false);
              await refresh();
              toast.success(
                `${result.added} ${result.added === 1 ? "meal" : "meals"} shared with the album.`,
                { title: "Added" },
              );
            }}
          />
        ) : null}

        {inviteOpen && album.isOwner ? (
          <InviteSheet
            albumId={album.id}
            albumName={album.name}
            code={album.inviteCode}
            members={album.members}
            onClose={() => setInviteOpen(false)}
            onChanged={refresh}
          />
        ) : null}
      </Page>
    </AppShell>
  );
}

function BottomSheet({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="modal-backdrop-in fixed inset-0 z-[110] flex items-end justify-center bg-background/60 backdrop-blur-[14px]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="sheet-in relative max-h-[88dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[32px] bg-background px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-16px_50px_oklch(0.32_0.05_55/0.2)]"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="press absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
        >
          <X className="size-5" />
        </button>
        {children}
      </section>
    </div>
  );
}

function SharedMealSheet({
  meal,
  canRemove,
  onClose,
  onRemove,
}: {
  meal: AlbumMeal;
  canRemove: boolean;
  onClose: () => void;
  onRemove: () => Promise<void>;
}) {
  const [removing, setRemoving] = useState(false);
  return (
    <BottomSheet label={meal.mealName || "Shared meal"} onClose={onClose}>
      <div className="flex flex-col items-center pt-4 text-center">
        <FoodSticker
          src={displayImage(meal.image)}
          alt={meal.mealName || "Shared meal"}
          shape={meal.stickerShape}
          className="size-52"
          rounded="rounded-[36px]"
        />
        <h2 className="mt-5 font-display text-[26px] font-extrabold leading-tight">
          {meal.mealName || "A shared meal"}
        </h2>
        <p className="mt-1 text-[13.5px] text-muted-foreground">
          by {meal.isYours ? "you" : meal.addedByName} ·{" "}
          {formatDateLabel(meal.mealDate, { day: "numeric", month: "short", year: "numeric" })}
        </p>
        {meal.rating ? (
          <div className="mt-2 flex gap-0.5 text-foreground" aria-label={`${meal.rating} out of 5`}>
            {Array.from({ length: 5 }, (_, index) => (
              <Star
                key={index}
                className="size-4"
                fill={index < meal.rating ? "currentColor" : "none"}
              />
            ))}
          </div>
        ) : null}
        {meal.location ? (
          <p className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold">
            <MapPin className="size-4" /> {meal.location}
          </p>
        ) : null}
        {meal.note ? (
          <p className="mt-3 max-w-sm text-[15px] leading-6 text-muted-foreground">“{meal.note}”</p>
        ) : null}
        {canRemove ? (
          <button
            type="button"
            disabled={removing}
            onClick={async () => {
              setRemoving(true);
              try {
                await onRemove();
              } finally {
                setRemoving(false);
              }
            }}
            className="press mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-muted px-5 text-[14px] font-bold text-muted-foreground disabled:opacity-60"
          >
            {removing ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            Remove from album
          </button>
        ) : null}
      </div>
    </BottomSheet>
  );
}

function MealPicker({
  alreadyShared,
  onClose,
  onAdd,
}: {
  alreadyShared: Set<string>;
  onClose: () => void;
  onAdd: (mealIds: string[]) => Promise<void>;
}) {
  const { meals } = useMeals();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const available = meals.filter((meal) => !alreadyShared.has(meal.id)).slice(0, 150);
  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 50) next.add(id);
      return next;
    });

  return (
    <BottomSheet label="Add my meals" onClose={onClose}>
      <h2 className="pr-12 font-display text-[24px] font-extrabold">Add my meals</h2>
      <p className="mt-1 text-[13.5px] text-muted-foreground">
        Everyone in the album will see the photo, name, place, rating and note.
      </p>
      {available.length === 0 ? (
        <p className="py-10 text-center text-[14px] text-muted-foreground">
          All your meals are already in this album.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {available.map((meal) => {
            const on = picked.has(meal.id);
            return (
              <button
                key={meal.id}
                type="button"
                onClick={() => toggle(meal.id)}
                aria-pressed={on}
                aria-label={meal.mealName || "Meal"}
                className="press relative aspect-square min-w-0"
              >
                <FoodSticker
                  src={mealThumb(meal)}
                  alt=""
                  className={cn("size-full transition-all duration-200", on && "scale-[0.92]")}
                  rounded="rounded-[18px]"
                />
                <span
                  className={cn(
                    "absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full border-2 border-card transition-all duration-200",
                    on ? "check-pop bg-accent text-accent-foreground" : "bg-card/70",
                  )}
                >
                  {on ? <Check className="size-4" strokeWidth={3} /> : null}
                </span>
                <span className="absolute inset-x-1 bottom-1 truncate rounded-full bg-card/85 px-2 py-0.5 text-[10.5px] font-bold backdrop-blur">
                  {formatDateLabel(meal.mealDate, { day: "numeric", month: "short" })}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <div className="sticky bottom-0 -mx-5 mt-4 bg-background/95 px-5 pt-3 backdrop-blur">
        <button
          type="button"
          disabled={picked.size === 0 || saving}
          onClick={async () => {
            setSaving(true);
            try {
              await onAdd([...picked]);
            } finally {
              setSaving(false);
            }
          }}
          className="primary-button press flex h-14 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold text-accent-foreground disabled:opacity-50"
        >
          {saving ? <Loader2 className="size-5 animate-spin" /> : <Plus className="size-5" />}
          {picked.size
            ? `Share ${picked.size} ${picked.size === 1 ? "meal" : "meals"}`
            : "Pick meals"}
        </button>
      </div>
    </BottomSheet>
  );
}

function InviteSheet({
  albumId,
  albumName,
  code,
  members,
  onClose,
  onChanged,
}: {
  albumId: string;
  albumName: string;
  code: string;
  members: { userId: string; name: string; isOwner: boolean; isYou: boolean }[];
  onClose: () => void;
  onChanged: () => Promise<unknown>;
}) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const link = inviteUrl(code);

  const share = async () => {
    const data = { title: `Join “${albumName}” on Nomory`, url: link };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copy();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy the link manually.", { title: "Couldn’t copy" });
    }
  };

  return (
    <BottomSheet label="Invite friends" onClose={onClose}>
      <h2 className="pr-12 font-display text-[24px] font-extrabold">Invite friends</h2>
      <p className="mt-1 text-[13.5px] text-muted-foreground">
        Anyone with this link and a Nomory account can join and see the album’s meals.
      </p>
      <div className="mt-4 flex items-center gap-2 rounded-[18px] border border-border bg-card p-2 pl-4">
        <p className="min-w-0 flex-1 truncate text-[14px] font-semibold">{link}</p>
        <button
          type="button"
          onClick={copy}
          className={cn(
            "press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold transition-colors",
            copied ? "bg-foreground text-background" : "bg-muted",
          )}
        >
          {copied ? <Check className="check-pop size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <button
        type="button"
        onClick={share}
        className="primary-button press mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold text-accent-foreground"
      >
        <Share2 className="size-5" /> Send invite
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const result = await resetInviteCloud({ data: { albumId } });
            if (!result.ok) throw new Error();
            await onChanged();
            toast.success("The old link no longer works.", { title: "New invite link" });
          } catch {
            toast.error("Couldn’t reset the link. Try again.", { title: "Link unchanged" });
          } finally {
            setBusy(false);
          }
        }}
        className="press mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-full text-[13.5px] font-bold text-muted-foreground"
      >
        <RefreshCw className={cn("size-4", busy && "animate-spin")} /> Reset invite link
      </button>

      <h3 className="mt-5 text-[15px] font-bold">Members</h3>
      <ul className="mt-2 divide-y divide-border/70">
        {members.map((member) => (
          <li key={member.userId} className="flex items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold">
              {member.name}
              {member.isYou ? " (you)" : ""}
            </span>
            {member.isOwner ? (
              <span className="inline-flex items-center gap-1 text-[12px] font-bold text-accent">
                <Crown className="size-3.5" /> Owner
              </span>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  const result = await removeMemberCloud({
                    data: { albumId, userId: member.userId },
                  });
                  if (result.ok) {
                    await onChanged();
                    toast.success(
                      "Their meals were removed from the album. Reset the link so they can’t rejoin.",
                      { title: "Member removed" },
                    );
                  }
                }}
                className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3 text-[12.5px] font-bold text-muted-foreground"
              >
                <UserMinus className="size-3.5" /> Remove
              </button>
            )}
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
