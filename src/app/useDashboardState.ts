import { useCallback, useMemo, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import {
  parseDashboardState,
  serializeDashboardState,
  type DashboardState,
} from "./dashboardState";

const CHANGE_EVENT = "dashboardstatechange";

export type UpdateDashboard = (
  changes: Partial<DashboardState>,
  options?: { readonly addToHistory?: boolean },
) => void;

function subscribe(notify: () => void): () => void {
  window.addEventListener("popstate", notify);
  window.addEventListener(CHANGE_EVENT, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(CHANGE_EVENT, notify);
  };
}

const getSearch = () => window.location.search;

/** Blends one view into the next where the browser can do so and the user has nothing against it. */
function blend(change: () => void): void {
  const prefersStillness = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersStillness || !("startViewTransition" in document)) {
    change();
    return;
  }
  document.startViewTransition(() => {
    flushSync(change);
  });
}

/** The URL is the only place where filters and the current view are stored. */
export function useDashboardState(): readonly [DashboardState, UpdateDashboard] {
  const search = useSyncExternalStore(subscribe, getSearch);
  const state = useMemo(() => parseDashboardState(search), [search]);

  const update = useCallback<UpdateDashboard>((changes, { addToHistory = false } = {}) => {
    const current = parseDashboardState(getSearch());
    const next = serializeDashboardState({ ...current, ...changes });
    if (next === getSearch()) return;
    const url = `${window.location.pathname}${next}`;
    if (addToHistory) window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
    const notify = () => {
      window.dispatchEvent(new Event(CHANGE_EVENT));
    };
    if (changes.view !== undefined && changes.view !== current.view) blend(notify);
    else notify();
  }, []);

  return [state, update];
}
