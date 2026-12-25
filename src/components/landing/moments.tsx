import { useEffect, useRef, useState } from "react";
import { Camera, Check, ImagePlus } from "lucide-react";
import { MEAL_TYPES } from "@/lib/meals";
import { filledDays, food, useLoop, vars } from "./demo";
import { MiniCalendar, Stars } from "./shared";

const GIF_MS = 7000;
const mealChips = MEAL_TYPES.slice(0, 4);

const steps = [
  {
    title: "Capture",
    description: "Take a photo or choose one from your gallery.",
    Demo: CaptureGif,
  },
  { title: "Save", description: "Add only the details you want to keep.", Demo: SaveGif },
  {
    title: "Remember",
    description: "Your meal joins your diary, ready to revisit.",
    Demo: RememberGif,
  },
];

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const ease = (p: number) => 1 - Math.pow(1 - p, 3);
const lerp = (a: number, b: number, p: number) => a + (b - a) * ease(p);
const typed = (text: string, p: number) => text.slice(0, Math.round(text.length * p));

/** Three looping, GIF-like product demos that share one clock. */
export function Moments() {
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLOListElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.1,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const t = useLoop(GIF_MS, inView);

  return (
    <ol ref={ref} className="lp-moments">
      {steps.map(({ title, description, Demo }, index) => (
        <li key={title} data-reveal style={vars({ "--i": index })}>
          <div className="lp-card lp-gif" aria-hidden="true">
            <Demo t={t} />
          </div>
          <h3>
            <span>{index + 1}</span>
            {title}
          </h3>
          <p>{description}</p>
        </li>
      ))}
    </ol>
  );
}

function Cursor({ x, y, down }: { x: number; y: number; down: boolean }) {
  return <span className="gif-cursor" data-down={down} style={{ left: `${x}%`, top: `${y}%` }} />;
}

function CaptureGif({ t }: { t: number }) {
  const move = seg(t, 0.04, 0.18);
  const tapped = t > 0.18 && t < 0.25;
  const shot = t >= 0.28;
  return (
    <div className="gif">
      {!shot ? (
        <div className="gif-sheet">
          <strong className="gif-title">Add a meal</strong>
          <div className="gif-option" data-down={tapped}>
            <Camera strokeWidth={1.7} />
            <span>
              <strong>Take a photo</strong>
              <small>Use your camera</small>
            </span>
          </div>
          <div className="gif-option">
            <ImagePlus strokeWidth={1.7} />
            <span>
              <strong>Choose from gallery</strong>
              <small>Pick a saved photo</small>
            </span>
          </div>
        </div>
      ) : (
        <div className="gif-shot" style={vars({ "--s": ease(seg(t, 0.28, 0.4)) })}>
          <img src={food("pasta")} alt="" loading="lazy" />
        </div>
      )}
      {t > 0.25 && t < 0.31 && <span className="gif-flash" />}
      <div className="gif-toast" data-in={t >= 0.5 && t < 0.94}>
        <Check strokeWidth={2.4} />
        Meal saved
      </div>
      {t < 0.28 && <Cursor x={lerp(84, 46, move)} y={lerp(94, 51, move)} down={tapped} />}
    </div>
  );
}

function SaveGif({ t }: { t: number }) {
  const lunch = t > 0.14;
  const stars = Math.min(4, Math.floor(seg(t, 0.22, 0.42) * 5));
  const typing = t > 0.44 && t < 0.7;
  const note = typed("Lunch with the team", seg(t, 0.44, 0.68));
  const saved = t > 0.86;
  return (
    <div className="gif">
      <div className="gif-meal">
        <img src={food("pasta")} alt="" loading="lazy" />
        <span>
          <strong>Spaghetti pomodoro</strong>
          <small>Today · 12:40</small>
        </span>
      </div>
      <div className="gif-chips">
        {mealChips.map((m) => (
          <span key={m.value} data-selected={lunch && m.value === "lunch"}>
            {m.label}
          </span>
        ))}
      </div>
      <div className="gif-fields">
        <div className="gif-field">
          <small>Rating</small>
          <Stars value={stars} />
        </div>
        <div className="gif-field">
          <small>Note</small>
          <span data-empty={!note}>
            {note || "How was it?"}
            {typing && <i className="gif-caret" />}
          </span>
        </div>
      </div>
      <span className="gif-save primary-button" data-down={t > 0.8 && t < 0.86}>
        {saved ? (
          <>
            <Check strokeWidth={2.6} /> Saved
          </>
        ) : (
          "Save meal"
        )}
      </span>
      {t > 0.03 && t < 0.18 && (
        <Cursor
          x={lerp(84, 40, seg(t, 0.03, 0.12))}
          y={lerp(94, 39, seg(t, 0.03, 0.12))}
          down={t > 0.12}
        />
      )}
      {t > 0.72 && t < 0.88 && (
        <Cursor
          x={lerp(84, 52, seg(t, 0.72, 0.8))}
          y={lerp(66, 90, seg(t, 0.72, 0.8))}
          down={t > 0.8}
        />
      )}
    </div>
  );
}

function RememberGif({ t }: { t: number }) {
  const shown = Math.floor(seg(t, 0.04, 0.46) * filledDays.length);
  const visible = new Set(filledDays.slice(0, shown));
  const move = seg(t, 0.48, 0.58);
  return (
    <div className="gif">
      <div className="gif-cal-head">
        <strong>December 2026</strong>
        <small>
          {shown} {shown === 1 ? "day" : "days"}
        </small>
      </div>
      <MiniCalendar visible={visible} selected={t > 0.6 ? 25 : undefined} />
      <div className="gif-daysheet" style={vars({ "--s": ease(seg(t, 0.64, 0.76)) })}>
        <span>
          <strong>Friday, Dec 25</strong>
          <small>3 meals</small>
        </span>
        <div>
          {["croissant", "salmon", "noodles"].map((m) => (
            <img key={m} src={food(m)} alt="" loading="lazy" />
          ))}
        </div>
      </div>
      {t > 0.46 && t < 0.66 && (
        <Cursor x={lerp(88, 77, move)} y={lerp(96, 68, move)} down={t > 0.58 && t < 0.63} />
      )}
    </div>
  );
}
