# React website
Build the public pages from one React application and authored page content.

Run npm ci and npm run build:site, then serve site/. The build prerenders app.jsx and ships client.jsx for React hydration. Edit product copy in pages/; do not edit the generated site HTML. Header navigation is a shared design-system React component. Documentation navigation uses the shared DS DocumentationToc. The existing preview and setup helpers load after hydration and retain their original integration boundaries. Firmware preview artifacts still come from the release workflow.

Pages publishing uses a build job that uploads the site artifact and a dependent deployment job. Keeping upload and deployment separate avoids immediate artifact lookup races; the deployment consumes the artifact from that same workflow run.
