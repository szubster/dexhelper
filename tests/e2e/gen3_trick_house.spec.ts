import { expect, test } from '@playwright/test';
import {
  VAR_TRICK_HOUSE_ENTRANCE_STATE_OFFSET,
  VAR_TRICK_HOUSE_LEVEL_OFFSET,
  VAR_TRICK_HOUSE_PUZZLE_2_STATE_OFFSET,
  VAR_TRICK_HOUSE_PUZZLE_3_STATE_OFFSET,
  VAR_TRICK_HOUSE_PUZZLE_8_STATE_OFFSET,
} from '../../src/engine/saveParser/gen3/trickHouse/parser';
import { patchGen3Save } from '../helpers/savPatcher';
import { clearStorage, initializeWithSave, waitForSync } from './test-utils';

function u16le(value: number): [number, number] {
  return [value & 0xff, (value >> 8) & 0xff];
}

test.describe('Gen 3 Trick House E2E', () => {
  test('should display trick house component and specific values for Emerald save', async ({ page }) => {
    await clearStorage(page);
    await initializeWithSave(page, 'tests/fixtures/emerald.sav');

    await page.goto('./dashboard');
    await waitForSync(page);

    const panel = page.locator('.tactical-panel').filter({ hasText: 'TRICK HOUSE' });
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('TRICK HOUSE');
    await expect(panel).toContainText('LEVEL');
    await expect(panel).toContainText('ENTRANCE STATE');
    await expect(panel).toContainText('PUZZLE1');
  });

  test('should display patched Trick House puzzle states from stitched SaveBlock1 Section 2', async ({ page }) => {
    await clearStorage(page);
    const patched = patchGen3Save('tests/fixtures/emerald.sav', {
      gameVersion: 'emerald',
      saveBlock1Writes: [
        { logicalOffset: VAR_TRICK_HOUSE_LEVEL_OFFSET, bytes: u16le(3) },
        { logicalOffset: VAR_TRICK_HOUSE_ENTRANCE_STATE_OFFSET, bytes: u16le(2) },
        { logicalOffset: VAR_TRICK_HOUSE_PUZZLE_2_STATE_OFFSET, bytes: u16le(2) },
        { logicalOffset: VAR_TRICK_HOUSE_PUZZLE_3_STATE_OFFSET, bytes: u16le(1) },
        { logicalOffset: VAR_TRICK_HOUSE_PUZZLE_8_STATE_OFFSET, bytes: u16le(2) },
      ],
    });
    await initializeWithSave(page, patched);

    await page.goto('./dashboard');
    await waitForSync(page);

    const panel = page.locator('.tactical-panel').filter({ hasText: 'TRICK HOUSE' });
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('LEVEL>>3');
    await expect(panel).toContainText('ENTRANCE STATE>>2');
    await expect(panel).toContainText('PUZZLE2>>2');
    await expect(panel).toContainText('PUZZLE3>>1');
    await expect(panel).toContainText('PUZZLE8>>2');
  });
});
