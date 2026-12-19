# Styles and assets

- [site.css](site.css) imports the shared design-system foundations and styles the AIC-specific preview and content. On narrow screens the preview sits below the introduction. Palette, common typography, navigation and buttons come from the pinned [design-system package](https://github.com/Tobias-Oberpaul/design-system), copied into ignored assets by the website build.
- Setup code panels and copy controls use the shared DS code-block integration in the React application.
- [preview-loader.js](preview-loader.js) loads the current firmware preview and displays its version.
- The build adds the bundled Creator preview `preview.js`, the firmware module `dotface.wasm` and the standing pose `case-pose.json`. The built-in agent simulations use the firmware module.
- [flow-map.js](flow-map.js) and [flow-map.css](flow-map.css) draw the interactive connection map that opens from the overview ("Open the map", or `?map=open`). Layout, copy and connections come from the `#flow-map-data` JSON in `website/pages/index.html`. Hovering, focusing or tapping an item keeps it and its connections in focus, dims the rest and explains it in the card at the bottom right, together with what flows in and out. Drag or scroll to pan, and press Escape to close. Reduced motion stops the pulses.
- [favicon.svg](favicon.svg) is the monochrome Companion mark shared by the header and browser tab. It comes from `packages/brand/favicon.svg` in the development repository.

The public pages are prerendered React applications and hydrate using the generated browser bundle. Authored content is maintained under website/pages/; the React application owns documentation navigation through the DS and initializes device/setup integrations after hydration.
