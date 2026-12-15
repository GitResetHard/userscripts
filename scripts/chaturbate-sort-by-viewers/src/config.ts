import type { SortKey, SortMode } from "./types";

export const config = Object.freeze({
  logPrefix: "[cb-sort]",
  storageKey: "mode",
  defaultMode: "desc" satisfies SortMode,
  sortKeyStorageKey: "key",
  defaultSortKey: "viewers" satisfies SortKey,
  selectors: Object.freeze({
    /** The site's room grid — never the one this script draws. */
    grid: "ul.RoomCardGrid:not(.cbsort-all-grid)",
    card: "li.RoomCard",
    /** Carries the room's username on the site's cards. */
    room: "[data-room]",
    viewers: ".viewers",
  }),
  api: Object.freeze({
    roomListPath: "/api/ts/roomlist/room-list/",
    /** Largest `limit` the API accepts. */
    pageSize: 100,
    concurrency: 4,
    maxRetries: 3,
    retryBaseMs: 1000,
    cacheTtlMs: 2 * 60_000,
  }),
  allView: Object.freeze({
    /** Cards rendered per "Show more" step. */
    chunkSize: 90,
  }),
} as const);
