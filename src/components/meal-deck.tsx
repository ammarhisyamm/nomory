import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { playSound } from "@/lib/sound";
import { FoodSticker } from "@/components/food-sticker";
import { MEAL_TYPES, formatTimeLabel, mealImage, mealImageFallback, type Meal } from "@/lib/meals";

const DRAG_START = 6;
const SWAP_DISTANCE = 72;
const SWAP_VELOCITY = 0.5;

// Remembered between visits, so going back from a meal lands on the same card.
let lastFrontId: string | undefined;

/**
 * Today's meals as a stack of prints. Swiping the front card tucks it behind
 * the others, and the details underneath swap along with it.
 */
export function MealDeck({ meals }: { meals: Meal[] }) {
  const [front, setFront] = useState(() =>
    Math.max(
      0,
      meals.findIndex((meal) => meal.id === lastFrontId),
    ),
  );
  const [leaving, setLeaving] = useState<{ id: string; side: "left" | "right" } | null>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; time: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);

  const count = meals.length;
  const index = Math.min(front, count - 1);
  const meal = meals[index];
  if (!meal) return null;

  const setDrag = (x: number) => {
    deckRef.current?.style.setProperty("--x", `${x}px`);
    deckRef.current?.style.setProperty("--p", `${Math.min(1, Math.abs(x) / 180)}`);
  };

  const show = (target: number, side: "left" | "right" = "left", from = 0) => {
    const next = meals[target];
    if (!next || target === index) return;
    deckRef.current?.style.setProperty("--from", `${from}px`);
    playSound("swoosh");
    setLeaving({ id: meal.id, side });
    setFront(target);
    lastFrontId = next.id;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    swallowClick.current = false;
    if (count < 2 || event.button !== 0) return;
    drag.current = { x: event.clientX, time: event.timeStamp, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    const distance = event.clientX - start.x;
    if (!start.moved) {
      if (Math.abs(distance) < DRAG_START) return;
      start.moved = true;
      swallowClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset["dragging"] = "true";
    }
    setDrag(distance);
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    drag.current = null;
    if (!start?.moved) return;
    delete event.currentTarget.dataset["dragging"];
    const distance = event.clientX - start.x;
    const velocity = Math.abs(distance) / Math.max(1, event.timeStamp - start.time);
    setDrag(0);
    if (
      event.type === "pointerup" &&
      (Math.abs(distance) > SWAP_DISTANCE || (Math.abs(distance) > 24 && velocity > SWAP_VELOCITY))
    )
      show((index + 1) % count, distance < 0 ? "left" : "right", distance);
  };
  const onClickCapture = (event: MouseEvent) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const type = MEAL_TYPES.find((item) => item.value === meal.mealType)?.label ?? "Meal";
  const place = [type, meal.location].filter(Boolean).join(" · ");

  return (
    <div>
      <div
        ref={deckRef}
        className="meal-deck"
        style={{ "--behind": Math.min(count - 1, 2) } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        onDragStart={(event) => event.preventDefault()}
      >
        {meals.map((item, position) => {
          const depth = (position - index + count) % count;
          return (
            <div
              key={item.id}
              className="meal-deck-card"
              data-front={depth === 0}
              data-hidden={depth > 2}
              data-leaving={leaving?.id === item.id && depth > 0 ? leaving.side : undefined}
              style={{ "--d": Math.min(depth, 2), "--z": count - depth } as CSSProperties}
              inert={depth > 0}
            >
              <DeckPhoto meal={item} />
            </div>
          );
        })}
      </div>

      <div key={meal.id} className="mt-6 px-1.5" aria-live="polite">
        <div className="swap-in flex items-baseline justify-between gap-3">
          <p className="truncate text-[19px] font-semibold tracking-[-0.02em]">
            {meal.mealName || type}
          </p>
          <p className="shrink-0 text-[13.5px] text-subtle">{formatTimeLabel(meal.mealTime)}</p>
        </div>
        <p
          className="swap-in mt-1 truncate text-[14px] text-muted-foreground"
          style={{ "--i": 1 } as CSSProperties}
        >
          {place}
        </p>
        {/* Keeps its line without a note, so the page doesn't jump between cards. */}
        {meals.some((item) => item.note) ? (
          <p
            className="swap-in mt-1 min-h-[21px] truncate text-[14px] text-muted-foreground"
            style={{ "--i": 2 } as CSSProperties}
          >
            {meal.note}
          </p>
        ) : null}
      </div>

      {count > 1 ? (
        <div className="mt-2 flex justify-center">
          {meals.map((item, dot) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Show meal ${dot + 1} of ${count}`}
              aria-current={dot === index}
              onClick={() => show(dot)}
              data-sound="none"
              className="carousel-dot"
            >
              <span />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function DeckPhoto({ meal }: { meal: Meal }) {
  const framed = meal.stickerShape && meal.stickerShape !== "rounded";
  return (
    <Link
      to="/meal/$id"
      params={{ id: meal.id }}
      draggable={false}
      aria-label={`Open ${meal.mealName || "saved meal"}`}
      className="surface-card press block !rounded-[30px] p-2.5"
    >
      <span
        data-meal-photo={meal.id}
        className="relative grid aspect-[5/4] place-items-center overflow-hidden rounded-[22px] bg-accent-soft"
      >
        <FoodSticker
          src={mealImage(meal)}
          fallbackSrc={mealImageFallback(meal)}
          alt=""
          shape={meal.stickerShape}
          rounded="rounded-none"
          className={
            framed ? "size-[74%] !w-auto aspect-square" : "size-full !border-0 !shadow-none"
          }
        />
        {meal.favorite ? (
          <span
            aria-label="Favourite"
            className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-card/85 backdrop-blur"
          >
            <Heart className="size-4" fill="currentColor" strokeWidth={2} />
          </span>
        ) : null}
      </span>
    </Link>
  );
}
