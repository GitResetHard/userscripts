export const BAR_CLASS = "cbsort-bar";

export function injectStyles(): void {
  GM_addStyle(`
    .${BAR_CLASS} { display:flex; align-items:center; gap:6px; margin:6px 0 8px;
      font:12px/1.2 sans-serif; flex-wrap:wrap; }
    .${BAR_CLASS} .cbsort-label { color:#6b6b6b; font-weight:bold; }
    .${BAR_CLASS} button { cursor:pointer; border:1px solid #c9c9c9; background:#fff; color:#222;
      border-radius:4px; padding:4px 9px; font:inherit; }
    .${BAR_CLASS} button[aria-pressed="true"] { background:#f47321; border-color:#f47321; color:#fff; }
  `);
}
