# index
Author setup instructions and copyable installation commands.

`index.html` supplies head metadata, main content and optional footer content to the React build. Shared navigation is owned by app.jsx; rebuild the corresponding site output after editing.

The page introduces the desktop app, shows it in an app tour and lists the install steps. The tour is a segmented control (radio inputs) that picks one of three screenshots, Overview, Connections and Settings; CSS (`.app-tour` in `site/assets/site.css`) shows the matching image for the current theme. The screenshots in `site/assets/app/` come from the app's real renderer with sample data, so they show no personal device, computer or chat names. Recapture them when the app's pages change. The install steps are a numbered list (`.setup-steps`) with the commands inside step 2.
