import { config } from '../config';
import { isMasterPlaylist, pruneMasterPlaylist } from '../media/hls';
import { rewriteJsonText } from '../media/rewriter';
import { log } from '../utils/log';
import { getPageWindow } from '../utils/page';
import { isHlsUrl, shouldTouchApiUrl } from '../utils/url';

const requestUrls = new WeakMap<XMLHttpRequest, string>();

function replaceXhrBody(xhr: XMLHttpRequest, body: string): void {
  const asJson = xhr.responseType === 'json';
  Object.defineProperty(xhr, 'responseText', {
    configurable: true,
    get: () => body,
  });
  Object.defineProperty(xhr, 'response', {
    configurable: true,
    get: () => {
      if (!asJson) return body;
      try {
        return JSON.parse(body);
      } catch {
        return body;
      }
    },
  });
}

export function hookXHR(): void {
  const xhrCtor = getPageWindow().XMLHttpRequest;
  if (typeof xhrCtor !== 'function') return;

  const originalOpen = xhrCtor.prototype.open;
  const originalSend = xhrCtor.prototype.send;

  // Accept both open() overloads and pass every argument through unchanged.
  (xhrCtor.prototype as { open: unknown }).open = function (
    this: XMLHttpRequest,
    method: string,
    url: string | URL,
    asyncFlag = true,
    username?: string | null,
    password?: string | null,
  ): void {
    requestUrls.set(this, String(url));
    originalOpen.call(this, method, url, asyncFlag, username, password);
  };

  xhrCtor.prototype.send = function (
    this: XMLHttpRequest,
    body?: Document | XMLHttpRequestBodyInit | null,
  ): void {
    const url = requestUrls.get(this);
    const watchHls = config.forceVideoHq && isHlsUrl(url);
    const watchApi = shouldTouchApiUrl(url);

    if (watchHls || watchApi) {
      this.addEventListener(
        'readystatechange',
        function onDone(this: XMLHttpRequest) {
          if (this.readyState !== XMLHttpRequest.DONE) return;
          if (typeof this.responseText !== 'string') return;

          try {
            if (watchHls && isMasterPlaylist(this.responseText)) {
              const pruned = pruneMasterPlaylist(this.responseText);
              if (pruned !== this.responseText) {
                replaceXhrBody(this, pruned);
                log('pruned HLS master playlist via XHR', url);
              }
              return;
            }

            if (watchApi) {
              const rewritten = rewriteJsonText(this.responseText);
              if (rewritten != null) replaceXhrBody(this, rewritten);
            }
          } catch (err) {
            log('xhr rewrite failed', err);
          }
        },
        { once: true },
      );
    }

    originalSend.call(this, body);
  };
}
