import { config } from "../config";

/** The filters of the room list the site is currently showing, without paging. */
export interface RoomListQuery {
  /** Normalised query string, used as a cache key. */
  key: string;
  params: URLSearchParams;
}

let latest: RoomListQuery | null = null;
let latestStart = -Infinity;
const listeners = new Set<(query: RoomListQuery) => void>();
/** URLs this script requested itself; their timing entries must not change `latest`. */
const ownRequests = new Set<string>();

function toQuery(url: string): RoomListQuery | null {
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
  params.sort();
  return { key: params.toString(), params };
}

/** Registers a request made by this script and returns its absolute URL. */
export function markOwnRequest(url: string): string {
  const absolute = new URL(url, location.origin).href;
  ownRequests.add(absolute);
  return absolute;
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
    for (const entry of list.getEntries()) {
      if (ownRequests.delete(entry.name)) continue;
      if (entry.startTime < latestStart) continue;
      const query = toQuery(entry.name);
      if (!query) continue;
      latestStart = entry.startTime;
      if (query.key !== latest?.key) changed = true;
      latest = query;
    }
    if (changed && latest) {
      const query = latest;
      for (const listener of listeners) listener(query);
    }
  });
  observer.observe({ type: "resource", buffered: true });
}

export function currentQuery(): RoomListQuery | null {
  return latest;
}

export function onQueryChange(listener: (query: RoomListQuery) => void): void {
  listeners.add(listener);
}
