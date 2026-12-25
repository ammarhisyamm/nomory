import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { playSound } from "@/lib/sound";

/**
 * Drag across a row of thin marks to read them one by one, with a tick for
 * each. Works as a slider for the keyboard and screen readers.
 */
export function useScrub({
  count,
  value,
  onChange,
  onEnd,
  silent = false,
}: {
  count: number;
  value: number | null;
  onChange: (index: number) => void;
  onEnd?: () => void;
  silent?: boolean;
}) {
  const dragging = useRef(false);
  const last = useRef<number | null>(null);

  const select = (index: number) => {
    const next = Math.min(count - 1, Math.max(0, index));
    if (next === last.current && value !== null) return;
    last.current = next;
    if (!silent) playSound("tick");
    onChange(next);
  };
  const selectAt = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    select(Math.floor(((event.clientX - box.left) / box.width) * count));
  };
  const end = () => {
    if (!dragging.current) return;
    dragging.current = false;
    onEnd?.();
  };

  return {
    role: "slider" as const,
    tabIndex: 0,
    "aria-valuemin": 1,
    "aria-valuemax": count,
    "aria-valuenow": (value ?? count - 1) + 1,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      dragging.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      selectAt(event);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (dragging.current) selectAt(event);
    },
    onPointerUp: end,
    onPointerCancel: end,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const from = value ?? count - 1;
      const to =
        event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? from - 1
          : event.key === "ArrowRight" || event.key === "ArrowUp"
            ? from + 1
            : event.key === "Home"
              ? 0
              : event.key === "End"
                ? count - 1
                : null;
      if (to === null) return;
      event.preventDefault();
      select(to);
    },
  };
}
