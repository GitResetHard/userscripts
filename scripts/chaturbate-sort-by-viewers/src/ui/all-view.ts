import { config } from "../config";
import type { AllRoomsResult, LoadProgress } from "../types";
import { createRoomCard } from "./room-card";
import { ALL_GRID_CLASS, ALL_VIEW_CLASS } from "./styles";

export interface AllView {
  root: HTMLElement;
  setWaiting(): void;
  setProgress(progress: LoadProgress): void;
  setError(message: string): void;
  /** Shows `result`, whose rooms are already sorted by `sortLabel`. */
  show(result: AllRoomsResult, loadedAt: number, sortLabel: string): void;
  /** Removes the view from the page and stops its observer. */
  destroy(): void;
}

/** The "All pages" panel: a status line, a grid of every room and a "Show more" button. */
export function createAllView(onRefresh: () => void): AllView {
  const root = document.createElement("div");
  root.className = ALL_VIEW_CLASS;

  const status = document.createElement("div");
  status.className = "cbsort-status";

  const grid = document.createElement("ul");
  grid.className = `RoomCardGrid show-location ${ALL_GRID_CLASS}`;

  const more = document.createElement("button");
  more.type = "button";
  more.className = "cbsort-more";
  more.hidden = true;

  root.append(status, grid, more);

  let result: AllRoomsResult | null = null;
  let rendered = 0;

  const refreshButton = (label: string): HTMLButtonElement => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", onRefresh);
    return button;
  };

  // Keep filling the grid as the user scrolls towards the button.
  const autoLoad = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) renderMore();
    },
    { rootMargin: "800px 0px" },
  );

  const renderMore = (): void => {
    if (!result) return;
    const nowSeconds = Date.now() / 1000;
    const end = Math.min(
      rendered + config.allView.chunkSize,
      result.rooms.length,
    );
    const fragment = document.createDocumentFragment();
    for (const room of result.rooms.slice(rendered, end)) {
      fragment.append(createRoomCard(room, nowSeconds));
    }
    grid.append(fragment);
    rendered = end;
    const left = result.rooms.length - rendered;
    more.hidden = left <= 0;
    more.textContent = `Show more (${left.toLocaleString("en-US")} left)`;
    // The observer only reports *changes*; re-observing delivers a fresh initial entry,
    // so a button that is still within range after this chunk loads the next one too.
    autoLoad.unobserve(more);
    if (left > 0) autoLoad.observe(more);
  };

  more.addEventListener("click", renderMore);

  const clearGrid = (): void => {
    result = null;
    rendered = 0;
    grid.replaceChildren();
    more.hidden = true;
  };

  return {
    root,
    setWaiting() {
      clearGrid();
      status.replaceChildren("Waiting for the room list to load…");
    },
    setProgress({ pagesDone, pagesTotal, rooms }) {
      clearGrid();
      const bar = document.createElement("progress");
      bar.max = pagesTotal;
      bar.value = pagesDone;
      status.replaceChildren(
        `Loading all pages… ${pagesDone} / ${pagesTotal} (${rooms.toLocaleString("en-US")} rooms)`,
        bar,
      );
    },
    setError(message) {
      clearGrid();
      const text = document.createElement("span");
      text.className = "cbsort-error";
      text.textContent = `Could not load the room list: ${message}`;
      status.replaceChildren(text, refreshButton("Retry"));
    },
    show(next, loadedAt, sortLabel) {
      clearGrid();
      result = next;
      const time = new Date(loadedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const parts = [
        `${next.rooms.length.toLocaleString("en-US")} rooms from all pages, by ${sortLabel} · updated ${time}`,
      ];
      if (next.failedPages > 0)
        parts.push(`· ${next.failedPages} page(s) failed to load`);
      status.replaceChildren(parts.join(" "), refreshButton("Refresh"));
      renderMore();
    },
    destroy() {
      autoLoad.disconnect();
      clearGrid();
      root.remove();
    },
  };
}
