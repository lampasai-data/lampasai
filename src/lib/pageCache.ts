import { useCallback, useState, type SetStateAction } from "react";

// What a screen last showed, kept in memory for this visit. Coming back to a
// tab shows it at once while the fresh data loads behind, instead of a
// "Loading…" every time. Emptied as soon as the signed-in person changes.
const cache = new Map<string, unknown>();

export const isCached = (key: string) => cache.has(key);
export const readCache = <T,>(key: string) => cache.get(key) as T | undefined;
export const writeCache = (key: string, value: unknown) => void cache.set(key, value);
export const clearPageCache = () => cache.clear();

/** useState whose value survives leaving the screen. */
export function useCached<T>(key: string, initial: T): [T, (next: SetStateAction<T>) => void] {
  const [value, setValue] = useState<T>(() => (cache.has(key) ? (cache.get(key) as T) : initial));
  const set = useCallback(
    (next: SetStateAction<T>) =>
      setValue((prev) => {
        const result = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        cache.set(key, result);
        return result;
      }),
    [key]
  );
  return [value, set];
}
