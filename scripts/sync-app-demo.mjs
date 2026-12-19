// Copies the desktop app's built renderer into site/app/ as a demo for the setup page.
// The renderer runs unchanged; website/app-demo/demo-api.js replaces the Electron preload
// with sample data. Usage: node scripts/sync-app-demo.mjs [path to aic-app]
// (default ../aic-app). Build the renderer there first: node apps/user/build.mjs
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const appRepo = resolve(process.argv[2] || process.env.AIC_APP || '../aic-app');
const dist = join(appRepo, 'apps/user/dist');
const out = 'site/app';
await mkdir(out, { recursive: true });
for (const name of ['app.js', 'styles.css', 'favicon.svg']) await copyFile(join(dist, name), join(out, name));
await copyFile('website/app-demo/demo-api.js', join(out, 'demo-api.js'));
// No source map on the public site.
const app = (await readFile(join(out, 'app.js'), 'utf8')).replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n');
await writeFile(join(out, 'app.js'), app);
const version = JSON.parse(await readFile(join(appRepo, 'apps/user/package.json'), 'utf8')).version;
await writeFile(join(out, 'index.html'), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>AI Companion app ${version} (demo)</title>
  <link rel="stylesheet" href="./styles.css">
  <link rel="icon" type="image/svg+xml" href="./favicon.svg">
  <script src="./demo-api.js"></script>
</head>
<body>
  <div id="root"></div>
  <script defer src="./app.js"></script>
</body>
</html>
`);
console.log(`App demo ${version} copied from ${dist} to ${out}/`);
