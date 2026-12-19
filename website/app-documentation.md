# app
Render the website through React using the shared design-system header.

`app.jsx` renders navigation, page content and footer, then initializes the existing preview and document integrations after hydration. The page fragments are trusted project-authored content.

Documentation pages render the shared DocumentationToc inside a data-ds-reader scrolling surface. IDs belong to complete content sections. The shared component owns marker motion, active-section tracking and the compact rail; the application supplies only content and stable DOM refs.

Shared content uses ds-prose and useCodeBlocks from the DS. React mounts the same CopyButton in stable portal hosts; there is no independent copying implementation or article typography. Only the device preview still initializes imperatively.

ProductHeader automatically includes the shared theme control. The page application must not render a second switch. Theme classes and persistence are owned by the design system. The shared resolver defaults to dark independently of the OS, while a saved explicit choice takes precedence. The header and browser tab use the same SVG. After hydration, the app sets its URL fragment to the selected theme for both, including changes made with the shared toggle.

Header repository actions are removed. ProductHeader supplies both theme and reduced-motion controls. useMdkReveal animates page content with MDK; the shared preference controls timing and ongoing finite transitions.

The header's actions hold an Open source icon button (`.ds-oss-toggle`, a design-system ghost icon `Button` with the same geometry as the theme and motion toggles). It opens a native popover card (`#open-source`, `popover="auto"`: click outside or Escape closes it and focus returns to the button), placed under the button when it opens, with the public repositories (app, website, design system) and the main open-source projects the product builds on (whisper.cpp, ESP-IDF, LVGL). The firmware repository is private and therefore not listed. The design-system header documentation says promotional repository links do not belong in the shared shell; this is a consumer action with source and licence credits, not a promotion.

Every page ends with the site footer (`.site-footer`): copyright and links to the legal pages Impressum (`website/pages/impressum/`) and Datenschutz (`website/pages/datenschutz/`), plus GitHub. On the documentation page it sits at the end of the article inside the reader. The legal pages are German (`lang="de"`), `noindex`, and describe what the site actually does: GitHub Pages hosting, no cookies, no third-party requests, settings only in localStorage. Update the privacy page when the site adds requests, storage or embeds.
