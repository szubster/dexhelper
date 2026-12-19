import { expect, test } from '@playwright/test';
import {
  BATTLED_OWNER_TODAY_MASK,
  FLAGS_OFFSET,
  SECRET_BASE_OFFSET_EMERALD,
  SECRET_BASE_SIZE,
  SECRET_BASES_COUNT,
  TRAINER_NAME_LENGTH,
  TRAINER_NAME_OFFSET,
} from '../../../src/engine/gen3/secretBase/constants';
import { encodeGen3String, patchGen3Save } from '../../helpers/savPatcher';
import { clearStorage, initializeWithSave, waitForSync } from '../test-utils';

function writeSecretBaseSlot(
  arrayBytes: Uint8Array,
  slot: number,
  options: { secretBaseId: number; trainerName: string; battledOwnerToday: boolean },
) {
  const offset = slot * SECRET_BASE_SIZE;
  arrayBytes[offset] = options.secretBaseId;
  arrayBytes[offset + FLAGS_OFFSET] = options.battledOwnerToday ? BATTLED_OWNER_TODAY_MASK : 0;
  arrayBytes.set(encodeGen3String(options.trainerName, TRAINER_NAME_LENGTH), offset + TRAINER_NAME_OFFSET);
}

test.describe('Gen 3 Secret Base Rematches E2E', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('renders Secret Base rematches parsed from stitched SaveBlock1 (including Section 2→3 boundary)', async ({
    page,
  }) => {
    const secretBases = new Uint8Array(SECRET_BASES_COUNT * SECRET_BASE_SIZE);
    // Slot 0 lives in Section 2; Slot 7 (0x1efc..0x1f9b) crosses the Section 2 → Section 3 boundary (0x1f00)
    writeSecretBaseSlot(secretBases, 0, {
      secretBaseId: 15,
      trainerName: 'MOCK',
      battledOwnerToday: false,
    });
    writeSecretBaseSlot(secretBases, 7, {
      secretBaseId: 25,
      trainerName: 'BEATEN',
      battledOwnerToday: true,
    });

    const patched = patchGen3Save('tests/fixtures/emerald.sav', {
      gameVersion: 'emerald',
      saveBlock1Writes: [{ logicalOffset: SECRET_BASE_OFFSET_EMERALD, bytes: secretBases }],
    });

    await initializeWithSave(page, patched);
    await page.goto('./dashboard');
    await waitForSync(page);

    await expect(page.getByText(/SECRET BASE REMATCHES/i)).toBeVisible();

    const mockCard = page.locator('.tactical-panel', { hasText: 'MOCK' }).last();
    await expect(mockCard.getByText('MOCK')).toBeVisible();
    await expect(mockCard.getByText('[ BATTLE AVAILABLE ]')).toBeVisible();

    const beatenCard = page.locator('.tactical-panel', { hasText: 'BEATEN' }).last();
    await expect(beatenCard.getByText('BEATEN')).toBeVisible();
    await expect(beatenCard.getByText('[ ALREADY BATTLED ]')).toBeVisible();
  });
});
