import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { FeedbackKind } from "@/lib/feedback";
import { playSound, type SoundName } from "@/lib/sound";
import { Sheet } from "./sheet";
import { StatusIcon } from "./status-icon";

type Feedback = { kind: FeedbackKind; message: string; title: string; sound?: SoundName };

const TOAST_MS = 3600;

/**
 * App feedback. Good news is a small toast that leaves by itself; problems
 * open a sheet, because someone has to read them before carrying on.
 */
export function FeedbackModal() {
  const [problem, setProblem] = useState<Feedback | null>(null);
  const [toast, setToast] = useState<(Feedback & { id: number }) | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    let id = 0;
    const onFeedback = (event: Event) => {
      const detail = (event as CustomEvent<Feedback>).detail;
      if (detail.kind === "error" || detail.kind === "warning") {
        setToast(null);
        playSound("error");
        setProblem(detail);
        return;
      }
      playSound(detail.sound ?? "success");
      setLeaving(false);
      setToast({ ...detail, id: ++id });
    };
    window.addEventListener("nomory:feedback", onFeedback);
    return () => window.removeEventListener("nomory:feedback", onFeedback);
  }, []);

  useEffect(() => {
    if (!toast || held) return;
    const timer = window.setTimeout(() => setLeaving(true), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast, held]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setToast(null), 220);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-0 z-[140] flex justify-center px-4 pt-[max(14px,env(safe-area-inset-top))]"
      >
        {toast ? (
          <div
            key={toast.id}
            data-leaving={leaving}
            className="app-toast pointer-events-auto flex w-full max-w-[398px] items-center gap-3 rounded-[22px] bg-card py-3 pr-2 pl-4"
            onMouseEnter={() => setHeld(true)}
            onMouseLeave={() => setHeld(false)}
          >
            <StatusIcon kind={toast.kind} className="size-7" />
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-semibold">{toast.title}</p>
              <p className="text-[13px] leading-[1.35] text-muted-foreground">{toast.message}</p>
            </div>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => {
                setHeld(false);
                setLeaving(true);
              }}
              className="press grid size-11 shrink-0 place-items-center rounded-full text-subtle"
            >
              <X className="size-4" strokeWidth={1.8} />
            </button>
          </div>
        ) : null}
      </div>

      <Sheet
        open={problem !== null}
        onClose={() => setProblem(null)}
        labelledBy="feedback-title"
        describedBy="feedback-message"
        className="text-center"
        layer="z-[135]"
      >
        {problem ? (
          <>
            <StatusIcon kind={problem.kind} className="mx-auto mt-3 size-12" />
            <h2 id="feedback-title" className="mt-4 text-[22px] font-semibold">
              {problem.title}
            </h2>
            <p
              id="feedback-message"
              className="mx-auto mt-2 max-w-sm text-[15px] leading-6 text-muted-foreground"
            >
              {problem.message}
            </p>
            <button
              type="button"
              data-autofocus
              onClick={() => setProblem(null)}
              className="press mt-7 h-14 w-full rounded-full bg-foreground px-6 text-[15px] font-semibold text-background"
            >
              Okay
            </button>
          </>
        ) : null}
      </Sheet>
    </>
  );
}
