/**
 * Page-world window. Userscript managers with `@grant` run in a sandbox;
 * fetch / XHR / navigator.connection must be patched on the real page.
 */
export interface PageWindow extends Window {
  fetch: typeof fetch;
  XMLHttpRequest: typeof XMLHttpRequest;
}

function isPageWindow(value: object): value is PageWindow {
  return 'fetch' in value && 'XMLHttpRequest' in value;
}

export function getPageWindow(): PageWindow {
  try {
    if (typeof unsafeWindow !== 'undefined' && isPageWindow(unsafeWindow)) {
      return unsafeWindow;
    }
  } catch {
    // Some managers throw if unsafeWindow is touched too early.
  }
  return window;
}
