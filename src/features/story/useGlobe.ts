import { useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import { WORLD_SHAPES } from "../../domain/worldGeometry";
import type { Turn } from "../../lights/useTurn";
import { createGlobeRenderer, type GlobeRenderer } from "./globeRenderer";
import { interpolateDay, type StoryData } from "./storyData";
import type { StoryFrame } from "./storyTimeline";

interface Globe {
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  readonly drawGlobe: (frame: StoryFrame, seconds: number, turn: Turn) => void;
}

/** The story without the graphics card: a globe whose countries glow with their new cases. */
export function useGlobe(data: StoryData | null, initialFrame: StoryFrame): Globe {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<GlobeRenderer | null>(null);
  const sceneRef = useRef({ frame: initialFrame, seconds: 0, turn: { longitude: 0, latitude: 0 } });

  const shapes = useMemo(
    () =>
      WORLD_SHAPES.map(({ country }) => ({
        averages: country ? (data?.averages.get(country.archiveName) ?? new Float64Array(1)) : null,
        firstCase: (country && data?.firstCases.get(country.archiveName)) ?? Infinity,
      })),
    [data],
  );

  const paint = useCallback(() => {
    const {
      frame,
      seconds,
      turn: { longitude, latitude },
    } = sceneRef.current;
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
    const canvas = data && canvasRef.current;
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
  }, [data, paint]);

  const drawGlobe = useCallback(
    (frame: StoryFrame, seconds: number, turn: Turn) => {
      sceneRef.current = { frame, seconds, turn };
      paint();
    },
    [paint],
  );

  return { canvasRef, drawGlobe };
}
