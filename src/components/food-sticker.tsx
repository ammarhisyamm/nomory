import { useEffect, useState } from "react";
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
}: {
  src: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  rounded?: string;
  /** Custom frame chosen by the user. "rounded" / undefined keeps `rounded`. */
  shape?: StickerShape | undefined;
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

  if (shape && MASKED_SHAPES.has(shape)) {
    return (
      <span
        role="img"
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={cn("sticker-mask pop-in size-24", `sticker-mask-${shape}`, className)}
      >
        <span aria-hidden />
        <img
          src={imageSrc || "/illustrations/empty-meals.png"}
          alt=""
          loading="lazy"
          onError={onError}
        />
      </span>
    );
  }

  const shapeClass = shape && shape !== "rounded" ? `sticker-shape-${shape}` : rounded;
  return (
    <img
      src={imageSrc || "/illustrations/empty-meals.png"}
      alt={alt}
      loading="lazy"
      onError={onError}
      className={cn(
        "food-sticker pop-in size-24 object-cover transition-[border-radius] duration-300",
        shapeClass,
        className,
      )}
    />
  );
}
