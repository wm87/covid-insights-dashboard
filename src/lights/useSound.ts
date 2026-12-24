import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Lights } from "./lights";
import { createSoundscape, type Soundscape } from "./soundscape";

const WEEK = 7;

/** What was added during the last week, in proportion to the week with the most. */
export function getWeeklyLevels(countByDay: Uint32Array): Float32Array {
  const levels = Float32Array.from(
    countByDay,
    (count, day) => count - (countByDay[day - WEEK] ?? 0),
  );
  const highest = levels.reduce((most, level) => Math.max(most, level), 1);
  return levels.map((level) => level / highest);
}

interface Sound {
  /** `false` in browsers that cannot make sounds. */
  readonly isAvailable: boolean;
  readonly isOn: boolean;
  readonly toggle: () => void;
  readonly play: (day: number, isMoving: boolean) => void;
}

/** Sound only ever starts on request. Browsers would not allow anything else anyway. */
export function useSound(lights: Pick<Lights, "countByDay" | "whiteByDay"> | null): Sound {
  const [isOn, setIsOn] = useState(false);
  const soundscapeRef = useRef<Soundscape | null>(null);
  const levels = useMemo(
    () =>
      lights && {
        waves: getWeeklyLevels(lights.countByDay),
        losses: getWeeklyLevels(lights.whiteByDay),
      },
    [lights],
  );

  useEffect(
    () => () => {
      soundscapeRef.current?.stop();
      soundscapeRef.current = null;
    },
    [],
  );

  const play = useCallback(
    (day: number, isMoving: boolean) => {
      const index = Math.floor(day);
      soundscapeRef.current?.update({
        wave: Math.sqrt(levels?.waves[index] ?? 0),
        loss: levels?.losses[index] ?? 0,
        isMoving,
      });
    },
    [levels],
  );

  return {
    isAvailable: "AudioContext" in window,
    isOn,
    toggle: () => {
      if (soundscapeRef.current) {
        soundscapeRef.current.stop();
        soundscapeRef.current = null;
      } else soundscapeRef.current = createSoundscape();
      setIsOn(!isOn);
    },
    play,
  };
}
