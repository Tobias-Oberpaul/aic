# index
Author setup instructions and copyable installation commands.

`index.html` supplies head metadata, main content and optional footer content to the React build. Shared navigation is owned by app.jsx; rebuild the corresponding site output after editing.

The page puts the install steps first: a numbered list (`.setup-steps`) with the commands inside step 2. Below, "Try the app" embeds the real desktop renderer from `site/app/` in an iframe (`.app-window`), so visitors click through its pages and scroll inside it. It runs on sample data from [demo-api.js](../../app-demo/demo-api.js); nothing reaches a device. [app-window.js](../../../site/assets/app-window.js) renders the app at its 760 px minimum width and scales it down in narrower frames.
