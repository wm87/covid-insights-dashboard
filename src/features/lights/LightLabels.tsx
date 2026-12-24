import type { FormFrames, LightForm } from "../../lights/forms";
import type { Lights } from "../../lights/lights";

/** Smaller discs have no room for a name. They answer to the pointer and the selection. */
const SMALLEST_RADIUS = 26;
const TWO_LETTER_RADIUS = 15;

interface LightLabelsProps {
  readonly form: LightForm;
  readonly frames: FormFrames;
  readonly lights: Lights;
  readonly dates: readonly string[];
}

/** Names on the discs and years under the wave. For the eye only, the text says the same. */
export function LightLabels({ form, frames, lights, dates }: LightLabelsProps) {
  const frame = frames[form];
  if (form === "wave") {
    const years = dates.flatMap((date, day) =>
      day === 0 || date.endsWith("-01-01") ? [{ date, day }] : [],
    );
    return (
      <div aria-hidden className="light-labels">
        {years.map(({ date, day }) => (
          <span
            className="light-year"
            key={date}
            style={{
              insetInlineStart: frame.x + (day / lights.dayCount) * frame.width,
              insetBlockStart: frame.y,
            }}
          >
            {date.slice(0, 4)}
          </span>
        ))}
      </div>
    );
  }
  if (form !== "countries") return null;
  return (
    <div aria-hidden className="light-labels">
      {lights.countries.map(({ country, disc }) => {
        const radius = disc.radius * frame.width;
        if (radius < TWO_LETTER_RADIUS) return null;
        return (
          <span
            className="light-name"
            key={country.code}
            style={{
              insetInlineStart: frame.x + disc.x * frame.width,
              insetBlockStart: frame.y - disc.y * frame.height,
              maxInlineSize: radius * 1.9,
            }}
          >
            {radius < SMALLEST_RADIUS || country.label.length * 3.6 > radius
              ? country.code
              : country.label}
          </span>
        );
      })}
    </div>
  );
}
