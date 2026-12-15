import { config } from "./config";
import type { PageSortMode } from "./types";

/** Parses "21,557 viewers" → 21557. Cards without a count sort as -1. */
export function viewersOf(card: Element): number {
  const text = card.querySelector(config.selectors.viewers)?.textContent ?? "";
  const match = text.replace(/[,.\s]/g, "").match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : -1;
}

/**
 * Orders the grid's cards with the CSS `order` property. The cards are never moved
 * in the DOM, so the site's React list keeps reconciling normally.
 */
export function applySort(grid: Element, mode: PageSortMode): void {
  const cards = Array.from(
    grid.querySelectorAll<HTMLElement>(`:scope > ${config.selectors.card}`),
  );

  if (mode === "default") {
    for (const card of cards) {
      if (card.style.order) card.style.removeProperty("order");
    }
    return;
  }

  const direction = mode === "desc" ? -1 : 1;
  const ranked = cards
    .map((card, index) => ({ card, index, viewers: viewersOf(card) }))
    // Ties keep the site's own order.
    .sort((a, b) => direction * (a.viewers - b.viewers) || a.index - b.index);

  ranked.forEach(({ card }, position) => {
    const order = String(position);
    if (card.style.order !== order) card.style.order = order;
  });
}
