import path from 'node:path';
import { pokedataPlugin } from '@dexhelper/vite-plugins';
import type { HtmlTagDescriptor, IndexHtmlTransformContext, ResolvedConfig } from 'vite';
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

  it('emits pokedata prefetch links using Vite resolved base path', async () => {
    const sourceDir = path.resolve(import.meta.dirname, '../../data/db');
    const plugin = pokedataPlugin({ sourceDir });

    const callConfigResolved = async (base: string) => {
      const hook = plugin.configResolved;
      const fn = typeof hook === 'function' ? hook : hook?.handler;
      await fn?.call({} as never, { base } as ResolvedConfig);
    };

    const callTransformIndexHtml = () => {
      const hook = plugin.transformIndexHtml;
      const fn = typeof hook === 'function' ? hook : hook?.handler;
      return fn?.call({} as never, '<html></html>', {
        path: '/index.html',
        filename: 'index.html',
      } as IndexHtmlTransformContext) as HtmlTagDescriptor[] | undefined;
    };

    await callConfigResolved('/');
    const cfTags = callTransformIndexHtml();
    expect(cfTags).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ attrs: expect.objectContaining({ href: '/data/pokedata-gen1.msgpack' }) }),
        expect.objectContaining({ attrs: expect.objectContaining({ href: '/data/pokedata-gen2.msgpack' }) }),
        expect.objectContaining({ attrs: expect.objectContaining({ href: '/data/pokedata-gen3.msgpack' }) }),
      ]),
    );

    await callConfigResolved('/dexhelper/');
    const ghTags = callTransformIndexHtml();
    expect(ghTags).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ attrs: expect.objectContaining({ href: '/dexhelper/data/pokedata-gen1.msgpack' }) }),
      ]),
    );
  });
});
