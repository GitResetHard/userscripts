import { config } from "../config";

/** The filters of the room list the site is currently showing, without paging. */
export interface RoomListQuery {
  /** Normalised query string, used as a cache key. */
  key: string;
  params: URLSearchParams;
}

let latest: RoomListQuery | null = null;
/** Full URL (with limit/offset) of the newest site request: the page shown right now. */
let latestPageUrl: string | null = null;
let latestStart = -Infinity;
const listeners = new Set<(query: RoomListQuery) => void>();
/**
 * Query parameter added to every request this script makes, so its requests can never
 * be mistaken for the site's (the API ignores unknown parameters).
 */
const OWN_PARAM = "cbsort";

export function isOwnRequest(url: string): boolean {
  try {
    return new URL(url, location.origin).searchParams.has(OWN_PARAM);
  } catch {
    return false;
  }
}

export function toQuery(url: string): RoomListQuery | null {
  let parsed: URL;
  try {
    parsed = new URL(url, location.origin);
  } catch {
    return null;
  }
  if (
    parsed.origin !== location.origin ||
    parsed.pathname !== config.api.roomListPath
  ) {
    return null;
  }
  const params = new URLSearchParams(parsed.search);
  params.delete("limit");
  params.delete("offset");
  params.delete(OWN_PARAM);
  params.sort();
  return { key: params.toString(), params };
}

/** Returns `url` (absolute) tagged as one of this script's own requests. */
export function markOwnRequest(url: string): string {
  const tagged = new URL(url, location.origin);
  tagged.searchParams.set(OWN_PARAM, "1");
  return tagged.href;
}

/**
 * Learns the current filters (category, tag, price, country, …) from the site's own
 * room-list requests, so "All pages" mode fetches exactly the list the user is viewing.
 * A PerformanceObserver sees every request, including ones made before this script ran
 * (`buffered: true`), and is not limited by the resource-timing buffer size. Our own
 * requests are skipped, and only the most recently *started* site request counts, so a
 * slow older response cannot switch the list back.
 */
export function watchRoomListRequests(): void {
  const observer = new PerformanceObserver((list) => {
    let changed = false;
    let pageChanged = false;
    for (const entry of list.getEntries()) {
      if (isOwnRequest(entry.name)) continue;
      if (entry.startTime < latestStart) continue;
      const query = toQuery(entry.name);
      if (!query) continue;
      latestStart = entry.startTime;
      if (entry.name !== latestPageUrl) {
        latestPageUrl = entry.name;
        pageChanged = true;
      }
      if (query.key !== latest?.key) changed = true;
      latest = query;
    }
    if ((changed || pageChanged) && latest) {
      const query = latest;
      for (const listener of listeners) listener(query);
    }
  });
  observer.observe({ type: "resource", buffered: true });
}

/** The exact room-list request behind the cards currently on screen. */
export function currentPageUrl(): string | null {
  return latestPageUrl;
}

export function currentQuery(): RoomListQuery | null {
  return latest;
}

export function onQueryChange(listener: (query: RoomListQuery) => void): void {
  listeners.add(listener);
}
