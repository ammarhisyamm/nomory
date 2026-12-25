import { AlertCircle, Check, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FeedbackKind } from "@/lib/feedback";

const ICONS = { success: Check, error: X, warning: AlertCircle, info: Info } as const;

/** Status mark for toasts and feedback sheets: a tinted circle with a line icon. */
export function StatusIcon({ kind, className }: { kind: FeedbackKind; className?: string }) {
  const Icon = ICONS[kind];
  return (
    <span aria-hidden data-kind={kind} className={cn("status-icon", className)}>
      <Icon className="size-[48%]" strokeWidth={2.2} />
    </span>
  );
}
