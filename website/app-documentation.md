# app
Render the website through React using the shared design-system header.

`app.jsx` renders navigation, page content and footer, then initializes the existing preview and document integrations after hydration. The page fragments are trusted project-authored content.

Documentation pages render the shared DocumentationToc inside a data-ds-reader scrolling surface. IDs belong to complete content sections. The shared component owns marker motion, active-section tracking and the compact rail; the application supplies only content and stable DOM refs.
