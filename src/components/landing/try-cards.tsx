import { useState } from "react";
import { MapPin, Search, Star } from "lucide-react";
import { calendarMeals, food, vars } from "./demo";
import { MiniCalendar } from "./shared";

const shots = [
  { photo: "pasta", type: "Lunch", time: "12:40" },
  { photo: "pancakes", type: "Breakfast", time: "09:15" },
  { photo: "noodles", type: "Dinner", time: "19:20" },
  { photo: "salad", type: "Lunch", time: "12:10" },
] as const;

/** A working shutter: each press drops the photo onto the pile and frames the next meal. */
export function CaptureCard() {
  const [taken, setTaken] = useState(0);
  const shot = shots[taken % shots.length]!;
  const pile = Array.from({ length: Math.min(3, taken) }, (_, i) => taken - 1 - i).reverse();

  return (
    <article className="lp-card lp-try lp-try-capture" data-reveal>
      <div className="lp-camera">
        <img key={taken} className="lp-camera-photo" src={food(shot.photo)} alt="" />
        <span className="lp-viewfinder" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="lp-camera-chips" aria-hidden="true">
          <span>{shot.type}</span>
          <span>Today · {shot.time}</span>
        </span>
        {taken > 0 ? <span key={`f${taken}`} className="lp-flash" aria-hidden="true" /> : null}
        <span className="lp-pile" aria-hidden="true">
          {pile.map((n, i) => (
            <img
              key={n}
              src={food(shots[n % shots.length]!.photo)}
              alt=""
              style={vars({ "--turn": `${(n % 3) * 7 - 7}deg`, "--i": i })}
            />
          ))}
        </span>
        <button
          type="button"
          className="lp-shutter"
          aria-label="Take a photo"
          onClick={() => setTaken((n) => n + 1)}
        >
          <span />
        </button>
        <span className="lp-camera-count" aria-live="polite">
          {taken ? `${taken} saved` : "Try it"}
        </span>
      </div>
      <div className="lp-card-copy">
        <h3>Capture a meal</h3>
        <p>Take a photo now or choose one from your gallery.</p>
      </div>
    </article>
  );
}

const notes = [
  "Not for me.",
  "It was okay.",
  "Good, a bit salty.",
  "Lunch with the team.",
  "So good, would order again.",
];

/** Rate the meal and its note follows. */
export function DetailsCard() {
  const [rating, setRating] = useState(4);
  return (
    <article className="lp-card lp-try lp-try-row" data-reveal>
      <div className="lp-card-copy">
        <h3>Keep the details</h3>
        <p>Add a note, rating, menu, price, or location when it matters.</p>
      </div>
      <div className="lp-details">
        <img src={food("salmon")} alt="Salmon poke bowl" loading="lazy" />
        <div className="lp-details-body">
          <strong>Salmon poke bowl</strong>
          <p key={rating} className="lp-swap" aria-live="polite">
            {notes[rating - 1]}
          </p>
          <div className="lp-rate" role="group" aria-label="Rate this meal">
            {notes.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`${i + 1} of 5`}
                aria-pressed={rating === i + 1}
                data-on={i < rating}
                style={vars({ "--i": i })}
                onClick={() => setRating(i + 1)}
              >
                <Star fill={i < rating ? "currentColor" : "none"} strokeWidth={1.7} />
              </button>
            ))}
          </div>
          <div className="lp-details-meta">
            <span>
              <MapPin strokeWidth={1.8} aria-hidden="true" /> Senopati, Jakarta
            </span>
            <span>Rp85.000</span>
          </div>
        </div>
      </div>
    </article>
  );
}

const searches = [
  { label: "Ramen", photo: "noodles" },
  { label: "Poke bowl", photo: "salmon" },
  { label: "Pancakes", photo: "pancakes" },
] as const;

/** Pick a search and only the days that match stay lit. */
export function FindCard() {
  const [picked, setPicked] = useState<number | null>(0);
  const search = picked === null ? undefined : searches[picked];
  const found = search
    ? Object.values(calendarMeals).filter((photo) => photo === search.photo).length
    : Object.keys(calendarMeals).length;

  return (
    <article className="lp-card lp-try lp-try-row" data-reveal>
      <div className="lp-card-copy">
        <h3>Find it again</h3>
        <p>Find every meal by day, place, or the details you remember.</p>
        <div className="lp-chips" role="group" aria-label="Try a search">
          {searches.map((item, i) => (
            <button
              key={item.label}
              type="button"
              aria-pressed={picked === i}
              onClick={() => setPicked(picked === i ? null : i)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="lp-find">
        <div className="lp-search">
          <Search strokeWidth={1.8} aria-hidden="true" />
          <span key={picked} className="lp-swap">
            {search?.label ?? "All meals"}
          </span>
          <small aria-live="polite">{found} days</small>
        </div>
        <MiniCalendar match={search?.photo} />
      </div>
    </article>
  );
}
