import type { HlsVariant } from '../types';

const STREAM_INF = '#EXT-X-STREAM-INF:';
const IFRAME_INF = '#EXT-X-I-FRAME-STREAM-INF:';

export function isMasterPlaylist(text: string): boolean {
  return text.includes('#EXT-X-STREAM-INF') && !text.includes('#EXT-X-TARGETDURATION');
}

/**
 * Parse HLS attribute lists. Quoted values may contain commas
 * (`CODECS="avc1.42E01E,mp4a.40.2"`), so a naive split is unsafe.
 */
export function parseHlsAttributes(input: string): Record<string, string> {
  const result: Record<string, string> = {};
  const re = /([A-Z0-9-]+)=(?:"([^"]*)"|([^,]*))/gi;
  let match = re.exec(input);
  while (match) {
    const key = match[1];
    if (key) result[key.toUpperCase()] = match[2] ?? match[3] ?? '';
    match = re.exec(input);
  }
  return result;
}

export function parseResolution(value: string | undefined): readonly [number, number] {
  if (!value) return [0, 0];
  const match = /^(\d+)x(\d+)$/i.exec(value);
  if (!match) return [0, 0];
  return [Number(match[1]), Number(match[2])];
}

export function scoreHlsVariant(
  variant: Pick<HlsVariant, 'bandwidth' | 'width' | 'height'>,
): number {
  const pixels = variant.width * variant.height;
  if (pixels > 0) return pixels * 1_000 + Math.min(variant.bandwidth, 999);
  return variant.bandwidth;
}

function isLikelyVideoStream(header: string, width: number, height: number): boolean {
  if (width > 0 && height > 0) return true;
  const codecs = parseHlsAttributes(header.slice(STREAM_INF.length)).CODECS ?? '';
  if (!codecs) return true;
  return /avc|hvc|hev|vp9|vp09|av01/i.test(codecs);
}

function parseStreamVariant(header: string, uri: string): HlsVariant {
  const attrs = parseHlsAttributes(header.slice(STREAM_INF.length));
  const [width, height] = parseResolution(attrs.RESOLUTION);
  return {
    header,
    uri,
    bandwidth: Number(attrs.BANDWIDTH ?? 0) || 0,
    width,
    height,
  };
}

export function pickBestHlsVariant(variants: readonly HlsVariant[]): HlsVariant | null {
  const video = variants.filter((v) => isLikelyVideoStream(v.header, v.width, v.height));
  const pool = video.length > 0 ? video : variants;
  if (pool.length === 0) return null;

  let best = pool[0];
  if (!best) return null;
  let bestScore = scoreHlsVariant(best);
  for (let i = 1; i < pool.length; i += 1) {
    const candidate = pool[i];
    if (!candidate) continue;
    const score = scoreHlsVariant(candidate);
    if (score >= bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

function iframeMatchesVariant(line: string, variant: HlsVariant): boolean {
  const attrs = parseHlsAttributes(line.slice(IFRAME_INF.length));
  const [width, height] = parseResolution(attrs.RESOLUTION);
  if (variant.width > 0 && variant.height > 0 && width > 0 && height > 0) {
    return width === variant.width && height === variant.height;
  }
  return true;
}

/**
 * Keep only the highest-quality `#EXT-X-STREAM-INF` rendition.
 * Header tags and `#EXT-X-MEDIA` (audio groups) are preserved so CMAF
 * playlists with separate audio still play. Matching I-FRAME rows are kept
 * for scrubbing thumbnails.
 */
export function pruneMasterPlaylist(text: string): string {
  if (!isMasterPlaylist(text)) return text;

  const lines = text.split(/\r?\n/);
  const prefix: string[] = [];
  const variants: HlsVariant[] = [];
  const suffix: string[] = [];
  let seenStream = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';

    if (line.startsWith(STREAM_INF)) {
      seenStream = true;
      const uri = lines[i + 1] ?? '';
      variants.push(parseStreamVariant(line, uri));
      i += 1;
      continue;
    }

    if (!seenStream) prefix.push(line);
    else suffix.push(line);
  }

  if (variants.length <= 1) return text;

  const best = pickBestHlsVariant(variants);
  if (!best) return text;

  const keptSuffix = suffix.filter((line) => {
    if (!line.startsWith(IFRAME_INF)) return true;
    return iframeMatchesVariant(line, best);
  });

  return [...prefix, best.header, best.uri, ...keptSuffix].join('\n');
}

/** Resolve relative playlist URIs so a blob: master playlist still works. */
export function absolutizePlaylist(text: string, baseUrl: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed === '' || trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/i, (_full, uri: string) => {
          return `URI="${resolveUri(uri, baseUrl)}"`;
        });
      }
      return resolveUri(trimmed, baseUrl);
    })
    .join('\n');
}

export function resolveUri(uri: string, baseUrl: string): string {
  if (/^https?:\/\//i.test(uri)) return uri;
  try {
    return new URL(uri, baseUrl).href;
  } catch {
    return uri;
  }
}
