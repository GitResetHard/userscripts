import { config } from "./config";
import type { PageSortMode } from "./types";

/** Parses "21,557 viewers" → 21557. Cards without a count sort as -1. */
export function viewersOf(card: Element): number {
  const text = card.querySelector(config.selectors.viewers)?.textContent ?? "";
  const match = text.replace(/[,.\s]/g, "").match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : -1;
}

/** The room's username from one of the site's cards. */
export function usernameOf(card: Element): string | null {
  return (
    card.querySelector<HTMLElement>(config.selectors.room)?.dataset.room ?? null
  );
}

export function cardsOf(grid: Element): HTMLElement[] {
  return Array.from(
    grid.querySelectorAll<HTMLElement>(`:scope > ${config.selectors.card}`),
  );
}

/**
 * Orders the grid's cards by `valueOf` with the CSS `order` property. The cards are never
 * moved in the DOM, so the site's React list keeps reconciling normally. Cards whose
 * value is unknown (-1) go last; ties keep the site's own order.
 */
export function applySort(
  grid: Element,
  mode: PageSortMode,
  valueOf: (card: HTMLElement) => number = viewersOf,
): void {
  const cards = cardsOf(grid);

  if (mode === "default") {
    for (const card of cards) {
      if (card.style.order) card.style.removeProperty("order");
    }
    return;
  }

  const direction = mode === "desc" ? -1 : 1;
  const ranked = cards
    .map((card, index) => ({ card, index, value: valueOf(card) }))
    .sort((a, b) => {
      if (a.value < 0 !== b.value < 0) return a.value < 0 ? 1 : -1;
      return direction * (a.value - b.value) || a.index - b.index;
    });

  ranked.forEach(({ card }, position) => {
    const order = String(position);
    if (card.style.order !== order) card.style.order = order;
  });
}
