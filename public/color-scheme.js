/* global document, localStorage */
// Runs before the first paint, so that the other colours never flash up. See `src/lib/colorScheme.ts`.
try {
  const scheme = localStorage.getItem("insights-color-scheme");
  if (scheme === "light" || scheme === "dark") document.documentElement.dataset.scheme = scheme;
} catch {
  // Browsers can block the storage. Then the device decides.
}
