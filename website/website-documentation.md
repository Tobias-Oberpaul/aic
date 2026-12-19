# website
Own the React website application and its authored page templates.

React controls the shared header and page shell. Page templates own product content; generated HTML under site/ must be rebuilt from these sources. Existing device and document helpers initialize after hydration.

`README.md` explains the React rendering build, content ownership and preview integration boundaries.

<!-- resource-bound:index:start -->
## Navigation

- Parent directory [aic-website/](../aic-website-documentation.md)
- Group [app](app-documentation.md) — Render the website through React using the shared design-system header.
- Group [client](client-documentation.md) — Hydrate the prerendered website with the same React component and page data.
- Group [install](install-documentation.md) — The install prompt, the commands and the pinned firmware image, once per language.
- Group [site-pages](site-pages-documentation.md) — The one list of pages, their files per language and their scripts.
- Group [site-shell](site-shell-documentation.md) — Shared header, footer and open-source card for every page.
- Group [site-strings](site-strings-documentation.md) — English and German texts of the shared shell.
- Directory [app-demo/](app-demo/app-demo-documentation.md) — Sample-data stand-in for the desktop app, used by the setup page demo.
- Directory [pages/](pages/pages-documentation.md) — Store authored page content and head metadata for React prerendering.
<!-- resource-bound:index:end -->
