import { flushSync } from "react-dom";

/** Blends one picture into the next where the browser can do so and the user has nothing against it. */
export function blend(change: () => void): void {
  const prefersStillness = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersStillness || !("startViewTransition" in document)) {
    change();
    return;
  }
  const transition = document.startViewTransition(() => {
    flushSync(change);
  });
  // Somebody who switches quickly skips the blending. The page itself changes all the same.
  transition.ready.catch(() => undefined);
}
