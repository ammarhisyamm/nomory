import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, Heart, MapPin, Plus } from "lucide-react";
import { HeroScreens } from "@/components/landing/hero-screens";
import { Moments } from "@/components/landing/moments";
import { MoreWays } from "@/components/landing/more-ways";
import { food } from "@/components/landing/demo";
import { CaptureCard, DetailsCard, FindCard } from "@/components/landing/try-cards";
import { WeekPrints } from "@/components/landing/week-prints";
import { NomoryLogo } from "@/components/nomory-logo";
import { cn } from "@/lib/utils";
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

const sections = [
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "How it works" },
  { id: "more", label: "More" },
  { id: "questions", label: "FAQ" },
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

function WebsiteLandingPage() {
  const root = useRef<HTMLElement | null>(null);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const reveal = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          reveal.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6%" },
    );
    page.querySelectorAll("[data-reveal]").forEach((item) => reveal.observe(item));

    // Whichever section crosses the middle of the screen is the current one.
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const { id } = entry.target;
          if (entry.isIntersecting) setCurrent(id);
          else setCurrent((now) => (now === id ? null : now));
        });
      },
      { rootMargin: "-50% 0px -50%" },
    );
    sections.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    });
    return () => {
      reveal.disconnect();
      spy.disconnect();
    };
  }, []);

  return (
    <main ref={root} id="main-content" className="website-page">
      <a className="lp-skip" href="#features">
        Skip to features
      </a>
      <nav className="lp-nav" aria-label="Main navigation">
        <Link to="/website" className="lp-logo" aria-label="Nomory home">
          <NomoryLogo className="text-[26px]" />
        </Link>
        <div className="lp-nav-links">
          {sections.map(({ id, label }) => (
            <a key={id} href={`#${id}`} aria-current={current === id ? "true" : undefined}>
              {label}
            </a>
          ))}
        </div>
        <Link to="/login" className="primary-button lp-button lp-button-small">
          Start your diary
        </Link>
      </nav>

      <section className="lp-hero" aria-labelledby="website-hero-title">
        <h1 id="website-hero-title">Your meals, remembered.</h1>
        <p>Save the meals you love, with the little details that make them yours.</p>
        <div className="lp-hero-actions">
          <Link to="/login" className="primary-button lp-button">
            Save your first meal <ArrowRight aria-hidden="true" />
          </Link>
          <a href="#how-it-works" className="lp-button lp-button-quiet">
            See how it works
          </a>
        </div>
        <ul className="lp-proof" aria-label="Why Nomory">
          <li>Free to start</li>
          <li>Phone &amp; computer</li>
          <li>Private by default</li>
        </ul>
        <HeroScreens />
      </section>

      <section id="features" aria-labelledby="features-title" className="lp-shell lp-section">
        <SectionHeading id="features-title" title="Keep the parts that make a meal yours.">
          Nomory gives the little details a place to live, without turning food into a chore. Go on,
          press things.
        </SectionHeading>
        <div className="lp-features">
          <CaptureCard />
          <DetailsCard />
          <FindCard />
        </div>
      </section>

      <section id="how-it-works" aria-labelledby="how-title" className="lp-shell lp-section">
        <SectionHeading id="how-title" title="Three small moments, kept.">
          Save a meal in seconds, then find it whenever you want to remember.
        </SectionHeading>
        <Moments />
      </section>

      <section
        id="week-remembered"
        aria-labelledby="week-remembered-title"
        className="lp-shell lp-section lp-story"
      >
        <div data-reveal>
          <h2 id="week-remembered-title">A week becomes your story.</h2>
          <p className="lp-lead">
            Every photo becomes part of a private diary, ready when you want to remember the moment.
          </p>
          <ul className="lp-story-list" aria-label="What Nomory helps you remember">
            {memoryDetails.map(({ label, description, icon: Icon }) => (
              <li key={label}>
                <Icon strokeWidth={1.7} aria-hidden="true" />
                <span>
                  <strong>{label}</strong>
                  <small>{description}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div data-reveal>
          <WeekPrints />
        </div>
      </section>

      <section id="more" aria-labelledby="more-title" className="lp-shell lp-section">
        <SectionHeading id="more-title" title="More ways to remember.">
          When a photo is not the whole story, Nomory has a little more room.
        </SectionHeading>
        <MoreWays />
      </section>

      <section
        id="questions"
        aria-labelledby="questions-title"
        className="lp-shell lp-section lp-questions"
      >
        <div className="lp-questions-intro">
          <h2 id="questions-title">A diary should feel easy to keep.</h2>
          <p className="lp-lead">Simple answers before you save your first meal.</p>
        </div>
        <div className="lp-card lp-faq">
          {questions.map((item) => (
            <details key={item.question}>
              <summary>
                {item.question}
                <Plus strokeWidth={1.8} aria-hidden="true" />
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="lp-shell lp-final" aria-labelledby="final-title">
        <div className="lp-final-prints" data-reveal aria-hidden="true">
          {["granola", "pasta", "salmon", "croissant", "noodles"].map((photo, i) => (
            <img
              key={photo}
              src={food(photo)}
              alt=""
              loading="lazy"
              className={cn(i === 2 && "is-front")}
            />
          ))}
        </div>
        <h2 id="final-title">Start remembering your meals.</h2>
        <p className="lp-lead">Start with a photo. Add more when you want to.</p>
        <Link to="/login" className="primary-button lp-button">
          Save your first meal <ArrowRight aria-hidden="true" />
        </Link>
      </section>

      <footer className="lp-shell lp-footer" aria-label="Footer">
        <NomoryLogo className="text-[24px]" />
        <span>Your meals, remembered.</span>
        <div>
          <Link to="/privacy-policy">Privacy policy</Link>
          <Link to="/login">Start your diary</Link>
        </div>
      </footer>
    </main>
  );
}

function SectionHeading({ id, title, children }: { id: string; title: string; children: string }) {
  return (
    <div className="lp-heading" data-reveal>
      <h2 id={id}>{title}</h2>
      <p className="lp-lead">{children}</p>
    </div>
  );
}
