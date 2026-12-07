# build-site
Prerender and hydrate React pages while copying pinned design-system CSS.

`build-site.mjs` bundles the shared React application for server rendering and the browser, reads authored templates, and writes the generated site pages with escaped hydration data. It copies CSS from the installed package and preserves relative project-path URLs.

For the documentation page, extract complete article sections and their titles for the DS TOC. The former toc.js integration has been retired; only preview and setup modules initialize imperatively.
