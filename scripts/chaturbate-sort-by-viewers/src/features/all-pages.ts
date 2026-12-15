import { config } from "../config";
import { fetchAllRooms } from "../services/roomlist-api";
import type { RoomListQuery } from "../services/roomlist-source";
import type { AllRoomsResult, LoadProgress, Room, SortKey } from "../types";
import { createAllView, type AllView } from "../ui/all-view";
import { HIDE_SITE_ATTR } from "../ui/styles";
import { log, warn } from "../utils/log";

interface CacheEntry {
  result: AllRoomsResult;
  loadedAt: number;
  /** The rooms sorted by each key, computed on first use. */
  sorted: Partial<Record<SortKey, AllRoomsResult>>;
}

interface Loading {
  key: string;
  controller: AbortController;
  progress: LoadProgress;
}

const cache = new Map<string, CacheEntry>();
let view: AllView | null = null;
/** What the current view displays, e.g. "loading:<key>", "shown:<key>", "error:<key>". */
let viewState: string | null = null;
let loading: Loading | null = null;
/** Last failure; not retried automatically — only Retry/Refresh or another list does. */
let failure: { key: string; message: string } | null = null;
/** The list behind the site's grid; set on every sync. */
let activeQuery: RoomListQuery | null = null;
/** The key the user ranks by; set on every sync. */
let sortKey: SortKey = "viewers";

const VALUE_OF: Readonly<Record<SortKey, (room: Room) => number>> =
  Object.freeze({
    viewers: (room: Room) => room.numUsers,
    followers: (room: Room) => room.numFollowers,
  });

function sortedResult(entry: CacheEntry, key: SortKey): AllRoomsResult {
  const existing = entry.sorted[key];
  if (existing) return existing;
  const valueOf = VALUE_OF[key];
  const rooms = [...entry.result.rooms].sort(
    (a, b) => valueOf(b) - valueOf(a) || a.username.localeCompare(b.username),
  );
  const result = { ...entry.result, rooms };
  entry.sorted[key] = result;
  return result;
}

function showEntry(entry: CacheEntry, query: RoomListQuery): void {
  if (!view) return;
  view.show(sortedResult(entry, sortKey), entry.loadedAt, sortKey);
  viewState = `shown:${sortKey}:${query.key}`;
}

function cancelLoad(): void {
  loading?.controller.abort();
  loading = null;
}

function destroyView(): void {
  view?.destroy();
  view = null;
  viewState = null;
}

/** Leaves "All pages" mode: stop loading, remove the view, show the site's grid again. */
function teardown(): void {
  cancelLoad();
  destroyView();
  failure = null;
  for (const node of document.querySelectorAll(`[${HIDE_SITE_ATTR}]`)) {
    node.removeAttribute(HIDE_SITE_ATTR);
  }
}

function startLoad(query: RoomListQuery): void {
  cancelLoad();
  failure = null;
  const controller = new AbortController();
  const current: Loading = {
    key: query.key,
    controller,
    progress: { pagesDone: 0, pagesTotal: 1, rooms: 0 },
  };
  loading = current;
  view?.setProgress(current.progress);
  viewState = `loading:${query.key}`;

  const startedAt = performance.now();
  const onProgress = (progress: LoadProgress): void => {
    current.progress = progress;
    if (loading === current) view?.setProgress(progress);
  };

  fetchAllRooms(query.params, controller.signal, onProgress).then(
    (result) => {
      if (controller.signal.aborted) return;
      loading = null;
      const entry: CacheEntry = { result, loadedAt: Date.now(), sorted: {} };
      cache.set(query.key, entry);
      log(
        `all pages: ${result.rooms.length} rooms (total_count ${result.total}) in ${Math.round(performance.now() - startedAt)} ms`,
      );
      showEntry(entry, query);
    },
    (err: unknown) => {
      if (controller.signal.aborted) return;
      loading = null;
      const message = err instanceof Error ? err.message : String(err);
      failure = { key: query.key, message };
      warn("all pages failed:", err);
      if (view) {
        view.setError(message);
        viewState = `error:${query.key}`;
      }
    },
  );
}

/** Brings the view in line with `query`, starting a load only when nothing usable exists. */
function sync(query: RoomListQuery, force: boolean): void {
  if (force) {
    startLoad(query);
    return;
  }
  if (!view) return;
  if (
    viewState === `shown:${sortKey}:${query.key}` ||
    viewState === `error:${query.key}`
  )
    return;

  if (loading?.key === query.key) {
    if (viewState !== `loading:${query.key}`) {
      view.setProgress(loading.progress);
      viewState = `loading:${query.key}`;
    }
    return;
  }
  if (failure?.key === query.key) {
    view.setError(failure.message);
    viewState = `error:${query.key}`;
    return;
  }
  const cached = cache.get(query.key);
  // Same list, only the sort key changed: re-sort what is loaded, whatever its age.
  const sameList =
    viewState?.startsWith("shown:") && viewState.endsWith(`:${query.key}`);
  if (
    cached &&
    (sameList || Date.now() - cached.loadedAt < config.api.cacheTtlMs)
  ) {
    cancelLoad();
    showEntry(cached, query);
    return;
  }
  startLoad(query);
}

function refreshNow(): void {
  if (activeQuery) sync(activeQuery, true);
}

/**
 * Shows (or removes) the "All pages" view for the site's room grid. Cheap when nothing
 * changed, so it can run on every DOM mutation. A load in flight survives the grid
 * briefly disappearing or React remounting its container; it is cancelled only when the
 * mode is turned off or the list's filters change.
 */
export function syncAllPages(
  siteGrid: Element | null,
  enabled: boolean,
  key: SortKey,
  query: RoomListQuery | null,
): void {
  sortKey = key;
  activeQuery = query;
  if (!enabled) {
    if (view || loading || failure) teardown();
    return;
  }

  const parent = siteGrid?.parentElement;
  if (!siteGrid || !parent) {
    destroyView();
    return;
  }

  if (!parent.hasAttribute(HIDE_SITE_ATTR))
    parent.setAttribute(HIDE_SITE_ATTR, "");

  if (!view || view.root.parentElement !== parent) {
    destroyView();
    view = createAllView(refreshNow);
    parent.insertBefore(view.root, siteGrid);
  }

  if (!query) {
    if (viewState !== "waiting") {
      view.setWaiting();
      viewState = "waiting";
    }
    return;
  }
  sync(query, false);
}
