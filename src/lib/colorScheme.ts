import { useSyncExternalStore } from "react";

export type ColorScheme = "light" | "dark";

/** Not named after this app: others on the same host can share the choice. */
const STORAGE_KEY = "insights-color-scheme";
const DEVICE_PREFERS_DARK = "(prefers-color-scheme: dark)";

const listeners = new Set<() => void>();

const isScheme = (value: unknown): value is ColorScheme => value === "light" || value === "dark";
const getDeviceScheme = (): ColorScheme =>
  window.matchMedia(DEVICE_PREFERS_DARK).matches ? "dark" : "light";

/** What somebody has chosen. Without a choice the device decides. */
function getChoice(): ColorScheme | null {
  const { scheme } = document.documentElement.dataset;
  return isScheme(scheme) ? scheme : null;
}

export const getColorScheme = (): ColorScheme => getChoice() ?? getDeviceScheme();

/** The stylesheet reads the attribute, the browser colours its own bars like the page. */
function apply(choice: ColorScheme | null): void {
  if (choice === null) delete document.documentElement.dataset["scheme"];
  else document.documentElement.dataset["scheme"] = choice;
  for (const meta of document.querySelectorAll<HTMLMetaElement>("meta[data-scheme]")) {
    const scheme = meta.dataset["scheme"] ?? "";
    if (choice === null) meta.media = `(prefers-color-scheme: ${scheme})`;
    else meta.media = scheme === choice ? "all" : "not all";
  }
  for (const notify of listeners) notify();
}

/** Whoever returns to what the device says follows the device again from then on. */
export function setColorScheme(scheme: ColorScheme): void {
  const choice = scheme === getDeviceScheme() ? null : scheme;
  try {
    if (choice === null) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Without a storage the choice lasts until the page is closed.
  }
  apply(choice);
}

function subscribe(notify: () => void): () => void {
  const media = window.matchMedia(DEVICE_PREFERS_DARK);
  listeners.add(notify);
  media.addEventListener("change", notify);
  return () => {
    listeners.delete(notify);
    media.removeEventListener("change", notify);
  };
}

export const useColorScheme = (): ColorScheme => useSyncExternalStore(subscribe, getColorScheme);

/**
 * To be called once at the start. Brings the bars of the browser in line with a choice from an
 * earlier visit, and follows other tabs and other apps on the same host. This also has to work while
 * no component asks for the scheme, as in the story.
 */
export function startColorScheme(): void {
  apply(getChoice());
  window.addEventListener("storage", ({ key, newValue }) => {
    // Without a key the whole storage was cleared.
    if (key === STORAGE_KEY || key === null) apply(isScheme(newValue) ? newValue : null);
  });
}
