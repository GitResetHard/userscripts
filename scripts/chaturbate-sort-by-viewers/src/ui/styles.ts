export const BAR_CLASS = "cbsort-bar";
export const ALL_VIEW_CLASS = "cbsort-all";
export const ALL_GRID_CLASS = "cbsort-all-grid";
/** Set on the room list's container while "All pages" mode replaces the site's grid. */
export const HIDE_SITE_ATTR = "data-cbsort-all";

export function injectStyles(): void {
  GM_addStyle(`
    .${BAR_CLASS} { display:flex; align-items:center; gap:6px; margin:6px 0 8px;
      font:12px/1.2 sans-serif; flex-wrap:wrap; }
    .${BAR_CLASS} .cbsort-label { color:#6b6b6b; font-weight:bold; }
    .${BAR_CLASS} button, .${ALL_VIEW_CLASS} button { cursor:pointer; border:1px solid #c9c9c9;
      background:#fff; color:#222; border-radius:4px; padding:4px 9px; font:12px/1.2 sans-serif; }
    .${BAR_CLASS} button[aria-pressed="true"] { background:#f47321; border-color:#f47321; color:#fff; }
    .${BAR_CLASS} button:disabled, .${ALL_VIEW_CLASS} button:disabled { opacity:.5; cursor:default; }

    .${BAR_CLASS} .cbsort-sep { width:14px; }
    .${BAR_CLASS} .cbsort-note { color:#6b6b6b; font-style:italic; }
    .RoomCardThumbnail { position:relative; }
    .cbsort-followers { position:absolute; left:4px; bottom:4px; z-index:2; pointer-events:none;
      background:rgba(0,0,0,.72); color:#fff; font:bold 11px/1 sans-serif; padding:3px 5px;
      border-radius:3px; }

    [${HIDE_SITE_ATTR}] > ul.RoomCardGrid:not(.${ALL_GRID_CLASS}),
    [${HIDE_SITE_ATTR}] > .Pagination { display:none !important; }

    .${ALL_VIEW_CLASS} .cbsort-status { display:flex; align-items:center; gap:8px; flex-wrap:wrap;
      margin:0 0 8px; font:12px/1.4 sans-serif; color:#6b6b6b; }
    .${ALL_VIEW_CLASS} .cbsort-status progress { width:180px; height:10px; }
    .${ALL_VIEW_CLASS} .cbsort-status .cbsort-error { color:#d33; font-weight:bold; }
    .${ALL_VIEW_CLASS} .cbsort-more { display:block; margin:12px auto 20px; padding:8px 18px; }
  `);
}
