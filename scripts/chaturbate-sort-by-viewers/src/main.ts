import { config } from "./config";
import { interceptFetch } from "./dom/fetch-intercept";
import { observePage } from "./dom/observer";
import { syncAllPages } from "./features/all-pages";
import {
  cancelPageFollowers,
  ensurePageFollowers,
  onPageFollowersUpdate,
} from "./services/page-followers";
import {
  followerCount,
  pageForCards,
  recordSitePage,
} from "./services/room-index";
import { parseRoomList } from "./services/roomlist-api";
import {
  currentPageUrl,
  currentQuery,
  isOwnRequest,
  onQueryChange,
  toQuery,
  watchRoomListRequests,
} from "./services/roomlist-source";
import { applySort, cardsOf, usernameOf, viewersOf } from "./sort";
import { getMode, getSortKey, setMode, setSortKey } from "./state";
import type { SortKey, SortMode } from "./types";
import { syncFollowerBadge } from "./ui/follower-badge";
import { renderSortBar, type SortBarHandlers } from "./ui/sort-bar";
import { injectStyles } from "./ui/styles";
import { log } from "./utils/log";

let started = false;
let frame = 0;

/** Coalesces refresh requests from network callbacks into one per animation frame. */
function schedule(): void {
  if (!started || frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    refresh();
  });
}

const handlers: SortBarHandlers = {
  onMode(mode: SortMode) {
    setMode(mode);
    refresh();
  },
  onSortKey(key: SortKey) {
    setSortKey(key);
    refresh();
  },
};

function followersOf(card: HTMLElement): number | undefined {
  const name = usernameOf(card);
  return name === null ? undefined : followerCount(name);
}

function refresh(): void {
  const mode = getMode();
  const sortKey = getSortKey();
  const pageMode = mode === "all" ? "default" : mode;

  const grids = Array.from(document.querySelectorAll(config.selectors.grid));
  const siteGrid = grids[0] ?? null;
  const names = siteGrid
    ? cardsOf(siteGrid)
        .map(usernameOf)
        .filter((name): name is string => name !== null)
    : [];
  // Identify the list on screen by its cards, not by the latest request.
  const page = pageForCards(names);
  const query = page?.query ?? currentQuery();

  const showFollowers = sortKey === "followers" && mode !== "all";
  let note = "";
  if (showFollowers) {
    const missing = names.filter(
      (name) => followerCount(name) === undefined,
    ).length;
    const pageUrl = page?.url ?? currentPageUrl();
    if (missing > 0 && pageUrl) {
      const state = ensurePageFollowers(pageUrl);
      note =
        state === "loading"
          ? "Loading followers…"
          : `${missing} card${missing === 1 ? "" : "s"} without follower data`;
    } else if (missing > 0) {
      note = "Waiting for the room list…";
    }
  } else {
    cancelPageFollowers();
  }

  for (const grid of grids) {
    renderSortBar(grid, { mode, sortKey, note }, handlers);
    applySort(
      grid,
      pageMode,
      sortKey === "viewers" ? viewersOf : (card) => followersOf(card) ?? -1,
    );
    for (const card of cardsOf(grid)) {
      syncFollowerBadge(
        card,
        showFollowers ? (followersOf(card) ?? null) : null,
      );
    }
  }
  syncAllPages(siteGrid, mode === "all", sortKey, query);
}

// Runs at document-start, before the site's own scripts make their first request.
interceptFetch(
  (url) => toQuery(url) !== null,
  (url, data) => {
    if (isOwnRequest(url)) return;
    recordSitePage(url, parseRoomList(data));
    schedule();
  },
);

async function start(): Promise<void> {
  if (typeof CAT_scriptLoaded === "function") await CAT_scriptLoaded();
  if (document.readyState === "loading") {
    await new Promise((resolve) =>
      document.addEventListener("DOMContentLoaded", resolve, { once: true }),
    );
  }
  injectStyles();
  watchRoomListRequests();
  onQueryChange(schedule);
  onPageFollowersUpdate(schedule);
  started = true;
  refresh();
  observePage(refresh);
  log("loaded, mode =", getMode(), "key =", getSortKey());
}

void start();
