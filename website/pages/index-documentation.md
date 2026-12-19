# index
Author the product introduction and interactive preview container.

`index.html` supplies head metadata, main content and optional footer content to the React build. Shared navigation is owned by app.jsx; rebuild the corresponding site output after editing.

The overview also authors the "How it connects" section and the connection map data (`#flow-map-data`: groups, nodes, connections, copy and canvas coordinates) read by [flow-map.js](../../site/assets/flow-map.js). The build adds `flow-map.js` to the overview scripts.
