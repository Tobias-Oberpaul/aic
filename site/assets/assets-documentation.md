# assets
Assets consumed by the local website or display engine.

- `README.md` — Provides the local entry points and task routes.
- `flow-map.js` — Interactive connection map: nodes, routed connections, focus on hover and the explanation card.
- `flow-map.css` — Styles of the connection map and its overview section, on the shared design tokens.
- `favicon.svg` — Supplies the monochrome Companion mark for the header and browser tab. Its default color follows the browser color scheme. The React app sets the theme fragment for the browser tab.
- `install-box.js` — Home page install box: switches between the agent prompt and the terminal commands and copies the full text from its `<template data-install>` (filled from `website/install.mjs`).
- `app-window.js` — Fits the app demo in the quickstart (`#app`): below the app's 760 px minimum width it renders at that width and zooms out, never below 0.55 so the app's targets stay at least 24 px; below that the frame scrolls sideways and becomes a keyboard-focusable region.
- `site-locale.js` — On German pages, replaces the English built-in labels of design-system controls (theme and motion toggles, copy button, documentation contents) with German ones, also when React writes them again. Remove entries once the design system accepts label props.
- `tooltip.js` — Site-wide inverted tooltips: every element with a `title` (header icon toggles, preview colour and shape buttons, connection map controls) shows it in a bubble on mouse hover (after 450 ms) or keyboard focus, never on touch. The native title is moved to `data-tooltip` and kept as the accessible name or description. Hoverable, Escape dismisses it (WCAG 1.4.13). It also publishes the sticky header's height as `--site-header` for in-page anchors.
- `companion-device.svg` — Mark of the bare device, the shape toggle's icon when the next shape is the device without a case. From `packages/brand` in the development repository.
- `companion-base.svg` — The Companion mark without ears, arms and feet, used as the icon of the preview's shape toggle. Generated in the development repository (`packages/brand`).
- `preview-loader.js` — Loads the current firmware preview and displays its version.
- `setup.css` — Compatibility placeholder; setup content uses the shared DS recipes.
- `motion.css` — Generated copy of the installed MDK motion stylesheet; required by the animated shared TOC.
- `site.css` — Imports shared theme, typography, navigation and button foundations, and retains AIC-specific preview and content styling. Run the website build to supply the ignored shared CSS assets.

<!-- resource-bound:index:start -->
## Navigation

- Parent directory [site/](../site-documentation.md)
<!-- resource-bound:index:end -->
