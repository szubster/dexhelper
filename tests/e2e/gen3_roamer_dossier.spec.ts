import { expect, test } from '@playwright/test';
import {
  GEN3_ROAMER_OFFSET_EMERALD,
  GEN3_ROAMER_OFFSET_FRLG,
  GEN3_ROAMER_OFFSET_RS,
  ROAMER_ACTIVE_OFFSET,
  ROAMER_HP_OFFSET,
  ROAMER_IVS_OFFSET,
  ROAMER_LEVEL_OFFSET,
  ROAMER_PV_OFFSET,
  ROAMER_SPECIES_ID_OFFSET,
  ROAMER_STATUS_OFFSET,
} from '../../src/engine/saveParser/gen3/roamer/constants';
import {
  IV_SHIFT_ATK,
  IV_SHIFT_DEF,
  IV_SHIFT_HP,
  IV_SHIFT_SPATK,
  IV_SHIFT_SPD,
  IV_SHIFT_SPDEF,
} from '../../src/engine/saveParser/parsers/gen3';
import { patchGen3Save } from '../helpers/savPatcher';
import { clearStorage, initializeWithSave, waitForSync } from './test-utils';

interface RoamerPatchInput {
  speciesId: number;
  level: number;
  hp: number;
  statusCondition?: number;
  personalityValue: number;
  ivs: { hp: number; atk: number; def: number; spd: number; spAtk: number; spDef: number };
  isActive: boolean;
}

function buildRoamerBytes(input: RoamerPatchInput): Uint8Array {
  const bytes = new Uint8Array(28);
  const view = new DataView(bytes.buffer);
  const packedIvs =
    ((input.ivs.hp & 0x1f) << IV_SHIFT_HP) |
    ((input.ivs.atk & 0x1f) << IV_SHIFT_ATK) |
    ((input.ivs.def & 0x1f) << IV_SHIFT_DEF) |
    ((input.ivs.spd & 0x1f) << IV_SHIFT_SPD) |
    ((input.ivs.spAtk & 0x1f) << IV_SHIFT_SPATK) |
    ((input.ivs.spDef & 0x1f) << IV_SHIFT_SPDEF);

  view.setUint32(ROAMER_IVS_OFFSET, packedIvs >>> 0, true);
  view.setUint32(ROAMER_PV_OFFSET, input.personalityValue >>> 0, true);
  view.setUint16(ROAMER_SPECIES_ID_OFFSET, input.speciesId, true);
  view.setUint16(ROAMER_HP_OFFSET, input.hp, true);
  view.setUint8(ROAMER_LEVEL_OFFSET, input.level);
  view.setUint8(ROAMER_STATUS_OFFSET, input.statusCondition ?? 0);
  view.setUint8(ROAMER_ACTIVE_OFFSET, input.isActive ? 1 : 0);
  return bytes;
}

test.describe('Gen 3 Roamer Dossier Rendering', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('renders active Ruby/Sapphire roamer parsed from SaveBlock1 Section 4', async ({ page }) => {
    const patched = patchGen3Save('tests/fixtures/ruby-vithuang.sav', {
      gameVersion: 'ruby',
      saveBlock1Writes: [
        {
          logicalOffset: GEN3_ROAMER_OFFSET_RS,
          bytes: buildRoamerBytes({
            speciesId: 380, // Latias
            level: 40,
            hp: 120,
            personalityValue: 0x12345678,
            ivs: { hp: 31, atk: 14, def: 20, spd: 25, spAtk: 15, spDef: 30 },
            isActive: true,
          }),
        },
      ],
    });

    await initializeWithSave(page, patched);
    await page.goto('./dashboard');
    await waitForSync(page);

    await expect(page.getByText('Roamer Dossier')).toBeVisible();
    await expect(page.getByText('[ ACTIVE ]')).toBeVisible();
    await expect(page.getByText('40').first()).toBeVisible();
    await expect(page.getByText('0x12345678')).toBeVisible();
  });

  test('hides Roamer Dossier when Emerald roamer is inactive', async ({ page }) => {
    const patched = patchGen3Save('tests/fixtures/emerald.sav', {
      gameVersion: 'emerald',
      saveBlock1Writes: [
        {
          logicalOffset: GEN3_ROAMER_OFFSET_EMERALD,
          bytes: buildRoamerBytes({
            speciesId: 381, // Latios
            level: 40,
            hp: 0,
            personalityValue: 0,
            ivs: { hp: 0, atk: 0, def: 0, spd: 0, spAtk: 0, spDef: 0 },
            isActive: false,
          }),
        },
      ],
    });

    await initializeWithSave(page, patched);
    await page.goto('./dashboard');
    await waitForSync(page);

    await expect(page.getByText('Roamer Dossier')).toBeHidden();
  });

  test('renders IV glitch warning for active FireRed/LeafGreen roamer', async ({ page }) => {
    const patched = patchGen3Save('tests/fixtures/firered.sav', {
      gameVersion: 'firered',
      saveBlock1Writes: [
        {
          logicalOffset: GEN3_ROAMER_OFFSET_FRLG,
          bytes: buildRoamerBytes({
            speciesId: 244, // Entei
            level: 50,
            hp: 150,
            personalityValue: 0x98765432,
            ivs: { hp: 20, atk: 5, def: 0, spd: 0, spAtk: 0, spDef: 0 },
            isActive: true,
          }),
        },
      ],
    });

    await initializeWithSave(page, patched);
    await page.goto('./dashboard');
    await waitForSync(page);

    await expect(page.getByText('Roamer Dossier')).toBeVisible();
    await expect(page.getByText(/Severe IV Truncation/i)).toBeVisible();
    await expect(page.getByText('0x98765432')).toBeVisible();
  });
});
