import { config } from '../config';
import { absolutizePlaylist, isMasterPlaylist, pruneMasterPlaylist } from '../media/hls';
import { upgradeImageUrl, upgradeSrcset } from '../media/images';
import { findUpgradeVideoUrl } from '../media/quality';
import { log } from '../utils/log';
import { isHlsUrl } from '../utils/url';

export function upgradeImageElement(img: HTMLImageElement): void {
  if (!config.forceImageOrig) return;
  if (img.dataset.xAutoHq === '1') return;

  const srcset = img.getAttribute('srcset');
  if (srcset) {
    const best = upgradeSrcset(srcset);
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
    if (best && img.src !== best) img.src = best;
    img.dataset.xAutoHq = '1';
    return;
  }

  const upgraded = upgradeImageUrl(img.currentSrc || img.src);
  if (upgraded && img.src !== upgraded) {
    img.src = upgraded;
    log('upgraded image src');
  }

  img.dataset.xAutoHq = '1';
}

function restorePlayback(video: HTMLVideoElement, time: number, wasPaused: boolean): void {
  video.addEventListener(
    'loadedmetadata',
    () => {
      try {
        if (time > 0) video.currentTime = time;
      } catch {
        // New source may reject the previous seek position.
      }
      if (!wasPaused) void video.play().catch(() => {});
    },
    { once: true },
  );
}

export function maybeUpgradeProgressiveVideo(video: HTMLVideoElement): void {
  if (!config.forceVideoHq) return;

  const current = video.currentSrc || video.src;
  if (!current || current.startsWith('blob:')) return;

  const better = findUpgradeVideoUrl(current);
  if (!better || better === current) return;

  const wasPaused = video.paused;
  const time = video.currentTime;
  video.src = better;
  video.dataset.xAutoHq = '1';
  restorePlayback(video, time, wasPaused);
  log('upgraded progressive video src');
}

/**
 * Safari (and any native HLS path) fetches the playlist outside fetch/XHR.
 * Re-host a pruned, absolutized master playlist as a blob URL.
 */
export async function maybeUpgradeNativeHls(video: HTMLVideoElement): Promise<void> {
  if (!config.forceVideoHq) return;
  if (video.dataset.xAutoHqHls === '1') return;

  const current = video.currentSrc || video.src;
  if (!isHlsUrl(current)) return;

  video.dataset.xAutoHqHls = '1';

  try {
    const response = await fetch(current);
    const text = await response.text();
    if (!isMasterPlaylist(text)) return;

    const pruned = pruneMasterPlaylist(text);
    if (pruned === text) return;

    const blob = new Blob([absolutizePlaylist(pruned, current)], {
      type: 'application/vnd.apple.mpegurl',
    });
    const blobUrl = URL.createObjectURL(blob);
    const wasPaused = video.paused;
    const time = video.currentTime;
    video.src = blobUrl;
    restorePlayback(video, time, wasPaused);
    log('upgraded native HLS via blob playlist');
  } catch (err) {
    delete video.dataset.xAutoHqHls;
    log('native HLS upgrade failed', err);
  }
}

export function prepareVideo(video: HTMLVideoElement): void {
  maybeUpgradeProgressiveVideo(video);
  void maybeUpgradeNativeHls(video);
}

export function scanDom(root: ParentNode = document): void {
  root.querySelectorAll<HTMLImageElement>('img').forEach(upgradeImageElement);
  root.querySelectorAll<HTMLVideoElement>('video').forEach(prepareVideo);
}
