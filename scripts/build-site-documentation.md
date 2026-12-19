# build-site
Prerender and hydrate React pages while copying pinned design-system CSS.

`build-site.mjs` bundles the shared React application for server rendering and the browser, reads authored templates, and writes the generated site pages with escaped hydration data. It copies CSS from the installed package and preserves relative project-path URLs.

For the documentation page, extract complete article sections and their titles for the DS TOC. The former toc.js integration has been retired; only the preview module initializes imperatively.

The build resolves `@tobiasoberpaul/mdk/motion.css` from the installed peer, copies it to assets/motion.css and links it in generated pages. It supplies the required transition tokens for the shared TOC; never reproduce those values in local CSS.

The generated document head runs the DS themeInitializationScript before loading styles or hydrating React. This applies saved light/dark preferences immediately and uses the system preference when none exists.

The head initializer now restores both color and reduced-motion preferences before paint. The installed MDK stylesheet supplies page-entry and content-transition tokens.

Styles ship as one file per page: `site/assets/site.css` and `motion.css` are bundled and minified into `site/assets/site.bundle.css` (ignored, built here and in the Pages workflow), so rendering waits for one request instead of an `@import` chain. Page templates keep linking `assets/site.css?v=N`; the build rewrites that link to the bundle with a content hash, so no manual version bump is needed for CSS. The build also adds a canonical link, Open Graph title, description and URL, and `theme-color` for both themes from each template's title and description.
