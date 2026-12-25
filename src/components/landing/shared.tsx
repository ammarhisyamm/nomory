import { Star } from "lucide-react";
import { calendarMeals, food } from "./demo";

// December 2026 starts on a Tuesday, so the grid opens with two blanks.
const calendarCells = [
  ...Array.from({ length: 2 }, () => 0),
  ...Array.from({ length: 31 }, (_, i) => i + 1),
];

export function Stars({ value }: { value: number }) {
  return (
    <span className="lp-stars" role="img" aria-label={`Rated ${value} out of 5`}>
      {Array.from({ length: 5 }, (_, s) => (
        <Star key={s} fill={s < value ? "currentColor" : "none"} strokeWidth={1.8} />
      ))}
    </span>
  );
}

/** The app's calendar in small. `match` keeps one kind of meal lit and fades the rest. */
export function MiniCalendar({
  visible,
  match,
  selected,
}: {
  visible?: Set<number>;
  match?: string | undefined;
  selected?: number | undefined;
}) {
  return (
    <div className="lp-cal" aria-hidden="true">
      {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => (
        <small key={i}>{day}</small>
      ))}
      {calendarCells.map((day, i) => {
        const meal = day && (!visible || visible.has(day)) ? calendarMeals[day] : undefined;
        return (
          <span
            key={i}
            data-blank={!day || undefined}
            data-meal={meal ? true : undefined}
            data-dim={(match && meal !== match) || undefined}
            data-selected={day === selected || undefined}
          >
            {meal ? <img src={food(meal)} alt="" loading="lazy" /> : null}
            {day ? <i>{day}</i> : null}
          </span>
        );
      })}
    </div>
  );
}
