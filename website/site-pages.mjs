// The one list of pages: their files per language and the page scripts they load. The build
// (scripts/build-site.mjs) renders every entry; the shell (site-shell.jsx) builds the
// navigation, the footer links and the language switch from it, so every page has the same
// header and footer.
export const LANGS = ['en', 'de'];
export const PAGES = {
  home: { en: 'index.html', de: 'de/index.html', scripts: ['assets/preview-loader.js?v=3'] },
  docs: { en: 'doku/index.html', de: 'de/doku/index.html', scripts: ['assets/flow-map.js?v=8'], reader: true },
  setup: { en: 'download/index.html', de: 'de/download/index.html', scripts: ['assets/app-window.js?v=4'] },
  legal: { en: 'legal/index.html', de: 'de/impressum/index.html' },
  privacy: { en: 'privacy/index.html', de: 'de/datenschutz/index.html' },
};
// Loaded on every page.
export const SHARED_SCRIPTS = ['assets/tooltip.js?v=2', 'assets/site-locale.js?v=1'];
export const NAV = ['home', 'docs', 'setup'];
export const LEGAL = ['legal', 'privacy'];
// Former addresses that now redirect (the legal pages were German-only at first).
export const MOVED = { 'impressum/index.html': 'de/impressum/', 'datenschutz/index.html': 'de/datenschutz/' };
export const SITE = 'https://tobias-oberpaul.github.io/aic/';

// From the site root to a page's folder: 'de/doku/index.html' -> 'de/doku/'.
export const dirOf = (file) => file.replace(/index\.html$/, '');
// Relative path from a page back to the site root: 'de/doku/index.html' -> '../../'.
export const rootOf = (file) => '../'.repeat(file.split('/').length - 1) || './';
