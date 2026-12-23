import { geoInterpolate } from "d3-geo";
import type { LonLat } from "../../domain/worldGeometry";

export interface StoryStop {
  /** Index of the day in the archive. */
  readonly day: number;
  /** The place that faces the viewer. */
  readonly focus: LonLat;
  /** Seconds from the previous stop to this one. */
  readonly travel: number;
  /** Seconds to rest here, so that the text can be read. */
  readonly hold: number;
}

export interface StoryFrame {
  /** Falls between two days while time is passing. */
  readonly day: number;
  /** Index of the stop reached last. */
  readonly stop: number;
  readonly focus: LonLat;
}

export interface StoryTimeline {
  readonly duration: number;
  readonly getFrame: (seconds: number) => StoryFrame;
  readonly getSecondsAtDay: (day: number) => number;
  readonly getSecondsAtStop: (stop: number) => number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** Rounding errors would otherwise turn day 10 into 9.9999, which counts as day 9. */
function snapToDay(day: number): number {
  const nearest = Math.round(day);
  return Math.abs(day - nearest) < 1e-6 ? nearest : day;
}
const easeInOut = (progress: number) => (1 - Math.cos(Math.PI * progress)) / 2;

/** Turns stops into a film: time passes evenly between them, while the globe turns smoothly. */
export function createStoryTimeline(
  stops: readonly [StoryStop, ...(readonly StoryStop[])],
): StoryTimeline {
  let clock = 0;
  const legs = stops.map((stop, index) => {
    const arrival = index === 0 ? 0 : clock + stop.travel;
    clock = arrival + stop.hold;
    return { ...stop, arrival, departure: clock };
  });
  const [first] = stops;
  const last = legs.length - 1;

  return {
    duration: clock,
    getFrame(seconds) {
      const time = clamp(seconds, 0, clock);
      const index = legs.findLastIndex(({ arrival }) => arrival <= time);
      const current = legs[index];
      const next = legs[index + 1];
      if (!current) return { day: first.day, stop: 0, focus: first.focus };
      if (!next || time <= current.departure) {
        return { day: current.day, stop: index, focus: current.focus };
      }
      const progress = (time - current.departure) / (next.arrival - current.departure);
      const turn = geoInterpolate([...current.focus], [...next.focus]);
      return {
        day: snapToDay(current.day + (next.day - current.day) * progress),
        stop: index,
        focus: turn(easeInOut(progress)),
      };
    },
    getSecondsAtDay(day) {
      const index = legs.findLastIndex((leg) => leg.day <= day);
      const current = legs[index];
      const next = legs[index + 1];
      if (!current) return 0;
      if (!next || day === current.day) return current.arrival;
      const progress = (day - current.day) / (next.day - current.day);
      return current.departure + (next.arrival - current.departure) * progress;
    },
    getSecondsAtStop: (stop) => legs[clamp(stop, 0, last)]?.arrival ?? 0,
  };
}
