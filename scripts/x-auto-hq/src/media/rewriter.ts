import type { MediaNode, VideoVariant } from '../types';
import { config } from '../config';
import { log } from '../utils/log';
import { isPbsImageUrl } from '../utils/url';
import { upgradeImageUrl } from './images';
import {
  isVideoVariantArray,
  rememberBestVideo,
  rewriteVariants,
  pickBestProgressive,
} from './quality';

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

function rewriteNode(node: MediaNode): boolean {
  let changed = false;

  if (config.forceVideoHq) {
    const nested = node.video_info?.variants;
    if (isVideoVariantArray(nested) && rewriteVideoList(node, nested)) changed = true;
    if (isVideoVariantArray(node.variants) && rewriteVideoList(node, node.variants)) changed = true;
  }

  if (config.forceImageOrig) {
    for (const key of Object.keys(node)) {
      const value = node[key];
      if (typeof value !== 'string' || !isPbsImageUrl(value)) continue;
      const upgraded = upgradeImageUrl(value);
      if (upgraded && upgraded !== value) {
        node[key] = upgraded;
        changed = true;
      }
    }
  }

  return changed;
}

function rewriteVideoList(node: MediaNode, variants: VideoVariant[]): boolean {
  const best = pickBestProgressive(variants);
  if (best?.url) rememberBestVideo(node, best.url);
  return rewriteVariants(variants);
}

function walk(value: unknown, seen = new WeakSet<object>()): boolean {
  if (!isObject(value)) return false;
  if (seen.has(value)) return false;
  seen.add(value);

  let changed = rewriteNode(value);

  if (Array.isArray(value)) {
    for (const item of value) {
      if (walk(item, seen)) changed = true;
    }
    return changed;
  }

  for (const key of Object.keys(value)) {
    if (walk(value[key], seen)) changed = true;
  }
  return changed;
}

function looksLikeMediaPayload(text: string): boolean {
  return (
    text.includes('video_info') ||
    text.includes('video.twimg.com') ||
    text.includes('media_url_https') ||
    text.includes('pbs.twimg.com') ||
    text.includes('application/x-mpegURL')
  );
}

/** Parse, mutate for HQ media, and re-serialize a JSON API body. */
export function rewriteJsonText(text: string): string | null {
  if (text.length < 20) return null;
  if (!looksLikeMediaPayload(text)) return null;

  try {
    const data: unknown = JSON.parse(text);
    if (!walk(data)) return null;
    log('rewrote API payload');
    return JSON.stringify(data);
  } catch {
    return null;
  }
}
