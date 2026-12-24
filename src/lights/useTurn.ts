import { useMemo, useRef, type PointerEvent, type RefObject } from "react";

const DEGREES_PER_PIXEL = 0.3;
const MAX_TILT = 60;

export interface Turn {
  longitude: number;
  latitude: number;
}

interface TurnHandlers {
  readonly onPointerDown: (event: PointerEvent<HTMLCanvasElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLCanvasElement>) => void;
}

/** Lets people turn the globe by hand. The turn comes on top of where the film looks. */
export function useTurn(onTurn: () => void): {
  readonly turnRef: RefObject<Turn>;
  readonly handlers: TurnHandlers;
} {
  const turnRef = useRef<Turn>({ longitude: 0, latitude: 0 });
  const handlers = useMemo<TurnHandlers>(
    () => ({
      onPointerDown: ({ currentTarget, pointerId }) => {
        currentTarget.setPointerCapture(pointerId);
      },
      onPointerMove: ({ currentTarget, pointerId, movementX, movementY }) => {
        if (!currentTarget.hasPointerCapture(pointerId)) return;
        const turn = turnRef.current;
        turn.longitude -= movementX * DEGREES_PER_PIXEL;
        const tilt = turn.latitude + movementY * DEGREES_PER_PIXEL;
        turn.latitude = Math.min(MAX_TILT, Math.max(-MAX_TILT, tilt));
        onTurn();
      },
    }),
    [onTurn],
  );
  return { turnRef, handlers };
}
