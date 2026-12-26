import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SuccessSeal } from "@/components/success-seal";
import { toast } from "@/lib/feedback";
import { playSound } from "@/lib/sound";

const EVENT = "nomory:saved";
const FLIGHT_MS = 2500;
const STAMP_MS = 620;

export type SavedNote = { title: string; detail: string };

/**
 * A new photo develops, gets its green "saved" stamp and drops into the
 * Memories tab. Resolves when it lands, so anything else can follow it.
 */
export function celebrateSave(image: string, note: SavedNote): Promise<void> {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    toast.success(note.detail, { title: note.title });
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { image, note, onLand: resolve } }));
    // Never hold a message back if the animation could not run.
    window.setTimeout(resolve, FLIGHT_MS + 200);
  });
}

type Flight = { id: number; image: string; note: SavedNote; onLand: () => void };

export function SaveFlight() {
  const [flight, setFlight] = useState<Flight | null>(null);
  const pathRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<Animation | null>(null);

  useEffect(() => {
    let id = 0;
    const onSaved = (event: Event) =>
      setFlight({ ...(event as CustomEvent<Omit<Flight, "id">>).detail, id: ++id });
    window.addEventListener(EVENT, onSaved);
    return () => window.removeEventListener(EVENT, onSaved);
  }, []);

  useEffect(() => {
    const path = pathRef.current;
    const print = printRef.current;
    if (!flight || !path || !print) return;
    const tab = document.querySelector<HTMLElement>('[data-tab="/memories"]');
    const box = tab?.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 - window.innerWidth / 2 : 0;
    const y = box ? box.top + box.height / 2 - window.innerHeight * 0.42 : window.innerHeight;

    const timing = { duration: FLIGHT_MS, fill: "both" } as const;
    // Sideways and downwards move on different curves, which bends the path.
    path.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(0)", offset: 0.76, easing: "cubic-bezier(0.3, 0, 0.4, 1)" },
        { transform: `translateX(${x}px)` },
      ],
      timing,
    );
    const drop = print.animate(
      [
        {
          opacity: 0,
          transform: "translateY(60px) scale(0.7) rotate(-10deg)",
          easing: "cubic-bezier(0.2, 1.3, 0.4, 1)",
        },
        { opacity: 1, transform: "translateY(0) scale(1) rotate(-3deg)", offset: 0.18 },
        {
          opacity: 1,
          transform: "translateY(-8px) scale(1.02) rotate(-2deg)",
          offset: 0.76,
          easing: "cubic-bezier(0.6, 0, 0.9, 0.6)",
        },
        { opacity: 1, transform: `translateY(${y}px) scale(0.1) rotate(8deg)` },
      ],
      timing,
    );
    dropRef.current = drop;
    playSound("shutter");
    const stamp = window.setTimeout(() => playSound("success"), STAMP_MS);
    drop.onfinish = () => {
      playSound("land");
      tab?.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(0.86)", offset: 0.25 },
          { transform: "scale(1.12)", offset: 0.6 },
          { transform: "scale(1)" },
        ],
        { duration: 420, easing: "ease-out" },
      );
      flight.onLand();
      setFlight(null);
    };
    return () => {
      window.clearTimeout(stamp);
      drop.cancel();
    };
  }, [flight]);

  if (!flight) return null;
  return (
    // Covers the app while it plays; a tap skips to the end.
    <div className="save-flight" onClick={() => dropRef.current?.finish()}>
      <div className="save-flight-veil" />
      <div key={`n${flight.id}`} role="status" className="save-flight-note">
        <p>{flight.note.title}</p>
        <p>{flight.note.detail}</p>
      </div>
      <div ref={pathRef} className="save-flight-path">
        <div ref={printRef} key={flight.id} className="save-flight-print">
          <img src={flight.image} alt="" />
          <span className="save-stamp">
            <SuccessSeal animated className="size-full" />
            {Array.from({ length: 8 }, (_, index) => (
              <i key={index} style={{ "--i": index } as CSSProperties} />
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
