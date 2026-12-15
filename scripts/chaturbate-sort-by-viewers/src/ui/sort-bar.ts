import { SORT_MODES, type SortMode } from "../types";
import { BAR_CLASS } from "./styles";

const LABELS: Readonly<Record<SortMode, string>> = Object.freeze({
  default: "Default order",
  desc: "Viewers ↓",
  asc: "Viewers ↑",
  all: "All pages ↓",
});

const TITLES: Readonly<Record<SortMode, string>> = Object.freeze({
  default: "The site's own order",
  desc: "This page, most viewers first",
  asc: "This page, fewest viewers first",
  all: "Every page of this list, most viewers first",
});

function createBar(onSelect: (mode: SortMode) => void): HTMLDivElement {
  const bar = document.createElement("div");
  bar.className = BAR_CLASS;

  const label = document.createElement("span");
  label.className = "cbsort-label";
  label.textContent = "Sort:";
  bar.append(label);

  for (const mode of SORT_MODES) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.mode = mode;
    button.textContent = LABELS[mode];
    button.title = TITLES[mode];
    button.addEventListener("click", () => onSelect(mode));
    bar.append(button);
  }
  return bar;
}

/** Ensures a sort bar sits directly above `grid` and reflects the active mode. */
export function renderSortBar(
  grid: Element,
  mode: SortMode,
  onSelect: (mode: SortMode) => void,
): void {
  const parent = grid.parentElement;
  if (!parent) return;

  let bar = parent.querySelector<HTMLDivElement>(`:scope > .${BAR_CLASS}`);
  if (!bar) {
    bar = createBar(onSelect);
    parent.insertBefore(bar, grid);
  }

  for (const button of bar.querySelectorAll<HTMLButtonElement>("button")) {
    const pressed = String(button.dataset.mode === mode);
    if (button.getAttribute("aria-pressed") !== pressed) {
      button.setAttribute("aria-pressed", pressed);
    }
  }
}
