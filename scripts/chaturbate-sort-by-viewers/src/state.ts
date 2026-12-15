import { config } from "./config";
import { isSortKey, isSortMode, type SortKey, type SortMode } from "./types";

// Read lazily: with @early-start the GM storage API is ready only after CAT_scriptLoaded().
let mode: SortMode | null = null;
let sortKey: SortKey | null = null;

export function getMode(): SortMode {
  if (mode === null) {
    const stored: unknown = GM_getValue(config.storageKey, config.defaultMode);
    mode = isSortMode(stored) ? stored : config.defaultMode;
  }
  return mode;
}

export function setMode(next: SortMode): void {
  mode = next;
  GM_setValue(config.storageKey, next);
}

export function getSortKey(): SortKey {
  if (sortKey === null) {
    const stored: unknown = GM_getValue(
      config.sortKeyStorageKey,
      config.defaultSortKey,
    );
    sortKey = isSortKey(stored) ? stored : config.defaultSortKey;
  }
  return sortKey;
}

export function setSortKey(next: SortKey): void {
  sortKey = next;
  GM_setValue(config.sortKeyStorageKey, next);
}
