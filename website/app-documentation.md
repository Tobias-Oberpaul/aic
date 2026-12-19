# app
Render the website through React using the shared design-system header.

`app.jsx` renders navigation, page content and footer, then initializes the existing preview and document integrations after hydration. The page fragments are trusted project-authored content.

Documentation pages render the shared DocumentationToc inside a data-ds-reader scrolling surface. IDs belong to complete content sections. The shared component owns marker motion, active-section tracking and the compact rail; the application supplies only content and stable DOM refs.

Shared content uses ds-prose and useCodeBlocks from the DS. React mounts the same CopyButton in stable portal hosts; there is no independent copying implementation or article typography. Only the device preview still initializes imperatively.

ProductHeader automatically includes the shared theme control. The page application must not render a second switch. Theme classes and persistence are owned by the design system. The shared resolver defaults to dark independently of the OS, while a saved explicit choice takes precedence. The header and browser tab use the same SVG. After hydration, the app sets its URL fragment to the selected theme for both, including changes made with the shared toggle.

Header repository actions are removed. ProductHeader supplies both theme and reduced-motion controls. useMdkReveal animates page content with MDK; the shared preference controls timing and ongoing finite transitions.

Every page has a permanent Open Source button at the bottom right (`.oss-button` in `site/assets/site.css`). It opens a native popover card (`#open-source`, `popover="auto"`: click outside or Escape closes it and focus returns to the button) with the public repositories (app, website, design system) and the main open-source projects the product builds on (whisper.cpp, ESP-IDF, LVGL). The firmware repository is private and therefore not listed. Pages keep 76 px free at their end for the button; on the home page the preview controls sit above it instead.
