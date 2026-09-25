import type { MediaNode, VideoVariant } from '../types';
import { extractVideoAssetId, isTwimgVideoUrl } from '../utils/url';

const bestVideoByKey = new Map<string, string>();

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

export function isHlsVariant(variant: VideoVariant): boolean {
  const type = variant.content_type ?? '';
  const url = variant.url ?? '';
  return type.includes('mpegURL') || url.includes('.m3u8');
}

export function isVideoVariantArray(value: unknown): value is VideoVariant[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  return value.some((item) => {
    if (!isObject(item) || typeof item.url !== 'string') return false;
    const url = item.url;
    if (!isTwimgVideoUrl(url) && !url.includes('.m3u8') && !url.includes('.mp4')) return false;
    return (
      typeof item.bitrate === 'number' ||
      typeof item.content_type === 'string' ||
      url.includes('.m3u8')
    );
  });
}

function scoreProgressive(variant: VideoVariant): number {
  const bitrate = Number(variant.bitrate) || 0;
  const url = variant.url ?? '';
  const dims = /(\d+)x(\d+)/.exec(url);
  const width = Number(variant.width) || Number(dims?.[1]) || 0;
  const height = Number(variant.height) || Number(dims?.[2]) || 0;
  const pixels = width * height;
  return pixels * 1_000_000 + bitrate;
}

export function pickBestProgressive(variants: readonly VideoVariant[]): VideoVariant | null {
  let best: VideoVariant | null = null;
  let bestScore = -1;
  for (const variant of variants) {
    if (typeof variant.url !== 'string') continue;
    if (isHlsVariant(variant)) continue;
    const score = scoreProgressive(variant);
    if (score >= bestScore) {
      bestScore = score;
      best = variant;
    }
  }
  return best;
}

/**
 * Keep every HLS playlist entry (the player still uses them) plus the
 * single highest-bitrate progressive file so any MP4 picker starts at HQ.
 */
export function rewriteVariants(variants: VideoVariant[]): boolean {
  const hls = variants.filter((v) => isHlsVariant(v) && typeof v.url === 'string');
  const best = pickBestProgressive(variants);
  const next = best ? [...hls, best] : [...hls];
  if (next.length === 0) return false;
  if (next.length === variants.length) {
    const same = next.every((item, index) => item === variants[index]);
    if (same) return false;
  }
  variants.splice(0, variants.length, ...next);
  return true;
}

export function rememberBestVideo(node: MediaNode, url: string): void {
  const keys = [node.id, node.id_str, node.media_id, node.media_key, extractVideoAssetId(url)]
    .filter((key): key is string | number => key != null && key !== '')
    .map(String);
  for (const key of keys) bestVideoByKey.set(key, url);
}

export function findUpgradeVideoUrl(currentSrc: string): string | null {
  if (!isTwimgVideoUrl(currentSrc)) return null;
  const assetId = extractVideoAssetId(currentSrc);
  if (assetId) {
    const known = bestVideoByKey.get(assetId);
    if (known && known !== currentSrc) return known;
  }

  const isLow = /\/(?:vid|pu\/vid)\/(?:240|270|320|360|480|540)x\d+\//.test(currentSrc);
  if (!isLow) return null;

  for (const url of bestVideoByKey.values()) {
    if (url && url !== currentSrc && isTwimgVideoUrl(url)) return url;
  }
  return null;
}
