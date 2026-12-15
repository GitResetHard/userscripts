import { SORT_KEYS, SORT_MODES, type SortKey, type SortMode } from "../types";
import { BAR_CLASS } from "./styles";

export interface SortBarState {
  mode: SortMode;
  sortKey: SortKey;
  /** Short message next to the buttons, e.g. "Loading followers…"; empty for none. */
  note: string;
}

export interface SortBarHandlers {
  onMode(mode: SortMode): void;
  onSortKey(key: SortKey): void;
}

const MODE_LABELS: Readonly<Record<SortMode, string>> = Object.freeze({
  default: "Default",
  desc: "This page ↓",
  asc: "This page ↑",
  all: "All pages ↓",
});

const MODE_TITLES: Readonly<Record<SortMode, string>> = Object.freeze({
  default: "The site's own order",
  desc: "Cards on this page, highest first",
  asc: "Cards on this page, lowest first",
  all: "Every page of this list, highest first",
});

const KEY_LABELS: Readonly<Record<SortKey, string>> = Object.freeze({
  viewers: "Viewers",
  followers: "Followers",
});

function button(
  label: string,
  title: string,
  attr: string,
  value: string,
): HTMLButtonElement {
  const node = document.createElement("button");
  node.type = "button";
  node.textContent = label;
  node.title = title;
  node.setAttribute(attr, value);
  return node;
}

function group(label: string): HTMLSpanElement {
  const node = document.createElement("span");
  node.className = "cbsort-label";
  node.textContent = label;
  return node;
}

function createBar(handlers: SortBarHandlers): HTMLDivElement {
  const bar = document.createElement("div");
  bar.className = BAR_CLASS;

  bar.append(group("Sort by:"));
  for (const key of SORT_KEYS) {
    const node = button(
      KEY_LABELS[key],
      `Rank cards by ${key}`,
      "data-key",
      key,
    );
    node.addEventListener("click", () => handlers.onSortKey(key));
    bar.append(node);
  }

  const separator = document.createElement("span");
  separator.className = "cbsort-sep";
  bar.append(separator, group("Order:"));
  for (const mode of SORT_MODES) {
    const node = button(
      MODE_LABELS[mode],
      MODE_TITLES[mode],
      "data-mode",
      mode,
    );
    node.addEventListener("click", () => handlers.onMode(mode));
    bar.append(node);
  }

  const note = document.createElement("span");
  note.className = "cbsort-note";
  bar.append(note);
  return bar;
}

function setPressed(node: Element, pressed: boolean): void {
  const value = String(pressed);
  if (node.getAttribute("aria-pressed") !== value)
    node.setAttribute("aria-pressed", value);
}

/** Ensures a sort bar sits directly above `grid` and reflects `state`. */
export function renderSortBar(
  grid: Element,
  state: SortBarState,
  handlers: SortBarHandlers,
): void {
  const parent = grid.parentElement;
  if (!parent) return;

  let bar = parent.querySelector<HTMLDivElement>(`:scope > .${BAR_CLASS}`);
  if (!bar) {
    bar = createBar(handlers);
    parent.insertBefore(bar, grid);
  }

  for (const node of bar.querySelectorAll("[data-mode]")) {
    setPressed(node, node.getAttribute("data-mode") === state.mode);
  }
  for (const node of bar.querySelectorAll("[data-key]")) {
    setPressed(node, node.getAttribute("data-key") === state.sortKey);
  }
  const note = bar.querySelector(".cbsort-note");
  if (note && note.textContent !== state.note) note.textContent = state.note;
}
