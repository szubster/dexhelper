import path from 'node:path';
import { pokedataPlugin } from '@dexhelper/vite-plugins';
import { afterEach, describe, expect, it } from 'vitest';
import viteConfigFn from '../../vite.config';

describe('Cloudflare Pages Vite base path configuration', () => {
  const originalCfPages = process.env['CF_PAGES'];

  afterEach(() => {
    if (originalCfPages === undefined) {
      delete process.env['CF_PAGES'];
    } else {
      process.env['CF_PAGES'] = originalCfPages;
    }
  });

  it('uses "/" base path when CF_PAGES is "1" (Cloudflare Pages built-in env var)', () => {
    process.env['CF_PAGES'] = '1';
    const config = viteConfigFn({ command: 'build', mode: 'production' });

    expect(config.base).toBe('/');
  });

  it('uses "/" base path when CF_PAGES is "true"', () => {
    process.env['CF_PAGES'] = 'true';
    const config = viteConfigFn({ command: 'build', mode: 'production' });

    expect(config.base).toBe('/');
  });

  it('defaults to "/dexhelper/" base path when CF_PAGES is unset or "0"', () => {
    delete process.env['CF_PAGES'];
    expect(viteConfigFn({ command: 'build', mode: 'production' }).base).toBe('/dexhelper/');

    process.env['CF_PAGES'] = '0';
    expect(viteConfigFn({ command: 'build', mode: 'production' }).base).toBe('/dexhelper/');
  });

  it('does not inject dead prefetch links for non-emitted generation msgpack bundles', () => {
    const sourceDir = path.resolve(import.meta.dirname, '../../data/db');
    const plugin = pokedataPlugin({ sourceDir });

    expect(plugin.transformIndexHtml).toBeUndefined();
  });
});
