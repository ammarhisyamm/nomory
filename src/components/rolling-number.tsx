import type { CSSProperties } from "react";

/** Text whose digits roll to their new value, like an odometer. */
export function RollingNumber({ value }: { value: string }) {
  const characters = [...value];
  return (
    <span className="rolling-number">
      <span className="sr-only">{value}</span>
      <span aria-hidden className="inline-flex">
        {characters.map((character, index) => {
          // Keyed from the right, so units stay units when the number grows.
          const place = characters.length - index;
          return /\d/.test(character) ? (
            <span key={`d${place}`} className="rolling-digit">
              <span style={{ "--digit": Number(character), "--place": index } as CSSProperties}>
                {Array.from({ length: 10 }, (_, digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={`c${place}`} className="whitespace-pre">
              {character}
            </span>
          );
        })}
      </span>
    </span>
  );
}
