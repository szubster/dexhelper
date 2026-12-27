import { expect, test } from '@playwright/test';
import { clearStorage, initializeWithSave, waitForSync } from '../test-utils';

test.describe('Gen 3 Lazy Load Integration', () => {
  test.beforeEach(async ({ page }) => {
    // Clear storage properly and then load Gen 3 save
    await clearStorage(page);
    // Initialize with a Gen 3 save (Emerald)
    await initializeWithSave(page, 'tests/fixtures/emerald.sav');
  });

  test('should correctly lazy load and render Gen 3 dashboard components', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (exception) => {
      errors.push(exception);
    });

    await page.goto('./dashboard');
    await waitForSync(page);

    const main = page.locator('main');
    // Verify concrete Gen 3 lazy dashboard widgets mounted inside <main>
    await expect(main.getByTestId('rtc-active-clock')).toBeVisible({ timeout: 15000 });
    await expect(main.getByText('SYS.BATTLE_FRONTIER', { exact: true })).toBeVisible();
    await expect(main.getByText('SYS.STATIC_ENCOUNTERS', { exact: true })).toBeVisible();
    await expect(main.getByText('SYS.TRICK_HOUSE', { exact: true })).toBeVisible();
    await expect(main.getByText('SYS.GEN3_IN_GAME_TRADES', { exact: true })).toBeVisible();
    await expect(main.getByTestId('tactical-skeleton-fallback')).toBeHidden();

    // Ensure Gen 2 dashboard widgets are not mounted
    await expect(main.getByText('SYS.GEN2_NARRATIVE_EVENTS', { exact: true })).toBeHidden();
    await expect(main.getByText('SYS.GEN2_SAVINGS', { exact: true })).toBeHidden();
    await expect(main.getByText('SYS.SIGNAL_INTERCEPT', { exact: true })).toBeHidden();
    await expect(main.getByText('SYS.MANUAL_BREEDING', { exact: true })).toBeHidden();

    expect(errors).toEqual([]);
  });
});
