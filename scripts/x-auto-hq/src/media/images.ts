const PBS_HOST = /(?:^|\.)pbs\.twimg\.com$/i;
const SKIP_PATH = /\/(?:profile_images|profile_banners|emoji|sticky)\//i;
const LEGACY_SIZE = /:(?:small|medium|large|thumb|orig)$/i;

/**
 * Upgrade a pbs.twimg.com URL to original upload quality.
 * Returns null when the URL is not an upgradeable tweet/card image.
 */
export function upgradeImageUrl(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (!PBS_HOST.test(parsed.hostname)) return null;
  if (SKIP_PATH.test(parsed.pathname)) return null;

  let changed = false;

  if (LEGACY_SIZE.test(parsed.pathname) && !parsed.pathname.endsWith(':orig')) {
    parsed.pathname = parsed.pathname.replace(LEGACY_SIZE, ':orig');
    changed = true;
  }

  const name = parsed.searchParams.get('name');
  if (name && name !== 'orig') {
    parsed.searchParams.set('name', 'orig');
    changed = true;
  } else if (!name && /\/media\//i.test(parsed.pathname) && !parsed.pathname.endsWith(':orig')) {
    parsed.searchParams.set('name', 'orig');
    changed = true;
  }

  return changed ? parsed.toString() : null;
}

export function highestFromSrcset(srcset: string): string | null {
  let bestUrl: string | null = null;
  let bestScore = -1;
  for (const part of srcset.split(',')) {
    const bits = part.trim().split(/\s+/);
    const candidate = bits[0];
    if (!candidate) continue;
    const score = parseFloat(bits[1] ?? '') || 0;
    if (score >= bestScore) {
      bestScore = score;
      bestUrl = candidate;
    }
  }
  return bestUrl;
}

/** Best original URL from a srcset, or null if nothing should change. */
export function upgradeSrcset(srcset: string): string | null {
  const best = highestFromSrcset(srcset);
  if (!best) return null;
  return upgradeImageUrl(best) ?? (best.includes('pbs.twimg.com') ? best : null);
}

export function isUpgradeableImageUrl(url: string): boolean {
  return upgradeImageUrl(url) != null;
}
