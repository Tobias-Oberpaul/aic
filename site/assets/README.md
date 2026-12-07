# Styles and assets

- [site.css](site.css) imports the shared design-system foundations and styles the AIC-specific preview and content. On narrow screens the preview sits below the introduction. Palette, common typography, navigation and buttons come from the pinned [design-system package](https://github.com/Tobias-Oberpaul/design-system), copied into ignored assets by the website build.
- [toc.js](toc.js) marks the current section in the documentation.
- [copy-setup.js](copy-setup.js) and [setup.css](setup.css) provide the copyable terminal block on the [setup page](../download/README.md).
- [preview-loader.js](preview-loader.js) loads the current firmware preview and displays its version.
- The build adds the bundled Creator preview `preview.js`, the firmware module `dotface.wasm` and the standing pose `case-pose.json`. The built-in agent simulations use the firmware module.
- [icon.png](icon.png) is a copy of the official Companion icon from `packages/brand/icon-1024.png`.

The public pages are prerendered React applications and hydrate using the generated browser bundle. Authored content is maintained under website/pages/; the React application initializes document and device integrations after hydration.
