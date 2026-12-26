import { AlertCircle, Info, X } from "lucide-react";
import { SuccessSeal } from "@/components/success-seal";
import { cn } from "@/lib/utils";
import type { FeedbackKind } from "@/lib/feedback";

const ICONS = { error: X, warning: AlertCircle, info: Info } as const;

/** Status mark for toasts and feedback sheets: the green seal, or a round line icon. */
export function StatusIcon({ kind, className }: { kind: FeedbackKind; className?: string }) {
  if (kind === "success")
    return <SuccessSeal animated className={cn("size-9 shrink-0", className)} />;
  const Icon = ICONS[kind];
  return (
    <span aria-hidden data-kind={kind} className={cn("status-icon", className)}>
      <Icon className="size-[48%]" strokeWidth={2.2} />
    </span>
  );
}
