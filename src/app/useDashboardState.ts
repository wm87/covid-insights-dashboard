import { useCallback, useMemo, useSyncExternalStore } from "react";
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

/** The URL is the only place where filters and the current view are stored. */
export function useDashboardState(): readonly [DashboardState, UpdateDashboard] {
  const search = useSyncExternalStore(subscribe, getSearch);
  const state = useMemo(() => parseDashboardState(search), [search]);

  const update = useCallback<UpdateDashboard>((changes, { addToHistory = false } = {}) => {
    const next = serializeDashboardState({ ...parseDashboardState(getSearch()), ...changes });
    if (next === getSearch()) return;
    const url = `${window.location.pathname}${next}`;
    if (addToHistory) window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return [state, update];
}
