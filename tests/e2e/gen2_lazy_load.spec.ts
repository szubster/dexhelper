import { expect, test } from '@playwright/test';
import { clearStorage, initializeWithSave, waitForSync } from './test-utils';

test.describe('Gen 2 Lazy Load Features', () => {
  test.beforeEach(async ({ page }) => {
    // Clear storage properly and then load Gen 2 save
    await clearStorage(page);
    await initializeWithSave(page, 'tests/fixtures/crystal.sav');
  });

  test('should lazy load Gen 2 components on the dashboard without crashing', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (exception) => {
      errors.push(exception);
    });

    await page.goto('./dashboard');
    await waitForSync(page);

    const main = page.locator('main');
    // Verify concrete Gen 2 lazy dashboard widgets mounted inside <main>
    await expect(main.getByTestId('rtc-active-clock')).toBeVisible({ timeout: 10000 });
    await expect(main.getByText('SYS.GEN2_NARRATIVE_EVENTS', { exact: true })).toBeVisible();
    await expect(main.getByText(/SUDOWOODO/i).first()).toBeVisible();
    await expect(main.getByText('SYS.GEN2_IN_GAME_TRADES', { exact: true })).toBeVisible();
    await expect(main.getByText('SYS.MANUAL_BREEDING', { exact: true })).toBeVisible();
    await expect(main.getByTestId('tactical-skeleton-fallback')).toBeHidden();

    // Ensure Gen 3 dashboard widgets are not mounted
    await expect(main.getByText('SYS.BATTLE_FRONTIER', { exact: true })).toBeHidden();
    await expect(main.getByText('SYS.STATIC_ENCOUNTERS', { exact: true })).toBeHidden();
    await expect(main.getByText('SYS.TRICK_HOUSE', { exact: true })).toBeHidden();

    expect(errors).toEqual([]);
  });
});
