# X Auto HQ Quality

Forces [X](https://x.com) (Twitter) to play the highest available video quality and to load original, unresized images.

X's web player uses HLS adaptive bitrate. Even on a fast connection it often starts — and sometimes stays — on a mid-ladder rendition (360p / 720p) when 1080p is already in the master playlist. Tweet photos are requested as `name=small` / `name=900x900` instead of `name=orig`. This script rewrites those choices before the player and the timeline use them.

## Features

- **HQ video (automatic)** — intercepts `video.twimg.com` HLS master playlists (`fetch` + `XMLHttpRequest`) and keeps only the highest-resolution / highest-bandwidth `#EXT-X-STREAM-INF` rendition. Audio `#EXT-X-MEDIA` groups are preserved so CMAF streams still have sound.
- **GraphQL variant cleanup** — walks tweet / timeline / card JSON and keeps the HLS entry plus the single highest-bitrate MP4, so any progressive fallback also starts at the top.
- **Original images** — upgrades `pbs.twimg.com` tweet and card photos (`name=*` or `:large` / `:small`) to `name=orig` / `:orig`. Profile avatars and site chrome are left alone.
- **Native HLS fallback** — if a `<video>` element points at an `.m3u8` directly (Safari / native playback), the script fetches the master playlist, prunes it, and re-hosts it as a `blob:` URL with absolute segment URIs.
- **Connection spoofing** — reports `navigator.connection` as fast Wi-Fi so X's own quality ladder starts high.
- **SPA-safe** — `MutationObserver` upgrades images and videos as the timeline virtualizes and as you navigate.

Quality is always **best available**. The script cannot invent a 4K file X did not publish.

## Requirements

- [ScriptCat](https://scriptcat.org/) or Tampermonkey
- Chrome, Firefox, or Edge (modern version)

## Installation

1. Install [ScriptCat](https://scriptcat.org/) or [Tampermonkey](https://www.tampermonkey.net/)
2. Build the script (see [Development](#development)) or download a pre-built `x-auto-hq.js`
3. Open the `.js` file — your userscript manager will prompt to install it

Direct update URL (always latest released build):

```
https://raw.githubusercontent.com/GitResetHard/userscripts/dist/x-auto-hq.js
```

## Usage

Browse X normally. HQ video and original images apply on every page load — Home, profiles, Search, Communities, and individual posts.

Live Spaces / broadcasts still use whatever ladder X publishes; the script picks the top rung of that ladder.

## Configuration

Edit `src/config.ts` before building to change code-level defaults:

| Option | Default | Description |
|--------|---------|-------------|
| `debug` | `false` | Print rewrite details to the browser console |
| `forceVideoHq` | `true` | Prune HLS playlists and GraphQL video variants |
| `forceImageOrig` | `true` | Upgrade tweet / card images to original size |

### Runtime settings

Open the ScriptCat / Tampermonkey menu on any X page:

- **Force HQ video: ON — click to toggle**
- **Original images: ON — click to toggle**
- **Debug: OFF — click to toggle**

Each toggle is saved and reloads the page.

## Permissions

`GM_getValue`, `GM_setValue`, `GM_registerMenuCommand` — persistent settings and the menu commands.

No `GM_xmlhttpRequest`. Playlist and API rewriting happens on in-page `fetch` / XHR only.

## Matches

Runs on `x.com`, `twitter.com`, and the `mobile` / `pro` hosts. Card iframe embeds (`/i/cards-frame/`) are excluded.

`@run-at document-start` so the hooks install before X's player.

## Architecture

```
src/
├── main.ts              Entry point — orchestration only
├── config.ts            Configuration with defaults
├── settings.ts          GM storage + menu commands
├── types.ts             Shared media / HLS types
├── media/
│   ├── hls.ts           Master-playlist parse, score, prune
│   ├── images.ts        pbs.twimg.com orig-URL upgrade
│   ├── quality.ts       Variant scoring and best-URL cache
│   └── rewriter.ts      GraphQL / REST JSON walking
├── network/
│   ├── fetch-hook.ts    fetch() interception
│   ├── xhr-hook.ts      XMLHttpRequest interception
│   └── connection.ts    navigator.connection spoofing
├── dom/
│   ├── observer.ts      MutationObserver setup
│   └── upgrade.ts       Image / video element upgrading
└── utils/
    ├── log.ts           Conditional debug logging
    ├── page.ts          Page-world window (unsafeWindow)
    └── url.ts           URL classifiers
```

## Development

### Prerequisites

- Node.js 18+
- npm 9+

### Setup

```bash
cd scripts/x-auto-hq
npm install
```

### Dev server

```bash
npm run dev
```

Vite starts a dev server. Install the served URL via your userscript manager to get live reloading.

### Build

```bash
npm run build
```

Output: `dist/x-auto-hq.js`

### Type check

```bash
npm run typecheck
```

### Format

```bash
npm run format
```

Check only (CI):

```bash
npm run format:check
```

## Changelog

### 1.0.0

- Initial release
- HLS master-playlist pruning (`fetch` + XHR)
- GraphQL `video_info.variants` rewrite
- Original-image upgrades for tweet / card photos
- Native HLS blob fallback
- Connection spoofing and menu toggles
