import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Camera,
  Check,
  ImagePlus,
  Lock,
  Map as MapIcon,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Star,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { NomoryLogo } from "@/components/nomory-logo";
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

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

const food = (name: string) => `/website/food-${name}.webp`;

const pillars = [
  {
    title: "Snap it in seconds",
    body: "A photo is enough. Nomory saves the date and time for you.",
    icon: Camera,
    demo: "snap",
  },
  {
    title: "Nothing to count",
    body: "No calories, no macros, no homework. Just the meal and the moment.",
    icon: Sparkles,
    demo: "count",
  },
  {
    title: "Yours, privately",
    body: "Your diary is tied to your account. Nobody sees it unless you share it.",
    icon: Lock,
    demo: "private",
  },
] as const;

const tabs = [
  {
    id: "capture",
    label: "Capture",
    title: "Take a photo or pick one from your gallery.",
    body: "Open Nomory, tap plus, done. Your meal is saved with today's date before your food gets cold.",
  },
  {
    id: "details",
    label: "Keep details",
    title: "Add a note, rating, price or place.",
    body: "Only when it matters. The little details are what bring a meal back months later.",
  },
  {
    id: "find",
    label: "Find again",
    title: "Search by name, note or location.",
    body: "Ramen, coffee, homemade. Type what you remember and Nomory finds the meal.",
  },
  {
    id: "lookback",
    label: "Look back",
    title: "Every meal, day by day.",
    body: "Your calendar fills up with little plates. Tap any day to relive it.",
  },
] as const;

const stackCards = [
  {
    kicker: "Memories",
    title: "A week becomes your story.",
    body: "Every photo becomes part of a private diary, grouped by day with the meals that shaped it.",
    ui: "week",
  },
  {
    kicker: "Calendar",
    title: "Your month, in plates.",
    body: "See your streak build up and spot that Tuesday you finally tried the new place.",
    ui: "calendar",
  },
  {
    kicker: "Details",
    title: "The note that brings it back.",
    body: "Ratings, prices and places live with the photo, so the memory stays whole.",
    ui: "detail",
  },
] as const;

const featuredMeals = [
  {
    img: "noodles",
    title: "Late-night ramen",
    type: "Dinner",
    place: "Kemang, Jakarta",
    rating: 5,
    price: "Rp 68.000",
    note: "Extra egg. Worth the queue.",
  },
  {
    img: "pancakes",
    title: "Berry pancakes",
    type: "Breakfast",
    place: "Homemade",
    rating: 4,
    price: "Rp 25.000",
    note: "Sunday, slow morning.",
  },
  {
    img: "salmon",
    title: "Salmon poke bowl",
    type: "Lunch",
    place: "Senopati, Jakarta",
    rating: 4,
    price: "Rp 85.000",
    note: "Lunch with the team.",
  },
] as const;

const foodGrid = ["pasta", "salad", "croissant", "eggbowl", "granola", "chickpea"] as const;

const moreTiles = [
  { title: "Want to try", body: "Save places from a link before you forget them.", icon: Bookmark },
  { title: "Food map", body: "See every place you've eaten, pinned.", icon: MapIcon },
  { title: "Recap", body: "Your month of meals, wrapped up.", icon: Sparkles },
  { title: "Spending", body: "Know what your food habits cost.", icon: Wallet },
  { title: "Shared albums", body: "Keep meal memories together with friends.", icon: Users },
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

const navLinks = [
  ["features", "Features"],
  ["memories", "Memories"],
  ["more", "More"],
  ["questions", "FAQ"],
] as const;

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
const weekdays = ["S", "M", "T", "W", "T", "F", "S"];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const vars = (v: Record<string, string | number>) => v as CSSProperties;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Progress 0..1 that loops every `ms` while `running`. Reduced motion pins it to the end. */
function useLoop(ms: number, running: boolean, resetKey: unknown) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setT(1);
      return;
    }
    setT(0);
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
  }, [ms, running, resetKey]);
  return t;
}

/** 0..1 progress of t inside [a, b]. */
const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const typed = (text: string, p: number) => text.slice(0, Math.round(text.length * p));
const ease = (p: number) => 1 - Math.pow(1 - p, 3);
const lerp = (a: number, b: number, p: number) => a + (b - a) * ease(p);

function Stars({ value, size = "size-3.5" }: { value: number; size?: string }) {
  return (
    <span className="ui-stars" role="img" aria-label={`Rated ${value} out of 5`}>
      {Array.from({ length: 5 }, (_, s) => (
        <Star key={s} className={size} fill={s < value ? "currentColor" : "none"} />
      ))}
    </span>
  );
}

function Check3({ className = "size-3.5" }: { className?: string }) {
  return <Check className={className} strokeWidth={3} />;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function WebsiteLandingPage() {
  const root = useRef<HTMLElement | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [section, setSection] = useState<string>("");

  // Reveal-on-scroll, nav state and active-section highlight.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = prefersReducedMotion();
    const items = el.querySelectorAll<HTMLElement>("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6%" },
    );
    items.forEach((item) => (reduce ? item.classList.add("is-revealed") : observer.observe(item)));

    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setSection(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    navLinks.forEach(([id]) => {
      const node = document.getElementById(id);
      if (node) spy.observe(node);
    });

    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      spy.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <main ref={root} id="main-content" className="lp">
      <a className="lp-skip" href="#features">
        Skip to features
      </a>

      <div className="lp-banner">
        <span className="lp-banner-dot" aria-hidden="true" />
        <span>New: Want to try, Food map and monthly Recap are here.</span>
        <Link to="/login" className="lp-banner-link">
          Try them <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <header className={`lp-nav${scrolled ? " is-scrolled" : ""}`}>
        <nav className="lp-nav-inner" aria-label="Main navigation">
          <Link to="/website" className="lp-logo" aria-label="Nomory home">
            <NomoryLogo className="text-[28px]" />
          </Link>
          <div className="lp-nav-links">
            {navLinks.map(([id, label]) => (
              <a key={id} href={`#${id}`} data-active={section === id}>
                {label}
              </a>
            ))}
          </div>
          <div className="lp-nav-actions">
            <Link to="/login" className="lp-nav-login">
              Log in
            </Link>
            <Link to="/login" className="lp-btn lp-btn-sm">
              Start your diary
            </Link>
          </div>
        </nav>
      </header>

      <Hero />

      {/* PILLARS */}
      <section className="lp-section lp-shell" aria-labelledby="pillars-title">
        <div className="lp-heading lp-heading-center" data-reveal>
          <p className="lp-kicker">Built around real meals</p>
          <h2 id="pillars-title">Real food, nothing to count.</h2>
          <p>A diary for the meals worth keeping, without turning food into a chore.</p>
        </div>
        <div className="lp-pillars">
          {pillars.map(({ title, body, icon: Icon, demo }, i) => (
            <article
              key={title}
              className="lp-card lp-pillar"
              data-reveal
              style={vars({ "--d": `${i * 90}ms` })}
            >
              <div className="lp-pillar-demo" aria-hidden="true">
                <PillarDemo type={demo} />
              </div>
              <div className="lp-pillar-copy">
                <span className="lp-icon">
                  <Icon className="size-4" strokeWidth={2.2} />
                </span>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <FeatureTabs />

      {/* STACKING CARDS */}
      <section id="memories" className="lp-section lp-shell" aria-labelledby="stack-title">
        <div className="lp-heading" data-reveal>
          <p className="lp-kicker">Your diary</p>
          <h2 id="stack-title">Come back to it anytime.</h2>
        </div>
        <div className="lp-stack">
          {stackCards.map((card, i) => (
            <article key={card.kicker} className="lp-stack-card" style={vars({ "--i": i })}>
              <div className="lp-stack-copy">
                <span className="lp-stack-num">0{i + 1}</span>
                <p className="lp-kicker">{card.kicker}</p>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
                <Link to="/login" className="lp-btn lp-btn-dark lp-btn-sm">
                  Start your diary <ArrowRight className="size-4" />
                </Link>
              </div>
              <div className="lp-stack-art" aria-hidden="true">
                {card.ui === "week" && <WeekUI />}
                {card.ui === "calendar" && <CalendarUI />}
                {card.ui === "detail" && <DetailUI />}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* FEATURED MEALS */}
      <section className="lp-section lp-shell" aria-labelledby="featured-title">
        <div className="lp-heading lp-heading-row" data-reveal>
          <div>
            <p className="lp-kicker">Recently remembered</p>
            <h2 id="featured-title">Every meal has a story.</h2>
          </div>
          <p>A peek at what a page in Nomory can hold.</p>
        </div>
        <div className="lp-meals">
          {featuredMeals.map((meal, i) => (
            <article
              key={meal.title}
              className="lp-meal"
              data-reveal
              style={vars({ "--d": `${i * 90}ms` })}
            >
              <div className="lp-meal-photo">
                <img src={food(meal.img)} alt={meal.title} loading="lazy" />
                <span className="lp-meal-type">{meal.type}</span>
              </div>
              <div className="lp-meal-body">
                <div className="lp-meal-top">
                  <h3>{meal.title}</h3>
                  <span className="lp-meal-price">{meal.price}</span>
                </div>
                <p className="lp-meal-note">“{meal.note}”</p>
                <div className="lp-meal-meta">
                  <span>
                    <MapPin className="size-3.5" /> {meal.place}
                  </span>
                  <Stars value={meal.rating} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* FOOD GRID */}
      <section className="lp-section lp-shell" aria-labelledby="grid-title">
        <div className="lp-heading lp-heading-center" data-reveal>
          <h2 id="grid-title">
            Breakfast. Lunch. Dinner. <span>Late-night noodles.</span>
          </h2>
        </div>
        <div className="lp-food-grid" aria-hidden="true">
          {foodGrid.map((name, i) => (
            <img
              key={name}
              src={food(name)}
              alt=""
              loading="lazy"
              data-reveal
              style={vars({ "--d": `${i * 60}ms` })}
            />
          ))}
        </div>
      </section>

      {/* MORE */}
      <section id="more" className="lp-section lp-shell" aria-labelledby="more-title">
        <div className="lp-heading lp-heading-center" data-reveal>
          <p className="lp-kicker">More ways to remember</p>
          <h2 id="more-title">Find what you love, again.</h2>
        </div>
        <div className="lp-tiles">
          {moreTiles.map(({ title, body, icon: Icon }, i) => (
            <Link
              to="/login"
              key={title}
              className="lp-card lp-tile"
              data-reveal
              style={vars({ "--d": `${i * 70}ms` })}
            >
              <span className="lp-icon">
                <Icon className="size-4" strokeWidth={2.2} />
              </span>
              <span className="lp-tile-title">{title}</span>
              <span className="lp-tile-body">{body}</span>
              <ArrowUpRight className="lp-tile-arrow size-4" />
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="questions" className="lp-section lp-shell lp-faq" aria-labelledby="faq-title">
        <div className="lp-heading" data-reveal>
          <p className="lp-kicker">FAQ</p>
          <h2 id="faq-title">A diary should feel easy to keep.</h2>
          <p>Simple answers before you save your first meal.</p>
        </div>
        <div className="lp-faq-list">
          {questions.map((item) => (
            <details className="lp-faq-item" key={item.question}>
              <summary>
                <span>{item.question}</span>
                <span className="lp-faq-toggle" aria-hidden="true">
                  <Plus className="size-4" />
                </span>
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="lp-shell lp-final" aria-labelledby="final-title">
        <div className="lp-final-card" data-reveal>
          <div className="lp-final-copy">
            <h2 id="final-title">Start remembering your meals.</h2>
            <p>Start with a photo. Add more when you want to.</p>
            <Link to="/login" className="lp-btn lp-btn-light">
              Save your first meal <ArrowRight className="size-5" />
            </Link>
          </div>
          <div className="lp-final-phone" aria-hidden="true">
            <div className="lp-phone">
              <div className="lp-phone-screen">
                <img src="/website/screen-calendar.webp" alt="" loading="lazy" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="lp-footer" aria-label="Footer">
        <div className="lp-shell lp-footer-top">
          <div className="lp-footer-brand">
            <p>Your meals, remembered.</p>
          </div>
          <div className="lp-footer-cols">
            <div>
              <h4>Product</h4>
              <a href="#features">Features</a>
              <a href="#memories">Memories</a>
              <a href="#more">More</a>
            </div>
            <div>
              <h4>Nomory</h4>
              <Link to="/login">Start your diary</Link>
              <Link to="/privacy-policy">Privacy policy</Link>
              <Link to="/terms">Terms</Link>
            </div>
          </div>
        </div>
        <div className="lp-footer-mark" aria-hidden="true">
          <NomoryLogo className="lp-footer-logo" />
        </div>
        <div className="lp-shell lp-footer-bottom">
          <span>© {new Date().getFullYear()} Nomory</span>
          <span>Made for people who love food.</span>
        </div>
      </footer>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Hero: three real app screens that tilt with the pointer and fan     */
/* out as you scroll.                                                  */
/* ------------------------------------------------------------------ */

function Hero() {
  const stage = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el || prefersReducedMotion()) return;
    let frame = 0;
    let px = 0;
    let py = 0;
    const apply = () => {
      frame = 0;
      el.style.setProperty("--spread", Math.min(1, window.scrollY / 420).toFixed(3));
      el.style.setProperty("--rx", `${(-py * 6).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(px * 8).toFixed(2)}deg`);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX / window.innerWidth - 0.5;
      py = e.clientY / window.innerHeight - 0.5;
      queue();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", queue, { passive: true });
    apply();
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", queue);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section className="lp-hero" aria-labelledby="lp-hero-title">
      <div className="lp-shell lp-hero-copy">
        <p className="lp-chip lp-rise" style={vars({ "--d": "0ms" })}>
          <span className="lp-chip-dot" /> A visual food diary
        </p>
        <h1 id="lp-hero-title" className="lp-hero-title lp-rise" style={vars({ "--d": "80ms" })}>
          Your meals, <em>remembered.</em>
        </h1>
        <p className="lp-hero-body lp-rise" style={vars({ "--d": "180ms" })}>
          Save the meals you love, with the little details that make them yours. Snap it now, find
          it again anytime.
        </p>
        <div className="lp-hero-ctas lp-rise" style={vars({ "--d": "260ms" })}>
          <Link to="/login" className="lp-btn">
            Save your first meal <ArrowRight className="size-5" />
          </Link>
          <a href="#features" className="lp-btn lp-btn-ghost">
            See how it works
          </a>
        </div>
        <ul className="lp-hero-proof lp-rise" style={vars({ "--d": "340ms" })}>
          <li>Free to start</li>
          <li>Phone &amp; computer</li>
          <li>Private by default</li>
        </ul>
      </div>

      <div className="lp-stage" ref={stage} aria-hidden="true">
        <div className="lp-stage-inner">
          <div className="lp-phone lp-stage-phone is-left">
            <div className="lp-phone-screen">
              <img src="/website/screen-calendar.webp" alt="" />
            </div>
          </div>
          <div className="lp-phone lp-stage-phone is-right">
            <div className="lp-phone-screen">
              <img src="/website/screen-meal.webp" alt="" />
            </div>
          </div>
          <div className="lp-phone lp-stage-phone is-center">
            <div className="lp-phone-screen">
              <img className="lp-phone-scroll" src="/website/screen-memories-long.webp" alt="" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Pillar mini components                                              */
/* ------------------------------------------------------------------ */

function PillarDemo({ type }: { type: (typeof pillars)[number]["demo"] }) {
  if (type === "snap")
    return (
      <div className="pd-snap">
        <img src={food("eggbowl")} alt="" loading="lazy" />
        <span className="pd-snap-meta">
          <strong>Egg rice bowl</strong>
          <small>Saved today, 12:40 PM</small>
        </span>
        <span className="pd-check">
          <Check3 />
        </span>
      </div>
    );
  if (type === "count")
    return (
      <div className="pd-count">
        <span className="pd-strike">Calories</span>
        <span className="pd-strike">Macros</span>
        <span className="pd-strike">Grams</span>
        <span className="ui-pill is-accent">
          <Check3 className="size-3" /> Just the meal
        </span>
      </div>
    );
  return (
    <div className="pd-private">
      <div className="pd-row">
        <Lock className="size-4" />
        <span>
          <strong>Only me</strong>
          <small>Visible to your account</small>
        </span>
        <span className="pd-toggle is-on" />
      </div>
      <div className="pd-row is-muted">
        <Users className="size-4" />
        <span>
          <strong>Shared album</strong>
          <small>Invite friends when you want</small>
        </span>
        <span className="pd-toggle" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Diary UI components built from real photos                          */
/* ------------------------------------------------------------------ */

function WeekUI() {
  const days = [
    { day: "Wednesday, Oct 21", meta: "3 meals · Today", meals: ["salmon", "pasta", "granola"] },
    { day: "Tuesday, Oct 20", meta: "2 meals", meals: ["noodles", "pancakes"] },
    { day: "Monday, Oct 19", meta: "2 meals", meals: ["salad", "croissant"] },
  ];
  return (
    <div className="ui-panel">
      <div className="ui-head">
        <strong>Memories</strong>
        <span className="ui-iconbtn">
          <Search className="size-3.5" />
        </span>
      </div>
      <div className="ui-stats">
        <span>
          <small>Meals saved</small>
          <strong>41</strong>
        </span>
        <span>
          <small>Days logged</small>
          <strong>21</strong>
        </span>
        <span>
          <small>Streak</small>
          <strong>21 days</strong>
        </span>
      </div>
      {days.map((d) => (
        <div className="ui-day" key={d.day}>
          <div className="ui-day-head">
            <strong>{d.day}</strong>
            <small>{d.meta}</small>
          </div>
          <div className="ui-thumbs">
            {d.meals.map((m) => (
              <img key={m} src={food(m)} alt="" loading="lazy" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CalendarGrid({ visible, selected }: { visible?: Set<number>; selected?: boolean }) {
  return (
    <div className="ui-cal-grid">
      {weekdays.map((d, i) => (
        <small key={i}>{d}</small>
      ))}
      {calendarCells.map((day, i) => {
        const show = day && (!visible || visible.has(day));
        const meal = show ? calendarMeals[day] : undefined;
        const today = day === 21 && (selected ?? true);
        return (
          <span key={i} className={`ui-cal-cell${today ? " is-today" : ""}`}>
            {meal ? <img src={food(meal)} alt="" loading="lazy" /> : day || ""}
          </span>
        );
      })}
    </div>
  );
}

function CalendarUI() {
  return (
    <div className="ui-panel">
      <div className="ui-head">
        <strong>October 2026</strong>
        <span className="ui-pill is-accent">21-day streak</span>
      </div>
      <CalendarGrid />
    </div>
  );
}

function DetailUI() {
  return (
    <div className="ui-panel">
      <div className="ui-photo">
        <img src={food("pasta")} alt="" loading="lazy" />
      </div>
      <div className="ui-head">
        <span>
          <strong>Spaghetti pomodoro</strong>
          <small>Wednesday, Oct 21 · 12:40 PM</small>
        </span>
        <span className="ui-pill is-accent">Lunch</span>
      </div>
      <div className="ui-fields">
        <span className="ui-field">
          <small>Price</small>
          <strong>Rp 45.000</strong>
        </span>
        <span className="ui-field">
          <small>Rating</small>
          <Stars value={4} size="size-3" />
        </span>
      </div>
      <div className="ui-field">
        <small>Note</small>
        <strong>Lunch with the team. Ask for extra basil next time.</strong>
      </div>
      <div className="ui-field ui-field-row">
        <MapPin className="size-4" />
        <strong>Senopati, Jakarta</strong>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* How it works: tabs with looping, GIF-like product demos             */
/* ------------------------------------------------------------------ */

const TAB_MS = 6500;

function FeatureTabs() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.3,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !inView || prefersReducedMotion()) return;
    const timer = window.setTimeout(() => setActive((a) => (a + 1) % tabs.length), TAB_MS);
    return () => window.clearTimeout(timer);
  }, [active, paused, inView]);

  // Keep the active tab visible when the tab row scrolls sideways on phones.
  useEffect(() => {
    const list = listRef.current;
    const btn = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !btn || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({ left: btn.offsetLeft - 16, behavior: "smooth" });
  }, [active]);

  // The demo keeps looping while hovered; only the auto-advance pauses.
  const t = useLoop(TAB_MS, inView, active);
  const tab = tabs[active] ?? tabs[0];

  return (
    <section id="features" ref={ref} className="lp-tabs-section" aria-labelledby="tabs-title">
      <div className="lp-shell">
        <div className="lp-heading lp-heading-center" data-reveal>
          <p className="lp-kicker">How it works</p>
          <h2 id="tabs-title">More than a camera roll.</h2>
        </div>
        <div
          className="lp-tabpanel"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="lp-tabpanel-side">
            <div ref={listRef} className="lp-tablist" role="tablist" aria-label="Nomory features">
              {tabs.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`tab-${item.id}`}
                  aria-selected={i === active}
                  aria-controls="lp-tabpanel"
                  className="lp-tab"
                  onClick={() => setActive(i)}
                >
                  <span className="lp-tab-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="lp-tab-text">
                    <strong>{item.label}</strong>
                    <span>{item.title}</span>
                  </span>
                  {i === active && (
                    <i className="lp-tab-progress" style={vars({ "--p": paused ? 1 : t })} />
                  )}
                </button>
              ))}
            </div>
            <Link to="/login" className="lp-btn lp-btn-sm lp-tab-cta">
              Try it free <ArrowRight className="size-4" />
            </Link>
          </div>
          <div
            className="lp-demo-stage"
            id="lp-tabpanel"
            role="tabpanel"
            aria-labelledby={`tab-${tab.id}`}
          >
            <div className="lp-demo-window" key={tab.id}>
              <div className="lp-demo-bar">
                <NomoryLogo className="text-[15px]" />
                <span>{tab.label}</span>
              </div>
              <div className="lp-demo-body" aria-hidden="true">
                {tab.id === "capture" && <CaptureDemo t={t} />}
                {tab.id === "details" && <DetailsDemo t={t} />}
                {tab.id === "find" && <FindDemo t={t} />}
                {tab.id === "lookback" && <LookbackDemo t={t} />}
              </div>
            </div>
            <p className="lp-demo-caption">{tab.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Cursor({ x, y, down }: { x: number; y: number; down: boolean }) {
  return (
    <span
      className={`demo-cursor${down ? " is-down" : ""}`}
      style={vars({ left: `${x}%`, top: `${y}%` })}
    />
  );
}

function Caret({ on }: { on: boolean }) {
  return on ? <i className="demo-caret" /> : null;
}

function CaptureDemo({ t }: { t: number }) {
  const move = seg(t, 0.04, 0.2);
  const tapped = t > 0.2 && t < 0.27;
  const shot = t >= 0.3;
  return (
    <div className="demo">
      {!shot ? (
        <div className="demo-sheet">
          <strong className="demo-title">Add a meal</strong>
          <small className="demo-sub">Take a photo or choose one from your gallery.</small>
          <div className={`demo-option${tapped ? " is-pressed" : ""}`}>
            <span className="lp-icon">
              <Camera className="size-4" />
            </span>
            <span>
              <strong>Take a photo</strong>
              <small>Use your camera</small>
            </span>
          </div>
          <div className="demo-option">
            <span className="lp-icon">
              <ImagePlus className="size-4" />
            </span>
            <span>
              <strong>Choose from gallery</strong>
              <small>Pick a saved photo</small>
            </span>
          </div>
        </div>
      ) : (
        <div className="demo-shot" style={vars({ "--s": ease(seg(t, 0.3, 0.42)) })}>
          <img src={food("pasta")} alt="" />
          <div className="demo-shot-meta" style={vars({ "--s": ease(seg(t, 0.42, 0.54)) })}>
            <span className="ui-pill is-accent">Lunch</span>
            <span className="ui-pill">Today · 12:40 PM</span>
          </div>
        </div>
      )}
      {t > 0.27 && t < 0.33 && <span className="demo-flash" />}
      <div className={`demo-toast${t >= 0.58 ? " is-in" : ""}`}>
        <span className="pd-check">
          <Check3 />
        </span>
        <span>
          <strong>Meal saved</strong>
          <small>Added to today</small>
        </span>
      </div>
      {t < 0.3 && <Cursor x={lerp(80, 46, move)} y={lerp(90, 44, move)} down={tapped} />}
    </div>
  );
}

function DetailsDemo({ t }: { t: number }) {
  const stars = Math.min(4, Math.floor(seg(t, 0.08, 0.3) * 5));
  const typingPrice = t > 0.32 && t < 0.46;
  const typingNote = t > 0.46 && t < 0.7;
  const price = typed("Rp 45.000", seg(t, 0.32, 0.44));
  const note = typed("Lunch with the team", seg(t, 0.46, 0.68));
  const place = t > 0.72;
  return (
    <div className="demo">
      <div className="demo-meal">
        <img src={food("pasta")} alt="" />
        <span>
          <strong>Spaghetti pomodoro</strong>
          <small>Lunch · 12:40 PM</small>
        </span>
      </div>
      <div className={`demo-field${t > 0.06 && t < 0.32 ? " is-focus" : ""}`}>
        <small>Rating</small>
        <Stars value={stars} size="size-4" />
      </div>
      <div className={`demo-field${typingPrice ? " is-focus" : ""}`}>
        <small>Price</small>
        <strong>
          {price || <span className="demo-placeholder">Rp 0</span>}
          <Caret on={typingPrice} />
        </strong>
      </div>
      <div className={`demo-field${typingNote ? " is-focus" : ""}`}>
        <small>Note</small>
        <strong>
          {note || <span className="demo-placeholder">How was it?</span>}
          <Caret on={typingNote} />
        </strong>
      </div>
      <div className={`demo-field demo-place${place ? " is-in" : ""}`}>
        <MapPin className="size-4" />
        <strong>{place ? "Senopati, Jakarta" : "Add location"}</strong>
      </div>
      <span className={`demo-save${t > 0.84 && t < 0.9 ? " is-pressed" : ""}`}>
        {t > 0.9 ? (
          <>
            <Check3 className="size-4" /> Saved
          </>
        ) : (
          "Save meal"
        )}
      </span>
    </div>
  );
}

const searchRows = [
  { img: "pasta", title: "Spaghetti pomodoro", meta: "Senopati · Oct 21" },
  { img: "noodles", title: "Late-night ramen", meta: "Kemang · Oct 14" },
  { img: "pancakes", title: "Berry pancakes", meta: "Homemade · Oct 20" },
  { img: "salad", title: "Garden salad", meta: "Kuningan · Oct 19" },
];

function FindDemo({ t }: { t: number }) {
  const query = typed("ramen", seg(t, 0.08, 0.3));
  const filtered = t > 0.34;
  const pick = t > 0.62 && t < 0.7;
  const move = seg(t, 0.44, 0.62);

  if (t >= 0.7)
    return (
      <div className="demo">
        <div className="demo-open" style={vars({ "--s": ease(seg(t, 0.7, 0.8)) })}>
          <div className="ui-photo">
            <img src={food("noodles")} alt="" />
          </div>
          <div className="ui-head">
            <span>
              <strong>Late-night ramen</strong>
              <small>Wednesday, Oct 14 · 11:20 PM</small>
            </span>
            <Stars value={5} size="size-3" />
          </div>
          <div className="ui-field">
            <small>Note</small>
            <strong>Extra egg. Worth the queue.</strong>
          </div>
          <div className="ui-field ui-field-row">
            <MapPin className="size-4" />
            <strong>Kemang, Jakarta</strong>
          </div>
        </div>
      </div>
    );

  return (
    <div className="demo">
      <div className={`demo-search${t > 0.06 ? " is-focus" : ""}`}>
        <Search className="size-4" />
        <span>
          {query || <span className="demo-placeholder">Ramen, coffee, homemade…</span>}
          <Caret on={t > 0.06 && t < 0.34} />
        </span>
        {query && <X className="size-3.5 demo-clear" />}
      </div>
      <small className="demo-label">{filtered ? "1 result" : "Recent"}</small>
      <div className="demo-results">
        {searchRows.map((row) => {
          const hit = row.img === "noodles";
          const cls = [
            "demo-row",
            filtered && !hit ? "is-hidden" : "",
            filtered && hit ? "is-hit" : "",
            pick && hit ? "is-pressed" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <div key={row.title} className={cls}>
              <img src={food(row.img)} alt="" />
              <span>
                <strong>{row.title}</strong>
                <small>{row.meta}</small>
              </span>
            </div>
          );
        })}
      </div>
      {t > 0.4 && <Cursor x={lerp(84, 56, move)} y={lerp(92, 36, move)} down={pick} />}
    </div>
  );
}

const filledDays = Object.keys(calendarMeals).map(Number);

function LookbackDemo({ t }: { t: number }) {
  const shown = Math.floor(seg(t, 0.04, 0.5) * filledDays.length);
  const visible = new Set(filledDays.slice(0, shown));
  const move = seg(t, 0.5, 0.6);
  return (
    <div className="demo">
      <div className="ui-head">
        <strong>October 2026</strong>
        <span className="ui-pill is-accent">{shown} days logged</span>
      </div>
      <CalendarGrid visible={visible} selected={t > 0.6} />
      <div className="demo-daysheet" style={vars({ "--s": ease(seg(t, 0.66, 0.78)) })}>
        <span className="ui-day-head">
          <strong>Wednesday, Oct 21</strong>
          <small>3 meals</small>
        </span>
        <div className="ui-thumbs">
          {["salmon", "pasta", "granola"].map((m) => (
            <img key={m} src={food(m)} alt="" />
          ))}
        </div>
      </div>
      {t > 0.48 && t < 0.68 && (
        <Cursor x={lerp(86, 64, move)} y={lerp(94, 66, move)} down={t > 0.58 && t < 0.64} />
      )}
    </div>
  );
}
