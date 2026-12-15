const BADGE_CLASS = "cbsort-followers";
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatFollowers(count: number): string {
  return `♥ ${compact.format(count)}`;
}

/** Creates the follower badge shown on a card's thumbnail. */
export function createFollowerBadge(count: number): HTMLSpanElement {
  const badge = document.createElement("span");
  badge.className = BADGE_CLASS;
  badge.textContent = formatFollowers(count);
  badge.title = `${count.toLocaleString("en-US")} followers`;
  return badge;
}

/**
 * Adds, updates or removes the follower badge on one of the site's cards. The badge is a
 * trailing child of the thumbnail link, which React leaves alone; it is only rewritten
 * when the value changes, so calling this on every refresh causes no DOM churn.
 */
export function syncFollowerBadge(card: Element, count: number | null): void {
  const thumb = card.querySelector(".RoomCardThumbnail");
  if (!thumb) return;
  const existing = thumb.querySelector<HTMLSpanElement>(
    `:scope > .${BADGE_CLASS}`,
  );
  if (count === null || count < 0) {
    existing?.remove();
    return;
  }
  const text = formatFollowers(count);
  if (existing?.textContent === text) return;
  existing?.remove();
  thumb.append(createFollowerBadge(count));
}

export function removeFollowerBadges(root: ParentNode): void {
  for (const badge of root.querySelectorAll(`.${BADGE_CLASS}`)) badge.remove();
}

export const FOLLOWER_BADGE_CLASS = BADGE_CLASS;
