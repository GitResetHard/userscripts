import { config } from "./config";
import { observePage } from "./dom/observer";
import { applySort } from "./sort";
import { getMode, setMode } from "./state";
import type { SortMode } from "./types";
import { renderSortBar } from "./ui/sort-bar";
import { injectStyles } from "./ui/styles";

function refresh(): void {
  const mode = getMode();
  for (const grid of document.querySelectorAll(config.selectors.grid)) {
    renderSortBar(grid, mode, select);
    applySort(grid, mode);
  }
}

function select(mode: SortMode): void {
  setMode(mode);
  refresh();
}

injectStyles();
refresh();
observePage(refresh);
console.log(config.logPrefix, "loaded, mode =", getMode());
