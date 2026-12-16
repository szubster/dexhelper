import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { preloadFonts } from './font';

describe('preloadFonts', () => {
  let originalFonts: unknown;

  beforeEach(() => {
    if (typeof document !== 'undefined') {
      originalFonts = document.fonts;
    }
  });

  afterEach(() => {
    if (typeof document !== 'undefined') {
      Object.defineProperty(document, 'fonts', {
        value: originalFonts,
        configurable: true,
      });
    }
  });

  it('should wait for document.fonts.ready', async () => {
    if (typeof document === 'undefined') return;

    let resolved = false;
    const readyPromise = new Promise<void>((resolve) => {
      setTimeout(() => {
        resolved = true;
        resolve();
      }, 10);
    });

    Object.defineProperty(document, 'fonts', {
      value: { ready: readyPromise },
      configurable: true,
    });

    const promise = preloadFonts();
    expect(resolved).toBe(false);
    await promise;
    expect(resolved).toBe(true);
  });

  it('should resolve immediately if document.fonts is undefined', async () => {
    if (typeof document === 'undefined') return;

    Object.defineProperty(document, 'fonts', {
      value: undefined,
      configurable: true,
    });

    await expect(preloadFonts()).resolves.toBeUndefined();
  });
});
