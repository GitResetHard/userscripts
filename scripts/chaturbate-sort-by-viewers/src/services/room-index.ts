import type { Room } from "../types";
import { toQuery, type RoomListQuery } from "./roomlist-source";

/** One room-list response the site rendered: which rooms were on that page. */
export interface PageRecord {
  url: string;
  query: RoomListQuery;
  names: ReadonlySet<string>;
  seq: number;
}

const MAX_PAGES = 200;
const pages = new Map<string, PageRecord>();
const followers = new Map<string, number>();
let seq = 0;

/**
 * Remembers follower counts from any room-list data (site responses or our own). A room
 * seen without a count is stored as -1, so it is "known" and never re-requested.
 */
export function recordRooms(rooms: readonly Room[]): void {
  for (const room of rooms) {
    const known = followers.get(room.username);
    if (room.numFollowers >= 0 || known === undefined) {
      followers.set(room.username, room.numFollowers);
    }
  }
}

/** Records a response the site itself requested, i.e. a page it may be showing. */
export function recordSitePage(url: string, rooms: readonly Room[]): void {
  const query = toQuery(url);
  if (!query) return;
  recordRooms(rooms);
  pages.delete(url);
  pages.set(url, {
    url,
    query,
    names: new Set(rooms.map((r) => r.username)),
    seq: ++seq,
  });
  if (pages.size > MAX_PAGES) {
    const oldest = pages.keys().next().value;
    if (oldest !== undefined) pages.delete(oldest);
  }
}

/** The room's follower count, -1 if seen without one, undefined if never seen. */
export function followerCount(username: string): number | undefined {
  return followers.get(username);
}

/**
 * Finds the response that produced the cards on screen. The SPA can re-show an earlier
 * page from memory without a new request (e.g. browser Back), so "the latest request"
 * is not reliable; the usernames on screen are. Ranks by how many visible cards a
 * response contains, then by how close its size is to the number of cards, then by
 * recency.
 */
export function pageForCards(names: readonly string[]): PageRecord | null {
  if (names.length === 0) return null;
  let best: PageRecord | null = null;
  let bestScore: [number, number, number] = [0, 0, 0];
  for (const page of pages.values()) {
    let contained = 0;
    for (const name of names) if (page.names.has(name)) contained++;
    if (contained === 0) continue;
    const score: [number, number, number] = [
      contained,
      -Math.abs(page.names.size - names.length),
      page.seq,
    ];
    if (
      !best ||
      score[0] > bestScore[0] ||
      (score[0] === bestScore[0] &&
        (score[1] > bestScore[1] ||
          (score[1] === bestScore[1] && score[2] > bestScore[2])))
    ) {
      best = page;
      bestScore = score;
    }
  }
  // Require a majority, so a few rooms shared with another list cannot win.
  return best && bestScore[0] * 2 > names.length ? best : null;
}
