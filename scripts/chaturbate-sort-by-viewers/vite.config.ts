import { defineConfig } from "vite";
import monkey from "vite-plugin-monkey";

export default defineConfig({
  plugins: [
    monkey({
      entry: "src/main.ts",
      userscript: {
        name: "Chaturbate - Sort Cams by Viewers",
        namespace: "https://github.com/GitResetHard/userscripts",
        version: "0.3.0",
        description:
          "Adds a sort control to Chaturbate room lists (female, trans, male, couples, tags…) to order cams by viewer or follower count, on the current page or across all pages.",
        author: "GitResetHard",
        match: ["https://chaturbate.com/*", "https://*.chaturbate.com/*"],
        updateURL:
          "https://raw.githubusercontent.com/GitResetHard/userscripts/dist/chaturbate-sort-by-viewers.js",
        downloadURL:
          "https://raw.githubusercontent.com/GitResetHard/userscripts/dist/chaturbate-sort-by-viewers.js",
        supportURL: "https://github.com/GitResetHard/userscripts/issues",
        // Wrap fetch before the site's scripts run, to read its room-list responses.
        "run-at": "document-start",
        $extra: [
          ["early-start", ""],
          // ScriptCat-only API, not in the plugin's grant list.
          ["grant", "CAT_scriptLoaded"],
        ],
        noframes: true,
        grant: ["GM_getValue", "GM_setValue", "GM_addStyle", "unsafeWindow"],
      },
      build: {
        fileName: "chaturbate-sort-by-viewers.js",
      },
    }),
  ],
});
