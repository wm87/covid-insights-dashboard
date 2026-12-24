import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { CovidDataset } from "../domain/types";
import type { FormFrames } from "./forms";
import {
  createLightRenderer,
  detectLightSupport,
  type LightRenderer,
  type LightScene,
  type LightSupport,
} from "./lightRenderer";
import { buildLights, type Lights } from "./lights";

/**
 * Cases per light and pixels per picture. Weaker devices draw fewer lights, and the page says so.
 * Beyond the first limit, more pixels cost a lot and nobody sees a difference.
 */
const LEVELS = [
  { unit: 1000, maxPixels: 4_600_000 },
  { unit: 2500, maxPixels: 2_600_000 },
  { unit: 10_000, maxPixels: 420_000 },
] as const;
const LOWEST_LEVEL = LEVELS.length - 1;
const SMALL_SCREEN = 768;
/** How long the calculation may keep the page busy at a time, in milliseconds. */
const LONGEST_STEP = 8;
/** After this many pictures the device has shown whether it keeps up. */
const PICTURES_TO_JUDGE = 90;
/** Milliseconds per picture. Above this, motion is no longer smooth. */
const SLOWEST_PICTURE = 24;
/** Longer pauses mean that nothing had to be drawn. */
const LONGEST_PAUSE = 250;

export const INITIAL_SCENE: LightScene = {
  day: 0,
  motion: 0,
  from: "stars",
  to: "globe",
  morph: 0,
  focus: [0, 0],
  selected: null,
  pointer: null,
  trail: 0,
};

let knownSupport: LightSupport | null = null;
const getSupport = () => (knownSupport ??= detectLightSupport());

function getFirstLevel(support: LightSupport): number {
  if (support === "slow") return LOWEST_LEVEL;
  return window.innerWidth < SMALL_SCREEN ? 1 : 0;
}

interface LightStage {
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  /** Without the graphics card there is nothing to see, and another picture has to take over. */
  readonly isSupported: boolean;
  /** `null` while they are being calculated. */
  readonly lights: Lights | null;
  readonly draw: (scene: LightScene) => void;
  /** The same picture again, for example after a turn by hand. */
  readonly redraw: (changes: Partial<LightScene>) => void;
}

/** Calculates the lights, brings them to the graphics card and draws them on request. */
export function useLights(
  dataset: CovidDataset | null,
  getFrames: (width: number, height: number) => FormFrames,
): LightStage {
  const [support] = useState(getSupport);
  const [level, setLevel] = useState(() => getFirstLevel(support));
  const { unit, maxPixels } = LEVELS[level] ?? LEVELS[0];
  const [lights, setLights] = useState<Lights | null>(null);
  const [restarts, setRestarts] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<LightRenderer | null>(null);
  const sceneRef = useRef(INITIAL_SCENE);
  const paceRef = useRef({ pictures: 0, time: 0, previous: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || support === "none") return undefined;
    const renderer = createLightRenderer(canvas);
    rendererRef.current = renderer;
    // The system may take the graphics card away, for example when a laptop wakes up.
    const onLost = (event: Event) => {
      event.preventDefault();
    };
    const onRestored = () => {
      setRestarts((count) => count + 1);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, [restarts, support]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    // Also reports the first size.
    const observer = new ResizeObserver(() => {
      const renderer = rendererRef.current;
      renderer?.resize(getFrames(canvas.clientWidth, canvas.clientHeight), maxPixels);
      renderer?.draw({ ...sceneRef.current, trail: 0 });
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
    };
  }, [getFrames, maxPixels, restarts]);

  useEffect(() => {
    if (!dataset || support === "none") return undefined;
    const steps = buildLights(dataset, unit);
    let timer = setTimeout(function work() {
      const end = performance.now() + LONGEST_STEP;
      let step = steps.next();
      while (!step.done && performance.now() < end) step = steps.next();
      if (step.done) {
        rendererRef.current?.setLights(step.value);
        rendererRef.current?.draw({ ...sceneRef.current, trail: 0 });
        setLights(step.value);
      } else timer = setTimeout(work);
    });
    return () => {
      clearTimeout(timer);
    };
  }, [dataset, unit, support, restarts]);

  const draw = useCallback((scene: LightScene) => {
    sceneRef.current = scene;
    const renderer = rendererRef.current;
    if (!renderer) return;
    const pace = paceRef.current;
    const now = performance.now();
    const pause = now - pace.previous;
    pace.previous = now;
    if (pause < LONGEST_PAUSE) {
      pace.pictures += 1;
      // Without a word from the graphics card, the time between two pictures has to do.
      pace.time += renderer.getCost() ?? pause;
    }
    if (pace.pictures >= PICTURES_TO_JUDGE) {
      const isTooSlow = pace.time / pace.pictures > SLOWEST_PICTURE;
      paceRef.current = { pictures: 0, time: 0, previous: now };
      if (isTooSlow) setLevel((current) => Math.min(LOWEST_LEVEL, current + 1));
    }
    renderer.draw(scene);
  }, []);

  const redraw = useCallback((changes: Partial<LightScene>) => {
    sceneRef.current = { ...sceneRef.current, ...changes, trail: 0 };
    rendererRef.current?.draw(sceneRef.current);
  }, []);

  return { canvasRef, isSupported: support !== "none", lights, draw, redraw };
}
