import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

export default defineConfig({
  plugins: [
    monkey({
      entry: 'src/main.ts',
      userscript: {
        name: 'X Auto HQ Quality',
        namespace: 'https://github.com/GitResetHard/userscripts',
        version: '1.0.0',
        description:
          'Force X (Twitter) to play the highest available video quality and load original images.',
        author: 'GitResetHard',
        match: [
          'https://x.com/*',
          'https://mobile.x.com/*',
          'https://pro.x.com/*',
          'https://twitter.com/*',
          'https://mobile.twitter.com/*',
          'https://pro.twitter.com/*',
        ],
        exclude: [
          'https://x.com/i/cards-frame/*',
          'https://*.x.com/i/cards-frame/*',
          'https://twitter.com/i/cards-frame/*',
          'https://*.twitter.com/i/cards-frame/*',
        ],
        updateURL: 'https://raw.githubusercontent.com/GitResetHard/userscripts/dist/x-auto-hq.js',
        downloadURL: 'https://raw.githubusercontent.com/GitResetHard/userscripts/dist/x-auto-hq.js',
        supportURL: 'https://github.com/GitResetHard/userscripts/issues',
        'run-at': 'document-start',
        grant: ['GM_getValue', 'GM_setValue', 'GM_registerMenuCommand'],
      },
      build: {
        fileName: 'x-auto-hq.js',
      },
    }),
  ],
});
