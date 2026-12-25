import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Camera, ImageIcon, type LucideIcon } from "lucide-react";

const EXIT_MS = 200;

/** Popover that grows out of the + button, above the bottom bar. */
export function QuickAdd({
  open,
  title,
  onClose,
  onCamera,
  onGallery,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onCamera: () => void;
  onGallery: () => void;
}) {
  const [mounted, setMounted] = useState(open);
  const panelRef = useRef<HTMLDivElement>(null);
  const latestClose = useRef(onClose);
  latestClose.current = onClose;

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
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    panel?.querySelector("button")?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") latestClose.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      // Hand focus back, unless the person has already moved on to something else.
      const active = document.activeElement;
      if (previous?.isConnected && (active === document.body || panel?.contains(active)))
        previous.focus({ preventScroll: true });
    };
  }, [open, mounted]);

  if (!open && !mounted) return null;

  return (
    <div className="quick-add" data-state={open ? "open" : "closed"}>
      <div aria-hidden className="quick-add-veil fixed inset-0 z-30" onClick={onClose} />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-5 pb-[calc(max(14px,env(safe-area-inset-bottom))+78px)]">
        <div className="mx-auto flex max-w-[430px] justify-end">
          <div
            ref={panelRef}
            id="quick-add"
            role="dialog"
            aria-label={title}
            className="quick-add-panel pointer-events-auto w-[264px] rounded-[28px] border border-border bg-card p-2"
          >
            <p className="quick-add-item px-3.5 pt-2.5 pb-2 text-[13px] text-muted-foreground">
              {title}
            </p>
            <QuickAddItem icon={Camera} label="Take a photo" index={1} onClick={onCamera} />
            <QuickAddItem
              icon={ImageIcon}
              label="Choose from gallery"
              index={2}
              onClick={onGallery}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickAddItem({
  icon: Icon,
  label,
  index,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  index: number;
  onClick: () => void;
}) {
  return (
    <div className="quick-add-item" style={{ "--i": index } as CSSProperties}>
      <button
        type="button"
        onClick={onClick}
        className="press flex h-14 w-full items-center gap-3.5 rounded-[20px] px-3.5 text-left text-[15.5px] font-semibold hover:bg-muted active:bg-muted"
      >
        <Icon className="size-[22px]" strokeWidth={1.6} />
        {label}
      </button>
    </div>
  );
}
