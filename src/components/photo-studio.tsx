import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from "react";
import { Check, Loader2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { FoodSticker } from "@/components/food-sticker";
import { cropToSticker, loadEditableImage } from "@/lib/image";
import { STICKER_SHAPES, type StickerShape } from "@/lib/meals";
import { cn } from "@/lib/utils";

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const MASKED = new Set<StickerShape>(["heart", "flower"]);
const WINDOW_RATIO = 0.88;

export type StudioResult = { processed: string; thumbnail: string; shape: StickerShape };

type Point = { x: number; y: number };

/**
 * Lets the user frame their meal photo (drag, pinch or slider zoom) and pick
 * a fun sticker shape. The crop is baked into the sticker image; the shape is
 * a display frame, so it can be changed later without re-uploading.
 */
export function PhotoStudio({
  src,
  initialShape = "rounded",
  onApply,
  onClose,
}: {
  src: string;
  initialShape?: StickerShape | undefined;
  onApply: (result: StudioResult) => void | Promise<void>;
  onClose: () => void;
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [shape, setShape] = useState<StickerShape>(initialShape);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [applying, setApplying] = useState(false);
  const [size, setSize] = useState(300);
  const frameRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{
    start: Point;
    offset: Point;
    pinchDistance: number;
    pinchZoom: number;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    loadEditableImage(src)
      .then((loaded) => alive && setImg(loaded))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [src]);

  useEffect(() => {
    const element = frameRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize(Math.round(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !applying) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [applying, onClose]);

  const width = img?.naturalWidth ?? 1;
  const height = img?.naturalHeight ?? 1;
  // The shaped sticker window sits inset 6% inside the square frame.
  const windowSize = size * WINDOW_RATIO;
  const baseScale = windowSize / Math.min(width, height);

  const clampOffset = useCallback(
    (next: Point, z: number): Point => {
      const scale = baseScale * z;
      const maxX = Math.max(0, (width * scale - windowSize) / 2);
      const maxY = Math.max(0, (height * scale - windowSize) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, next.x)),
        y: Math.min(maxY, Math.max(-maxY, next.y)),
      };
    },
    [baseScale, width, height, windowSize],
  );

  const applyZoom = (next: number) => {
    const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
    setZoom(z);
    setOffset((current) =>
      clampOffset({ x: current.x * (z / zoom), y: current.y * (z / zoom) }, z),
    );
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];
    const [a, b] = points;
    gesture.current = {
      start: { x: event.clientX, y: event.clientY },
      offset,
      pinchDistance: a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0,
      pinchZoom: zoom,
    };
    setDragging(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];
    const [a, b] = points;
    if (a && b && gesture.current.pinchDistance > 0) {
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const z = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, gesture.current.pinchZoom * (distance / gesture.current.pinchDistance)),
      );
      setZoom(z);
      setOffset((current) => clampOffset(current, z));
      return;
    }
    const dx = event.clientX - gesture.current.start.x;
    const dy = event.clientY - gesture.current.start.y;
    setOffset(
      clampOffset({ x: gesture.current.offset.x + dx, y: gesture.current.offset.y + dy }, zoom),
    );
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    const remaining = [...pointers.current.values()][0];
    gesture.current = remaining
      ? { start: remaining, offset, pinchDistance: 0, pinchZoom: zoom }
      : null;
    if (!remaining) setDragging(false);
  };

  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    applyZoom(zoom * (event.deltaY < 0 ? 1.08 : 1 / 1.08));
  };

  const reset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const apply = async () => {
    if (!img) return;
    setApplying(true);
    try {
      const scale = baseScale * zoom;
      const side = windowSize / scale;
      const centerX = width / 2 - offset.x / scale;
      const centerY = height / 2 - offset.y / scale;
      const result = cropToSticker(img, { x: centerX - side / 2, y: centerY - side / 2, side });
      await onApply({ ...result, shape });
    } finally {
      setApplying(false);
    }
  };

  const scale = baseScale * zoom;
  const imageStyle = {
    width: width * scale,
    height: height * scale,
    transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px)`,
  };

  return (
    <div
      className="modal-backdrop-in fixed inset-0 z-[130] flex items-end justify-center bg-foreground/40 backdrop-blur-[4px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-studio-title"
    >
      <section className="sheet-in relative max-h-[100dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[32px] bg-background px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-18px_60px_oklch(0.32_0.05_55/0.25)] sm:rounded-[32px]">
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-border/80" />
        <header className="flex items-center justify-between gap-3 py-2">
          <div>
            <h2
              id="photo-studio-title"
              className="font-display text-[26px] font-extrabold tracking-tight"
            >
              Crop &amp; style
            </h2>
            <p className="text-[13.5px] text-muted-foreground">
              Drag to move, pinch or slide to zoom.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            disabled={applying}
            className="press grid size-11 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="mx-auto mt-3 w-full max-w-[320px]">
          <div
            ref={frameRef}
            className={cn(
              "studio-frame relative aspect-square w-full cursor-grab overflow-hidden rounded-[28px] bg-foreground",
              dragging ? "cursor-grabbing" : "studio-ease",
            )}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={onWheel}
            aria-label="Photo crop area"
          >
            {img ? (
              <>
                {/* Dimmed full square shows what falls outside the shape. */}
                <img
                  src={src}
                  alt=""
                  className="absolute left-1/2 top-1/2 opacity-35 grayscale-[40%]"
                  style={imageStyle}
                />
                <div
                  className={cn(
                    "studio-shape absolute inset-[6%] overflow-hidden bg-card shadow-[var(--shadow-sticker)]",
                    MASKED.has(shape) ? `shape-mask-${shape}` : `sticker-shape-${shape}`,
                  )}
                >
                  <img
                    src={src}
                    alt="Your meal photo"
                    className="absolute left-1/2 top-1/2"
                    style={imageStyle}
                  />
                </div>
              </>
            ) : (
              <div className="grid h-full place-items-center text-center text-[14px] text-background/80">
                {failed ? (
                  "Couldn’t open this photo."
                ) : (
                  <Loader2 className="size-7 animate-spin text-accent" />
                )}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => applyZoom(zoom - 0.25)}
              aria-label="Zoom out"
              className="press grid size-10 shrink-0 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
            >
              <Minus className="size-4" />
            </button>
            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(event) => applyZoom(Number(event.target.value))}
              aria-label="Zoom"
              className="h-2 w-full cursor-pointer accent-[var(--color-accent)]"
            />
            <button
              type="button"
              onClick={() => applyZoom(zoom + 0.25)}
              aria-label="Zoom in"
              className="press grid size-10 shrink-0 place-items-center rounded-full bg-card shadow-[var(--shadow-pill)]"
            >
              <Plus className="size-4" />
            </button>
          </div>
        </div>

        <p className="mt-5 mb-2 text-[13px] font-semibold text-muted-foreground">Sticker shape</p>
        <div
          className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1"
          role="radiogroup"
          aria-label="Sticker shape"
        >
          {STICKER_SHAPES.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={shape === option.value}
              onClick={() => setShape(option.value)}
              className={cn(
                "press flex shrink-0 flex-col items-center gap-1.5 rounded-[20px] border-2 p-2 transition-all duration-200",
                shape === option.value
                  ? "-translate-y-0.5 border-accent bg-accent-soft"
                  : "border-transparent bg-card",
              )}
            >
              <FoodSticker
                src={src}
                alt=""
                shape={option.value}
                className="size-12"
                rounded="rounded-[14px]"
              />
              <span
                className={cn(
                  "text-[11.5px] font-bold",
                  shape === option.value ? "text-accent" : "text-muted-foreground",
                )}
              >
                {option.label}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={reset}
            className="press flex h-14 items-center justify-center gap-2 rounded-full bg-muted px-5 text-[14px] font-bold"
          >
            <RotateCcw className="size-4" /> Reset
          </button>
          <button
            type="button"
            onClick={apply}
            disabled={!img || applying}
            className="primary-button press flex h-14 flex-1 items-center justify-center gap-2 rounded-full text-[15px] font-bold text-accent-foreground disabled:opacity-60"
          >
            {applying ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" />}
            Use this look
          </button>
        </div>
      </section>
    </div>
  );
}
