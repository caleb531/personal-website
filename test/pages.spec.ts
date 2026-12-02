import { test, expect, openPage, assertImagesLoaded } from './helpers/page';
import { routes, site } from './helpers/data';

for (const route of routes) {
  test(`should render meaningful content when opening ${route} directly`, async ({ page }) => {
    await openPage(page, route);
    await expect(page).toHaveTitle(/\S/);
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.title);
    // The main content and its first heading, independent of editable wording
    const main = page.getByRole('main');
    // The page's hero or interior heading
    const heading = main.getByRole('heading', { level: 2 }).first();
    await expect(main).toBeVisible();
    await expect(heading).toBeVisible();
    await expect(heading).toHaveText(/\S/);
    // Removing the current heading text checks for supporting visible content
    const title = await heading.innerText();
    await expect.poll(async () => (await main.innerText()).replace(title, '').trim()).toMatch(/\S/);
    if (route === '/') {
      // Supporting hero content may contain paragraphs, lists, or other blocks
      const hero = page.locator('.home-intro');
      await expect(hero).toBeVisible();
      await expect
        .poll(() =>
          hero.locator(':scope > :not(h2)').evaluateAll((nodes) =>
            nodes
              .map((node) => (node as HTMLElement).innerText ?? '')
              .join(' ')
              .trim()
          )
        )
        .toMatch(/\S/);
      await expect(hero.locator('.home-intro-photo')).toBeVisible();
      await assertImagesLoaded(page.getByRole('banner').locator('img:visible'));
    }
    // Project images are checked once in their archive and featured scenarios;
    // discover any other page images instead of assuming which pages have them
    const images = main.locator('img:not(.project img):visible');
    if (await images.count()) {
      await assertImagesLoaded(images);
    }
  });
}
