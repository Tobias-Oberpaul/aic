// The one list of pages: their files per language and the page scripts they load. The build
// (scripts/build-site.mjs) renders every entry; the shell (site-shell.jsx) builds the
// navigation, the footer links and the language switch from it, so every page has the same
// header and footer.
export const LANGS = ['en', 'de'];
export const PAGES = {
  home: { en: 'en/index.html', de: 'de/index.html', scripts: ['assets/preview-loader.js?v=5', 'assets/install-box.js?v=2'] },
  docs: { en: 'en/docs/index.html', de: 'de/doku/index.html', scripts: ['assets/flow-map.js?v=10', 'assets/app-window.js?v=6'], reader: true },
  legal: { en: 'en/legal/index.html', de: 'de/impressum/index.html' },
  privacy: { en: 'en/privacy/index.html', de: 'de/datenschutz/index.html' },
};
// Loaded on every page.
export const SHARED_SCRIPTS = ['assets/tooltip.js?v=3', 'assets/site-locale.js?v=2'];
export const NAV = ['home', 'docs'];
export const LEGAL = ['legal', 'privacy'];
// Former addresses that now forward (the hash of the old address is kept).
// The site root (index.html) picks the language: a saved choice, else the browser's.
export const MOVED = {
  // English lived at the root and the legal pages were German-only at first.
  'doku/index.html': 'en/docs/', 'legal/index.html': 'en/legal/', 'privacy/index.html': 'en/privacy/',
  'impressum/index.html': 'de/impressum/', 'datenschutz/index.html': 'de/datenschutz/',
  // The setup page is now the documentation's install section.
  'download/index.html': 'en/docs/#install', 'de/download/index.html': 'de/doku/#install',
};
export const SITE = 'https://tobias-oberpaul.github.io/aic/';

// From the site root to a page's folder: 'de/doku/index.html' -> 'de/doku/'.
export const dirOf = (file) => file.replace(/index\.html$/, '');
// Relative path from a page back to the site root: 'de/doku/index.html' -> '../../'.
export const rootOf = (file) => '../'.repeat(file.split('/').length - 1) || './';
