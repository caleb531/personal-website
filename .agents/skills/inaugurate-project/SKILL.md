---
name: inaugurate-project
description: Add a new project to this personal website from a user-supplied title, URL, category, and description. Reuse the project's SVG if it exists or create one with create-project-icon.
---

# Inaugurate a project

1. Require a user-supplied title, URL, category, and description. Read `categoriesByColumn` in `src/data/projects.json` and resolve the supplied category to an existing category ID. Ask for any missing fields together. If the category is missing, unknown, or ambiguous, ask the user to choose from the configured categories.
2. Use the user's project ID if supplied. Otherwise, check for an existing icon for the project and use its basename when the match is clear. If there is no match, derive a lowercase, hyphen-separated ID from the title using the same filename style as the entries in `src/projects/`. If the ID already belongs to a Markdown entry, flag the conflict before writing.
3. Check for `src/images/projects/<project-id>.svg`. Reuse it when it exists. Otherwise follow [create-project-icon](../create-project-icon/SKILL.md) with the chosen ID, the project details, and any icon criteria the user supplied. Complete the icon's Chrome verification as directed there.
4. Write `src/projects/<project-id>.md` as a frontmatter-only file with `title`, `direct_url`, `category`, and `description` between `---` delimiters. Map the URL to `direct_url` and write the configured category ID under `category`. Quote or escape YAML values as needed to preserve the supplied text. The loader in `src/lib/entries.server.ts` discovers projects and pairs icons by filename.
5. Verify that both files exist and their basenames exactly match the chosen project ID. Parse the YAML to confirm that the title, URL, and description match the supplied values and that the category ID corresponds to the user's choice. Confirm that the icon depicts the intended project and meets any supplied criteria. Report any verification that remains incomplete.
