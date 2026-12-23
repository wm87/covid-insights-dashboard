import { useCallback, useEffect, useMemo, useRef, type PointerEvent, type RefObject } from "react";
import { WORLD_SHAPES } from "../../domain/worldGeometry";
import { createGlobeRenderer, type GlobeRenderer } from "./globeRenderer";
import { interpolateDay, type StoryData } from "./storyData";
import type { StoryFrame } from "./storyTimeline";

const DEGREES_PER_PIXEL = 0.3;
const MAX_TILT = 60;
/** How much of a manual turn is left after each frame of the film. */
const RETURN_RATE = 0.985;

interface GlobeHandlers {
  readonly onPointerDown: (event: PointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLCanvasElement>) => void;
}

interface Globe {
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  readonly drawGlobe: (frame: StoryFrame, seconds: number) => void;
  readonly handlers: GlobeHandlers;
}

/** Draws the story on a globe that can also be turned by hand. */
export function useGlobe(data: StoryData | null, initialFrame: StoryFrame): Globe {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<GlobeRenderer | null>(null);
  const sceneRef = useRef({ frame: initialFrame, seconds: 0 });
  const turnRef = useRef({ longitude: 0, latitude: 0 });

  const shapes = useMemo(
    () =>
      WORLD_SHAPES.map(({ country }) => ({
        averages: country ? (data?.averages.get(country.archiveName) ?? new Float64Array(1)) : null,
        firstCase: (country && data?.firstCases.get(country.archiveName)) ?? Infinity,
      })),
    [data],
  );

  const paint = useCallback(() => {
    const { frame, seconds } = sceneRef.current;
    const { longitude, latitude } = turnRef.current;
    rendererRef.current?.draw({
      focus: [frame.focus[0] + longitude, frame.focus[1] + latitude],
      time: seconds,
      maximum: data?.highestAverage ?? 0,
      getValue: (index) => {
        const averages = shapes[index]?.averages;
        return averages ? interpolateDay(averages, frame.day) : null;
      },
      isAffected: (index) => (shapes[index]?.firstCase ?? Infinity) <= frame.day,
    });
  }, [data, shapes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = canvas && createGlobeRenderer(canvas);
    if (!renderer) return undefined;
    rendererRef.current = renderer;
    const observer = new ResizeObserver(() => {
      renderer.resize();
      paint();
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      rendererRef.current = null;
    };
  }, [paint]);

  const drawGlobe = useCallback(
    (frame: StoryFrame, seconds: number) => {
      const isMoving = seconds !== sceneRef.current.seconds;
      sceneRef.current = { frame, seconds };
      if (isMoving) {
        turnRef.current.longitude *= RETURN_RATE;
        turnRef.current.latitude *= RETURN_RATE;
      }
      paint();
    },
    [paint],
  );

  return {
    canvasRef,
    drawGlobe,
    handlers: {
      onPointerDown: ({ currentTarget, pointerId }) => {
        currentTarget.setPointerCapture(pointerId);
      },
      onPointerMove: ({ currentTarget, pointerId, movementX, movementY }) => {
        if (!currentTarget.hasPointerCapture(pointerId)) return;
        const turn = turnRef.current;
        turn.longitude -= movementX * DEGREES_PER_PIXEL;
        const tilt = turn.latitude + movementY * DEGREES_PER_PIXEL;
        turn.latitude = Math.min(MAX_TILT, Math.max(-MAX_TILT, tilt));
        paint();
      },
    },
  };
}
