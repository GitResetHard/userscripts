export function shouldTouchApiUrl(url: string | undefined): boolean {
  if (!url) return false;
  return (
    url.includes('/i/api/') ||
    url.includes('/graphql') ||
    url.includes('api.x.com') ||
    url.includes('api.twitter.com')
  );
}

export function isHlsUrl(url: string | undefined): boolean {
  if (!url) return false;
  return /video\.twimg\.com\/.+\.m3u8/i.test(url);
}

export function isTwimgVideoUrl(url: string): boolean {
  return /video\.twimg\.com/i.test(url);
}

export function isPbsImageUrl(url: string): boolean {
  return /pbs\.twimg\.com/i.test(url);
}

/** Numeric status / amplify / tweet-video id embedded in a CDN path. */
export function extractVideoAssetId(url: string): string | null {
  const match = /\/(?:ext_tw_video|amplify_video|tweet_video)\/(\d+)/.exec(url);
  return match?.[1] ?? null;
}
