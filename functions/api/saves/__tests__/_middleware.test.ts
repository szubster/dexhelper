import type { EventContext } from '@cloudflare/workers-types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../../types/env';

const pluginHandlerMock = vi.fn<() => Promise<Response>>();
const cloudflareAccessPluginMock = vi.fn<
  (args: { domain: string; aud: string }) => () => Promise<Response>
>(() => pluginHandlerMock);

vi.mock('@cloudflare/pages-plugin-cloudflare-access', () => ({
  default: cloudflareAccessPluginMock,
}));

function createContext(url: string, env: Partial<Env> = {}) {
  const next = vi.fn<() => Promise<Response>>().mockResolvedValue(new Response('ok', { status: 200 }));

  const context = {
    request: new Request(url),
    env: env as Env,
    next,
    waitUntil: vi.fn<(promise: Promise<unknown>) => void>(),
    passThroughOnException: vi.fn<() => void>(),
    params: {},
    data: {},
    functionPath: '/api/saves',
  } as unknown as EventContext<Env, string, Record<string, unknown>>;

  return { context, next };
}

describe('functions/api/saves/_middleware', () => {
  beforeEach(() => {
    cloudflareAccessPluginMock.mockClear();
    pluginHandlerMock.mockReset();
  });

  it('returns 401 when Access env vars are unset (e.g. PR preview deployments)', async () => {
    const { onRequest } = await import('../_middleware');
    const { context, next } = createContext('https://abc123.dexhelper.pages.dev/api/saves');

    const response = await onRequest(context);

    expect(response.status).toBe(401);
    expect(cloudflareAccessPluginMock).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when only one of CLOUDFLARE_ACCESS_DOMAIN or CLOUDFLARE_ACCESS_AUD is set', async () => {
    const { onRequest } = await import('../_middleware');
    const missingAud = createContext('https://dexhelper.pages.dev/api/saves', {
      CLOUDFLARE_ACCESS_DOMAIN: 'https://example.cloudflareaccess.com',
    });
    const missingDomain = createContext('https://dexhelper.pages.dev/api/saves/slot-1', {
      CLOUDFLARE_ACCESS_AUD: 'aud-token-123',
    });

    expect((await onRequest(missingAud.context)).status).toBe(401);
    expect((await onRequest(missingDomain.context)).status).toBe(401);
    expect(cloudflareAccessPluginMock).not.toHaveBeenCalled();
  });

  it('returns 401 when CLOUDFLARE_ACCESS_DOMAIN is not a valid https cloudflareaccess.com origin', async () => {
    const { onRequest } = await import('../_middleware');
    const invalidDomains = [
      'http://example.cloudflareaccess.com',
      'https://evil.example.com',
      'not-a-url',
      'https://example.cloudflareaccess.com/unexpected/path',
    ];

    for (const domain of invalidDomains) {
      const { context } = createContext('https://dexhelper.pages.dev/api/saves', {
        CLOUDFLARE_ACCESS_DOMAIN: domain,
        CLOUDFLARE_ACCESS_AUD: 'aud-token-123',
      });
      const response = await onRequest(context);
      expect(response.status).toBe(401);
    }

    expect(cloudflareAccessPluginMock).not.toHaveBeenCalled();
  });

  it('delegates to cloudflareAccessPlugin when both env vars are validly configured', async () => {
    const { onRequest } = await import('../_middleware');
    const pluginResponse = new Response('authorized', { status: 200 });
    pluginHandlerMock.mockResolvedValue(pluginResponse);

    const { context } = createContext('https://dexhelper.pages.dev/api/saves', {
      CLOUDFLARE_ACCESS_DOMAIN: ' https://team.cloudflareaccess.com/ ',
      CLOUDFLARE_ACCESS_AUD: ' aud-token-123 ',
    });

    const response = await onRequest(context);

    expect(cloudflareAccessPluginMock).toHaveBeenCalledWith({
      domain: 'https://team.cloudflareaccess.com',
      aud: 'aud-token-123',
    });
    expect(pluginHandlerMock).toHaveBeenCalledWith(context);
    expect(response).toBe(pluginResponse);
  });
});
