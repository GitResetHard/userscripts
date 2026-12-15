import { config } from "../config";
import { warn } from "../utils/log";
import { recordRooms } from "./room-index";
import { fetchRoomsAt } from "./roomlist-api";

export type FallbackState = "idle" | "loading" | "done" | "error";

interface Entry {
  state: FallbackState;
  at: number;
}

const entries = new Map<string, Entry>();
let inflight: { url: string; controller: AbortController } | null = null;
let onUpdate: () => void = () => {};

/** Called whenever a fallback load finishes, so the page can re-sort. */
export function onPageFollowersUpdate(listener: () => void): void {
  onUpdate = listener;
}

/** Stops a pending fallback load. */
export function cancelPageFollowers(): void {
  if (!inflight) return;
  entries.delete(inflight.url);
  inflight.controller.abort();
  inflight = null;
}

function load(url: string): void {
  cancelPageFollowers();
  const controller = new AbortController();
  inflight = { url, controller };
  entries.set(url, { state: "loading", at: Date.now() });

  fetchRoomsAt(url, controller.signal).then(
    (rooms) => {
      if (controller.signal.aborted) return;
      inflight = null;
      recordRooms(rooms);
      entries.set(url, { state: "done", at: Date.now() });
      onUpdate();
    },
    (err: unknown) => {
      if (controller.signal.aborted) return;
      inflight = null;
      warn("follower fallback failed:", err);
      entries.set(url, { state: "error", at: Date.now() });
      onUpdate();
    },
  );
}

/**
 * Fallback for cards whose follower count was not in any response the script saw
 * (e.g. the script started after the site's first request): re-requests the page's
 * room-list URL once and records the counts. Each URL is tried at most once per cache
 * period, success or failure, so it cannot loop.
 */
export function ensurePageFollowers(url: string): FallbackState {
  const entry = entries.get(url);
  if (
    entry &&
    (entry.state === "loading" || Date.now() - entry.at < config.api.cacheTtlMs)
  ) {
    return entry.state;
  }
  load(url);
  return "loading";
}
