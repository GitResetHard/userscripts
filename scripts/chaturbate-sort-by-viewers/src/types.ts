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

export interface Room {
  username: string;
  numUsers: number;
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
