import { defineConfig } from "vite";
import monkey from "vite-plugin-monkey";

export default defineConfig({
  plugins: [
    monkey({
      entry: "src/main.ts",
      userscript: {
        name: "Chaturbate - Sort Cams by Viewers",
        namespace: "https://github.com/GitResetHard/userscripts",
        version: "0.1.1",
        description:
          "Adds a sort control to Chaturbate room lists (female, trans, male, couples, tags…) to order cams by viewer count.",
        author: "GitResetHard",
        match: ["https://chaturbate.com/*", "https://*.chaturbate.com/*"],
        updateURL:
          "https://raw.githubusercontent.com/GitResetHard/userscripts/dist/chaturbate-sort-by-viewers.js",
        downloadURL:
          "https://raw.githubusercontent.com/GitResetHard/userscripts/dist/chaturbate-sort-by-viewers.js",
        supportURL: "https://github.com/GitResetHard/userscripts/issues",
        "run-at": "document-idle",
        noframes: true,
        grant: ["GM_getValue", "GM_setValue", "GM_addStyle"],
      },
      build: {
        fileName: "chaturbate-sort-by-viewers.js",
      },
    }),
  ],
});
