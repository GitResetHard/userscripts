import type { SortMode } from "./types";

export const config = Object.freeze({
  logPrefix: "[cb-sort]",
  storageKey: "mode",
  defaultMode: "desc" satisfies SortMode,
  selectors: Object.freeze({
    grid: "ul.RoomCardGrid",
    card: "li.RoomCard",
    viewers: ".viewers",
  }),
} as const);
