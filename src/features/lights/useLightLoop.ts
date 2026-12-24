import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { LonLat } from "../../domain/types";
import type { LightForm, SceneForm } from "../../lights/forms";
import { INITIAL_SCENE } from "../../lights/useLights";
import type { LightScene } from "../../lights/lightRenderer";
import type { Turn } from "../../lights/useTurn";

/** The whole archive passes in this many seconds. */
const PLAYING_TIME = 26;
const FLIGHT = 2.6;
/** Somebody who chooses the next form early does not have to wait for the first flight. */
const HURRY = 5;
const LONGEST_STEP = 0.1;
/** Degrees per second. The earth never quite stands still. */
const SPIN = 2.4;
const START: LonLat = [15, 28];

export interface LoopTarget {
  readonly form: LightForm;
  readonly day: number;
  readonly lastDay: number;
  readonly selected: number | null;
  readonly isPlaying: boolean;
  /** Whether anything may move on its own. */
  readonly isMoving: boolean;
}

interface LoopOptions {
  readonly target: LoopTarget;
  readonly turnRef: RefObject<Turn>;
  readonly pointerRef: RefObject<{ x: number; y: number; isInside: boolean }>;
  readonly draw: (scene: LightScene) => void;
  readonly onDay: (day: number) => void;
  readonly onEnd: () => void;
  readonly onSettled: (form: LightForm | null) => void;
}

interface LightLoop {
  readonly sceneRef: RefObject<LightScene>;
  /** For changes that React does not know about, such as a turn by hand. */
  readonly refresh: () => void;
}

/** Moves the lights towards what was chosen, and lets the days pass while playing. */
export function useLightLoop(options: LoopOptions): LightLoop {
  const optionsRef = useRef(options);
  const sceneRef = useRef<LightScene>({
    ...INITIAL_SCENE,
    day: options.target.day,
    to: options.target.form,
  });
  const settledRef = useRef<SceneForm | null>(null);

  useEffect(() => {
    optionsRef.current = options;
  });

  const advance = useCallback((seconds: number) => {
    const { target, turnRef, pointerRef, draw, onDay, onEnd, onSettled } = optionsRef.current;
    let { from, to, morph, day: now, motion } = sceneRef.current;
    if (to !== target.form && morph >= 1) [from, to, morph] = [to, target.form, 0];
    if (morph < 1) {
      const pace = to === target.form || from === "stars" ? 1 : HURRY;
      morph = target.isMoving ? Math.min(1, morph + (seconds * pace) / FLIGHT) : 1;
    }
    // Without motion there is no flight. The lights are simply there.
    if (!target.isMoving && to !== target.form) [from, to] = [target.form, target.form];
    if (target.isMoving) motion += seconds;

    if (target.isPlaying) {
      now = Math.min(target.lastDay, now + (seconds * target.lastDay) / PLAYING_TIME);
      onDay(Math.floor(now));
      if (now >= target.lastDay) onEnd();
    } else now = target.day;

    const { longitude, latitude } = turnRef.current;
    const { x, y, isInside } = pointerRef.current;
    const strength = sceneRef.current.pointer?.strength ?? 0;
    sceneRef.current = {
      day: now,
      motion,
      from,
      to,
      morph,
      focus: [START[0] + longitude + motion * SPIN, START[1] + latitude],
      selected: target.selected,
      pointer: {
        x,
        y,
        strength: strength + ((isInside && target.isMoving ? 1 : 0) - strength) * 0.12,
      },
      trail: target.isMoving ? (morph < 1 ? 0.82 : 0.35) : 0,
    };
    draw(sceneRef.current);
    const settled = morph >= 1 && to === target.form ? target.form : null;
    if (settled !== settledRef.current) {
      settledRef.current = settled;
      onSettled(settled);
    }
  }, []);

  const { isMoving, isPlaying, form, day, selected } = options.target;
  const isRunning = isMoving || isPlaying;
  useEffect(() => {
    if (!isRunning) return undefined;
    let previous = performance.now();
    let request = requestAnimationFrame(function tick(time) {
      const step = Math.min(LONGEST_STEP, Math.max(0, time - previous) / 1000);
      previous = time;
      advance(step);
      request = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(request);
    };
  }, [advance, isRunning]);

  const refresh = useCallback(() => {
    advance(0);
  }, [advance]);
  // While nothing moves, every change needs a new picture.
  useEffect(() => {
    if (!isRunning) refresh();
  }, [day, form, isRunning, refresh, selected]);

  return { sceneRef, refresh };
}
