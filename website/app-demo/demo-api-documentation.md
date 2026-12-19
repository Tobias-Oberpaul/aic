# demo-api
Sample-data stand-in for the desktop app's Electron preload.
- `demo-api.js` — Defines `window.aic` with sample state (connected Companion, two computers, three chats). Settings and options change locally; pairing, firmware and app updates, hooks and commands do nothing. The theme follows the parent website page (`data-theme`).

`scripts/sync-app-demo.mjs` copies it into `site/app/`. When the app's preload API in aic-app (`apps/user/main/preload.cjs`) gains a method the renderer calls, add it here, or the demo page breaks.
