# sync-app-demo
Copies the desktop app's renderer into the website as a demo.
- `sync-app-demo.mjs` — Copies `apps/user/dist` from aic-app (argument, `AIC_APP`, or `../aic-app`) into `site/app/`, adds the sample-data API and writes its `index.html`.
[Local navigation](scripts-documentation.md)

Run `node apps/user/build.mjs` in aic-app first, then `node scripts/sync-app-demo.mjs` and `npm run build:site` here. Re-run it whenever the app's pages change so the setup page shows the current app. The source map is stripped. The demo page keeps the app's Content Security Policy, including `connect-src 'none'`.
