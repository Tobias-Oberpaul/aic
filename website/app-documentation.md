# app
Render the website through React using the shared design-system header.

`app.jsx` renders navigation, page content and footer, then initializes the existing preview and document integrations after hydration. The page fragments are trusted project-authored content.

Documentation pages render the shared DocumentationToc inside a data-ds-reader scrolling surface. IDs belong to complete content sections. The shared component owns marker motion, active-section tracking and the compact rail; the application supplies only content and stable DOM refs.

Shared content uses ds-prose and useCodeBlocks from the DS. React mounts the same CopyButton in stable portal hosts; there is no independent copying implementation or article typography. Only the device preview still initializes imperatively.

ProductHeader automatically includes the shared theme control. The page application must not render a second switch. Theme classes and persistence are owned by the design system. The shared resolver defaults to dark independently of the OS, while a saved explicit choice takes precedence. The header and browser tab use the same SVG. After hydration, the app sets its URL fragment to the selected theme for both, including changes made with the shared toggle.

Header repository actions are removed. ProductHeader supplies both theme and reduced-motion controls. useMdkReveal animates page content with MDK; the shared preference controls timing and ongoing finite transitions.



Header, footer and the open-source card come from [site-shell.jsx](site-shell.jsx) and are the same on every page; `app.jsx` only places the page content between them. The documentation page scrolls inside its reader, so the footer is the reader's last child there, with the same width and insets as everywhere else. Pages, their files per language and their scripts are listed once in [site-pages.mjs](site-pages.mjs); the build and the shell both read it. Shell texts for English and German are in [site-strings.js](site-strings.js).

Both languages have their own folder: English under `en/` (`en/docs/`, `en/legal/`, `en/privacy/`), German under `de/` (`de/doku/`, `de/impressum/`, `de/datenschutz/`). The site root picks the language: the last one read (`aic-lang` in localStorage, set by `site/assets/site-locale.js`), else the browser's; it is the `x-default` alternate of the home page. The header's language switch links to the same page in the other language; every page lists both versions as `hreflang` alternates. Templates write `{{root}}` for the path back to the site root, so they work at any depth. Former addresses (`doku/`, `legal/`, `privacy/`, `download/`, `impressum/`, `datenschutz/`) forward to the new ones and keep their anchor.

The header actions are the design system's theme and motion toggles, the language switch (`.ds-lang-toggle`, a text link with the icon toggles' geometry) and the Open source icon button (`.ds-oss-toggle`). The open-source card is a native popover placed under its button, listing the public repositories and the main open-source projects the product uses; the private firmware repository is not listed. The footer links to the legal pages of the current language and to GitHub. The legal pages describe what the site actually does (GitHub Pages hosting, no cookies, no third-party requests, settings only in localStorage); update them when that changes. The German legal pages are authoritative.

Design-system components with built-in English text (theme and motion toggles, copy button, documentation contents) get German labels from `site/assets/site-locale.js` until the design system accepts label props. The app demo on the setup page stays English because the app has no German locale yet.
