import { expect, test } from '@playwright/test';
import {
  ITEM_SHOAL_SALT,
  ITEM_SHOAL_SHELL,
  ITEMS_POCKET_OFFSET_RS,
  POKE_NEWS_SECTION3_OFFSET_RS,
  TV_SHOWS_SECTION3_OFFSET_RS,
  TVSHOW_MASS_OUTBREAK,
} from '../../../src/engine/saveParser/parsers/gen3';
import { patchGen3Save } from '../../helpers/savPatcher';
import { clearStorage, initializeWithSave, waitForSync } from '../test-utils';

/**
 * Patches `ruby-vithuang-2.sav` (securityKey === 0) via shared `savPatcher` with:
 * - 4 Shoal Salts (0x02e) + 4 Shoal Shells (0x02f) in Section 1 Items pocket
 * - Active Seedot Mass Outbreak (Route 102, Lv. 3, 50%, 2d, Bide/Harden) + Active Slateport Sale in Section 3
 */
function buildPatchedHoennSwarmAndShoalSave(): Uint8Array {
  const items = new Uint8Array(8);
  const itemsView = new DataView(items.buffer);
  itemsView.setUint16(0, ITEM_SHOAL_SALT, true);
  itemsView.setUint16(2, 4, true);
  itemsView.setUint16(4, ITEM_SHOAL_SHELL, true);
  itemsView.setUint16(6, 4, true);

  const swarmSlot = new Uint8Array(36);
  const swarmView = new DataView(swarmSlot.buffer);
  swarmView.setUint8(0x00, TVSHOW_MASS_OUTBREAK);
  swarmView.setUint8(0x01, 1); // active
  swarmView.setUint16(0x04, 117, true); // Bide
  swarmView.setUint16(0x06, 106, true); // Harden
  swarmView.setUint16(0x0c, 273, true); // Seedot (see DH-33 for Gen 3 internal species table)
  swarmView.setUint8(0x10, 17); // Route 102 mapId
  swarmView.setUint8(0x11, 0); // mapGroup 0
  swarmView.setUint8(0x13, 50); // 50% encounter rate
  swarmView.setUint8(0x14, 3); // Lv. 3
  swarmView.setUint16(0x16, 2, true); // 2 days remaining

  return patchGen3Save('tests/fixtures/ruby-vithuang-2.sav', {
    gameVersion: 'ruby',
    sectionWrites: [
      { sectionId: 1, offsetInSection: ITEMS_POCKET_OFFSET_RS, bytes: items },
      { sectionId: 3, offsetInSection: TV_SHOWS_SECTION3_OFFSET_RS, bytes: swarmSlot },
      { sectionId: 3, offsetInSection: POKE_NEWS_SECTION3_OFFSET_RS, bytes: [1, 2, 0, 0] },
    ],
  });
}

test.describe('Gen 3 ADR-025 Time Override, Shoal Cave & TV/Swarms Dashboard E2E', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('ignores 48-byte RTC footer on Emerald and drives Shoal Cave tide + TV reference live via Time Override', async ({
    page,
  }) => {
    await initializeWithSave(page, 'tests/fixtures/saves/gen3/emerald_vithuang_rtc.sav');
    await page.goto('./dashboard');
    await waitForSync(page);

    const timeOverridePanel = page.getByLabel('RTC Time Override Controls');
    const shoalSection = page.getByTestId('shoal-cave-section');
    const tvDashboard = page.getByTestId('gen3-tv-swarms-dashboard');

    await expect(timeOverridePanel).toBeVisible();
    await expect(shoalSection).toBeVisible();
    await expect(tvDashboard).toBeVisible();
    await expect(page.getByTestId('shoal-tide-source')).toHaveText('[HOST CLOCK]');

    // High Tide (10:00 -> High, 5h 0m) -> Low Tide (16:00 -> Low, 5h 0m) + Friday -> Reset
    await page.getByTestId('rtc-time-input').fill('10:00');
    await page.getByRole('button', { name: 'Apply Time' }).click();
    await expect(page.getByTestId('shoal-tide-source')).toHaveText('[MANUAL OVERRIDE]');
    await expect(shoalSection.getByText('High', { exact: true })).toBeVisible();
    await expect(shoalSection.getByText('5h 0m')).toBeVisible();

    await page.getByTestId('rtc-time-input').fill('16:00');
    await page.getByRole('button', { name: 'Apply Time' }).click();
    await page.getByTestId('rtc-day-input').selectOption('Friday');
    await expect(shoalSection.getByText('Low', { exact: true })).toBeVisible();
    await expect(page.getByTestId('rtc-active-clock')).toContainText('Friday 16:00:00');
    await expect(page.getByTestId('tv-swarms-clock-ref')).toContainText('ADR-025 Reference Day: Friday');

    await page.getByRole('button', { name: 'Reset All' }).click();
    await expect(page.getByTestId('shoal-tide-source')).toHaveText('[HOST CLOCK]');

    for (const locator of [timeOverridePanel, shoalSection, tvDashboard]) {
      expect(await locator.evaluate((el) => getComputedStyle(el).borderRadius)).toBe('0px');
    }
  });

  test('renders real Section 3 RS PokéNews and Mix Records from ruby-vithuang-2.sav', async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/ruby-vithuang-2.sav');
    await page.goto('./dashboard');
    await waitForSync(page);

    const newsCard = page.getByTestId('tv-pokenews-card');
    await expect(newsCard.getByText('Mauville Game Corner Service Day')).toBeVisible();
    await expect(newsCard.getByText('Lilycove Dept. Store Clearance Sale')).toBeVisible();
    await expect(newsCard.getByText('IN 3D').first()).toBeVisible();

    const broadcastsCard = page.getByTestId('tv-broadcasts-card');
    await expect(broadcastsCard.getByText(/Pokémon Today \(Caught\)/).first()).toBeVisible();
    await expect(broadcastsCard.getByText(/Smart Shopper/).first()).toBeVisible();
  });

  test('hides Hoenn-only panels for FireRed while keeping unified Time Override', async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/firered.sav');
    await page.goto('./dashboard');
    await waitForSync(page);

    await expect(page.getByLabel('RTC Time Override Controls')).toBeVisible();
    await expect(page.getByTestId('shoal-cave-section')).toBeHidden();
    await expect(page.getByTestId('gen3-tv-swarms-dashboard')).toBeHidden();
  });

  test('parses savPatcher Hoenn save with 4/4 Shoal items and active Seedot Mass Outbreak', async ({ page }) => {
    await initializeWithSave(page, buildPatchedHoennSwarmAndShoalSave());
    await page.goto('./dashboard');
    await waitForSync(page);

    const shoalSection = page.getByTestId('shoal-cave-section');
    await expect(shoalSection.getByText('4 / 4')).toHaveCount(2);
    await expect(shoalSection.getByText('READY', { exact: true })).toBeVisible();

    const swarmCard = page.getByTestId('tv-swarm-card');
    await expect(page.getByTestId('gen3-tv-swarms-dashboard').getByText('[SWARM ACTIVE]')).toBeVisible();
    await expect(swarmCard.getByText('SEEDOT')).toBeVisible();
    await expect(swarmCard.getByText('Route 102 (G:0 M:17)')).toBeVisible();
    await expect(swarmCard.getByText('Lv. 3')).toBeVisible();
    await expect(swarmCard.getByText('50%')).toBeVisible();
    await expect(swarmCard.getByText('2d')).toBeVisible();
    await expect(swarmCard.getByText('Bide')).toBeVisible();
    await expect(swarmCard.getByText('Harden')).toBeVisible();

    const newsCard = page.getByTestId('tv-pokenews-card');
    await expect(newsCard.getByText('Slateport Energy Guru Sale')).toBeVisible();
    await expect(newsCard.getByText('TODAY')).toBeVisible();
  });
});
