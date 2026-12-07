# build-site
Prerender and hydrate React pages while copying pinned design-system CSS.

`build-site.mjs` bundles the shared React application for server rendering and the browser, reads authored templates, and writes the generated site pages with escaped hydration data. It copies CSS from the installed package and preserves relative project-path URLs.

For the documentation page, extract complete article sections and their titles for the DS TOC. The former toc.js integration has been retired; only the preview module initializes imperatively.

The build resolves `@tobiasoberpaul/mdk/motion.css` from the installed peer, copies it to assets/motion.css and links it in generated pages. It supplies the required transition tokens for the shared TOC; never reproduce those values in local CSS.

The generated document head runs the DS themeInitializationScript before loading styles or hydrating React. This applies saved light/dark preferences immediately and uses the system preference when none exists.

The head initializer now restores both color and reduced-motion preferences before paint. The installed MDK stylesheet supplies page-entry and content-transition tokens.
