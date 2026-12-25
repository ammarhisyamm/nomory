import { useRef, useState, type PointerEvent } from "react";
import { CalendarDays, Images, Sparkles } from "lucide-react";
import { vars } from "./demo";

const screens = [
  {
    id: "calendar",
    label: "Calendar",
    icon: CalendarDays,
    alt: "Nomory calendar with a food photo on each day of December",
  },
  {
    id: "home",
    label: "Home",
    icon: Sparkles,
    alt: "Nomory home screen with today's meals as a stack of photos",
  },
  {
    id: "memories",
    label: "Memories",
    icon: Images,
    alt: "Nomory memories with meals, days and spending at a glance",
  },
] as const;

const SWIPE = 44;

/** Three real app screens. Tap a side one, swipe, or use the switch to bring it forward. */
export function HeroScreens() {
  const [front, setFront] = useState(1);
  const start = useRef<number | null>(null);
  // A swipe ends in a click on the phone it started on; that one must not count.
  const swiped = useRef(false);

  const onPointerUp = (event: PointerEvent) => {
    if (start.current === null) return;
    const distance = event.clientX - start.current;
    start.current = null;
    if (Math.abs(distance) < SWIPE) return;
    swiped.current = true;
    setFront((now) => (now + (distance < 0 ? 1 : screens.length - 1)) % screens.length);
  };

  return (
    <div className="lp-screens">
      <div className="lp-switch" role="group" aria-label="Choose an app screen">
        <span className="lp-switch-pill" style={vars({ "--at": front })} aria-hidden="true" />
        {screens.map(({ id, label, icon: Icon }, index) => (
          <button
            key={id}
            type="button"
            aria-pressed={index === front}
            onClick={() => setFront(index)}
          >
            <Icon strokeWidth={1.8} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      <div
        className="lp-stage"
        onPointerDown={(event) => {
          start.current = event.clientX;
          swiped.current = false;
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          start.current = null;
        }}
      >
        {screens.map(({ id, label, alt }, index) => {
          // -1 left, 0 front, 1 right, going round.
          const place = ((index - front + 4) % screens.length) - 1;
          return (
            <button
              key={id}
              type="button"
              tabIndex={-1}
              className="lp-phone"
              data-front={place === 0}
              style={vars({ "--at": place })}
              aria-label={`Show ${label}`}
              onClick={() => {
                if (!swiped.current) setFront(index);
              }}
            >
              <img
                src={`/website/screen-${id}.webp`}
                width={780}
                height={1688}
                alt={alt}
                draggable={false}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
