/** Whether a newer version is online than the one in this tab. Unknown, for example offline, is no. */
async function isOutdated(): Promise<boolean> {
  const script = document.querySelector('script[type="module"][src]')?.getAttribute("src");
  if (!script) return false;
  try {
    // The name of the main script changes with its content, so it identifies the version.
    const response = await fetch(window.location.pathname, { cache: "no-cache" });
    return response.ok && !(await response.text()).includes(script);
  } catch {
    return false;
  }
}

/**
 * Wraps the loading of a code chunk. A release replaces all files, so a page from before, open in a
 * tab or kept in the cache of the browser, asks for chunks that are gone. Then the page reloads.
 * Afterwards it is up to date, which rules out an endless loop.
 */
export function reloadIfOutdated<T>(load: () => Promise<T>): () => Promise<T> {
  return async () => {
    try {
      return await load();
    } catch (error) {
      if (!(await isOutdated())) throw error;
      window.location.reload();
      // Never settles, so that the loading state stays until the new page appears.
      return new Promise<never>(() => undefined);
    }
  };
}
