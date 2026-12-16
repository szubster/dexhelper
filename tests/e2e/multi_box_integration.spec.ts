import { expect, test } from '@playwright/test';
import { patchGen2Save, patchGen3Save } from '../helpers/savPatcher';
import { clearStorage, initializeWithSave, waitForSync } from './test-utils';

test.describe('Multi-Box Search, Highlight UI & Stat Filters E2E', () => {
  test('highlights matches, dims non-matches, and preserves spatial slots in /box-analyzer (Gen 1)', async ({
    page,
  }) => {
    test.setTimeout(120000);
    await clearStorage(page);
    await initializeWithSave(page, 'tests/fixtures/yellow.sav');

    await page.goto('./box-analyzer');
    await waitForSync(page);

    await expect(page.getByText(/Box Search Engine/i)).toBeVisible({ timeout: 15000 });

    const searchInput = page.getByTestId('multi-box-search-input');
    await expect(searchInput).toBeVisible();

    const cards = page.locator('button.group.tactical-card');
    await expect(cards.first()).toBeVisible({ timeout: 15000 });

    const initialCount = await cards.count();
    expect(initialCount).toBeGreaterThan(1);

    const kinglerCard = cards.filter({ hasText: 'KINGLER' }).first();
    const otherCards = cards.filter({ hasNotText: 'KINGLER' });
    await expect(kinglerCard).toBeVisible();
    expect(await otherCards.count()).toBeGreaterThan(0);

    // Search for KINGLER -> highlight match, dim all others, preserve exact slot count
    await searchInput.fill('KINGLER');

    await expect(kinglerCard).toHaveAttribute('data-match-state', 'highlighted');
    await expect(kinglerCard).not.toHaveClass(/opacity-20/);
    await expect(kinglerCard).not.toHaveClass(/grayscale/);
    await expect(kinglerCard.getByTestId('match-highlight-badge')).toBeVisible();

    await expect(otherCards.first()).toHaveAttribute('data-match-state', 'dimmed');
    await expect(otherCards.first()).toHaveClass(/opacity-20/);
    await expect(otherCards.first()).toHaveClass(/grayscale/);

    expect(await cards.count()).toBe(initialCount);

    // Zero-match query keeps every spatial card mounted and dimmed while showing alert
    await searchInput.fill('ZZZZNONEXISTENT');
    await expect(page.getByTestId('multi-box-no-matches')).toBeVisible();
    await expect(kinglerCard).toHaveAttribute('data-match-state', 'dimmed');
    expect(await cards.count()).toBe(initialCount);

    // Clear restores neutral state
    await page.getByTestId('multi-box-clear-filters').click();
    await expect(kinglerCard).toHaveAttribute('data-match-state', 'neutral');
    await expect(otherCards.first()).toHaveAttribute('data-match-state', 'neutral');
  });

  test('supports nickname/OT search, IV/EV stat filters, and attribute filters in /storage (Gen 3)', async ({
    page,
  }) => {
    test.setTimeout(120000);

    const patchedGen3 = patchGen3Save('tests/fixtures/emerald-vithuang.sav', {
      trainerName: 'BRENDAN',
      patchPartySlots: {
        0: {
          pv: 0x000000ee, // 238 % 25 = 13 (Jolly), 238 > 127 (Male), shiny with otId 0x000000ee
          otId: 0x000000ee,
          speciesId: 25, // Pikachu
          level: 75,
          nickname: 'ACEPIKA',
          otName: 'BRENDAN',
          item: 200, // Leftovers (gen3_id = 200)
          ivs: { hp: 31, atk: 31, def: 31, spd: 31, spAtk: 31, spDef: 31 },
          evs: { hp: 4, atk: 252, def: 0, spd: 252, spatk: 0, spdef: 0 },
        },
      },
      patchPcSlots: [
        {
          box: 1,
          slot: 0,
          patch: {
            pv: 0x0000000f, // 15 % 25 = 15 (Modest), 15 <= 31 (Female), non-shiny
            otId: 0x12345678,
            speciesId: 4, // Charmander
            nickname: 'EMBERS',
            otName: 'MAY',
            item: 0,
            ivs: { hp: 10, atk: 12, def: 8, spd: 14, spAtk: 15, spDef: 11 },
            evs: { hp: 0, atk: 0, def: 0, spd: 0, spatk: 100, spdef: 0 },
          },
        },
      ],
    });

    await clearStorage(page);
    await initializeWithSave(page, patchedGen3);

    await page.goto('./storage');
    await waitForSync(page);

    const searchInput = page.getByTestId('multi-box-search-input');
    await expect(searchInput).toBeVisible({ timeout: 15000 });

    const pikaCard = page.getByRole('button', { name: /View details for Pikachu in Party/i }).first();
    const charCard = page.getByRole('button', { name: /View details for Charmander in Box 1/i }).first();
    await expect(pikaCard).toBeVisible({ timeout: 15000 });

    // 1. Nickname search highlights ACEPIKA in Party and provides quick-jump pill
    await searchInput.fill('ACEPIKA');
    await expect(pikaCard).toHaveAttribute('data-match-state', 'highlighted');
    await expect(page.getByTestId('box-jump-party')).toBeVisible();

    // 2. OT search highlights MAY's Charmander in Box 1 and dims Party Pikachu
    await searchInput.fill('MAY');
    await expect(pikaCard).toHaveAttribute('data-match-state', 'dimmed');
    await expect(page.getByTestId('box-jump-box-1')).toBeVisible();
    await page.getByTestId('box-jump-box-1').click();
    await expect(charCard).toBeVisible();
    await expect(charCard).toHaveAttribute('data-match-state', 'highlighted');

    // Clear and open advanced filter drawer
    await page.getByTestId('multi-box-clear-filters').click();
    await page.getByTestId('toggle-advanced-filters').click();
    await expect(page.getByTestId('multi-box-advanced-filters')).toBeVisible();

    // 3. Stat filters: Perfect IV + Shiny + IV ATK >= 31 + EV SPE >= 252
    await page.getByTestId('stat-filter-perfect-ivs').click();
    await page.getByTestId('stat-filter-shiny').click();
    await page.getByTestId('iv-filter-stat').selectOption('atk');
    await page.getByTestId('iv-filter-value').fill('31');
    await page.getByTestId('iv-filter-add').click();
    await page.getByTestId('ev-filter-stat').selectOption('speed');
    await page.getByTestId('ev-filter-value').fill('252');
    await page.getByTestId('ev-filter-add').click();

    await page.getByTestId('box-jump-party').click();
    await expect(pikaCard).toHaveAttribute('data-match-state', 'highlighted');
    await expect(page.getByTestId('box-jump-box-1')).not.toBeVisible();

    // 4. Attribute filters: Nature + Gender + Held Item (Leftovers)
    await page.getByTestId('multi-box-clear-filters').click();
    await page.getByTestId('attribute-filter-nature').selectOption('jolly');
    await page.getByTestId('attribute-filter-gender-male').click();
    await page.getByTestId('attribute-filter-held-item').fill('Leftovers');

    await expect(pikaCard).toHaveAttribute('data-match-state', 'highlighted');
    await expect(page.getByTestId('box-jump-party')).toBeVisible();

    // Switch attributes to Modest + Female (without held item) -> matches Box 1 Charmander
    await page.getByTestId('multi-box-clear-filters').click();
    await page.getByTestId('attribute-filter-nature').selectOption('modest');
    await page.getByTestId('attribute-filter-gender-female').click();

    await expect(pikaCard).toHaveAttribute('data-match-state', 'dimmed');
    await expect(page.getByTestId('box-jump-box-1')).toBeVisible();
    await page.getByTestId('box-jump-box-1').click();
    await expect(charCard).toHaveAttribute('data-match-state', 'highlighted');
  });

  test('supports Gen 2 DV filters and Matrix view in /box-analyzer', async ({ page }) => {
    test.setTimeout(120000);

    const patchedGen2 = patchGen2Save('tests/fixtures/crystal.sav', {
      isCrystal: true,
      clearPcBoxes: true,
      pcBoxMons: [
        {
          box: 1,
          mons: [
            {
              speciesId: 133, // Eevee
              level: 40,
              nickname: 'GOLDVEE',
              otName: 'GOLD',
              dvs: { atk: 15, def: 15, spd: 15, spc: 15 },
            },
            {
              speciesId: 123, // Scyther
              level: 25,
              nickname: 'BLADE',
              otName: 'SILVER',
              dvs: { atk: 4, def: 5, spd: 6, spc: 7 },
            },
          ],
        },
      ],
    });

    await clearStorage(page);
    await initializeWithSave(page, patchedGen2);

    await page.goto('./box-analyzer');
    await waitForSync(page);

    const eeveeCard = page.getByRole('button', { name: /View details for Eevee in Box 1/i }).first();
    const scytherCard = page.getByRole('button', { name: /View details for Scyther in Box 1/i }).first();
    await expect(eeveeCard).toBeVisible({ timeout: 15000 });
    await expect(scytherCard).toBeVisible();

    await page.getByTestId('toggle-advanced-filters').click();
    await expect(page.getByTestId('ev-filter-stat')).not.toBeVisible();
    await page.getByTestId('stat-filter-perfect-ivs').click();

    await expect(eeveeCard).toHaveAttribute('data-match-state', 'highlighted');
    await expect(scytherCard).toHaveAttribute('data-match-state', 'dimmed');

    // Switch to Matrix view and verify filtered Gen 2 DV telemetry
    await page.getByTestId('box-analyzer-view-matrix').click();
    const matrix = page.getByTestId('box-analyzer-matrix');
    await expect(matrix).toBeVisible();
    await expect(matrix.getByText('Eevee', { exact: false })).toBeVisible();
    await expect(matrix.getByText('75', { exact: true })).toBeVisible();
    await expect(matrix.getByText('Scyther', { exact: false })).not.toBeVisible();
  });
});
