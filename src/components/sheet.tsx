import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const EXIT_MS = 260;
const DISMISS_DISTANCE = 90;
const DISMISS_VELOCITY = 0.6;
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
  const drag = useRef<{ y: number; time: number } | null>(null);
  // Keep showing the last open content while the sheet slides away.
  const lastChildren = useRef(children);
  if (open) lastChildren.current = children;

  const latest = useRef({ onClose, dismissible, suspended });
  latest.current = { onClose, dismissible, suspended };

  useEffect(() => {
    if (open) {
      setMounted(true);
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

  if (!open && !mounted) return null;

  const moveTo = (distance: number) =>
    panelRef.current?.style.setProperty("--drag", `${Math.max(0, distance)}px`);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!dismissible || !open) return;
    drag.current = { y: event.clientY, time: event.timeStamp };
    event.currentTarget.setPointerCapture(event.pointerId);
    panelRef.current?.setAttribute("data-dragging", "true");
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current) moveTo(event.clientY - drag.current.y);
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    drag.current = null;
    panelRef.current?.removeAttribute("data-dragging");
    const distance = event.clientY - start.y;
    const velocity = distance / Math.max(1, event.timeStamp - start.time);
    const dismiss =
      event.type === "pointerup" &&
      (distance > DISMISS_DISTANCE || (distance > 24 && velocity > DISMISS_VELOCITY));
    if (dismiss) onClose();
    else moveTo(0);
  };

  return (
    <div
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
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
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
          className="press -mt-1.5 -mr-1.5 grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground"
        >
          <X className="size-5" strokeWidth={1.8} />
        </button>
      </header>
      <div className="mt-8 space-y-8">{children}</div>
      <div className="mt-10 space-y-2 pb-2">{action}</div>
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
      <div className="mt-7 grid gap-2.5">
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
