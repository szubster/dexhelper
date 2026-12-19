import fs from 'node:fs';
import { type BrowserContext, expect, type Page } from '@playwright/test';

const SEED_PATH = '__e2e_seed__';
const SEED_HTML = '<!doctype html><html><head><title>E2E Seed</title></head><body></body></html>';
// 1x1 transparent PNG to eliminate live external GitHub sprite requests during E2E runs
const TRANSPARENT_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVQI12NgAAIABQAABjkB6QAAAABJRU5ErkJggg==',
  'base64',
);

const instrumentedContexts = new WeakSet<BrowserContext>();
const saveBase64Cache = new Map<string, string>();

async function ensureContextRoutes(page: Page) {
  const context = page.context();
  if (instrumentedContexts.has(context)) return;
  instrumentedContexts.add(context);

  await context.route(`**/${SEED_PATH}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: SEED_HTML,
    }),
  );

  await context.route('https://raw.githubusercontent.com/PokeAPI/sprites/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: TRANSPARENT_PNG,
    }),
  );
}

function getSaveBase64(savePathOrData: string | Uint8Array): string {
  if (typeof savePathOrData === 'string') {
    const cached = saveBase64Cache.get(savePathOrData);
    if (cached !== undefined) return cached;
    const encoded = fs.readFileSync(savePathOrData).toString('base64');
    saveBase64Cache.set(savePathOrData, encoded);
    return encoded;
  }
  return Buffer.from(savePathOrData.buffer, savePathOrData.byteOffset, savePathOrData.byteLength).toString('base64');
}

export async function initializeWithSave(
  page: Page,
  savePathOrData: string | Uint8Array = 'tests/fixtures/yellow.sav',
  targetUrl = '.',
) {
  await ensureContextRoutes(page);

  const saveBase64 = getSaveBase64(savePathOrData);

  if (!page.url().endsWith(`/${SEED_PATH}`)) {
    await page.goto(SEED_PATH);
  }

  await page.evaluate(async (encodedSave) => {
    const binary = atob(encodedSave);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('SaveDB', 2);
      request.onupgradeneeded = (event) => {
        const upgradeDb = (event.target as IDBOpenDBRequest).result;
        if (!upgradeDb.objectStoreNames.contains('saves')) {
          upgradeDb.createObjectStore('saves');
        }
        if (!upgradeDb.objectStoreNames.contains('handles')) {
          upgradeDb.createObjectStore('handles');
        }
      };
      request.onsuccess = (event) => resolve((event.target as IDBOpenDBRequest).result);
      request.onerror = (event) => reject((event.target as IDBOpenDBRequest).error);
    });

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite');
      const store = tx.objectStore('saves');
      const request = store.put(bytes, 'last_save_file');
      request.onerror = () => reject(request.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, saveBase64);

  await page.goto(targetUrl);
  await expect(page.locator('header').getByText(/TRNR/i).first()).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId('sync-progress-overlay')).toBeHidden({ timeout: 60000 });
}

export async function waitForSync(page: Page) {
  await expect(page.locator('header')).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId('sync-progress-overlay')).toBeHidden({ timeout: 60000 });

  const hasStoredSave = await page.evaluate(async () => {
    try {
      const dbs = await window.indexedDB.databases?.();
      if (dbs && !dbs.some((db) => db.name === 'SaveDB')) return false;
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('SaveDB');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (!db.objectStoreNames.contains('saves')) {
        db.close();
        return false;
      }
      const exists = await new Promise<boolean>((resolve) => {
        const tx = db.transaction('saves', 'readonly');
        const req = tx.objectStore('saves').getKey('last_save_file');
        req.onsuccess = () => resolve(req.result !== undefined);
        req.onerror = () => resolve(false);
      });
      db.close();
      return exists;
    } catch {
      return false;
    }
  });

  if (hasStoredSave) {
    await expect(page.locator('header').getByText(/TRNR/i).first()).toBeVisible({ timeout: 20000 });
  }
}

export async function clearStorage(page: Page) {
  await ensureContextRoutes(page);

  if (!page.url().endsWith(`/${SEED_PATH}`)) {
    await page.goto(SEED_PATH);
  }

  await page.evaluate(async () => {
    localStorage.clear();
    const databases = (await window.indexedDB.databases?.()) || [];
    await Promise.all(
      databases
        .filter((db): db is IDBDatabaseInfo & { name: string } => Boolean(db.name) && db.name !== 'PokeDB')
        .map(
          (db) =>
            new Promise<void>((resolve) => {
              const req = window.indexedDB.deleteDatabase(db.name);
              req.onsuccess = () => resolve();
              req.onerror = () => resolve();
              req.onblocked = () => resolve();
            }),
        ),
    );
  });
}

export const HEADER_TRAINER_NAME_REGEX =
  /\b(RED|YELLOW|ASH|BLUE|GREEN|GOLD|SILVER|CRYSTAL|DUDE|TRNR|RUBY|SAPPHIRE|EMERALD|Player)\b/i;

export async function assertSaveLoadedHeader(page: Page) {
  await expect(page.locator('header').getByText(HEADER_TRAINER_NAME_REGEX).first()).toBeVisible({ timeout: 5000 });
}
