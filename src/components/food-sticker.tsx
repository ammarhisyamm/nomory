import { useEffect, useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StickerShape } from "@/lib/meals";

const MASKED_SHAPES = new Set<StickerShape>(["heart", "flower"]);

export function FoodSticker({
  src,
  fallbackSrc,
  alt,
  className,
  rounded = "rounded-[26px]",
  shape,
  mealId,
}: {
  src: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  rounded?: string;
  /** Custom frame chosen by the user. "rounded" / undefined keeps `rounded`. */
  shape?: StickerShape | undefined;
  /** Set where tapping the photo opens its meal, so it can grow into the meal page. */
  mealId?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    setFallbackFailed(false);
  }, [src, fallbackSrc]);
  const imageSrc = !failed ? src : !fallbackFailed && fallbackSrc ? fallbackSrc : "";
  const onError = () => {
    if (!failed) setFailed(true);
    else setFallbackFailed(true);
  };

  if (!imageSrc) {
    // No photo (or it failed to load): a quiet placeholder instead of art.
    return (
      <span
        role="img"
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={cn(
          "food-sticker grid size-24 place-items-center bg-muted text-subtle",
          rounded,
          className,
        )}
      >
        <UtensilsCrossed className="size-[32%]" strokeWidth={1.6} />
      </span>
    );
  }

  if (shape && MASKED_SHAPES.has(shape)) {
    return (
      <span
        role="img"
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        data-meal-photo={mealId}
        className={cn("sticker-mask pop-in size-24", `sticker-mask-${shape}`, className)}
      >
        <span aria-hidden />
        <img src={imageSrc} alt="" loading="lazy" onError={onError} />
      </span>
    );
  }

  const shapeClass = shape && shape !== "rounded" ? `sticker-shape-${shape}` : rounded;
  return (
    <img
      src={imageSrc}
      alt={alt}
      loading="lazy"
      onError={onError}
      data-meal-photo={mealId}
      className={cn(
        "food-sticker pop-in size-24 object-cover transition-[border-radius] duration-300",
        shapeClass,
        className,
      )}
    />
  );
}
