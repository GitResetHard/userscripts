export const SORT_MODES = ["default", "desc", "asc"] as const;

export type SortMode = (typeof SORT_MODES)[number];

export function isSortMode(value: unknown): value is SortMode {
  return (
    typeof value === "string" &&
    (SORT_MODES as readonly string[]).includes(value)
  );
}
