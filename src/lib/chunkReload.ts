// Each deploy replaces the page bundles with new file names. A tab opened
// before the deploy still asks for the old ones the first time it visits a
// page it hasn't loaded yet (the admin, a quiz...): the request fails and,
// with nothing to catch it, React unmounted the whole app - a blank page.
// Reloading once fetches the new bundles; the session flag stops a reload
// loop if the failure has another cause.
const RELOADED_KEY = "lampasai-chunk-reload";

export function isChunkLoadError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|Importing a module script failed|Failed to fetch|error loading dynamically/i.test(message);
}

export function reloadOnceForNewVersion(): boolean {
  try {
    if (sessionStorage.getItem(RELOADED_KEY)) return false;
    sessionStorage.setItem(RELOADED_KEY, "1");
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

export function clearChunkReloadFlag() {
  try {
    sessionStorage.removeItem(RELOADED_KEY);
  } catch {
    // private mode: nothing to clear
  }
}
