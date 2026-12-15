/**
 * Utility to wait for self-hosted fonts before rendering the certificate.
 * Fonts are bundled as self-hosted WOFF2 assets in src/index.css so html-to-image
 * can render them consistently offline without external requests.
 */
export async function preloadFonts(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
}
