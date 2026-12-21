import { expect, test } from '@playwright/test';
import { patchGen3Save } from '../../helpers/savPatcher';
import { initializeWithSave } from '../test-utils';

test.describe('Global Ribbon Dashboard', () => {
  test('should not show Global Ribbon Dashboard for Gen 2 saves', async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/crystal.sav', './dashboard');
    await expect(page.getByRole('link', { name: /SYS\.G3DB/i })).toBeHidden();
    await expect(page.getByText('GLOBAL RIBBON CHECKLIST')).toBeHidden();
  });

  test('should show empty state for Gen 3 saves without contest ribbons', async ({ page }) => {
    await initializeWithSave(page, 'tests/fixtures/emerald.sav', './dashboard');
    await expect(page.getByText('NO POKEMON WITH RIBBONS FOUND')).toBeVisible();
    await expect(page.getByText('GLOBAL RIBBON CHECKLIST')).toBeHidden();
  });

  test('should show Global Ribbon Checklist for Gen 3 saves', async ({ page }) => {
    const patchedSave = patchGen3Save('tests/fixtures/emerald.sav', {
      gameVersion: 'emerald',
      patchPartySlots: {
        0: {
          pv: 0x00000001,
          otId: 0x11112222,
          speciesId: 25,
          level: 50,
          nickname: 'STAR',
          otName: 'BRENDAN',
          ribbons: {
            cool: 4,
            beauty: 3,
            cute: 2,
            smart: 1,
            tough: 0,
          },
        },
      },
      patchPcSlots: [
        {
          box: 1,
          slot: 0,
          patch: {
            pv: 0x00000002,
            otId: 0x11112222,
            speciesId: 149,
            nickname: 'TITAN',
            otName: 'BRENDAN',
            ribbons: {
              cool: 0,
              beauty: 0,
              cute: 0,
              smart: 0,
              tough: 4,
            },
          },
        },
      ],
    });

    await initializeWithSave(page, patchedSave, './dashboard');

    await expect(page.getByText('GLOBAL RIBBON CHECKLIST')).toBeVisible();
    await expect(page.getByText('MASTER RANK TRACKING')).toBeVisible();
    await expect(page.getByText('NO POKEMON WITH RIBBONS FOUND')).toBeHidden();

    await expect(page.getByTitle('Cool Contest Master Rank Tracker')).toHaveClass(/text-purple-400/);
    await expect(page.getByTitle('Tough Contest Master Rank Tracker')).toHaveClass(/text-purple-400/);
    await expect(page.getByTitle('Beauty Contest Master Rank Tracker')).toHaveClass(/text-zinc-600/);
    await expect(page.getByTitle('Cute Contest Master Rank Tracker')).toHaveClass(/text-zinc-600/);
    await expect(page.getByTitle('Smart Contest Master Rank Tracker')).toHaveClass(/text-zinc-600/);

    const partyRow = page.locator('[data-index]').filter({ hasText: /^STAR \(Lv 50\)/ });
    await expect(partyRow).toBeVisible();
    await expect(partyRow.getByTitle('Cool Contest - Master Rank Ribbon')).toBeVisible();
    await expect(partyRow.getByTitle('Beauty Contest - Hyper Rank Ribbon')).toBeVisible();
    await expect(partyRow.getByTitle('Cute Contest - Super Rank Ribbon')).toBeVisible();
    await expect(partyRow.getByTitle('Smart Contest - Normal Rank Ribbon')).toBeVisible();

    const pcRow = page.locator('[data-index]').filter({ hasText: /^TITAN \(Lv \d+\)/ });
    await expect(pcRow).toBeVisible();
    await expect(pcRow.getByTitle('Tough Contest - Master Rank Ribbon')).toBeVisible();
  });
});
