import { config } from "./config";
import { observePage } from "./dom/observer";
import { syncAllPages } from "./features/all-pages";
import {
  onQueryChange,
  watchRoomListRequests,
} from "./services/roomlist-source";
import { applySort } from "./sort";
import { getMode, setMode } from "./state";
import type { SortMode } from "./types";
import { renderSortBar } from "./ui/sort-bar";
import { injectStyles } from "./ui/styles";
import { log } from "./utils/log";

function refresh(): void {
  const mode = getMode();
  const grids = document.querySelectorAll(config.selectors.grid);
  for (const grid of grids) {
    renderSortBar(grid, mode, select);
    applySort(grid, mode === "all" ? "default" : mode);
  }
  syncAllPages(grids[0] ?? null, mode === "all");
}

function select(mode: SortMode): void {
  setMode(mode);
  refresh();
}

injectStyles();
watchRoomListRequests();
onQueryChange(refresh);
refresh();
observePage(refresh);
log("loaded, mode =", getMode());
