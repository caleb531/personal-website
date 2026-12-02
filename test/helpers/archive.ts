import type { Locator, Page } from '@playwright/test';
import { filterProjects, getProjectTagLabels } from '../../src/routes/projects/projectSearch.ts';
import type { ProjectEntry } from '../../src/routes/types.ts';
import { projects } from './data';
import { expect } from './page';

// Scope archive assertions to the catalog below any featured groups
export function getProjectArchive(page: Page) {
  return page.locator('.project-archive');
}

// Return a locator for the archive's search input using its searchbox role
export function getProjectSearchInput(page: Page) {
  return getProjectArchive(page).getByRole('searchbox');
}

// Return sorted card IDs so comparisons don't depend on display order;
// outgoing cards remain in this list until their transitions have finished
export async function getRenderedProjectIds(page: Page) {
  return (
    await getProjectArchive(page)
      .locator('.project[data-entry-id]')
      .evaluateAll((cards) => cards.map((card) => card.getAttribute('data-entry-id')))
  ).sort();
}

// Check the displayed count against the cards; an empty archive must show
// its empty message and remove its category panels
export async function assertProjectResultCount(page: Page) {
  // The count after the caller has waited for the expected card IDs
  const total = (await getRenderedProjectIds(page)).length;
  await expect(getProjectArchive(page).locator('.project-search-result-count')).toHaveText(
    total ? `Showing ${total} ${total === 1 ? 'project' : 'projects'}` : 'No Matching Projects'
  );
  if (!total) {
    await expect(getProjectArchive(page).locator('.project-category')).toHaveCount(0);
  }
}

// Type a query and wait for the real filter's results to reach the DOM;
// fixture tests check the filter's rules independently of this UI check
export async function searchProjects(page: Page, value: string) {
  // The IDs that the application's filter should supply to the archive
  const expected = filterProjects(projects, value)
    .map((project) => project.id)
    .sort();
  await getProjectSearchInput(page).fill(value);
  await expect.poll(() => getRenderedProjectIds(page)).toEqual(expected);
  await assertProjectResultCount(page);
  return getRenderedProjectIds(page);
}

// Check every Markdown project appears exactly once, with no extra cards,
// and that the displayed count matches the complete archive
export async function assertCompleteProjectArchive(page: Page) {
  await expect
    .poll(() => getRenderedProjectIds(page))
    .toEqual(projects.map((project) => project.id).sort());
  await assertProjectResultCount(page);
}

// Return a query absent from the real searchable data, including tag labels
export function getUnmatchedProjectQuery() {
  // Extend the token if an author happens to use it in searchable content
  let query = 'zzunmatchedqueryzz';
  while (filterProjects(projects, query).length) {
    query += 'z';
  }
  return query;
}

// Check all card text, destinations, visibility, tags, and icon identities in
// batches; decode and lazy-loading checks are performed separately
export async function assertProjectCards(page: Page, scope: Locator, entries: ProjectEntry[]) {
  // Normalize parsed HTML inside detached templates, never the live document
  const expected = await page.evaluate(
    (source) =>
      source
        .map((project) => {
          // The inert template used to read this description's rendered text
          const template = document.createElement('template');
          template.innerHTML = project.description;
          return {
            id: project.id,
            title: project.title.replace(/\s+/g, ' ').trim(),
            description: (template.content.textContent ?? '').replace(/\s+/g, ' ').trim(),
            href: project.direct_url,
            tags: project.labels,
            visible: true,
            iconMatchesEntry: true
          };
        })
        .sort((a, b) => a.id.localeCompare(b.id)),
    entries.map((project) => ({ ...project, labels: getProjectTagLabels(project) }))
  );
  await expect
    .poll(() =>
      scope.locator('.project').evaluateAll((cards) =>
        cards
          .map((card) => {
            // The card's independently addressable pieces of rendered content
            const title = card.querySelector('.entry-title');
            // The optional description, which must be visible when present
            const description = card.querySelector('.entry-desc');
            // The loaded or lazy image URL identifies the source SVG
            const image = card.querySelector('img');
            // Vite adds a hash after the source entry's basename
            const filename = image ? new URL(image.src).pathname.split('/').pop() : undefined;
            return {
              id: card.getAttribute('data-entry-id'),
              title: title?.textContent?.replace(/\s+/g, ' ').trim(),
              description: (description?.textContent ?? '').replace(/\s+/g, ' ').trim(),
              href: title?.querySelector('a')?.getAttribute('href'),
              tags: [...card.querySelectorAll('.project-tags li')].map((tag) =>
                tag.textContent?.trim()
              ),
              visible:
                card.checkVisibility() &&
                title?.checkVisibility() === true &&
                (!description || description.checkVisibility()),
              iconMatchesEntry:
                filename?.startsWith(`${card.getAttribute('data-entry-id')}.`) === true &&
                filename.endsWith('.svg')
            };
          })
          .sort((a, b) => (a.id ?? '').localeCompare(b.id ?? ''))
      )
    )
    .toEqual(expected);
}
