# Chaturbate - Sort Cams by Viewers

A userscript that adds a sort control to Chaturbate's room lists so you can order cams by viewer count.

## Features

- **Sort bar above the cam grid** with two choices:
  - **Sort by** — `Viewers` or `Followers`
  - **Order** — `Default` (the site's order), `This page ↓`, `This page ↑` or `All pages ↓`
- **Follower counts** — Chaturbate's cards do not show followers; while sorting by followers each card gets a `♥ 1.4M` badge (hover it for the exact number)
- **All pages mode** — loads every page of the list you are viewing (e.g. all ~5,600 female rooms) and shows them in one grid, ranked by viewers or followers, so the top rooms are first no matter which page the site put them on
- **Remembers your choice** — both settings are stored and applied on every visit
- **Follows the single-page app** — re-sorts after changing page, applying filters, switching category (Women / Men / Couples / Trans), browser Back/Forward and live viewer-count updates
- **Non-destructive** — the site's cards are ordered with the CSS `order` property and never moved in the DOM, so the site's own list keeps working; `Default` restores the site's ranking exactly
- Works on any page that shows the room grid: `/female-cams/`, `/trans-cams/`, `/male-cams/`, `/couple-cams/`, the home page, tag pages, price filters, …

## Requirements

- [ScriptCat](https://scriptcat.org/) or [Tampermonkey](https://www.tampermonkey.net/)

## Installation

1. Install ScriptCat or Tampermonkey.
2. Build the script (see [Development](#development)) or install the pre-built `chaturbate-sort-by-viewers.js` from the `dist` branch.
3. Open the `.js` file — your userscript manager will prompt to install it.

## Usage

Open a room list such as <https://chaturbate.com/female-cams/>. A **Sort:** bar appears above the grid; click a mode to apply it.

### Where the follower counts come from

The site's own room-list API responses already contain each room's follower count. The script runs at `document-start` and wraps the page's `fetch` so it can read a **copy** of those responses (requests and responses are passed through untouched). Sorting the current page by followers therefore needs **no extra request**. If a card's count is missing anyway (for example the script started late), it re-requests that page once.

The same responses tell the script which list is on screen: the site re-shows cached pages without a new request (e.g. on Back), so the list is identified by the usernames of the visible cards rather than by the latest request.

### Current page vs. all pages

`This page ↓` / `This page ↑` sort the cards on the **current page** (about 90–130 rooms): instant, no extra requests.

`All pages ↓` fetches the whole list instead (ranked by the chosen key):

- It reuses the exact filters of the list you are on (category, tag, price range, country, room size, …) by reading the site's own `/api/ts/roomlist/room-list/` request, then pages through it with `limit=100`, 4 requests at a time (about 57 requests / 10 s for the female list, 7 for trans). A progress bar shows while it loads.
- Rooms are de-duplicated (promoted rooms repeat on every page) and sorted by viewers or followers; switching between them re-sorts instantly without fetching again. Cards render 90 at a time and more appear as you scroll, or with **Show more**.
- The site's own grid and pagination are hidden while the mode is on; pick another mode to bring them back.
- Results are cached for 2 minutes per list; **Refresh** reloads them. Switching category re-fetches automatically.
- Failed requests are retried (429/5xx, up to 3 times with back-off); pages that still fail are skipped and counted in the status line.
- The chosen order is remembered, so with `All pages ↓` selected every room-list page you open loads the full list.

## Configuration

| Setting | Default       | Where                                           |
| ------- | ------------- | ----------------------------------------------- |
| Sort by | `Viewers`     | The sort bar; stored with `GM_setValue("key")`  |
| Order   | `This page ↓` | The sort bar; stored with `GM_setValue("mode")` |

## Permissions

| Grant                         | Why                                          |
| ----------------------------- | -------------------------------------------- |
| `GM_getValue` / `GM_setValue` | Remember the selected sort mode              |
| `GM_addStyle`                 | Style the sort bar (bypasses the page's CSP) |

No network requests are made.

## Development

```sh
cd scripts/chaturbate-sort-by-viewers
npm install
npm run dev          # vite-plugin-monkey dev server
npm run typecheck
npm run format       # prettier
npm run build        # → dist/chaturbate-sort-by-viewers.js
```

### Source layout

```
src/
├── main.ts                     # fetch wrap at document-start, then startup and refresh
├── env.d.ts                    # CAT_scriptLoaded typing
├── config.ts                   # selectors, storage key, API and paging settings
├── types.ts                    # SortMode, Room, results
├── state.ts                    # persisted sort key and order
├── sort.ts                     # current page: viewer parsing + CSS-order sorting
├── dom/observer.ts             # MutationObserver (rAF-debounced)
├── dom/fetch-intercept.ts      # reads copies of the site's room-list responses
├── features/all-pages.ts       # All pages controller: cache, loading, view lifecycle
├── services/
│   ├── room-index.ts           # follower counts + which response is on screen
│   ├── page-followers.ts       # one-shot fallback request for missing counts
│   ├── roomlist-source.ts      # query keys, own-request registry, latest-request fallback
│   └── roomlist-api.ts         # fetches, retries, de-duplicates and sorts every page
├── ui/
│   ├── sort-bar.ts             # the Sort: toolbar
│   ├── all-view.ts             # status line, grid, Show more
│   ├── room-card.ts            # native-looking room card (text only, no HTML)
│   ├── follower-badge.ts       # ♥ follower badge
│   └── styles.ts               # CSS
└── utils/log.ts                # prefixed console logging
```

## Changelog

### 0.3.0

- Sort by **Followers** as well as viewers, on the current page and across all pages, with `♥` follower badges on the cards.
- Sort bar split into **Sort by** and **Order**.
- Reads the site's own room-list responses (runs at `document-start`), so the current list is identified correctly after Back/Forward and follower counts need no extra requests.

### 0.2.0

- New `All pages ↓` mode: fetches every page of the current list and shows all rooms sorted by viewers.

### 0.1.1

- Initial release: sort by viewers (descending / ascending) or keep the default order.
