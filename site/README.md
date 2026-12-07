# Website

- [Home page](index.html) with the MDK split layout and interactive ESP preview
- [Documentation](doku/README.md)
- [Setup](download/README.md)
- [Styles and assets](assets/README.md)

Run `npm ci` and `npm run build:site` in this repository to prepare the shared design-system assets, then serve `site/`. GitHub Pages runs the same build before publishing. The 3D preview is supplied separately by the AI Companion release workflow; it remains product-specific. Relative links work under a GitHub Pages project path.

The public pages are prerendered React applications and hydrate using the generated browser bundle. Authored content is maintained under website/pages/; the React application initializes document and device integrations after hydration.
