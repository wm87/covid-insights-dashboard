import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// The first view of a run also has to load its code, which takes a while on a busy machine.
configure({ asyncUtilTimeout: 5_000 });

class ResizeObserverStub implements ResizeObserver {
  observe(): void {
    // jsdom has no layout, so there is never a size to report.
  }
  unobserve(): void {
    // See above.
  }
  disconnect(): void {
    // See above.
  }
}

window.ResizeObserver = ResizeObserverStub;
window.scrollTo = () => undefined;
// jsdom cannot draw. Without a context the story shows everything except the globe.
HTMLCanvasElement.prototype.getContext = () => null;
window.matchMedia = (query) =>
  Object.assign(new EventTarget(), { matches: false, media: query }) as MediaQueryList;

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});
