import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  FLICK,
  SMOOTH,
  VelocityTracker,
  animateSpring,
  project,
  rubberband,
  type SpringHandle,
} from "@/lib/spring";

const EXIT_MS = 400;
/** Movement before a pull on the content counts as a drag and not a tap or a scroll. */
const PULL_SLOP = 10;
/** Things that need their own touch, so pulling on them never moves the sheet. */
const NO_PULL = 'input[type="range"], textarea, [data-no-sheet-drag], [role="slider"]';
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="file"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Several sheets can overlap (a feedback sheet over the add-meal sheet), so
// the page stays locked until the last one closes, and only the top one
// answers the keyboard.
const openSheets: symbol[] = [];

function lockPage(id: symbol) {
  openSheets.push(id);
  document.documentElement.classList.add("sheet-open");
  return () => {
    openSheets.splice(openSheets.indexOf(id), 1);
    if (!openSheets.length) document.documentElement.classList.remove("sheet-open");
  };
}

/**
 * Bottom sheet shared by the whole app. It slides in and out, can be dragged
 * down by its handle, traps focus while open and gives it back on close.
 * `dismissible={false}` blocks the backdrop, drag and Escape, for steps where
 * a stray tap would lose what someone typed.
 */
export function Sheet({
  open,
  onClose,
  children,
  label,
  labelledBy,
  describedBy,
  dismissible = true,
  suspended = false,
  className,
  layer = "z-[100]",
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  dismissible?: boolean;
  /** Another dialog is on top: leave the keyboard to it. */
  suspended?: boolean;
  className?: string;
  layer?: string;
}) {
  const [mounted, setMounted] = useState(open);
  const panelRef = useRef<HTMLElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Where the panel sits below its resting place, in px. Drag and springs both write it.
  const offset = useRef(0);
  const grab = useRef<number | null>(null);
  const spring = useRef<SpringHandle | null>(null);
  const tracker = useRef(new VelocityTracker());
  // Keep showing the last open content while the sheet slides away.
  const lastChildren = useRef(children);
  if (open) lastChildren.current = children;

  const latest = useRef({ onClose, dismissible, suspended });
  latest.current = { onClose, dismissible, suspended };

  const setOffset = (value: number) => {
    offset.current = value;
    panelRef.current?.style.setProperty("--drag", `${value}px`);
    const height = panelRef.current?.offsetHeight || 1;
    // The dimming follows the sheet, so pulling it down already shows what's behind.
    rootRef.current?.style.setProperty("--pull", `${Math.min(1, Math.max(0, value / height))}`);
  };

  // Grabbing a sheet that is still moving picks it up where it is.
  const beginDrag = (y: number) => {
    const live = spring.current?.stop();
    spring.current = null;
    if (live) setOffset(live.value);
    grab.current = y - offset.current;
    tracker.current.reset();
    tracker.current.add(offset.current);
    panelRef.current?.setAttribute("data-dragging", "true");
  };
  const moveDrag = (y: number) => {
    if (grab.current === null) return;
    const raw = y - grab.current;
    const height = panelRef.current?.offsetHeight ?? 600;
    // Down follows the finger 1:1; up there's nothing more, so it resists.
    setOffset(raw >= 0 ? raw : rubberband(raw, height));
    tracker.current.add(offset.current);
  };
  const endDrag = (cancelled: boolean) => {
    if (grab.current === null) return;
    grab.current = null;
    const panel = panelRef.current;
    const velocity = tracker.current.velocity();
    const height = panel?.offsetHeight ?? 600;
    const resting = offset.current + project(velocity);
    const dismiss =
      !cancelled &&
      latest.current.dismissible &&
      offset.current > 0 &&
      resting > Math.min(height * 0.45, 240);
    if (dismiss) {
      // Keeps the speed of the throw all the way off screen.
      panel?.setAttribute("data-flung", "true");
      spring.current = animateSpring({
        ...SMOOTH,
        response: 0.3,
        from: offset.current,
        to: height + 24,
        velocity: Math.max(velocity, 0),
        onUpdate: setOffset,
      });
      latest.current.onClose();
      return;
    }
    spring.current = animateSpring({
      ...(Math.abs(velocity) > 300 ? FLICK : SMOOTH),
      from: offset.current,
      to: 0,
      velocity,
      onUpdate: setOffset,
      onComplete: () => {
        spring.current = null;
        panelRef.current?.removeAttribute("data-dragging");
      },
    });
  };
  const drag = { begin: beginDrag, move: moveDrag, end: endDrag };
  const dragRef = useRef(drag);
  dragRef.current = drag;

  useEffect(() => {
    if (open) {
      setMounted(true);
      // Reopened before it finished leaving: start from rest again.
      spring.current?.stop();
      spring.current = null;
      panelRef.current?.removeAttribute("data-flung");
      panelRef.current?.removeAttribute("data-dragging");
      if (offset.current) setOffset(0);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open || !mounted) return;
    const id = Symbol("sheet");
    const unlock = lockPage(id);
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>("[data-autofocus]") ?? panel;
    first?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (openSheets.at(-1) !== id || latest.current.suspended) return;
      if (event.key === "Escape" && latest.current.dismissible) {
        latest.current.onClose();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (item) => item.offsetParent !== null,
      );
      const firstItem = items[0];
      const lastItem = items.at(-1);
      if (!firstItem || !lastItem) return;
      const active = document.activeElement;
      const outside = !panel.contains(active) || active === panel;
      if (event.shiftKey ? outside || active === firstItem : outside || active === lastItem) {
        event.preventDefault();
        (event.shiftKey ? lastItem : firstItem).focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      unlock();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open, mounted]);

  // On touch, a sheet scrolled to the top can be pulled down from anywhere,
  // not only by its handle, like the sheets on iPhone.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!open || !mounted || !scroller) return;
    let start: { x: number; y: number } | null = null;
    let pulling = false;
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      const target = event.target as Element | null;
      pulling = false;
      start =
        event.touches.length === 1 &&
        touch &&
        latest.current.dismissible &&
        !target?.closest?.(NO_PULL)
          ? { x: touch.clientX, y: touch.clientY }
          : null;
    };
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!start || !touch) return;
      if (!pulling) {
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (Math.abs(dx) < PULL_SLOP && Math.abs(dy) < PULL_SLOP) return;
        if (dy <= 0 || Math.abs(dx) > dy || scroller.scrollTop > 0) {
          start = null; // A scroll or a sideways swipe: leave it alone.
          return;
        }
        pulling = true;
        (document.activeElement as HTMLElement | null)?.blur?.();
        dragRef.current.begin(touch.clientY);
      }
      event.preventDefault();
      dragRef.current.move(touch.clientY);
    };
    const onEnd = (event: TouchEvent) => {
      if (pulling) dragRef.current.end(event.type === "touchcancel");
      start = null;
      pulling = false;
    };
    scroller.addEventListener("touchstart", onStart, { passive: true });
    scroller.addEventListener("touchmove", onMove, { passive: false });
    scroller.addEventListener("touchend", onEnd);
    scroller.addEventListener("touchcancel", onEnd);
    return () => {
      scroller.removeEventListener("touchstart", onStart);
      scroller.removeEventListener("touchmove", onMove);
      scroller.removeEventListener("touchend", onEnd);
      scroller.removeEventListener("touchcancel", onEnd);
    };
  }, [open, mounted]);

  useEffect(() => () => void spring.current?.stop(), []);

  if (!open && !mounted) return null;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!dismissible || !open || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    beginDrag(event.clientY);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => moveDrag(event.clientY);
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => endDrag(event.type !== "pointerup");

  return (
    <div
      ref={rootRef}
      className={cn("sheet-root fixed inset-0 flex items-end justify-center", layer)}
      data-state={open ? "open" : "closed"}
    >
      <div
        aria-hidden
        className="sheet-backdrop absolute inset-0"
        onClick={() => {
          if (open && dismissible) onClose();
        }}
      />
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={cn(
          "sheet-panel relative flex max-h-[calc(100dvh-12px)] w-full max-w-[430px] flex-col rounded-t-[32px] bg-card outline-none",
          className,
        )}
      >
        <div
          aria-hidden
          className={cn("sheet-handle", dismissible && "cursor-grab active:cursor-grabbing")}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <span />
        </div>
        {/* Starts below the rounded corners, so scrolling content never has to be clipped by them. */}
        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        >
          {open ? children : lastChildren.current}
        </div>
      </section>
    </div>
  );
}

/** A sheet for filling something in: title, fields with room between them, one main action. */
export function FormSheet({
  open,
  onClose,
  title,
  description,
  children,
  action,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** The button, or buttons, at the end. */
  action: ReactNode;
}) {
  const titleId = useId();
  return (
    <Sheet open={open} onClose={onClose} labelledBy={titleId}>
      <header className="flex items-start justify-between gap-4 pt-3">
        <div className="min-w-0">
          <h2 id={titleId} className="text-[20px] leading-7 font-semibold">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-[14.5px] leading-6 text-muted-foreground">{description}</p>
          ) : null}
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="press -mt-2 -mr-2 grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground"
        >
          <X className="size-5" strokeWidth={1.8} />
        </button>
      </header>
      <div className="mt-6 space-y-6">{children}</div>
      <div className="mt-8 space-y-2 pb-1">{action}</div>
    </Sheet>
  );
}

/** Yes/no question before something that can't be undone. Focus starts on the safe choice. */
export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  busyLabel,
  cancelLabel,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  title: string;
  description: string;
  confirmLabel: string;
  busyLabel: string;
  cancelLabel: string;
}) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      dismissible={!busy}
      labelledBy="confirm-title"
      describedBy="confirm-description"
      className="text-center"
    >
      <h2 id="confirm-title" className="mt-4 text-[22px] font-semibold">
        {title}
      </h2>
      <p
        id="confirm-description"
        className="mx-auto mt-2 max-w-sm text-[15px] leading-6 text-muted-foreground"
      >
        {description}
      </p>
      <div className="mt-7 grid gap-2">
        <button
          type="button"
          onClick={confirm}
          disabled={busy}
          className="press h-14 rounded-full bg-destructive text-[15px] font-semibold text-destructive-foreground disabled:opacity-60"
        >
          {busy ? busyLabel : confirmLabel}
        </button>
        <button
          type="button"
          data-autofocus
          onClick={onClose}
          disabled={busy}
          className="press h-14 rounded-full bg-card text-[15px] font-semibold shadow-[var(--shadow-pill)] disabled:opacity-50"
        >
          {cancelLabel}
        </button>
      </div>
    </Sheet>
  );
}
