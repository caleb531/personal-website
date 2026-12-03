import assert from 'node:assert/strict';
import type { Page } from '@playwright/test';
import {
  test,
  expect,
  openPage,
  waitForPageReady,
  assertNavigationDestination,
  getPageSnapshot
} from './helpers/page';
import { contacts, navigation, routes } from './helpers/data';
import { assertCompleteProjectArchive, searchProjects } from './helpers/archive';
import { projects } from './helpers/data';

// The site routes we can visit without leaving the application
const internalNavigation = navigation.filter((entry) => entry.url.startsWith('/'));

// Read destination baselines in a separate page within this test's fresh
// context
async function getNavigationBaselines(
  context: import('@playwright/test').BrowserContext,
  destinations = ['/', ...internalNavigation.map((entry) => entry.url)]
) {
  // A comparison page is never shared between tests
  const comparison = await context.newPage();
  // Snapshots keyed by route for this journey only
  const result: Record<string, Awaited<ReturnType<typeof getPageSnapshot>>> = {};
  for (const route of destinations) {
    await openPage(comparison, route);
    result[route] = await getPageSnapshot(comparison);
  }
  await comparison.close();
  return result;
}

test.describe('Navigation', () => {
  test('should update pages through consecutive client navigations and preserve the document', async ({
    page,
    context
  }) => {
    // Independent direct-load content catches stale titles and outgoing content
    const expected = await getNavigationBaselines(context);
    await openPage(page, '/');
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-test-document', 'preserved');
    });
    for (const entry of internalNavigation) {
      await page
        .getByRole('navigation')
        .getByRole('link', { name: entry.title, exact: true })
        .click();
      await assertNavigationDestination(page, entry.url, expected[entry.url]);
      await expect(page.locator('html')).toHaveAttribute('data-test-document', 'preserved');
    }
    await page.locator('a[rel="home"]').click();
    await assertNavigationDestination(page, '/', expected['/']);
    await expect(page.locator('html')).toHaveAttribute('data-test-document', 'preserved');
  });

  test('should support browser Back and Forward', async ({ page, context }) => {
    // Both destinations come from the configured navigation
    const [first, second] = internalNavigation;
    // Direct-load baselines ensure history restores completed page content
    const expected = await getNavigationBaselines(context, [first.url, second.url]);
    await openPage(page, first.url);
    await page
      .getByRole('navigation')
      .getByRole('link', { name: second.title, exact: true })
      .click();
    await assertNavigationDestination(page, second.url, expected[second.url]);
    await page.goBack();
    await assertNavigationDestination(page, first.url, expected[first.url]);
    await page.goForward();
    await assertNavigationDestination(page, second.url, expected[second.url]);
  });

  test('should reload a nested page successfully', async ({ page }) => {
    await openPage(page, '/projects/');
    // Reload must also return a successful document response
    const response = await page.reload();
    expect(response?.ok()).toBe(true);
    await waitForPageReady(page);
    await assertCompleteProjectArchive(page);
    expect(await searchProjects(page, projects[0].title)).toContain(projects[0].id);
  });

  test('should open Privacy Policy from the footer', async ({ page }) => {
    await openPage(page, '/projects/');
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
    await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy Policy' }).click();
    await expect(page).toHaveURL('/privacy-policy/');
    await waitForPageReady(page);
    await expect(page.locator('.page-content > h2')).toBeInViewport();
    await expect(page.locator('main')).toContainText(/\S/);
  });

  test('should let keyboard users skip to main content', async ({ page }) => {
    await openPage(page, '/projects/');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/projects/#page');
    await expect(page.locator('#page')).toBeInViewport();
  });
});

test.describe('Mobile navigation', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // Confirm the menu closes after navigation, then reopen it to check the
  // current-page link; the closed menu has no links in the DOM
  async function assertMobileNavigationDestination(page: Page, route: string) {
    await expect(page).toHaveURL(route);
    await waitForPageReady(page);

    // The button that opens the menu on the destination page
    const toggle = page.getByRole('button', { name: 'Toggle Navigation' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#site-header-nav-list')).toHaveCount(0);
    await toggle.press('Enter');

    await assertNavigationDestination(page, route);
  }

  for (const entry of internalNavigation) {
    test(`should open the menu and navigate to ${entry.url}`, async ({ page }) => {
      await openPage(page, '/');
      await page.getByRole('button', { name: 'Toggle Navigation' }).click();
      await expect(page.getByRole('button', { name: 'Toggle Navigation' })).toHaveAttribute(
        'aria-expanded',
        'true'
      );
      await expect(page.locator('#site-header-nav-list')).toBeVisible();
      await page
        .getByRole('navigation')
        .getByRole('link', { name: entry.title, exact: true })
        .click();
      await assertMobileNavigationDestination(page, entry.url);
    });
  }

  test('should close the menu when focus leaves it', async ({ page }) => {
    await openPage(page, '/');
    await page.getByRole('button', { name: 'Toggle Navigation' }).click();
    await expect(page.locator('#site-header-nav-list')).toBeVisible();
    await page.locator('a[rel="home"]').focus();
    await expect(page.getByRole('button', { name: 'Toggle Navigation' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    await expect(page.locator('#site-header-nav-list')).toBeHidden();
  });

  test('should keep closed links out of the tab order and restore focus on Escape', async ({
    page
  }) => {
    await openPage(page, '/');
    // The button controls the links without moving focus when it opens
    const toggle = page.getByRole('button', { name: 'Toggle Navigation' });
    await toggle.focus();
    await page.keyboard.press('Tab');
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.closest('nav') === null))
      .toBe(true);

    await toggle.press('Space');
    await expect(page.locator('.site-header-nav a')).toHaveCount(navigation.length);
    // The menu uses the profile URL from the LinkedIn contact entry
    const linkedIn = contacts.find((contact) => contact.id === 'linkedin');
    assert.ok(linkedIn);
    await expect(
      page.getByRole('navigation').getByRole('link', { name: linkedIn.title, exact: true })
    ).toHaveAttribute('href', linkedIn.direct_url);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('navigation').getByRole('link').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#site-header-nav-list')).toBeHidden();

    await toggle.press('Enter');
    await expect(page.locator('#site-header-nav-list')).toBeVisible();
    await toggle.press('Enter');
    await expect(page.locator('#site-header-nav-list')).toBeHidden();
  });

  test('should navigate using the keyboard', async ({ page }) => {
    await openPage(page, '/');
    await page.getByRole('button', { name: 'Toggle Navigation' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#site-header-nav-list')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(
      page
        .getByRole('navigation')
        .getByRole('link', { name: internalNavigation[0].title, exact: true })
    ).toBeFocused();
    await page.keyboard.press('Enter');
    await assertMobileNavigationDestination(page, internalNavigation[0].url);
  });

  for (const route of routes) {
    test(`should render usable mobile page ${route}`, async ({ page }) => {
      await openPage(page, route);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('main')).toContainText(/\S/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true
      );
      await expect(page.getByRole('button', { name: 'Toggle Navigation' })).toBeInViewport();
      await page.getByRole('button', { name: 'Toggle Navigation' }).click();
      await expect(page.locator('#site-header-nav-list')).toBeVisible();
      if (route === '/' || route === '/projects/') {
        await page.getByRole('searchbox').fill(projects[0].title);
        await expect(page.getByRole('searchbox')).toHaveValue(projects[0].title);
        await page.getByRole('button', { name: 'Clear Search Query' }).click();
        await assertCompleteProjectArchive(page);
      }
    });
  }
});
