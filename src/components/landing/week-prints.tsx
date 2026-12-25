import { useState } from "react";
import { useScrub } from "@/hooks/use-scrub";
import { food, vars } from "./demo";

const week = [
  {
    day: "Mon",
    date: 14,
    photo: "granola",
    name: "Berry smoothie bowl",
    note: "Slow morning at home.",
  },
  {
    day: "Tue",
    date: 15,
    photo: "eggbowl",
    name: "Fried egg noodles",
    note: "Quick one before the call.",
  },
  {
    day: "Wed",
    date: 16,
    photo: "salad",
    name: "Rainbow salad",
    note: "New place near the office.",
  },
  { day: "Thu", date: 17, photo: "pasta", name: "Spaghetti pomodoro", note: "Cooked it with Dad." },
  { day: "Fri", date: 18, photo: "noodles", name: "Spicy ramen", note: "Rainy night, extra egg." },
  {
    day: "Sat",
    date: 19,
    photo: "pancakes",
    name: "Pancakes and berries",
    note: "Late breakfast with friends.",
  },
  {
    day: "Sun",
    date: 20,
    photo: "croissant",
    name: "Butter croissant",
    note: "Still warm from the oven.",
  },
] as const;

/** Seven prints on a table. Drag along the days to bring each one to the front. */
export function WeekPrints() {
  const [picked, setPicked] = useState(3);
  const meal = week[picked]!;
  const scrub = useScrub({ count: week.length, value: picked, onChange: setPicked, silent: true });

  return (
    <div className="lp-week">
      <div className="lp-prints">
        {week.map((item, i) => {
          const offset = i - picked;
          return (
            <button
              key={item.day}
              type="button"
              tabIndex={-1}
              className="lp-print"
              data-front={offset === 0}
              style={vars({
                "--o": offset,
                "--a": Math.abs(offset),
                zIndex: 10 - Math.abs(offset),
              })}
              aria-label={`${item.day}, ${item.name}`}
              onClick={() => setPicked(i)}
            >
              <img src={food(item.photo)} alt="" loading="lazy" draggable={false} />
            </button>
          );
        })}
      </div>
      <div key={picked} className="lp-week-note">
        <strong className="lp-swap">{meal.name}</strong>
        <span className="lp-swap" style={vars({ "--i": 1 })}>
          {meal.note}
        </span>
      </div>
      <div
        {...scrub}
        className="lp-days"
        aria-label="Day of the week"
        aria-valuetext={`${meal.day}, ${meal.name}`}
      >
        <span className="lp-days-pill" style={vars({ "--at": picked })} aria-hidden="true" />
        {week.map((item, i) => (
          <span key={item.day} data-on={i === picked}>
            <small>{item.day}</small>
            {item.date}
          </span>
        ))}
      </div>
    </div>
  );
}
