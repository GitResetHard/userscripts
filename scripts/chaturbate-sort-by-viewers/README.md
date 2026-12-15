# Chaturbate - Sort Cams by Viewers

A userscript that adds a sort control to Chaturbate's room lists so you can order cams by viewer count.

## Features

- **Sort bar above the cam grid** — `Default order`, `Viewers ↓` (most viewers first) and `Viewers ↑`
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

### Limitation

Sorting applies to the cards on the **current page** (about 90–130 rooms). Chaturbate paginates the list on the server, so a busy room on page 2 is not moved to page 1.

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
├── main.ts          # startup: styles, first sort, observer
├── config.ts        # selectors, storage key, defaults
├── types.ts         # SortMode
├── state.ts         # persisted sort mode
├── sort.ts          # viewer parsing + CSS-order sorting
├── dom/observer.ts  # MutationObserver (rAF-debounced)
└── ui/
    ├── sort-bar.ts  # the Sort: toolbar
    └── styles.ts    # toolbar CSS
```

## Changelog

### 0.1.1

- Initial release: sort by viewers (descending / ascending) or keep the default order.
