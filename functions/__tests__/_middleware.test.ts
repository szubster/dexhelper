import type { EventContext } from '@cloudflare/workers-types';
import { describe, expect, it, vi } from 'vitest';
import { onRequest } from '../_middleware';
import type { Env } from '../types/env';

function createContext(url: string, env: Partial<Env> = {}) {
  const nextResponse = new Response('ok', { status: 200 });
  const next = vi.fn<() => Promise<Response>>().mockResolvedValue(nextResponse);

  const context = {
    request: new Request(url),
    env: env as Env,
    next,
    waitUntil: vi.fn<(promise: Promise<unknown>) => void>(),
    passThroughOnException: vi.fn<() => void>(),
    params: {},
    data: {},
    functionPath: '',
  } as unknown as EventContext<Env, string, Record<string, unknown>>;

  return { context, next, nextResponse };
}

describe('functions/_middleware', () => {
  it('passes root SPA requests straight through without Cloudflare Access redirect', async () => {
    const { context, next, nextResponse } = createContext('https://abc123.dexhelper.pages.dev/');

    const response = await onRequest(context);

    expect(next).toHaveBeenCalledTimes(1);
    expect(response).toBe(nextResponse);
  });

  it('passes static assets straight through without Cloudflare Access redirect', async () => {
    const { context, next, nextResponse } = createContext('https://abc123.dexhelper.pages.dev/assets/index-123.js');

    const response = await onRequest(context);

    expect(next).toHaveBeenCalledTimes(1);
    expect(response).toBe(nextResponse);
  });

  it('passes /api/webhooks/drive through to the webhook handler', async () => {
    const { context, next, nextResponse } = createContext('https://abc123.dexhelper.pages.dev/api/webhooks/drive');

    const response = await onRequest(context);

    expect(next).toHaveBeenCalledTimes(1);
    expect(response).toBe(nextResponse);
  });

  it('passes /api/saves through root middleware so directory-scoped saves middleware handles auth', async () => {
    const { context, next, nextResponse } = createContext('https://abc123.dexhelper.pages.dev/api/saves');

    const response = await onRequest(context);

    expect(next).toHaveBeenCalledTimes(1);
    expect(response).toBe(nextResponse);
  });

  it('serves Google site verification file only when token matches env config', async () => {
    const { context, next } = createContext('https://abc123.dexhelper.pages.dev/googleabc123.html', {
      GOOGLE_SITE_VERIFICATION_TOKEN: 'abc123',
    });

    const response = await onRequest(context);

    expect(next).not.toHaveBeenCalled();
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('google-site-verification: googleabc123.html');
  });

  it('returns 404 for Google site verification requests when token is unconfigured or mismatched', async () => {
    const { context, next } = createContext('https://abc123.dexhelper.pages.dev/googleabc123.html');

    const response = await onRequest(context);

    expect(next).not.toHaveBeenCalled();
    expect(response.status).toBe(404);
  });
});
