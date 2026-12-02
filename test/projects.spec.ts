import assert from 'node:assert/strict';
import {
  test,
  expect,
  openPage,
  assertImagesLoaded,
  assertNavigationDestination
} from './helpers/page';
import { projects, columns, navigation, projectGroups } from './helpers/data';
import {
  getProjectArchive,
  getProjectSearchInput,
  getRenderedProjectIds,
  searchProjects,
  assertProjectResultCount,
  assertCompleteProjectArchive,
  assertProjectCards,
  getUnmatchedProjectQuery
} from './helpers/archive';
import { filterProjects } from '../src/routes/projects/projectSearch.ts';

for (const route of ['/', '/projects/']) {
  test.describe(`${route} archive integration`, () => {
    test.beforeEach(async ({ page }) => {
      await openPage(page, route);
    });

    test('should show the complete archive, update results, and preserve search on Enter', async ({
      page
    }) => {
      await assertCompleteProjectArchive(page);
      // A source-derived title checks that typing reaches the real archive
      const project = projects[0];
      assert.ok(project, 'Archive integration requires a source project');
      // The IDs remain unchanged when the search form is submitted
      const filtered = await searchProjects(page, project.title);
      expect(filtered).toContain(project.id);
      await getProjectSearchInput(page).press('Enter');
      await expect(page).toHaveURL(route);
      await expect(getProjectSearchInput(page)).toHaveValue(project.title);
      expect(await getRenderedProjectIds(page)).toEqual(filtered);
      expect(await searchProjects(page, getUnmatchedProjectQuery())).toEqual([]);
      await searchProjects(page, '   ');
      await assertCompleteProjectArchive(page);
    });

    test('should clear search with the pointer and retain input focus', async ({ page }) => {
      await searchProjects(page, getUnmatchedProjectQuery());
      // The clear icon is only displayed while the input contains text
      const clear = getProjectArchive(page).getByRole('button', { name: 'Clear Search Query' });
      await assertImagesLoaded(clear.locator('img:visible'));
      await clear.click();
      await expect(getProjectSearchInput(page)).toHaveValue('');
      await assertCompleteProjectArchive(page);
      await expect(clear).toBeHidden();
      await expect(getProjectSearchInput(page)).toBeFocused();
    });

    test('should clear search using the keyboard', async ({ page }) => {
      await searchProjects(page, getUnmatchedProjectQuery());
      await getProjectArchive(page).getByRole('button', { name: 'Clear Search Query' }).focus();
      await page.keyboard.press('Enter');
      await expect(getProjectSearchInput(page)).toHaveValue('');
      await assertCompleteProjectArchive(page);
      await expect(getProjectSearchInput(page)).toBeFocused();
    });

    test('should settle on the latest query during rapid changes', async ({ page }) => {
      // The real filter supplies expected IDs; fixture tests verify its rules
      const final = projects.at(-1)?.title;
      assert.ok(final, 'Archive integration requires a source project title');
      // Waiting for a different final set exposes unfinished outgoing cards
      const expected = filterProjects(projects, final)
        .map((project) => project.id)
        .sort();
      await getProjectSearchInput(page).fill(getUnmatchedProjectQuery());
      await getProjectSearchInput(page).fill('');
      await getProjectSearchInput(page).fill(final);
      await expect.poll(() => getRenderedProjectIds(page)).toEqual(expected);
      await assertProjectResultCount(page);
    });

    test('should reset search after leaving and returning', async ({ page }) => {
      await searchProjects(page, getUnmatchedProjectQuery());
      // Choose a configured header destination outside either archive route
      const away = navigation.find((entry) => entry.url !== '/projects/');
      assert.ok(away, 'Expected a header destination outside the project archive');
      await page
        .getByRole('navigation')
        .getByRole('link', { name: away.title, exact: true })
        .click();
      await assertNavigationDestination(page, away.url);
      await page.locator(route === '/' ? 'a[rel="home"]' : `nav a[href="${route}"]`).click();
      await assertNavigationDestination(page, route);
      await expect(getProjectSearchInput(page)).toHaveValue('');
      await assertCompleteProjectArchive(page);
    });
  });
}

test.describe('Shared project rendering', () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page, '/projects/');
  });

  test('should render every project’s source text, destination, tags, and decoded icon', async ({
    page
  }) => {
    test.setTimeout(60_000);
    await assertCompleteProjectArchive(page);
    await assertProjectCards(page, getProjectArchive(page), projects);
    await assertImagesLoaded(getProjectArchive(page).locator('img:visible'));
  });

  test('should render projects under their configured categories', async ({ page }) => {
    // Only source categories with projects should render a panel
    const populated = columns
      .flat()
      .filter((category) => projects.some((project) => project.category === category.id));
    await expect(getProjectArchive(page).locator('.project-category')).toHaveCount(
      populated.length
    );
    for (const category of populated) {
      // Locate the category by its configured accessible heading
      const group = getProjectArchive(page)
        .locator('.project-category')
        .filter({
          has: page.getByRole('heading', { name: category.title, exact: true })
        });
      await expect(group).toHaveCount(1);
      expect(
        (
          await group
            .locator('[data-entry-id]')
            .evaluateAll((cards) => cards.map((card) => card.getAttribute('data-entry-id')))
        ).sort()
      ).toEqual(
        projects
          .filter((project) => project.category === category.id)
          .map((project) => project.id)
          .sort()
      );
    }
  });

  test('should respect configured category and pinned-project ordering', async ({ page }) => {
    for (const [index, column] of columns.entries()) {
      // Check column order and configured prefixes/suffixes, not a second sort
      const rendered = getProjectArchive(page).locator('.project-category-column').nth(index);
      // Empty categories are intentionally absent from the application
      const populated = column.filter((category) =>
        projects.some((project) => project.category === category.id)
      );
      await expect(rendered.getByRole('heading', { level: 3 })).toHaveText(
        populated.map((category) => category.title)
      );
      for (const category of populated) {
        // The category whose project order is being checked
        const group = rendered
          .locator('.project-category')
          .filter({ has: page.getByRole('heading', { name: category.title, exact: true }) });
        // IDs in the actual rendered order
        const actual = await group
          .locator('[data-entry-id]')
          .evaluateAll((cards) => cards.map((card) => card.getAttribute('data-entry-id')));
        // Configured projects that currently belong to this category
        const members = projects
          .filter((project) => project.category === category.id)
          .map((project) => project.id);
        // Pinned projects must occupy the configured prefix
        const top = (category.topProjects ?? []).filter((id) => members.includes(id));
        // Demoted projects must occupy the configured suffix
        const bottom = (category.bottomProjects ?? []).filter((id) => members.includes(id));
        expect(actual.slice(0, top.length)).toEqual(top);
        if (bottom.length) {
          expect(actual.slice(-bottom.length)).toEqual(bottom);
        }
      }
    }
  });

  test('should stretch the title link over its icon', async ({ page }) => {
    // Any source project can exercise the shared card's stretched link
    const project = projects[0];
    assert.ok(project, 'Stretched-link coverage requires a source project');
    // The icon must hit the same destination as the title anchor
    const card = getProjectArchive(page).locator(`[data-entry-id="${project.id}"]`);
    // The visible icon whose center lies inside the stretched anchor
    const icon = card.locator('.entry-image');
    await icon.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        icon.evaluate((node) => {
          // Hit-test the icon's center rather than navigating externally
          const { x, y, width, height } = node.getBoundingClientRect();
          return document
            .elementFromPoint(x + width / 2, y + height / 2)
            ?.closest('a')
            ?.getAttribute('href');
        })
      )
      .toBe(project.direct_url);
  });
});

test('should keep authored description links clickable', async ({ page }) => {
  await openPage(page, '/projects/');
  // Check optional inline links together in one fresh page
  for (const project of projects.filter((entry) => entry.description.includes('<a '))) {
    // Read expected destinations from parsed HTML without inserting it live
    const links = await page.evaluate((html) => {
      // The template keeps authored HTML inert while reading link attributes
      const template = document.createElement('template');
      template.innerHTML = html;
      return [...template.content.querySelectorAll('a')].map((link) => link.getAttribute('href'));
    }, project.description);
    // Scope to this source entry, independently of its editable title
    const rendered = getProjectArchive(page).locator(
      `[data-entry-id="${project.id}"] .entry-desc a`
    );
    await expect(rendered).toHaveCount(links.length);
    for (const [index, href] of links.entries()) {
      assert.ok(href, `Expected a description link destination for ${project.id}`);
      await expect(rendered.nth(index)).toHaveAttribute('href', href);
      await rendered.nth(index).click({ trial: true });
    }
  }
});

test('should keep configured featured groups unchanged while searching and clearing', async ({
  page
}) => {
  await openPage(page, '/');
  await expect(page.locator('.project-group')).toHaveCount(projectGroups.length);
  await expect(page.locator('.project-group').getByRole('heading', { level: 2 })).toHaveText(
    projectGroups.map((group) => group.title)
  );
  for (const group of projectGroups) {
    // Group IDs give each configured panel its accessible name
    const region = page
      .locator('.project-group')
      .filter({ has: page.locator(`[id="${group.id}"]`) });
    // Resolve source entries in configured order, as the homepage contract does
    const entries = group.projects.flatMap((id) => projects.filter((project) => project.id === id));
    await expect(region.getByRole('heading', { level: 2 })).toHaveText(group.title);
    await expect(region.locator('[data-entry-id]')).toHaveCount(entries.length);
    expect(
      await region
        .locator('[data-entry-id]')
        .evaluateAll((cards) => cards.map((card) => card.getAttribute('data-entry-id')))
    ).toEqual(entries.map((project) => project.id));
    await assertProjectCards(page, region, entries);
    if (entries.length) {
      await assertImagesLoaded(region.locator('img:visible'));
    }
  }
  // Snapshot IDs and text from the validated groups to detect search leakage
  const before = await page.locator('.project-group').evaluateAll((groups) =>
    groups.map((group) => ({
      text: group.textContent,
      ids: [...group.querySelectorAll('[data-entry-id]')].map((card) =>
        card.getAttribute('data-entry-id')
      )
    }))
  );
  await searchProjects(page, getUnmatchedProjectQuery());
  expect(
    await page.locator('.project-group').evaluateAll((groups) =>
      groups.map((group) => ({
        text: group.textContent,
        ids: [...group.querySelectorAll('[data-entry-id]')].map((card) =>
          card.getAttribute('data-entry-id')
        )
      }))
    )
  ).toEqual(before);
  await getProjectArchive(page).getByRole('button', { name: 'Clear Search Query' }).click();
  await assertCompleteProjectArchive(page);
  await expect(getProjectSearchInput(page)).toBeFocused();
  expect(
    await page.locator('.project-group').evaluateAll((groups) =>
      groups.map((group) => ({
        text: group.textContent,
        ids: [...group.querySelectorAll('[data-entry-id]')].map((card) =>
          card.getAttribute('data-entry-id')
        )
      }))
    )
  ).toEqual(before);
});
