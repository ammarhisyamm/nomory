import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, MapPin, Plus, Star } from "lucide-react";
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

const tickerWords = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Late-night noodles",
  "Coffee dates",
  "Sunday pancakes",
  "Mom's cooking",
  "That one ramen",
];

const pillars = [
  {
    title: "Snap it in seconds",
    body: "A photo is enough. Nomory saves the date and time for you.",
    img: "/website/mascot-camera.webp",
    tone: "nom",
  },
  {
    title: "Nothing to look up",
    body: "No calories, no macros, no homework. Just the meal and the moment.",
    img: "/website/mascot-trio-plate.webp",
    tone: "sunny",
  },
  {
    title: "Yours, privately",
    body: "Your diary is tied to your account. Nobody sees it unless you share it.",
    img: "/website/mascot-gallery.webp",
    tone: "leaf",
  },
] as const;

const tabs = [
  {
    id: "capture",
    label: "Capture",
    title: "Take a photo or pick one from your gallery.",
    body: "Open Nomory, tap plus, done. Your meal is saved with today's date before your food gets cold.",
    screen: "/website/screen-add.webp",
    screenAlt: "Nomory Add a meal screen with Take a photo and Choose from gallery",
    mascot: "/website/mascot-camera.webp",
  },
  {
    id: "details",
    label: "Keep details",
    title: "Add a note, rating, price or place.",
    body: "Only when it matters. The little details are what bring a meal back months later.",
    screen: "/website/screen-meal.webp",
    screenAlt: "A saved spaghetti pomodoro with date, price, rating, note and location",
    mascot: "/website/mascot-toast-cal.webp",
  },
  {
    id: "find",
    label: "Find again",
    title: "Search by name, note or location.",
    body: "Ramen, coffee, homemade. Type what you remember and Nomory finds the meal.",
    screen: "/website/screen-search.webp",
    screenAlt: "Nomory search screen",
    mascot: "/website/mascot-search.webp",
  },
  {
    id: "lookback",
    label: "Look back",
    title: "Every meal, day by day.",
    body: "Your calendar fills up with little plates. Tap any day to relive it.",
    screen: "/website/screen-calendar.webp",
    screenAlt: "Nomory calendar filled with meal photos",
    mascot: "/website/mascot-trio-cal.webp",
  },
] as const;

const stackCards = [
  {
    kicker: "Memories",
    title: "A week becomes your story.",
    body: "Every photo becomes part of a private diary, grouped by day with the meals that shaped it.",
    img: "/illustrations/website-week-remembered.png",
    imgAlt: "A pink Nomory character revisiting meals saved across a weekly diary",
    tone: "blush",
  },
  {
    kicker: "Calendar",
    title: "Your month, in plates.",
    body: "See streaks build up and spot that Tuesday you finally tried the new place.",
    img: "/illustrations/website-feature-find-again.png",
    imgAlt: "Nomory character revisiting meals on a calendar",
    tone: "sunny",
  },
  {
    kicker: "Details",
    title: "The note that brings it back.",
    body: "Ratings, menus, prices and places live with the photo, so the memory stays whole.",
    img: "/illustrations/website-feature-details.png",
    imgAlt: "Nomory character keeping meal details and rating",
    tone: "sky",
  },
] as const;

const featuredMeals = [
  {
    img: "/website/food-noodles.webp",
    title: "Late-night ramen",
    type: "Dinner",
    place: "Kemang, Jakarta",
    rating: 5,
    price: "Rp 68.000",
    note: "Extra egg. Worth the queue.",
  },
  {
    img: "/website/food-pancakes.webp",
    title: "Berry pancakes",
    type: "Breakfast",
    place: "Homemade",
    rating: 4,
    price: "Rp 25.000",
    note: "Sunday, slow morning.",
  },
  {
    img: "/website/food-salmon.webp",
    title: "Salmon poke bowl",
    type: "Lunch",
    place: "Senopati, Jakarta",
    rating: 4,
    price: "Rp 85.000",
    note: "Lunch with the team.",
  },
] as const;

const foodRoll = [
  "pasta",
  "salad",
  "croissant",
  "eggbowl",
  "granola",
  "chickpea",
  "noodles",
  "pancakes",
  "salmon",
] as const;

const moreTiles = [
  {
    title: "Want to try",
    body: "Save places from a link before you forget them.",
    img: "/illustrations/menu/want-to-try.webp",
    tone: "blush",
  },
  {
    title: "Food map",
    body: "See every place you've eaten, pinned.",
    img: "/illustrations/menu/food-map.webp",
    tone: "nom",
  },
  {
    title: "Recap",
    body: "Your month of meals, wrapped up.",
    img: "/illustrations/menu/recap.webp",
    tone: "sunny",
  },
  {
    title: "Spending",
    body: "Know what your food habits cost.",
    img: "/illustrations/menu/spending.webp",
    tone: "leaf",
  },
  {
    title: "Shared albums",
    body: "Keep meal memories together with friends.",
    img: "/illustrations/menu/shared-albums.webp",
    tone: "sky",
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

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function WebsiteLandingPage() {
  const root = useRef<HTMLElement | null>(null);
  const [scrolled, setScrolled] = useState(false);

  // Reveal-on-scroll + scroll-linked parallax (skipped for reduced motion).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = el.querySelectorAll<HTMLElement>("[data-reveal]");
    if (reduce) {
      items.forEach((item) => item.classList.add("is-revealed"));
    }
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
    if (!reduce) items.forEach((item) => observer.observe(item));

    const parallax = el.querySelectorAll<HTMLElement>("[data-speed]");
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 12);
      if (reduce) return;
      parallax.forEach((node) => {
        const speed = Number(node.dataset["speed"] ?? 0);
        node.style.setProperty("--parallax", `${(-y * speed).toFixed(1)}px`);
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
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
            <NomoryLogo className="text-[30px]" />
          </Link>
          <div className="lp-nav-links">
            <a href="#features">Features</a>
            <a href="#memories">Memories</a>
            <a href="#more">More</a>
            <a href="#questions">FAQ</a>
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

      {/* HERO */}
      <section className="lp-hero" aria-labelledby="lp-hero-title">
        <div className="lp-shell lp-hero-grid">
          <div className="lp-hero-copy">
            <p className="lp-chip lp-rise" style={{ ["--d" as string]: "0ms" }}>
              <span aria-hidden="true">🍜</span> A visual food diary
            </p>
            <h1 id="lp-hero-title" className="lp-hero-title">
              <span className="lp-line">
                <span className="lp-rise" style={{ ["--d" as string]: "80ms" }}>
                  Your meals,
                </span>
              </span>
              <span className="lp-line">
                <span className="lp-rise lp-hl" style={{ ["--d" as string]: "180ms" }}>
                  remembered.
                </span>
              </span>
            </h1>
            <p className="lp-hero-body lp-rise" style={{ ["--d" as string]: "280ms" }}>
              Save the meals you love, with the little details that make them yours. Snap it now,
              find it again anytime.
            </p>
            <div className="lp-hero-ctas lp-rise" style={{ ["--d" as string]: "360ms" }}>
              <Link to="/login" className="lp-btn">
                Save your first meal <ArrowRight className="size-5" />
              </Link>
              <a href="#features" className="lp-btn lp-btn-ghost">
                See how it works
              </a>
            </div>
            <ul className="lp-hero-proof lp-rise" style={{ ["--d" as string]: "440ms" }}>
              <li>Free to start</li>
              <li>Phone &amp; computer</li>
              <li>Private by default</li>
            </ul>
          </div>

          <div className="lp-hero-art" aria-hidden="true">
            <div className="lp-hero-blob" />
            <div className="lp-phone lp-hero-phone">
              <div className="lp-phone-screen">
                <img className="lp-phone-scroll" src="/website/screen-memories-long.webp" alt="" />
              </div>
            </div>
            <figure className="lp-polaroid lp-p1" data-speed="0.08">
              <img src="/website/food-pasta.webp" alt="" />
              <figcaption>Tue · pomodoro</figcaption>
            </figure>
            <figure className="lp-polaroid lp-p2" data-speed="-0.06">
              <img src="/website/food-croissant.webp" alt="" />
              <figcaption>Sat · bakery run</figcaption>
            </figure>
            <figure className="lp-polaroid lp-p3" data-speed="0.12">
              <img src="/website/food-salad.webp" alt="" />
              <figcaption>Mon · lunch</figcaption>
            </figure>
            <img className="lp-hero-mascot lp-m1" src="/website/mascot-camera.webp" alt="" />
            <img
              className="lp-hero-mascot lp-m2"
              src="/illustrations/menu/food-map.webp"
              alt=""
              data-speed="-0.1"
            />
            <div className="lp-toast">
              <img src="/illustrations/toast-success.png" alt="" />
              <span>
                <strong>Meal saved</strong>
                <small>Spaghetti pomodoro · 12:40</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* TICKER */}
      <div className="lp-ticker" aria-hidden="true">
        <div className="lp-ticker-track">
          {[0, 1].map((copy) => (
            <div className="lp-ticker-group" key={copy}>
              {tickerWords.map((word) => (
                <span key={word}>
                  {word}
                  <i>✦</i>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* PILLARS */}
      <section className="lp-section lp-shell" aria-labelledby="pillars-title">
        <div className="lp-heading lp-heading-center" data-reveal>
          <p className="lp-kicker">Built around real meals</p>
          <h2 id="pillars-title">Real food, nothing to count.</h2>
          <p>A diary for the meals worth keeping, without turning food into a chore.</p>
        </div>
        <div className="lp-pillars">
          {pillars.map((pillar, i) => (
            <article
              key={pillar.title}
              className={`lp-pillar tone-${pillar.tone}`}
              data-reveal
              style={{ ["--d" as string]: `${i * 90}ms` }}
            >
              <img src={pillar.img} alt="" loading="lazy" />
              <h3>{pillar.title}</h3>
              <p>{pillar.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* TABS */}
      <FeatureTabs />

      {/* STACKING CARDS */}
      <section
        id="memories"
        className="lp-section lp-shell lp-stack-section"
        aria-labelledby="stack-title"
      >
        <div className="lp-heading" data-reveal>
          <p className="lp-kicker">Your diary</p>
          <h2 id="stack-title">Come back to it anytime.</h2>
        </div>
        <div className="lp-stack">
          {stackCards.map((card, i) => (
            <article
              key={card.kicker}
              className={`lp-stack-card tone-${card.tone}`}
              style={{ ["--i" as string]: i }}
            >
              <div className="lp-stack-copy">
                <span className="lp-stack-num">0{i + 1}</span>
                <p className="lp-kicker">{card.kicker}</p>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
                <Link to="/login" className="lp-btn lp-btn-dark lp-btn-sm">
                  Start your diary <ArrowRight className="size-4" />
                </Link>
              </div>
              <div className="lp-stack-art">
                <img src={card.img} alt={card.imgAlt} loading="lazy" />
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
              style={{ ["--d" as string]: `${i * 90}ms` }}
            >
              <div className="lp-meal-photo">
                <img src={meal.img} alt={meal.title} loading="lazy" />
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
                  <span
                    className="lp-stars"
                    aria-label={`Rated ${meal.rating} out of 5`}
                    role="img"
                  >
                    {Array.from({ length: 5 }, (_, s) => (
                      <Star
                        key={s}
                        className="size-3.5"
                        fill={s < meal.rating ? "currentColor" : "none"}
                      />
                    ))}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* FOOD ROLL */}
      <section className="lp-roll" aria-labelledby="roll-title">
        <div className="lp-shell lp-heading lp-heading-center" data-reveal>
          <h2 id="roll-title">
            Breakfast. Lunch. Dinner. <span>Late-night noodles.</span>
          </h2>
        </div>
        <div className="lp-roll-rows" aria-hidden="true">
          {[0, 1].map((row) => (
            <div className={`lp-roll-track${row ? " is-reverse" : ""}`} key={row}>
              {[...foodRoll, ...foodRoll].map((food, i) => (
                <img
                  key={`${food}-${i}`}
                  src={`/website/food-${food}.webp`}
                  alt=""
                  loading="lazy"
                  style={{ ["--r" as string]: `${((i * 37) % 9) - 4}deg` }}
                />
              ))}
            </div>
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
          {moreTiles.map((tile, i) => (
            <Link
              to="/login"
              key={tile.title}
              className={`lp-tile tone-${tile.tone}`}
              data-reveal
              style={{ ["--d" as string]: `${i * 70}ms` }}
            >
              <img src={tile.img} alt="" loading="lazy" />
              <span className="lp-tile-title">
                {tile.title} <ArrowUpRight className="size-4" />
              </span>
              <span className="lp-tile-body">{tile.body}</span>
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
          <img
            className="lp-faq-mascot"
            src="/website/mascot-search.webp"
            alt=""
            aria-hidden="true"
          />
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
          <img
            className="lp-final-mascot"
            src="/website/mascot-trio-wave.webp"
            alt="Nomory characters filling a grid with saved meals"
            loading="lazy"
          />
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
/* Feature tabs: auto-advancing showcase with a phone mockup           */
/* ------------------------------------------------------------------ */

const TAB_MS = 6000;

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
    if (paused || !inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % tabs.length), TAB_MS);
    return () => window.clearTimeout(t);
  }, [active, paused, inView]);

  // Keep the active tab visible when the tab row scrolls sideways on phones.
  useEffect(() => {
    const list = listRef.current;
    const btn = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !btn) return;
    list.scrollTo({ left: btn.offsetLeft - 16, behavior: "smooth" });
  }, [active]);

  const tab = tabs[active] ?? tabs[0];

  return (
    <section
      id="features"
      ref={ref}
      className="lp-tabs-section"
      aria-labelledby="tabs-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="lp-shell">
        <div className="lp-heading lp-heading-center" data-reveal>
          <p className="lp-kicker">How it works</p>
          <h2 id="tabs-title">More than a camera roll.</h2>
        </div>
        <div ref={listRef} className="lp-tablist" role="tablist" aria-label="Nomory features">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={i === active}
              aria-controls="lp-tabpanel"
              className="lp-tab"
              data-running={i === active && !paused && inView ? "true" : "false"}
              onClick={() => setActive(i)}
            >
              <span>{t.label}</span>
              <i className="lp-tab-bar" style={{ ["--t" as string]: `${TAB_MS}ms` }} />
            </button>
          ))}
        </div>
        <div
          className="lp-tabpanel"
          id="lp-tabpanel"
          role="tabpanel"
          aria-labelledby={`tab-${tab.id}`}
        >
          <div className="lp-tabpanel-copy" key={`copy-${tab.id}`}>
            <span className="lp-tab-step">
              {String(active + 1).padStart(2, "0")} / {String(tabs.length).padStart(2, "0")}
            </span>
            <h3>{tab.title}</h3>
            <p>{tab.body}</p>
            <Link to="/login" className="lp-btn lp-btn-sm">
              Try it free <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="lp-tabpanel-art">
            <div className="lp-tab-circle" />
            <div className="lp-phone">
              <div className="lp-phone-screen">
                {tabs.map((t, i) => (
                  <img
                    key={t.id}
                    src={t.screen}
                    alt={i === active ? t.screenAlt : ""}
                    aria-hidden={i !== active}
                    className={i === active ? "is-active" : undefined}
                    loading="lazy"
                  />
                ))}
              </div>
            </div>
            <img
              key={`m-${tab.id}`}
              className="lp-tab-mascot"
              src={tab.mascot}
              alt=""
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
