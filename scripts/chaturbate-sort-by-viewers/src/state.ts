import { config } from "./config";
import { isSortMode, type SortMode } from "./types";

let current: SortMode = load();

function load(): SortMode {
  const stored: unknown = GM_getValue(config.storageKey, config.defaultMode);
  return isSortMode(stored) ? stored : config.defaultMode;
}

export function getMode(): SortMode {
  return current;
}

export function setMode(mode: SortMode): void {
  current = mode;
  GM_setValue(config.storageKey, mode);
}
