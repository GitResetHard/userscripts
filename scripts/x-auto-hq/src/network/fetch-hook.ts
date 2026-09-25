import { config } from '../config';
import { pruneMasterPlaylist, isMasterPlaylist } from '../media/hls';
import { rewriteJsonText } from '../media/rewriter';
import { log } from '../utils/log';
import { getPageWindow } from '../utils/page';
import { isHlsUrl, shouldTouchApiUrl } from '../utils/url';

function requestUrl(input: RequestInfo | URL): string {
  if (input instanceof URL) return input.href;
  if (typeof input === 'string') return input;
  return input.url;
}

export function hookFetch(): void {
  const page = getPageWindow();
  const originalFetch = page.fetch;
  if (typeof originalFetch !== 'function') return;

  page.fetch = async function patchedFetch(
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    const url = requestUrl(input);
    const response = await originalFetch.call(this, input, init);

    try {
      if (config.forceVideoHq && isHlsUrl(url)) {
        const text = await response.clone().text();
        if (isMasterPlaylist(text)) {
          const pruned = pruneMasterPlaylist(text);
          if (pruned !== text) {
            log('pruned HLS master playlist', url);
            return new Response(pruned, {
              status: response.status,
              statusText: response.statusText,
              headers: response.headers,
            });
          }
        }
        return response;
      }

      if (shouldTouchApiUrl(url)) {
        const contentType = response.headers.get('content-type') ?? '';
        if (
          contentType.includes('application/json') ||
          url.includes('graphql') ||
          url.includes('/i/api/')
        ) {
          const text = await response.clone().text();
          const rewritten = rewriteJsonText(text);
          if (rewritten != null) {
            return new Response(rewritten, {
              status: response.status,
              statusText: response.statusText,
              headers: response.headers,
            });
          }
        }
      }
    } catch (err) {
      log('fetch rewrite failed', err);
    }

    return response;
  };
}
