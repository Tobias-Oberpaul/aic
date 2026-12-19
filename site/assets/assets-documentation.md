# assets
Assets consumed by the local website or display engine.

- `README.md` — Provides the local entry points and task routes.
- `flow-map.js` — Interactive connection map: nodes, routed connections, focus on hover and the explanation card.
- `flow-map.css` — Styles of the connection map and its overview section, on the shared design tokens.
- `favicon.svg` — Supplies the monochrome Companion mark for the header and browser tab. Its default color follows the browser color scheme. The React app sets the theme fragment for the browser tab.
- `app/` — Screenshots of the desktop app (Overview, Connections, Settings) in the light and dark theme for the setup page's app tour, rendered with sample data at 960 × 540 CSS px (2x, WebP).
- `companion-base.svg` — The Companion mark without ears, arms and feet, used as the icon of the preview's shape toggle. Generated in the development repository (`packages/brand`).
- `preview-loader.js` — Loads the current firmware preview and displays its version.
- `setup.css` — Compatibility placeholder; setup content uses the shared DS recipes.
- `motion.css` — Generated copy of the installed MDK motion stylesheet; required by the animated shared TOC.
- `site.css` — Imports shared theme, typography, navigation and button foundations, and retains AIC-specific preview and content styling. Run the website build to supply the ignored shared CSS assets.

<!-- resource-bound:index:start -->
## Navigation

- Parent directory [site/](../site-documentation.md)
- Directory [app/](app/app-documentation.md) — Screenshots of the AI Companion desktop app for the setup page.
<!-- resource-bound:index:end -->
