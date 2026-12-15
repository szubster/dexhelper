import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installStaleBuildRecovery } from './staleBuildRecovery';
import * as windowUtils from './window';

vi.mock('./window', () => ({
  reloadPage: vi.fn<() => void>(),
  redirectPage: vi.fn<(url: string) => void>(),
}));

describe('installStaleBuildRecovery', () => {
  const listeners = new Map<string, Set<EventListener>>();
  const storage = new Map<string, string>();
  const unregisterMock = vi.fn<() => Promise<boolean>>();
  const deleteCacheMock = vi.fn<(name: string) => Promise<boolean>>();

  let cleanup: (() => void) | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    listeners.clear();
    storage.clear();
    unregisterMock.mockResolvedValue(true);
    deleteCacheMock.mockResolvedValue(true);

    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
    });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistrations: vi
          .fn<() => Promise<Array<{ unregister: () => Promise<boolean> }>>>()
          .mockResolvedValue([{ unregister: unregisterMock }]),
      },
    });
    vi.stubGlobal('caches', {
      keys: vi.fn<() => Promise<string[]>>().mockResolvedValue(['workbox-precache-v2']),
      delete: deleteCacheMock,
    });
    vi.stubGlobal('window', {
      addEventListener: (type: string, fn: EventListener) => {
        let set = listeners.get(type);
        if (!set) {
          set = new Set();
          listeners.set(type, set);
        }
        set.add(fn);
      },
      removeEventListener: (type: string, fn: EventListener) => {
        listeners.get(type)?.delete(fn);
      },
    });
  });

  afterEach(() => {
    cleanup?.();
    cleanup = null;
    vi.unstubAllGlobals();
  });

  const dispatch = (type: string, event: Record<string, unknown>) => {
    for (const fn of listeners.get(type) ?? []) {
      fn(event as unknown as Event);
    }
  };

  it('clears service workers and caches then reloads once on vite:preloadError', async () => {
    cleanup = installStaleBuildRecovery();
    const preventDefault = vi.fn<() => void>();

    dispatch('vite:preloadError', { preventDefault });

    expect(preventDefault).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => {
      expect(windowUtils.reloadPage).toHaveBeenCalledTimes(1);
    });
    expect(unregisterMock).toHaveBeenCalledTimes(1);
    expect(deleteCacheMock).toHaveBeenCalledWith('workbox-precache-v2');

    // Second event in the same session must be ignored by the reload-loop guard
    dispatch('vite:preloadError', { preventDefault });
    await new Promise((r) => setTimeout(r, 10));
    expect(windowUtils.reloadPage).toHaveBeenCalledTimes(1);
  });

  it('recovers on dynamic import error events and ignores unrelated errors', async () => {
    cleanup = installStaleBuildRecovery();

    dispatch('error', { message: 'Some unrelated runtime error' });
    await new Promise((r) => setTimeout(r, 10));
    expect(windowUtils.reloadPage).not.toHaveBeenCalled();

    dispatch('error', { message: 'Failed to fetch dynamically imported module: /assets/foo.js' });
    await vi.waitFor(() => {
      expect(windowUtils.reloadPage).toHaveBeenCalledTimes(1);
    });
  });

  it('recovers on unhandledrejection for dynamic import fetch failures', async () => {
    cleanup = installStaleBuildRecovery();

    dispatch('unhandledrejection', { reason: new Error('Failed to fetch dynamically imported module') });
    await vi.waitFor(() => {
      expect(windowUtils.reloadPage).toHaveBeenCalledTimes(1);
    });
  });
});
