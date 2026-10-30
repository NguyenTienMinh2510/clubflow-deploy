# Project rules — ChốtĐơn PA#2

## Context and stack
- Three static HTML pages derived from the seller flow in `docs/pa1/` and `docs/pa1/PROPOSAL.md` section 6. Proposed filenames: `index.html`, `orders.html`, `summary.html`; team confirmation pending.
- Proposed stack: plain HTML and one shared CSS file (`style.css`), no framework or build step. Confirm with the team before implementation and update this file if the team chooses otherwise.
- Proposed mobile-first breakpoints: 768 px and 1024 px. Test viewport widths 360, 768, and 1280 px regardless of breakpoints.
- Proposed spacing scale: 4, 8, 12, 16, 24, 32, 48, 64 px via CSS custom properties. Use a consistent palette and verify 4.5:1 text and button contrast.

## Always
- Preserve the three PA#1 screens and explain every visible difference in `PROTOTYPE.md`. Display realistic static data, including a long item; keep the sample data consistent across pages.
- Pages open directly from the folder. Use relative links to existing files for main-flow navigation; use `<a href>` or form submit with `action` as appropriate. All content remains available with JavaScript disabled.
- Use responsive, mobile-first CSS and a viewport meta tag. At 360 px standalone buttons and links are at least 44 px tall. A table may scroll inside its own wrapper; do not clip its contents.
- Use semantic landmarks, one `h1`, logical heading levels, visible labels for inputs, suitable `alt`, and buttons for actions. Use at least 16 px body text.
- Validate each page with W3C by file upload, check accessibility and contrast, test 360/768/1280 px with JavaScript off, capture nine full-page screenshots, and retain results in `checks/` and `screenshots/`.
- Track AI prompts and decisions honestly in the brief and AI logs; never claim checks, team agreement, or business functionality that did not occur.

## Never
- Do not add JavaScript frameworks, dependencies, a build requirement, or a second CSS framework without team agreement; no Tailwind CDN script.
- Do not use fixed-width layouts that cause overflow, `overflow-x: hidden` to hide cut-off content, or `!important` in our CSS.
- Do not use JavaScript-only main-flow navigation, placeholder `#` links for the main flow, absolute root links, or links to missing files.
- Do not claim a static mockup saves data, processes orders, charges payments, or exports CSV. Explain out-of-scope controls in `PROTOTYPE.md`.
- Do not overwrite another member's work, fabricate evidence, or rewrite Git history. Do not commit credentials or `node_modules`.

## Front-end design skills
- For UI layout, visual choices, accessibility, and responsive review, use `ui-ux-pro-max` when it is available. Consult the relevant accessibility, responsive, typography, and color guidance; apply it to the existing PA#1 seller screens and their actual content.
- `design-taste-frontend` targets public-facing pages, not dashboards or app screens. Use it only if a later task actually involves a public-facing page within its scope; do not apply its landing-page workflow to these three seller screens.
- If a named skill is unavailable, say so and use the project's established design rules instead. Skill advice never overrides the rubric, the team's agreed rules, the existing wireframes, or the static no-JavaScript requirement.
- Keep the interface consistent across all three screens, with clear visual hierarchy, readable Vietnamese text, visible keyboard focus, sufficient contrast, and mobile-first layouts. Avoid decorative redesigns that obscure the workflow or introduce unapproved dependencies.
- Review actual rendered pages and screenshots at 360, 768, and 1280 px with JavaScript disabled. Document visual changes from PA#1 in `PROTOTYPE.md` and record actual prompts and checks in the AI log.
