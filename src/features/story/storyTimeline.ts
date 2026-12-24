import { geoInterpolate } from "d3-geo";
import type { LonLat } from "../../domain/types";
import type { LightForm, SceneForm } from "../../lights/forms";

export interface StoryStop {
  /** Index of the day in the archive. */
  readonly day: number;
  /** The place that faces the viewer. */
  readonly focus: LonLat;
  /** Seconds from the previous stop to this one. */
  readonly travel: number;
  /** Seconds to rest here, so that the text can be read. */
  readonly hold: number;
  /** What the lights show here. */
  readonly form: LightForm;
}

export interface StoryFrame {
  /** Falls between two days while time is passing. */
  readonly day: number;
  /** Index of the stop reached last. */
  readonly stop: number;
  readonly focus: LonLat;
  readonly from: SceneForm;
  readonly to: SceneForm;
  /** How far the lights are on their way from one form to the next, 0 to 1. */
  readonly morph: number;
  /** Seconds of gentle motion. Slows down at the end, so that the film comes to rest. */
  readonly motion: number;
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

/** Seconds in which the stars gather to become the earth. */
const OPENING = 3.2;
/** Seconds that the lights take from one form to the next. They arrive together with the text. */
const FLIGHT = 5;
const COMING_TO_REST = 3;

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
      const index = Math.max(
        0,
        legs.findLastIndex(({ arrival }) => arrival <= time),
      );
      const current = legs[index] ?? { ...first, arrival: 0, departure: first.hold };
      const next = legs[index + 1];
      const rest = clamp((time - (clock - COMING_TO_REST)) / COMING_TO_REST, 0, 1);
      const motion = time - (COMING_TO_REST * rest * rest) / 2;
      const isOpening = index === 0 && time < OPENING;
      const still = {
        day: current.day,
        stop: index,
        focus: current.focus,
        from: isOpening ? "stars" : current.form,
        to: current.form,
        morph: isOpening ? time / OPENING : 1,
        motion,
      } as const;
      if (!next || time <= current.departure) return still;
      const progress = (time - current.departure) / (next.arrival - current.departure);
      const turn = geoInterpolate([...current.focus], [...next.focus]);
      const isFlying = next.form !== current.form;
      return {
        ...still,
        day: snapToDay(current.day + (next.day - current.day) * progress),
        focus: turn(easeInOut(progress)),
        to: next.form,
        morph: isFlying ? clamp(1 - (next.arrival - time) / FLIGHT, 0, 1) : 1,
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
