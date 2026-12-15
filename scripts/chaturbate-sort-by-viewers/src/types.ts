export const SORT_MODES = ["default", "desc", "asc", "all"] as const;

export type SortMode = (typeof SORT_MODES)[number];

/** Modes that reorder the site's own (current-page) grid. */
export type PageSortMode = Exclude<SortMode, "all">;

export function isSortMode(value: unknown): value is SortMode {
  return (
    typeof value === "string" &&
    (SORT_MODES as readonly string[]).includes(value)
  );
}

export const SORT_KEYS = ["viewers", "followers"] as const;

/** What the cards are ranked by. */
export type SortKey = (typeof SORT_KEYS)[number];

export function isSortKey(value: unknown): value is SortKey {
  return (
    typeof value === "string" &&
    (SORT_KEYS as readonly string[]).includes(value)
  );
}

export interface Room {
  username: string;
  numUsers: number;
  /** -1 when the API did not report it. */
  numFollowers: number;
  img: string;
  age: number | null;
  location: string;
  subject: string;
  startTimestamp: number | null;
  isNew: boolean;
}

export interface AllRoomsResult {
  rooms: Room[];
  /** total_count reported by the API for the current filters. */
  total: number;
  failedPages: number;
}

export interface LoadProgress {
  pagesDone: number;
  pagesTotal: number;
  rooms: number;
}
