import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Bookmark } from "lucide-react";
import { food, vars } from "./demo";

const spending = [34, 0, 58, 22, 0, 71, 40, 0, 52, 28, 88, 0, 36, 62, 45, 0, 76, 54];

const ways: { title: string; description: string; art: ReactNode; wide?: boolean }[] = [
  {
    title: "Food map",
    description: "See every place you have eaten, pinned on one map.",
    wide: true,
    art: (
      <span className="lp-map">
        <svg viewBox="0 0 520 230" preserveAspectRatio="xMidYMid slice">
          <path className="lp-map-park" d="M330 -10h120l24 74-92 30-62-34z" />
          <path
            className="lp-map-water"
            d="M-10 170c70-26 120 12 190-4s80-52 150-40 90 54 200 34v80H-10z"
          />
          <path d="M-10 60 150 84l120-32 260 44M96-10l34 250M236-10l-18 250M330-10l40 250M450-10l-22 250M-10 128l170-14 180 22 190-34" />
        </svg>
        {(
          [
            ["pasta", 22, 34],
            ["salmon", 47, 54],
            ["noodles", 71, 28],
            ["croissant", 84, 62],
          ] as const
        ).map(([photo, x, y], i) => (
          <span
            key={photo}
            className="lp-pin"
            style={vars({ left: `${x}%`, top: `${y}%`, "--i": i })}
          >
            <img src={food(photo)} alt="" loading="lazy" />
          </span>
        ))}
      </span>
    ),
  },
  {
    title: "Spending",
    description: "Know what your favorite meals and places cost you.",
    wide: true,
    art: (
      <span className="lp-spend">
        <small>December</small>
        <strong>Rp1.491.000</strong>
        <span className="lp-bars">
          {spending.map((height, i) => (
            <i key={i} data-empty={!height} style={vars({ "--h": height, "--i": i })} />
          ))}
        </span>
      </span>
    ),
  },
  {
    title: "Want to try",
    description: "Paste a link and save the places you want to eat at next.",
    art: (
      <span className="lp-try-list">
        {(
          [
            ["eggbowl", "Noodle bar", "Blok M"],
            ["pancakes", "Weekend brunch", "Kemang"],
          ] as const
        ).map(([photo, name, area]) => (
          <span key={photo}>
            <img src={food(photo)} alt="" loading="lazy" />
            <span>
              <strong>{name}</strong>
              <small>{area}</small>
            </span>
            <Bookmark strokeWidth={1.7} fill="currentColor" />
          </span>
        ))}
      </span>
    ),
  },
  {
    title: "Monthly recap",
    description: "Your month of meals, wrapped up in one look back.",
    art: (
      <span className="lp-fan">
        {["salad", "noodles", "granola"].map((photo) => (
          <img key={photo} src={food(photo)} alt="" loading="lazy" />
        ))}
      </span>
    ),
  },
  {
    title: "Shared albums",
    description: "Keep meal memories together with friends and family.",
    art: (
      <span className="lp-album">
        <span className="lp-album-photos">
          {["chickpea", "pasta", "salmon"].map((photo) => (
            <img key={photo} src={food(photo)} alt="" loading="lazy" />
          ))}
        </span>
        <span className="lp-album-foot">
          <strong>Family dinners</strong>
          <span>
            {["M", "R", "A"].map((initial) => (
              <i key={initial}>{initial}</i>
            ))}
          </span>
        </span>
      </span>
    ),
  },
];

export function MoreWays() {
  return (
    <div className="lp-more">
      {ways.map((way) => (
        <Link
          to="/login"
          key={way.title}
          className="lp-card lp-more-card"
          data-wide={way.wide}
          data-reveal
        >
          <span className="lp-more-art" aria-hidden="true">
            {way.art}
          </span>
          <span className="lp-more-title">
            {way.title}
            <ArrowUpRight strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span className="lp-more-body">{way.description}</span>
        </Link>
      ))}
    </div>
  );
}
