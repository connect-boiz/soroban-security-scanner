import { test, expect } from '@playwright/test';

const RTL_LOCALES = ['ar', 'he'] as const;
const LTR_LOCALES = ['en', 'fr', 'de'] as const;

const LOCALE_STORAGE_KEY = 'locale';

async function setLocale(page: import('@playwright/test').Page, locale: string) {
  await page.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key, value);
      document.cookie = `${key}=${value}; path=/`;
    },
    [LOCALE_STORAGE_KEY, locale]
  );
}

async function gotoApp(page: import('@playwright/test').Page, locale: string) {
  await setLocale(page, locale);
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.waitForLoadState('domcontentloaded');
}

test.describe('RTL layout support', () => {
  for (const locale of RTL_LOCALES) {
    test.describe(`locale: ${locale}`, () => {
      test.beforeEach(async ({ page }) => {
        await gotoApp(page, locale);
      });

      test('sets document direction to rtl', async ({ page }) => {
        const dir = await page.evaluate(() => document.documentElement.dir);
        expect(dir).toBe('rtl');

        const computedDirection = await page.evaluate(
          () => getComputedStyle(document.documentElement).direction
        );
        expect(computedDirection).toBe('rtl');
      });

      test('positions the sidebar on the right', async ({ page }) => {
        const sidebar = page.locator('[data-testid="sidebar"], aside, nav[aria-label]').first();
        await expect(sidebar).toBeVisible();

        const viewport = page.viewportSize();
        expect(viewport).not.toBeNull();

        const box = await sidebar.boundingBox();
        expect(box).not.toBeNull();

        if (box && viewport) {
          const sidebarCenter = box.x + box.width / 2;
          const viewportCenter = viewport.width / 2;
          expect(sidebarCenter).toBeGreaterThan(viewportCenter);
        }
      });

      test('flows content right-to-left', async ({ page }) => {
        const main = page.locator('main, [role="main"]').first();
        await expect(main).toBeVisible();

        const mainDirection = await main.evaluate(
          (el) => getComputedStyle(el).direction
        );
        expect(mainDirection).toBe('rtl');

        const flexContainer = page
          .locator('[data-testid="content-row"], [data-rtl-flex], .rtl-flex')
          .first();

        if (await flexContainer.count()) {
          const flexDirection = await flexContainer.evaluate(
            (el) => getComputedStyle(el).flexDirection
          );
          expect(['row-reverse', 'row']).toContain(flexDirection);
        }
      });

      test('right-aligns form labels', async ({ page }) => {
        const label = page.locator('label').first();

        if (await label.count()) {
          const textAlign = await label.evaluate(
            (el) => getComputedStyle(el).textAlign
          );
          expect(['right', 'start']).toContain(textAlign);
        }
      });

      test('mirrors directional arrow icons', async ({ page }) => {
        const arrowIcon = page
          .locator('[data-testid="directional-icon"], [data-rtl-icon], svg[data-directional="true"]')
          .first();

        if (await arrowIcon.count()) {
          const transform = await arrowIcon.evaluate(
            (el) => getComputedStyle(el).transform
          );
          // Mirrored icons use scaleX(-1), producing a matrix with a negative x scale.
          const isMirrored =
            transform !== 'none' &&
            /matrix\(-1/.test(transform.replace(/\s+/g, ''));
          expect(isMirrored).toBe(true);
        }
      });
    });
  }

  for (const locale of LTR_LOCALES) {
    test(`locale: ${locale} keeps ltr direction`, async ({ page }) => {
      await gotoApp(page, locale);

      const dir = await page.evaluate(() => document.documentElement.dir);
      expect(dir).toBe('ltr');

      const computedDirection = await page.evaluate(
        () => getComputedStyle(document.documentElement).direction
      );
      expect(computedDirection).toBe('ltr');
    });
  }
});