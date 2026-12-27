import { expect, test } from '@playwright/test';
import { GEN3_EMERALD_VARS_OFFSET, GEN3_RS_VARS_OFFSET } from '../../src/engine/saveParser/gen3/offsets';
import { GEN3_ASH_VAR_RELATIVE_OFFSET } from '../../src/engine/saveParser/parsers/gen3';
import { patchGen3Save } from '../helpers/savPatcher';
import { clearStorage, initializeWithSave } from './test-utils';

function u16le(value: number): [number, number] {
  return [value & 0xff, (value >> 8) & 0xff];
}

test.describe('Gen 3 Volcanic Ash UI', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('should render Volcanic Ash count when present in Gen 3 save in assistant view', async ({ page }) => {
    const patched = patchGen3Save('tests/fixtures/emerald.sav', {
      gameVersion: 'emerald',
      saveBlock1Writes: [
        { logicalOffset: GEN3_EMERALD_VARS_OFFSET + GEN3_ASH_VAR_RELATIVE_OFFSET, bytes: u16le(8500) },
      ],
    });
    await initializeWithSave(page, patched);

    await page.goto('./assistant');

    await expect(page.getByText(/AI Assistant/i)).toBeVisible();

    await page.getByRole('button', { name: /Toggle Debug Mode/i }).click();

    await expect(page.getByText('ASH.CNT')).toBeVisible();
    await expect(page.getByText('Volcanic Ash')).toBeVisible();
    await expect(page.getByText('8500')).toBeVisible();
  });

  test('should not crash if volcanic ash is 0 in assistant view', async ({ page, isMobile }) => {
    const patched = patchGen3Save('tests/fixtures/ruby-vithuang.sav', {
      gameVersion: 'ruby',
      saveBlock1Writes: [{ logicalOffset: GEN3_RS_VARS_OFFSET + GEN3_ASH_VAR_RELATIVE_OFFSET, bytes: u16le(0) }],
    });
    await initializeWithSave(page, patched);
    await page.goto('./assistant');

    await expect(page.getByText(/AI Assistant/i)).toBeVisible();

    if (isMobile) {
      await page.getByRole('button', { name: /Toggle Debug Mode/i }).dispatchEvent('click');
    } else {
      await page.getByRole('button', { name: /Toggle Debug Mode/i }).click();
    }

    await expect(page.getByText('ASH.CNT')).toBeVisible();
    await expect(page.getByText('Volcanic Ash')).toBeVisible();
    await expect(page.getByText('0', { exact: true })).toBeVisible();
  });

  test('should render Volcanic Ash Tracker in dashboard with craftable items', async ({ page }) => {
    const patched = patchGen3Save('tests/fixtures/emerald.sav', {
      gameVersion: 'emerald',
      saveBlock1Writes: [
        { logicalOffset: GEN3_EMERALD_VARS_OFFSET + GEN3_ASH_VAR_RELATIVE_OFFSET, bytes: u16le(8500) },
      ],
    });
    await initializeWithSave(page, patched);

    await page.goto('./dashboard');

    await expect(page.getByText('VOLCANIC ASH TRACKER')).toBeVisible();

    await expect(page.getByTestId('ash-count')).toHaveText('8,500');

    // With 8,500 ash, all items (max 8,000 for Pretty Desk) are craftable
    await expect(page.getByText(/Need \d+/i)).toBeHidden();

    await expect(page.getByText('Blue Flute', { exact: true })).toBeVisible();
    await expect(page.getByText('Pretty Desk', { exact: true })).toBeVisible();
  });

  test('should correctly show uncraftable items if volcanic ash is low', async ({ page }) => {
    const patched = patchGen3Save('tests/fixtures/ruby-vithuang.sav', {
      gameVersion: 'ruby',
      saveBlock1Writes: [{ logicalOffset: GEN3_RS_VARS_OFFSET + GEN3_ASH_VAR_RELATIVE_OFFSET, bytes: u16le(0) }],
    });
    await initializeWithSave(page, patched);

    await page.goto('./dashboard');

    await expect(page.getByText('VOLCANIC ASH TRACKER')).toBeVisible();

    await expect(page.getByTestId('ash-count')).toHaveText('0');

    await expect(page.getByText('Need 250')).toBeVisible(); // Blue Flute is 250
    await expect(page.getByText('Need 8000')).toBeVisible(); // Pretty Desk is 8000
  });
});
