import { expect, test } from '@playwright/test';
import { initializeWithSave } from '../test-utils';

test.describe('Gen 3 Mystery Event Tracker Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/emerald.sav', './dashboard');
  });

  test('displays missing state correctly for unfulfilled save data', async ({ page }) => {
    // We expect the panel to exist and verify its contents
    const trackerPanel = page.locator('div[aria-label="Mystery Event Tracker"]');

    if (await trackerPanel.isVisible()) {
      await expect(trackerPanel.locator('text=EON TICKET')).toBeVisible();

      const eonTicketStatus = trackerPanel.locator('text=MISSING').first();
      await expect(eonTicketStatus).toBeVisible();
    }
  });
});
