import { expect, test } from '@playwright/test';
import { clearStorage, initializeWithSave } from './test-utils';

const DESKTOP_VIEWPORTS = [
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

test.describe('AppHeader responsive bounds (Gen 3)', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
    await initializeWithSave(page, 'tests/fixtures/emerald.sav');
  });

  for (const vp of DESKTOP_VIEWPORTS) {
    test(`keeps all Gen 3 header controls inside ${vp.width}x${vp.height} viewport`, async ({ page }) => {
      await page.setViewportSize(vp);

      const header = page.locator('header');
      await expect(header).toBeVisible();

      const metrics = await header.evaluate((el) => {
        const headerRect = el.getBoundingClientRect();
        const clipped: string[] = [];

        for (const ctrl of el.querySelectorAll('a, button')) {
          const r = ctrl.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if (r.left < headerRect.left - 1 || r.right > headerRect.right + 1 || r.right > window.innerWidth + 1) {
            clipped.push(
              `${ctrl.getAttribute('aria-label') || ctrl.textContent?.trim() || ctrl.tagName} (${Math.round(r.left)}..${Math.round(r.right)} vs ${Math.round(headerRect.right)}/${window.innerWidth})`,
            );
          }
        }

        return {
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          clipped,
        };
      });

      expect(metrics.scrollWidth, 'header should not overflow horizontally').toBeLessThanOrEqual(
        metrics.clientWidth + 1,
      );
      expect(metrics.clipped, 'header controls should not clip past viewport edge').toEqual([]);
    });
  }
});
