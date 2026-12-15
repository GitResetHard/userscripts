import { config } from "../config";
import { fetchAllRooms } from "../services/roomlist-api";
import { currentQuery, type RoomListQuery } from "../services/roomlist-source";
import type { AllRoomsResult, LoadProgress } from "../types";
import { createAllView, type AllView } from "../ui/all-view";
import { HIDE_SITE_ATTR } from "../ui/styles";
import { log, warn } from "../utils/log";

interface CacheEntry {
  result: AllRoomsResult;
  loadedAt: number;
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
      const entry: CacheEntry = { result, loadedAt: Date.now() };
      cache.set(query.key, entry);
      log(
        `all pages: ${result.rooms.length} rooms (total_count ${result.total}) in ${Math.round(performance.now() - startedAt)} ms`,
      );
      if (view) {
        view.show(entry.result, entry.loadedAt);
        viewState = `shown:${query.key}`;
      }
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
  if (viewState === `shown:${query.key}` || viewState === `error:${query.key}`)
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
  if (cached && Date.now() - cached.loadedAt < config.api.cacheTtlMs) {
    cancelLoad();
    view.show(cached.result, cached.loadedAt);
    viewState = `shown:${query.key}`;
    return;
  }
  startLoad(query);
}

function refreshNow(): void {
  const query = currentQuery();
  if (query) sync(query, true);
}

/**
 * Shows (or removes) the "All pages" view for the site's room grid. Cheap when nothing
 * changed, so it can run on every DOM mutation. A load in flight survives the grid
 * briefly disappearing or React remounting its container; it is cancelled only when the
 * mode is turned off or the list's filters change.
 */
export function syncAllPages(siteGrid: Element | null, enabled: boolean): void {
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

  const query = currentQuery();
  if (!query) {
    if (viewState !== "waiting") {
      view.setWaiting();
      viewState = "waiting";
    }
    return;
  }
  sync(query, false);
}
