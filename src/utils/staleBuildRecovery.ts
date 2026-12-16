import { reloadPage } from './window';

const RELOAD_GUARD_KEY = 'dexhelper:preload-reload';
const DYNAMIC_IMPORT_ERROR_FRAGMENT = 'Failed to fetch dynamically imported module';

/**
 * Self-heals stale PWA installs when a lazy chunk 404s after a newer deploy:
 * unregisters active service workers, clears Cache Storage, and reloads once per session.
 */
export function recoverFromStaleBuild(): void {
  if (sessionStorage.getItem(RELOAD_GUARD_KEY)) return;
  sessionStorage.setItem(RELOAD_GUARD_KEY, '1');
  void (async () => {
    try {
      const regs = await navigator.serviceWorker?.getRegistrations();
      await Promise.all((regs ?? []).map((r) => r.unregister()));
      if (typeof caches !== 'undefined') {
        const names = await caches.keys();
        await Promise.all(names.map((n) => caches.delete(n)));
      }
    } finally {
      reloadPage();
    }
  })();
}

/**
 * Installs global listeners for Vite preload errors and dynamic import fetch failures.
 * Returns a cleanup callback to detach the listeners.
 */
export function installStaleBuildRecovery(): () => void {
  const onPreloadError = (event: Event) => {
    event.preventDefault();
    recoverFromStaleBuild();
  };
  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    const message = event.reason instanceof Error ? event.reason.message : String(event.reason);
    if (message.includes(DYNAMIC_IMPORT_ERROR_FRAGMENT)) {
      recoverFromStaleBuild();
    }
  };
  const onError = (event: ErrorEvent) => {
    if (event.message?.includes(DYNAMIC_IMPORT_ERROR_FRAGMENT)) {
      recoverFromStaleBuild();
    }
  };

  window.addEventListener('vite:preloadError', onPreloadError);
  window.addEventListener('unhandledrejection', onUnhandledRejection);
  window.addEventListener('error', onError);

  return () => {
    window.removeEventListener('vite:preloadError', onPreloadError);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
    window.removeEventListener('error', onError);
  };
}
