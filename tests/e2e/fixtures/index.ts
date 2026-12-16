import { test as base, expect } from '@playwright/test';
import { initializeWithSave } from '../test-utils';

export type Fixtures = {
  loadSave: (savePathOrData?: string | Uint8Array) => Promise<void>;
};

export const test = base.extend<Fixtures>({
  loadSave: async ({ page }, use) => {
    const loadSave = async (savePathOrData: string | Uint8Array = 'tests/fixtures/yellow.sav') => {
      await initializeWithSave(page, savePathOrData);
    };

    await use(loadSave);
  },
});

export { expect };
