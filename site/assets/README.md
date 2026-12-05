# Styles and assets

- [site.css](site.css) styles the shared navigation and the MDK split layout. On narrow screens the preview sits below the introduction.
- [toc.js](toc.js) marks the current section in the documentation.
- [copy-setup.js](copy-setup.js) and [setup.css](setup.css) provide the copyable terminal block on the [setup page](../download/README.md).
- [preview-loader.js](preview-loader.js) loads the current firmware preview and displays its version.
- The build adds the bundled Creator preview `preview.js`, the firmware module `dotface.wasm` and the standing pose `case-pose.json`. The built-in agent simulations use the firmware module.
- [icon.png](icon.png) is a copy of the official Companion icon from `packages/brand/icon-1024.png`.
