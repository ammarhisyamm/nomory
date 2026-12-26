import { cn } from "@/lib/utils";

/** Eight round lobes, like the edge of a sticker seal. */
const SEAL =
  "M34.9 13.5A17.5 17.5 0 0 1 65.1 13.5A17.5 17.5 0 0 1 86.5 34.9A17.5 17.5 0 0 1 86.5 65.1A17.5 17.5 0 0 1 65.1 86.5A17.5 17.5 0 0 1 34.9 86.5A17.5 17.5 0 0 1 13.5 65.1A17.5 17.5 0 0 1 13.5 34.9A17.5 17.5 0 0 1 34.9 13.5Z";

/** Nomory's green "saved" stamp. `animated` spins it in and then draws the check. */
export function SuccessSeal({ animated, className }: { animated?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      data-animated={animated}
      className={cn("success-seal", className)}
    >
      <path className="success-seal-shape" d={SEAL} />
      <path className="success-seal-check" pathLength={1} d="M32 51.5 45 64 69 38" />
    </svg>
  );
}
