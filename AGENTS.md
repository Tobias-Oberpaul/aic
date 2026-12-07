# Working in this repository

Start at the [repository navigation](aic-website-documentation.md) and follow the affected area.

## Product Assistant

Follow [Product Assistant](product-assistant-documentation.md) for the installed skills and their scope.
Find the intended behavior in [central AIC requirements](https://github.com/Tobias-Oberpaul/ai-companion/blob/codex/project-structure/docs/requirements-documentation.md). Find the implementation
and its dependencies through [local documentation](site/README.md). For material
alternatives or rationale, start with the owning document and follow its linked
decision record when available. Access to the central requirements requires access
to the development repository. If unavailable, use confirmed requirements supplied
with the task and identify any gaps. Write new and updated project documentation in English.

Update affected requirements for intentional behavior changes. Keep implementation
notes beside the relevant resources, and capture consequential decisions with their
evidence and lifecycle status. After changes, run `npm run --silent docs:finish`
once from this checkout. See the repository documentation for the check scope.

## Website framework

Use React for the website application. The same component tree is prerendered and hydrated; shared design-system components own common UI. Keep firmware rendering and document helpers at explicit integration boundaries initialized after hydration. Keep all product copy in authored templates and rebuild generated pages.

Header dimensions, typography, navigation lines and spacing come only from the shared ProductHeader stylesheet. Do not introduce local header overrides. Compare actual consumer rendering with the DS test:header command after shared-header integration changes.

Use the DS DocumentationToc for contents navigation. Pass content section IDs and stable reader/article/header refs; do not implement a local sidebar, marker tracker or responsive TOC CSS. Article content may have product-specific formatting, while the common reader and TOC geometry stay in the DS.

Use ds-prose, shared code-block controls and the canonical website-content.css recipes for content UI. Do not define local typography, table, code panel or button variants. Validate all published routes, including interactive states, when integrating shared styles.
