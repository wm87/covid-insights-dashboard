import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { StoryFrame, StoryTimeline } from "./storyTimeline";

/** Slow devices skip frames instead of slowing the story down. After a pause it does not jump. */
const LONGEST_STEP = 0.5;

interface StoryPlayer {
  readonly isPlaying: boolean;
  readonly isFinished: boolean;
  /** Index of the chapter on screen. */
  readonly stop: number;
  readonly toggle: () => void;
  readonly seek: (seconds: number) => void;
}

/**
 * Plays the story. Every frame goes straight to `onFrame`, so that React only renders when a new
 * chapter begins or the state of the player changes.
 */
export function useStoryPlayer(
  timeline: StoryTimeline | null,
  shouldAutoPlay: boolean,
  onFrame: (frame: StoryFrame, seconds: number) => void,
): StoryPlayer {
  const [isPlaying, setIsPlaying] = useState(shouldAutoPlay);
  const [isFinished, setIsFinished] = useState(false);
  const [stop, setStop] = useState(0);
  const secondsRef = useRef(0);

  const show = useCallback(
    (seconds: number) => {
      if (!timeline) return;
      secondsRef.current = seconds;
      const frame = timeline.getFrame(seconds);
      onFrame(frame, seconds);
      setStop(frame.stop);
      setIsFinished(seconds >= timeline.duration);
    },
    [timeline, onFrame],
  );

  // Before the first picture appears, because the figures would be empty for a moment.
  useLayoutEffect(() => {
    if (timeline) onFrame(timeline.getFrame(secondsRef.current), secondsRef.current);
  }, [timeline, onFrame]);

  useEffect(() => {
    if (!isPlaying || !timeline) return undefined;
    let previous = performance.now();
    let request = requestAnimationFrame(function advance(now) {
      const step = Math.min(LONGEST_STEP, Math.max(0, now - previous) / 1000);
      previous = now;
      const seconds = Math.min(timeline.duration, secondsRef.current + step);
      show(seconds);
      if (seconds >= timeline.duration) setIsPlaying(false);
      else request = requestAnimationFrame(advance);
    });
    return () => {
      cancelAnimationFrame(request);
    };
  }, [isPlaying, timeline, show]);

  return {
    isPlaying,
    isFinished,
    stop,
    toggle: () => {
      if (!isPlaying && isFinished) show(0);
      setIsPlaying(!isPlaying);
    },
    seek: show,
  };
}
