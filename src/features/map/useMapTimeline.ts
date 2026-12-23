import { useEffect, useState } from "react";
import type { DateRange } from "../../domain/types";

const FRAME_MS = 700;
const DAYS_PER_FRAME = 30;

interface MapTimeline {
  readonly index: number;
  readonly isPlaying: boolean;
  readonly seek: (index: number) => void;
  readonly togglePlayback: () => void;
}

/** Steps through the period and stops on its last day. */
export function useMapTimeline({ fromIndex, toIndex }: DateRange): MapTimeline {
  const [chosenIndex, setChosenIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const index =
    chosenIndex === null ? toIndex : Math.min(toIndex, Math.max(fromIndex, chosenIndex));
  const isRunning = isPlaying && index < toIndex;

  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = setTimeout(() => {
      setChosenIndex(Math.min(toIndex, index + DAYS_PER_FRAME));
    }, FRAME_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isRunning, index, toIndex]);

  return {
    index,
    isPlaying: isRunning,
    seek: (next) => {
      setIsPlaying(false);
      setChosenIndex(next);
    },
    togglePlayback: () => {
      if (!isRunning && index >= toIndex) setChosenIndex(fromIndex);
      setIsPlaying(!isRunning);
    },
  };
}
