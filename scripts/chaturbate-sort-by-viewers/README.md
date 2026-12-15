# Chaturbate - Sort Cams by Viewers

A userscript that adds a sort control to Chaturbate's room lists so you can order cams by viewer count.

## Features

- **Sort bar above the cam grid** — `Default order`, `Viewers ↓` (most viewers first), `Viewers ↑` and `All pages ↓`
- **All pages mode** — loads every page of the list you are viewing (e.g. all ~5,600 female rooms) and shows them in one grid, most viewers first, so the busiest rooms are at the top no matter which page the site put them on
- **Remembers your choice** — the selected mode is stored and applied on every visit
- **Follows the single-page app** — re-sorts automatically after changing page, applying filters, switching category (Women / Men / Couples / Trans) and when live viewer counts refresh
- **Non-destructive** — cards are ordered with the CSS `order` property and never moved in the DOM, so the site's own list keeps working; `Default order` restores the site's ranking exactly
- Works on any page that shows the room grid: `/female-cams/`, `/trans-cams/`, `/male-cams/`, `/couple-cams/`, the home page, tag pages, …

## Requirements

- [ScriptCat](https://scriptcat.org/) or [Tampermonkey](https://www.tampermonkey.net/)

## Installation

1. Install ScriptCat or Tampermonkey.
2. Build the script (see [Development](#development)) or install the pre-built `chaturbate-sort-by-viewers.js` from the `dist` branch.
3. Open the `.js` file — your userscript manager will prompt to install it.

## Usage

Open a room list such as <https://chaturbate.com/female-cams/>. A **Sort:** bar appears above the grid; click a mode to apply it.

### Current page vs. all pages

`Viewers ↓` / `Viewers ↑` sort the cards on the **current page** (about 90–130 rooms): instant, no extra requests.

`All pages ↓` fetches the whole list instead:

- It reuses the exact filters of the list you are on (category, tag, price range, country, room size, …) by reading the site's own `/api/ts/roomlist/room-list/` request, then pages through it with `limit=100`, 4 requests at a time (about 57 requests / 10 s for the female list, 7 for trans). A progress bar shows while it loads.
- Rooms are de-duplicated (promoted rooms repeat on every page) and sorted by viewers. Cards render 90 at a time and more appear as you scroll, or with **Show more**.
- The site's own grid and pagination are hidden while the mode is on; pick another mode to bring them back.
- Results are cached for 2 minutes per list; **Refresh** reloads them. Switching category re-fetches automatically.
- Failed requests are retried (429/5xx, up to 3 times with back-off); pages that still fail are skipped and counted in the status line.
- The chosen mode is remembered, so with `All pages ↓` selected every room-list page you open loads the full list.

## Configuration

| Setting   | Default     | Where                                           |
| --------- | ----------- | ----------------------------------------------- |
| Sort mode | `Viewers ↓` | The sort bar; stored with `GM_setValue("mode")` |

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
├── main.ts                     # startup: styles, request watcher, first sync, observer
├── config.ts                   # selectors, storage key, API and paging settings
├── types.ts                    # SortMode, Room, results
├── state.ts                    # persisted sort mode
├── sort.ts                     # current page: viewer parsing + CSS-order sorting
├── dom/observer.ts             # MutationObserver (rAF-debounced)
├── features/all-pages.ts       # All pages controller: cache, loading, view lifecycle
├── services/
│   ├── roomlist-source.ts      # learns the list's filters from the site's API requests
│   └── roomlist-api.ts         # fetches, retries, de-duplicates and sorts every page
├── ui/
│   ├── sort-bar.ts             # the Sort: toolbar
│   ├── all-view.ts             # status line, grid, Show more
│   ├── room-card.ts            # native-looking room card (text only, no HTML)
│   └── styles.ts               # CSS
└── utils/log.ts                # prefixed console logging
```

## Changelog

### 0.2.0

- New `All pages ↓` mode: fetches every page of the current list and shows all rooms sorted by viewers.

### 0.1.1

- Initial release: sort by viewers (descending / ascending) or keep the default order.
