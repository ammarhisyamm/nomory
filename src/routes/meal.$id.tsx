import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  Crop,
  Heart,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Share2,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "@/lib/feedback";
import { AppShell, Page, PageHeader } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { FoodSticker } from "@/components/food-sticker";
import { PageLoadingState } from "@/components/loading-state";
import { MealForm, mealToForm, type MealFormValues } from "@/components/meal-form";
import { PhotoStudio, type StudioResult } from "@/components/photo-studio";
import { processPhoto } from "@/lib/image";
import { shareMealCard } from "@/lib/share-card";
import {
  MEAL_TYPES,
  formatDateLabel,
  formatTimeLabel,
  mealImage,
  mealImageFallback,
  mealImageOriginal,
  useMeals,
  type Meal,
} from "@/lib/meals";
import { ConfirmSheet } from "@/components/sheet";
import { useGoBack } from "@/hooks/use-go-back";
import { formatRupiah } from "@/lib/spending";
import { playSound } from "@/lib/sound";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/meal/$id")({
  head: () => ({
    meta: [
      { title: "Meal — Nomory" },
      { name: "description", content: "A saved meal in your Nomory food diary." },
      { property: "og:title", content: "Meal — Nomory" },
      {
        property: "og:description",
        content: "A saved meal in your visual food diary.",
      },
    ],
  }),
  component: MealDetailPage,
});

function MealDetailPage() {
  const { id } = Route.useParams();
  const goBack = useGoBack("/memories");
  const { ready, getMeal, saveMeal, removeMeal } = useMeals();
  const meal = getMeal(id);

  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState<MealFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [favoriteOverride, setFavoriteOverride] = useState<boolean | null>(null);
  const [heartBurst, setHeartBurst] = useState(0);
  const [ratingOverride, setRatingOverride] = useState<number | null>(null);
  const [rateCount, setRateCount] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!ready) {
    return (
      <AppShell>
        <Page>
          <PageLoadingState label="Loading your meal…" rows={1} />
        </Page>
      </AppShell>
    );
  }

  if (!meal) {
    return (
      <AppShell>
        <Page>
          <PageHeader title="Meal" />
          <EmptyState
            title="Meal not found"
            description="This memory may have been deleted or isn’t available on this device."
            cta="Back to today"
            to="/"
          />
        </Page>
      </AppShell>
    );
  }

  const typeLabel = MEAL_TYPES.find((t) => t.value === meal.mealType)?.label ?? "Meal";
  const framed = Boolean(meal.stickerShape && meal.stickerShape !== "rounded");
  const startEdit = () => {
    setValues(mealToForm(meal));
    setEditing(true);
    window.scrollTo(0, 0);
  };

  const saveEdit = async () => {
    if (!meal || !values) return;
    setSaving(true);
    try {
      const updated: Meal = {
        ...meal,
        mealName: values.mealName.trim(),
        menuItems: values.menuItems
          .filter((item) => item.name.trim())
          .map((item) => ({ name: item.name.trim(), price: Number(item.price) || 0 })),
        mealType: values.mealType,
        mealDate: values.mealDate,
        mealTime: values.mealTime,
        note: values.note.trim(),
        location: values.location.trim(),
        price: Number(values.price) || 0,
        rating: values.rating,
        latitude: values.latitude,
        longitude: values.longitude,
        updatedAt: Date.now(),
      };
      await saveMeal(updated);
      setEditing(false);
      toast.success("Your changes are saved.", { title: "Memory updated" });
    } catch {
      toast.error("Couldn’t save your changes. Try again.", { title: "Memory not updated" });
    } finally {
      setSaving(false);
    }
  };

  const changePhoto = async (file: File | undefined) => {
    if (!meal || !file) return;
    setReplacing(true);
    try {
      const photo = await processPhoto(file);
      await saveMeal({
        ...meal,
        originalImage: photo.original,
        processedImage: photo.processed,
        thumbnailImage: photo.thumbnail,
        useOriginal: false,
        updatedAt: Date.now(),
      });
      toast.success("Your new photo is ready to view.", { title: "Photo updated" });
    } catch {
      toast.error("Couldn’t upload this photo. Try again.", { title: "Photo not updated" });
    } finally {
      setReplacing(false);
    }
  };

  const isFavorite = favoriteOverride ?? Boolean(meal.favorite);
  const toggleFavorite = async () => {
    const next = !isFavorite;
    setFavoriteOverride(next);
    if (next) setHeartBurst((count) => count + 1);
    try {
      await saveMeal({ ...meal, favorite: next, updatedAt: Date.now() });
    } catch {
      toast.error("Couldn’t update your favourites. Try again.", { title: "Not updated" });
    } finally {
      setFavoriteOverride(null);
    }
  };

  const rating = ratingOverride ?? meal.rating;
  const rate = async (star: number) => {
    // Tapping the current rating clears it, as in the form.
    const next = star === rating ? 0 : star;
    setRatingOverride(next);
    setRateCount((count) => count + 1);
    try {
      await saveMeal({ ...meal, rating: next, updatedAt: Date.now() });
    } catch {
      toast.error("Couldn’t save your rating. Try again.", { title: "Not updated" });
    } finally {
      setRatingOverride(null);
    }
  };

  const items = (meal.menuItems ?? []).filter((item) => item.name);
  // A single item that only repeats the title adds nothing.
  const menu = items.length === 1 && items[0]?.name === meal.mealName ? [] : items;
  const missing = [
    meal.note ? null : "note",
    meal.location ? null : "place",
    meal.price ? null : "price",
  ].filter((item) => item !== null);

  const applyStudio = async (result: StudioResult) => {
    try {
      await saveMeal({
        ...meal,
        processedImage: result.processed,
        thumbnailImage: result.thumbnail,
        stickerShape: result.shape,
        useOriginal: false,
        updatedAt: Date.now(),
      });
      setStudioOpen(false);
      toast.success("Your sticker has a fresh new look.", { title: "Photo updated" });
    } catch {
      toast.error("Couldn’t save the new look. Try again.", { title: "Photo not updated" });
    }
  };

  const share = async () => {
    if (!meal) return;
    setSharing(true);
    try {
      const result = await shareMealCard(meal);
      if (result === "downloaded") {
        toast.success("Your meal card is saved to your downloads.", { title: "Card ready" });
      }
    } catch {
      toast.error("Couldn’t create the share card. Try again.", { title: "Card not created" });
    } finally {
      setSharing(false);
    }
  };

  const destroy = async () => {
    if (!meal) return;
    try {
      await removeMeal(meal.id);
      toast.success("This meal is no longer in your diary.", {
        title: "Memory removed",
        sound: "remove",
      });
      goBack();
    } catch {
      toast.error("Couldn’t delete this memory. Try again.", { title: "Memory not removed" });
    }
  };

  if (editing && values) {
    return (
      <AppShell>
        <Page>
          <PageHeader
            title="Edit memory"
            subtitle="Update the details you want to remember."
            left={
              <button
                type="button"
                aria-label="Cancel editing"
                onClick={() => setEditing(false)}
                className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
              >
                <ArrowLeft className="size-[19px]" strokeWidth={1.9} />
              </button>
            }
          />
          <div className="swap-in w-full min-w-0 space-y-5">
            <MealForm values={values} onChange={setValues} />
            <button
              type="button"
              onClick={saveEdit}
              disabled={saving}
              className="primary-button press flex h-14 w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold text-accent-foreground disabled:opacity-60"
            >
              {saving ? <Loader2 className="size-5 animate-spin" strokeWidth={2.2} /> : null}
              Save changes
            </button>
          </div>
        </Page>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Page>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            changePhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {/* Stays reachable while the photo scrolls away. */}
        <div className="pointer-events-none fixed inset-x-0 top-0 z-30 px-5 pt-[max(18px,env(safe-area-inset-top))]">
          <div className="mx-auto flex max-w-[390px] justify-between">
            <button
              type="button"
              aria-label="Back"
              onClick={goBack}
              className="press pointer-events-auto grid size-12 place-items-center rounded-full bg-card/90 shadow-[var(--shadow-pill)] backdrop-blur-xl"
            >
              <ArrowLeft className="size-5" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              data-sound={isFavorite ? "tap" : "like"}
              onClick={toggleFavorite}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? "Remove from favourites" : "Add to favourites"}
              className="press pointer-events-auto relative grid size-12 place-items-center rounded-full bg-card/90 shadow-[var(--shadow-pill)] backdrop-blur-xl"
            >
              {heartBurst > 0 && isFavorite ? (
                <span key={`ring-${heartBurst}`} aria-hidden className="heart-ring" />
              ) : null}
              <Heart
                key={heartBurst}
                className={cn("size-[21px]", heartBurst > 0 && isFavorite && "heart-pop")}
                fill={isFavorite ? "currentColor" : "none"}
                strokeWidth={1.8}
              />
            </button>
          </div>
        </div>

        <div
          data-meal-photo={meal.id}
          onDoubleClick={() => {
            playSound("like");
            if (isFavorite) setHeartBurst((count) => count + 1);
            else void toggleFavorite();
          }}
          className="relative -mx-6 grid aspect-[1/1.06] touch-manipulation place-items-center overflow-hidden rounded-b-[40px] bg-muted"
        >
          <div className="meal-hero grid size-full place-items-center">
            <FoodSticker
              src={mealImage(meal)}
              shape={meal.stickerShape}
              fallbackSrc={mealImageFallback(meal)}
              alt={meal.mealName || "Saved meal"}
              className={cn(
                framed ? "size-64" : "size-full !border-0 !shadow-none",
                replacing && "opacity-50",
              )}
              rounded="rounded-none"
            />
          </div>
          {heartBurst > 0 && isFavorite ? (
            <Heart
              key={`big-${heartBurst}`}
              aria-hidden
              className="big-heart absolute size-24 text-white"
              fill="currentColor"
              strokeWidth={0}
            />
          ) : null}
          {replacing ? (
            <span className="absolute inset-0 grid place-items-center">
              <Loader2 className="size-8 animate-spin text-accent" strokeWidth={2} />
            </span>
          ) : null}
        </div>

        <header className="stagger-in px-1 pt-9">
          <h1 className="text-[25px] leading-[1.12] font-medium break-words">
            {meal.mealName || typeLabel}
          </h1>
          <p className="mt-3 text-[15px] leading-6 text-muted-foreground">
            {meal.mealName ? `${typeLabel} · ` : ""}
            {formatDateLabel(meal.mealDate)} · {formatTimeLabel(meal.mealTime)}
          </p>
          {meal.note ? (
            <p className="mt-6 text-[18px] leading-[1.55] tracking-[-0.01em]">{meal.note}</p>
          ) : null}
        </header>

        <section className="surface-card stagger-in mt-9 px-6 py-2" aria-label="Meal details">
          <div className="flex min-h-[72px] items-center justify-between gap-4">
            <p className="text-[15px] text-muted-foreground">
              {rating ? "Your rating" : "Rate it"}
            </p>
            <div
              className="star-input star-input-small"
              role="radiogroup"
              aria-label="Rate this meal"
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  data-sound={`note-${star}`}
                  aria-checked={rating === star}
                  aria-label={`${star} out of 5 stars`}
                  onClick={() => rate(star)}
                  data-on={star <= rating}
                >
                  <Star
                    key={star <= rating ? `on-${rateCount}` : "off"}
                    className={cn(rateCount > 0 && star <= rating && "star-pop")}
                    style={{ "--i": star } as CSSProperties}
                    fill="currentColor"
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                  />
                </button>
              ))}
            </div>
          </div>
          {meal.price ? <DetailRow label="Price" value={formatRupiah(meal.price)} /> : null}
          {meal.location ? <DetailRow label="Place" value={meal.location} /> : null}
          {menu.length > 0 ? (
            <div className="border-t border-border py-5">
              <p className="text-[15px] text-muted-foreground">Ordered</p>
              <ul className="mt-3 space-y-2">
                {menu.map((item, index) => (
                  <li key={index} className="flex justify-between gap-4 text-[15px]">
                    <span className="min-w-0 break-words">{item.name}</span>
                    {item.price ? (
                      <span className="shrink-0 text-muted-foreground tabular-nums">
                        {formatRupiah(item.price)}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {missing.length > 0 ? (
            <button
              type="button"
              onClick={startEdit}
              className="press flex min-h-[64px] w-full items-center gap-2 border-t border-border text-left text-[15px] text-muted-foreground"
            >
              <Plus className="size-[18px]" strokeWidth={1.8} />
              Add a {missing.join(", ").replace(/, (\w+)$/, " or $1")}
            </button>
          ) : null}
        </section>

        <div className="mt-8 grid gap-4">
          <button
            type="button"
            onClick={share}
            disabled={sharing}
            className="primary-button press flex h-14 items-center justify-center gap-2 rounded-[20px] text-[15px] font-bold text-accent-foreground disabled:opacity-60"
          >
            {sharing ? (
              <Loader2 className="size-[18px] animate-spin" strokeWidth={2.2} />
            ) : (
              <Share2 className="size-[18px]" strokeWidth={2} />
            )}
            {sharing ? "Making your card…" : "Share meal card"}
          </button>
          <div className="grid grid-cols-3 py-4">
            <MealAction icon={Pencil} label="Edit" onClick={startEdit} />
            <MealAction
              icon={Crop}
              label="Crop & style"
              onClick={() => setStudioOpen(true)}
              disabled={replacing}
            />
            <MealAction
              icon={RefreshCw}
              label="Change photo"
              onClick={() => fileRef.current?.click()}
              disabled={replacing}
            />
          </div>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="press mx-auto flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[14.5px] font-medium text-destructive"
          >
            <Trash2 className="size-[18px]" strokeWidth={1.7} />
            Delete memory
          </button>
        </div>

        {studioOpen ? (
          <PhotoStudio
            src={mealImageOriginal(meal)}
            initialShape={meal.stickerShape}
            onClose={() => setStudioOpen(false)}
            onApply={applyStudio}
          />
        ) : null}

        <ConfirmSheet
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={destroy}
          title="Delete this memory?"
          description={`“${meal.mealName || typeLabel}” will be removed from your diary. This can’t be undone.`}
          confirmLabel="Delete memory"
          busyLabel="Deleting…"
          cancelLabel="Keep memory"
        />
      </Page>
    </AppShell>
  );
}

function MealAction({
  icon: Icon,
  label,
  onClick,
  disabled = false,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="press flex flex-col items-center gap-2 text-[13px] text-muted-foreground disabled:opacity-60"
    >
      <span className="grid size-14 place-items-center rounded-full bg-card text-foreground shadow-[var(--shadow-pill)]">
        <Icon className="size-5" strokeWidth={1.6} />
      </span>
      {label}
    </button>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-[64px] items-center justify-between gap-6 border-t border-border py-4 text-[15px]">
      <p className="shrink-0 text-muted-foreground">{label}</p>
      <p className="min-w-0 text-right font-medium break-words">{value}</p>
    </div>
  );
}
