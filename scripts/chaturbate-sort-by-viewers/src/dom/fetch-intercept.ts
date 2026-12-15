/**
 * Reads the site's own room-list responses as they arrive. The page's `fetch` is
 * wrapped once, at document-start, before the site's scripts run; the wrapper only
 * reads a *clone* of matching responses and otherwise passes everything through, so
 * the site's behaviour is unchanged. Errors in our handler can never reach the site.
 */
export function interceptFetch(
  matches: (url: string) => boolean,
  onResponse: (url: string, data: unknown) => void,
): void {
  const win: Window =
    typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
  const original = win.fetch;
  if (typeof original !== "function") return;

  const wrapped = function (
    this: unknown,
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    let url: string | null = null;
    let request: RequestInfo | URL = input;
    try {
      if (typeof input === "string" || input instanceof URL) {
        url = new URL(String(input), win.location.href).href;
        // Pass an absolute URL: the captured fetch may resolve relative URLs against
        // a different base than the page's.
        request = url;
      } else {
        url = input.url;
      }
    } catch {
      url = null;
      request = input;
    }

    const promise = original.call(win, request, init);
    if (url !== null && matches(url)) {
      const matched = url;
      promise.then(
        (res) => {
          if (!res.ok) return;
          res
            .clone()
            .json()
            .then(
              (data: unknown) => {
                try {
                  onResponse(matched, data);
                } catch (err) {
                  console.warn("[cb-sort] response handler failed:", err);
                }
              },
              () => {},
            );
        },
        () => {},
      );
    }
    return promise;
  };
  win.fetch = wrapped;
}
