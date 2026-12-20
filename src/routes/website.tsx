import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Camera,
  Check,
  Heart,
  ImagePlus,
  MapPin,
  NotebookPen,
  Plus,
  Search,
  Star,
} from "lucide-react";
import { NomoryLogo } from "@/components/nomory-logo";
import { MEAL_TYPES } from "@/lib/meals";
import "@/website.css";

export const Route = createFileRoute("/website")({
  head: () => ({
    meta: [
      { title: "Nomory | Your meals, remembered" },
      {
        name: "description",
        content: "A visual food diary for the meals, places, and little details worth remembering.",
      },
      { property: "og:title", content: "Nomory | Your meals, remembered" },
      {
        property: "og:description",
        content: "Capture a meal. Keep the moment. Come back to it anytime.",
      },
    ],
  }),
  component: WebsiteLandingPage,
});

const features = [
  {
    title: "Capture a meal",
    description: "Take a photo now or choose one from your gallery.",
    icon: Camera,
    preview: "photo",
    className: "website-feature-capture",
  },
  {
    title: "Keep the details",
    description: "Add a note, rating, menu, price, or location when it matters.",
    icon: NotebookPen,
    preview: "details",
    className: "website-feature-details",
  },
  {
    title: "Find it again",
    description: "Find every meal by day, place, or the details you remember.",
    icon: BookOpen,
    preview: "calendar",
    className: "website-feature-calendar",
  },
] as const;

const steps = [
  {
    title: "Capture",
    description: "Take a photo or choose one from your gallery.",
    icon: Camera,
    preview: "capture",
  },
  {
    title: "Save",
    description: "Add only the details you want to keep.",
    icon: NotebookPen,
    preview: "save",
  },
  {
    title: "Remember",
    description: "Your meal joins your diary, ready to revisit.",
    icon: BookOpen,
    preview: "remember",
  },
] as const;

const questions = [
  {
    question: "Do I need to fill in every detail?",
    answer:
      "No. A photo is enough. Add a rating, note, menu, price, or location only when it helps you remember.",
  },
  {
    question: "Is Nomory a calorie tracker?",
    answer:
      "No. Nomory is a food diary for memories, not numbers. There is nothing to count and nothing to look up.",
  },
  {
    question: "Where do my saved meals go?",
    answer:
      "Your meals appear in Memories and Calendar, organized by date so you can find them again.",
  },
  {
    question: "Can I use Nomory on my phone and computer?",
    answer: "Yes. Sign in to the same account and your diary stays with you across devices.",
  },
  {
    question: "Is my food diary private?",
    answer:
      "Yes. Your meals and details are tied to your account. Read the Privacy Policy to learn more.",
  },
] as const;

const memoryDetails = [
  {
    label: "Day by day",
    description: "See the meals that shaped your week.",
    icon: CalendarDays,
  },
  {
    label: "The little details",
    description: "Keep the note that brings it back.",
    icon: Heart,
  },
  {
    label: "Places worth returning to",
    description: "Remember where your favorite meals began.",
    icon: MapPin,
  },
] as const;

const moreWays = [
  {
    title: "Want to try",
    description: "Paste a link and save the places you want to eat at next.",
    image: "/illustrations/menu/want-to-try.webp",
  },
  {
    title: "Food map",
    description: "See every place you have eaten, pinned on one map.",
    image: "/illustrations/menu/food-map.webp",
  },
  {
    title: "Monthly recap",
    description: "Your month of meals, wrapped up in one look back.",
    image: "/illustrations/menu/recap.webp",
  },
  {
    title: "Spending",
    description: "Know what your favorite meals and places cost you.",
    image: "/illustrations/menu/spending.webp",
  },
  {
    title: "Shared albums",
    description: "Keep meal memories together with friends and family.",
    image: "/illustrations/menu/shared-albums.webp",
  },
] as const;

const GIF_MS = 6000;
const mealChips = MEAL_TYPES.slice(0, 4);
const food = (name: string) => `/website/food-${name}.webp`;
const vars = (v: Record<string, string | number>) => v as CSSProperties;

// October 2026 starts on a Thursday, so the grid opens with four blanks.
const calendarMeals: Record<number, string> = {
  2: "croissant",
  3: "pasta",
  5: "salad",
  6: "noodles",
  8: "granola",
  9: "eggbowl",
  10: "pancakes",
  12: "salmon",
  13: "chickpea",
  14: "noodles",
  15: "pasta",
  16: "croissant",
  17: "salad",
  19: "salmon",
  20: "pancakes",
  21: "pasta",
};
const calendarCells = [
  ...Array.from({ length: 4 }, () => 0),
  ...Array.from({ length: 31 }, (_, i) => i + 1),
];
const filledDays = Object.keys(calendarMeals).map(Number);

function WebsiteLandingPage() {
  const revealRoot = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = revealRoot.current;
    if (!root) return;
    const revealItems = root.querySelectorAll<HTMLElement>("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: "0px 0px -8%" },
    );
    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <main
      ref={revealRoot}
      id="main-content"
      className="website-page min-h-[100dvh] overflow-hidden"
    >
      <a className="website-skip-link" href="#features">
        Skip to features
      </a>
      <nav className="website-nav" aria-label="Main navigation">
        <Link to="/website" className="website-logo" aria-label="Nomory home">
          <NomoryLogo className="text-[28px]" />
        </Link>
        <div className="website-nav-links">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#more">More</a>
          <a href="#questions">FAQ</a>
        </div>
        <Link to="/login" className="website-nav-cta">
          Start your diary <ArrowRight className="size-4" />
        </Link>
      </nav>

      <section className="website-hero" aria-labelledby="website-hero-title">
        <div className="website-hero-art">
          <img
            className="website-hero-image"
            src="/website-hero-mockup.png"
            alt="Nomory app mockup surrounded by cheerful food memory characters"
          />
        </div>
        <div className="website-hero-copy">
          <h1 id="website-hero-title">Your meals, remembered.</h1>
          <p className="website-hero-body">
            Save the meals you love, with the little details that make them yours.
          </p>
          <div className="website-hero-actions">
            <Link to="/login" className="website-primary-button">
              Save your first meal <ArrowRight className="size-5" />
            </Link>
            <a href="#how-it-works" className="website-secondary-button">
              See how it works
            </a>
          </div>
          <ul className="website-hero-proof" aria-label="Why Nomory">
            <li>
              <Check className="size-3.5" strokeWidth={3} /> Free to start
            </li>
            <li>
              <Check className="size-3.5" strokeWidth={3} /> Phone &amp; computer
            </li>
            <li>
              <Check className="size-3.5" strokeWidth={3} /> Private by default
            </li>
          </ul>
        </div>
      </section>

      <section
        id="features"
        aria-labelledby="features-title"
        className="website-section website-features-section"
      >
        <div className="website-section-shell">
          <div className="website-section-heading">
            <h2 id="features-title">Keep the parts that make a meal yours.</h2>
            <p>
              Nomory gives the little details a place to live, without turning food into a chore.
            </p>
          </div>
          <div className="website-feature-grid">
            {features.map((feature) => (
              <FeatureCard key={feature.title} {...feature} />
            ))}
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        aria-labelledby="how-title"
        className="website-section-shell website-section website-how-section"
      >
        <div className="website-section-heading website-how-heading">
          <h2 id="how-title">Three small moments, kept.</h2>
          <p>Save a meal in seconds, then find it whenever you want to remember.</p>
        </div>
        <HowWalkthrough />
      </section>

      <section
        id="week-remembered"
        aria-labelledby="week-remembered-title"
        className="website-section-shell website-section website-memory-section"
      >
        <div className="website-memory-copy" data-reveal>
          <h2 id="week-remembered-title">A week becomes your story.</h2>
          <p>
            Every photo becomes part of a private diary, ready when you want to remember the moment.
          </p>
          <div className="website-memory-details" aria-label="What Nomory helps you remember">
            {memoryDetails.map(({ label, description, icon: Icon }) => (
              <div className="website-memory-detail" key={label}>
                <span className="website-memory-icon" aria-hidden="true">
                  <Icon className="size-5" strokeWidth={2.2} />
                </span>
                <span>
                  <strong>{label}</strong>
                  <small>{description}</small>
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="website-memory-visual" data-reveal>
          <img
            src="/illustrations/website-week-remembered.png"
            alt="A pink Nomory character revisiting five meals saved across a weekly diary"
          />
        </div>
      </section>

      <section
        id="more"
        aria-labelledby="more-title"
        className="website-section-shell website-section website-more-section"
      >
        <div className="website-section-heading website-more-heading">
          <h2 id="more-title">More ways to remember.</h2>
          <p>When a photo is not the whole story, Nomory has a little more room.</p>
        </div>
        <div className="website-more-grid">
          {moreWays.map((item, index) => (
            <Link to="/login" key={item.title} className="website-more-card" data-reveal>
              <span className="website-more-art">
                <img src={item.image} alt="" loading="lazy" />
              </span>
              <span className="website-more-title">
                {item.title}
                <ArrowUpRight className="size-4" />
              </span>
              <span className="website-more-body">{item.description}</span>
            </Link>
          ))}
        </div>
      </section>

      <section
        id="questions"
        aria-labelledby="questions-title"
        className="website-section-shell website-section website-questions-section"
      >
        <div className="website-questions-intro">
          <h2 id="questions-title">A diary should feel easy to keep.</h2>
          <p>Simple answers before you save your first meal.</p>
        </div>
        <div className="website-faq-list">
          {questions.map((item) => (
            <details className="website-faq-item" key={item.question}>
              <summary>
                <span>{item.question}</span>
                <span className="website-faq-toggle" aria-hidden="true">
                  <Plus className="size-4" />
                </span>
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="website-footer-zone">
        <div className="website-section-shell website-final-cta">
          <div className="website-final-copy">
            <h2>
              Start remembering <span>your meals.</span>
            </h2>
            <p>Start with a photo. Add more when you want to.</p>
          </div>
          <Link to="/login" className="website-primary-button website-final-button">
            Save your first meal <ArrowRight className="size-5" />
          </Link>
        </div>
        <footer className="website-footer website-section-shell" aria-label="Footer">
          <div className="website-footer-brand">
            <NomoryLogo className="text-[25px]" />
            <span>Your meals, remembered.</span>
          </div>
          <div className="website-footer-links">
            <Link to="/privacy-policy">Privacy policy</Link>
            <Link to="/login">Start your diary</Link>
          </div>
        </footer>
      </section>
    </main>
  );
}

function FeatureCard({
  title,
  description,
  icon: Icon,
  preview,
  className,
}: (typeof features)[number]) {
  return (
    <article className={`website-feature-card ${className}`} data-reveal>
      <div className="website-feature-card-header">
        <div className="website-icon-tile">
          <Icon className="size-5" strokeWidth={2.2} />
        </div>
        <div className="website-feature-copy">
          <h3>{title}</h3>
        </div>
      </div>
      <FeaturePreview type={preview} />
      <p className="website-feature-description">{description}</p>
    </article>
  );
}

function FeaturePreview({ type }: { type: (typeof features)[number]["preview"] }) {
  if (type === "photo")
    return (
      <div className="website-feature-preview website-real website-real-capture">
        <img
          className="website-real-photo"
          src={food("pasta")}
          alt="A plate of spaghetti pomodoro"
        />
        <span className="website-real-viewfinder" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="website-real-chips" aria-hidden="true">
          <span>Lunch</span>
          <span>Today · 12:40</span>
        </span>
        <span className="website-real-shutter" aria-hidden="true" />
      </div>
    );
  if (type === "details")
    return (
      <div className="website-feature-preview website-real website-real-details">
        <img className="website-real-photo" src={food("salmon")} alt="A salmon poke bowl" />
        <div className="website-real-card" aria-hidden="true">
          <div className="website-real-card-top">
            <strong>Salmon poke bowl</strong>
            <Stars value={4} />
          </div>
          <p>“Lunch with the team.”</p>
          <div className="website-real-card-meta">
            <span>
              <MapPin className="size-3" /> Senopati, Jakarta
            </span>
            <span>Rp 85.000</span>
          </div>
        </div>
      </div>
    );
  return (
    <div className="website-feature-preview website-real website-real-find" aria-hidden="true">
      <div className="website-real-search">
        <Search className="size-3.5" /> ramen
      </div>
      <MiniCalendar />
    </div>
  );
}

function Stars({ value, size = "size-3" }: { value: number; size?: string }) {
  return (
    <span className="website-stars" role="img" aria-label={`Rated ${value} out of 5`}>
      {Array.from({ length: 5 }, (_, s) => (
        <Star key={s} className={size} fill={s < value ? "currentColor" : "none"} />
      ))}
    </span>
  );
}

function MiniCalendar({ visible, selected = true }: { visible?: Set<number>; selected?: boolean }) {
  return (
    <div className="website-cal">
      {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
        <small key={i}>{d}</small>
      ))}
      {calendarCells.map((day, i) => {
        const meal = day && (!visible || visible.has(day)) ? calendarMeals[day] : undefined;
        return (
          <span key={i} className={day === 21 && selected ? "is-today" : undefined}>
            {meal ? <img src={food(meal)} alt="" loading="lazy" /> : day || ""}
          </span>
        );
      })}
    </div>
  );
}

/* ---------- Three small moments: looping, GIF-like product demos ---------- */

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Progress 0..1 that loops every `ms` while `running`. Reduced motion pins it to the end. */
function useLoop(ms: number, running: boolean) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setT(1);
      return;
    }
    if (!running) return;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (now - last > 33) {
        last = now;
        setT(((now - start) % ms) / ms);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ms, running]);
  return t;
}

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const ease = (p: number) => 1 - Math.pow(1 - p, 3);
const lerp = (a: number, b: number, p: number) => a + (b - a) * ease(p);
const typed = (text: string, p: number) => text.slice(0, Math.round(text.length * p));

function HowWalkthrough() {
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.2,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // One shared clock keeps the three demos in step, like one long GIF.
  const t = useLoop(GIF_MS, inView);

  return (
    <div ref={ref} className="website-how-grid">
      {steps.map((step, index) => (
        <article className="website-how-card" data-reveal key={step.title}>
          <div className="website-how-card-top">
            <div className="website-step-number">{String(index + 1).padStart(2, "0")}</div>
            <ArrowRight className="website-how-arrow size-5" />
          </div>
          <h3>{step.title}</h3>
          <p>{step.description}</p>
          <div className="website-gif" aria-hidden="true">
            {step.preview === "capture" && <CaptureGif t={t} />}
            {step.preview === "save" && <SaveGif t={t} />}
            {step.preview === "remember" && <RememberGif t={t} />}
          </div>
        </article>
      ))}
    </div>
  );
}

function Cursor({ x, y, down }: { x: number; y: number; down: boolean }) {
  return (
    <span
      className={`gif-cursor${down ? " is-down" : ""}`}
      style={vars({ left: `${x}%`, top: `${y}%` })}
    />
  );
}

function CaptureGif({ t }: { t: number }) {
  const move = seg(t, 0.04, 0.2);
  const tapped = t > 0.2 && t < 0.27;
  const shot = t >= 0.3;
  return (
    <div className="gif">
      {!shot ? (
        <div className="gif-sheet">
          <strong className="gif-title">Add a meal</strong>
          <div className={`gif-option${tapped ? " is-pressed" : ""}`}>
            <span className="gif-icon">
              <Camera className="size-3.5" />
            </span>
            <span>
              <strong>Take a photo</strong>
              <small>Use your camera</small>
            </span>
          </div>
          <div className="gif-option">
            <span className="gif-icon">
              <ImagePlus className="size-3.5" />
            </span>
            <span>
              <strong>Choose from gallery</strong>
              <small>Pick a saved photo</small>
            </span>
          </div>
        </div>
      ) : (
        <div className="gif-shot" style={vars({ "--s": ease(seg(t, 0.3, 0.42)) })}>
          <img src={food("pasta")} alt="" />
          <div className="gif-shot-meta" style={vars({ "--s": ease(seg(t, 0.42, 0.54)) })}>
            <span>Lunch</span>
            <span>Today · 12:40</span>
          </div>
        </div>
      )}
      {t > 0.27 && t < 0.33 && <span className="gif-flash" />}
      <div className={`gif-toast${t >= 0.58 && t < 0.94 ? " is-in" : ""}`}>
        <span className="gif-check">
          <Check className="size-3" strokeWidth={3} />
        </span>
        <strong>Meal saved</strong>
      </div>
      {t < 0.3 && <Cursor x={lerp(82, 40, move)} y={lerp(92, 44, move)} down={tapped} />}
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
        <img src={food("pasta")} alt="" />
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
      <div className={`gif-field${t > 0.2 && t < 0.44 ? " is-focus" : ""}`}>
        <small>Rating</small>
        <Stars value={stars} size="size-3.5" />
      </div>
      <div className={`gif-field${typing ? " is-focus" : ""}`}>
        <small>Note</small>
        <strong>
          {note || <span className="gif-placeholder">How was it?</span>}
          {typing && <i className="gif-caret" />}
        </strong>
      </div>
      <span className={`gif-save${t > 0.8 && t < 0.86 ? " is-pressed" : ""}`}>
        {saved ? (
          <>
            <Check className="size-3.5" strokeWidth={3} /> Saved
          </>
        ) : (
          "Save meal"
        )}
      </span>
      {t > 0.04 && t < 0.18 && (
        <Cursor
          x={lerp(80, 38, seg(t, 0.04, 0.12))}
          y={lerp(90, 36, seg(t, 0.04, 0.12))}
          down={t > 0.12}
        />
      )}
      {t > 0.72 && t < 0.88 && (
        <Cursor
          x={lerp(80, 50, seg(t, 0.72, 0.8))}
          y={lerp(70, 90, seg(t, 0.72, 0.8))}
          down={t > 0.8}
        />
      )}
    </div>
  );
}

function RememberGif({ t }: { t: number }) {
  const shown = Math.floor(seg(t, 0.04, 0.5) * filledDays.length);
  const visible = new Set(filledDays.slice(0, shown));
  const move = seg(t, 0.5, 0.6);
  return (
    <div className="gif">
      <div className="gif-cal-head">
        <strong>October 2026</strong>
        <span>{shown} days</span>
      </div>
      <MiniCalendar visible={visible} selected={t > 0.6} />
      <div className="gif-daysheet" style={vars({ "--s": ease(seg(t, 0.66, 0.78)) })}>
        <span>
          <strong>Wednesday, Oct 21</strong>
          <small>3 meals</small>
        </span>
        <div>
          {["salmon", "pasta", "granola"].map((m) => (
            <img key={m} src={food(m)} alt="" />
          ))}
        </div>
      </div>
      {t > 0.48 && t < 0.68 && (
        <Cursor x={lerp(86, 65, move)} y={lerp(94, 70, move)} down={t > 0.58 && t < 0.64} />
      )}
    </div>
  );
}
