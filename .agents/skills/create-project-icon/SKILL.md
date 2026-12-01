---
name: create-project-icon
description: Create and visually verify an SVG icon for a project on this personal website. Use when asked to make a project icon or when inaugurate-project needs one.
---

# Create a project icon

1. Use the project ID supplied by the caller. For an existing project, take the ID from the basename of its `src/projects/*.md` file. For a new project with no supplied ID, derive a lowercase, hyphen-separated ID from its title. Use the project's purpose and any requested visual criteria to choose the design.
2. Inspect comparable icons in `src/images/projects/`. `jcanvas.svg` shows how simple shapes and strokes can represent a recognizable mark, and `cidr-brewer.svg` shows how to define and reuse repeated shapes with `<use>`.
3. Write the SVG to `src/images/projects/<project-id>.svg`. Follow these source conventions.

   - Start with `<svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">`. Omit the XML declaration and include `xmlns:xlink` even when the icon has no `<use>` elements.
   - Indent with two spaces and use self-closing tags for empty elements. Group related artwork and add XML comments that describe what each group depicts. Label standalone shapes or definitions where their purpose needs explanation.
   - Keep coordinates rounded to whole numbers where practical. Keep the precision needed for curves, alignment, and other geometry that visibly changes when rounded.
   - Use linear or radial gradients, or both, to give the artwork depth and polish. Put gradients and reusable shapes in `<defs>`, give them descriptive, project-prefixed IDs, and use `xlink:href` when referencing shapes with `<use>`.

4. Open the rendered icon with Chrome DevTools MCP. Use the site's project listing when the entry is available, or serve the standalone SVG over localhost and open it in Chrome. Inspect the artwork at full size and at the size it appears in the listing. Check that shapes, gradients, spacing, and edges render as intended and that the design matches the user's criteria. Fix any visual issues and inspect again. If Chrome DevTools MCP is unavailable or cannot render the icon, report that visual verification is incomplete.
