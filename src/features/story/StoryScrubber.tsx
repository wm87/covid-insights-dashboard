import type { RefObject } from "react";

interface StoryScrubberProps {
  readonly sliderRef: RefObject<HTMLInputElement | null>;
  readonly dates: readonly string[];
  readonly worldAverages: Float64Array;
  readonly chapterDays: readonly number[];
  readonly onSeek: (day: number) => void;
}

const WIDTH = 1000;
const HEIGHT = 100;
const DAYS_PER_POINT = 4;

function createWavePath(values: Float64Array): string {
  const highest = values.reduce((top, value) => Math.max(top, value), 1);
  const lastDay = Math.max(1, values.length - 1);
  const points: string[] = [];
  for (let day = 0; day < values.length; day += DAYS_PER_POINT) {
    const x = (day / lastDay) * WIDTH;
    const y = HEIGHT - ((values[day] ?? 0) / highest) * HEIGHT;
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M0,${HEIGHT}L${points.join("L")}L${WIDTH},${HEIGHT}Z`;
}

/** The time control is the curve itself: the waves show where it is worth stopping. */
export function StoryScrubber({
  sliderRef,
  dates,
  worldAverages,
  chapterDays,
  onSeek,
}: StoryScrubberProps) {
  const lastDay = dates.length - 1;
  const toPosition = (day: number) => `${(day / lastDay) * 100}%`;
  const wave = createWavePath(worldAverages);
  const years = dates.flatMap((date, day) =>
    day === 0 || date.endsWith("-01-01") ? [{ day, year: date.slice(0, 4) }] : [],
  );

  return (
    <div className="story-scrubber">
      <svg aria-hidden preserveAspectRatio="none" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <path className="story-wave" d={wave} />
        <path className="story-wave story-wave-played" d={wave} />
      </svg>
      {chapterDays.map((day) => (
        <span
          aria-hidden
          className="story-mark"
          key={day}
          style={{ insetInlineStart: toPosition(day) }}
        />
      ))}
      <input
        aria-label="Zeitpunkt"
        defaultValue={0}
        max={lastDay}
        min={0}
        onChange={({ target }) => {
          onSeek(target.valueAsNumber);
        }}
        ref={sliderRef}
        type="range"
      />
      {years.map(({ day, year }) => (
        <span
          aria-hidden
          className="story-year"
          key={year}
          style={{ insetInlineStart: toPosition(day) }}
        >
          {year}
        </span>
      ))}
    </div>
  );
}
