import type { EventContext } from '@cloudflare/workers-types';
import { describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../../functions/api/webhooks/drive';
import { onRequestGet } from '../../../functions/google-verification';
import type { Env } from '../../../functions/types/env';
import { getActiveChannels, saveActiveChannels } from '../../../functions/utils/webhook-manager';

vi.mock('../../../functions/utils/webhook-manager', () => ({
  getActiveChannels: vi.fn<() => void>(),
  saveActiveChannels: vi.fn<() => void>(),
}));

describe('Drive Webhooks API', () => {
  const TEST_SECRET = 'super-secret-webhook-token';

  const createWebhookEnv = (overrides: Partial<Env> = {}) =>
    ({
      SAVES_BUCKET: { get: vi.fn<() => void>(), put: vi.fn<() => void>() },
      GOOGLE_DRIVE_WEBHOOK_SECRET: TEST_SECRET,
      ...overrides,
    }) as unknown as Env;

  it('rejects requests when GOOGLE_DRIVE_WEBHOOK_SECRET is not configured', async () => {
    const request = new Request('http://localhost/api/webhooks/drive', {
      method: 'POST',
      headers: {
        'x-goog-resource-state': 'sync',
        'x-goog-channel-token': TEST_SECRET,
      },
    });

    const ctx = {
      request,
      env: createWebhookEnv({ GOOGLE_DRIVE_WEBHOOK_SECRET: '' }),
      waitUntil: vi.fn<() => void>(),
      next: vi.fn<() => void>(),
      data: {},
    } as unknown as EventContext<Env, string, Record<string, unknown>>;

    const response = await onRequestPost(ctx);
    expect(response.status).toBe(401);
  });

  it('rejects sync/update notifications without valid x-goog-channel-token', async () => {
    for (const token of [null, 'wrong-secret']) {
      const headers = new Headers({ 'x-goog-resource-state': 'update' });
      if (token) headers.set('x-goog-channel-token', token);

      const request = new Request('http://localhost/api/webhooks/drive', {
        method: 'POST',
        headers,
      });

      const ctx = {
        request,
        env: createWebhookEnv(),
        waitUntil: vi.fn<() => void>(),
        next: vi.fn<() => void>(),
        data: {},
      } as unknown as EventContext<Env, string, Record<string, unknown>>;

      const response = await onRequestPost(ctx);
      expect(response.status).toBe(401);
    }
  });

  it('handles authenticated sync state correctly', async () => {
    const request = new Request('http://localhost/api/webhooks/drive', {
      method: 'POST',
      headers: {
        'x-goog-resource-state': 'sync',
        'x-goog-channel-token': TEST_SECRET,
      },
    });

    const ctx = {
      request,
      env: createWebhookEnv(),
      waitUntil: vi.fn<() => void>(),
      next: vi.fn<() => void>(),
      data: {},
    } as unknown as EventContext<Env, string, Record<string, unknown>>;

    const response = await onRequestPost(ctx);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('Sync successful');
  });

  it('handles authenticated update state correctly', async () => {
    const request = new Request('http://localhost/api/webhooks/drive', {
      method: 'POST',
      headers: {
        'x-goog-resource-state': 'update',
        'x-goog-channel-token': TEST_SECRET,
      },
    });

    const ctx = {
      request,
      env: createWebhookEnv(),
      waitUntil: vi.fn<() => void>(),
      next: vi.fn<() => void>(),
      data: {},
    } as unknown as EventContext<Env, string, Record<string, unknown>>;

    const response = await onRequestPost(ctx);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('Webhook received');
  });

  it('fails closed on google-verification when token is unset or mismatched', async () => {
    const request = new Request('http://localhost/google123456789.html', {
      method: 'GET',
    });

    for (const configuredToken of [undefined, '', 'differenttoken']) {
      const ctx = {
        request,
        env: createWebhookEnv(configuredToken !== undefined ? { GOOGLE_SITE_VERIFICATION_TOKEN: configuredToken } : {}),
        waitUntil: vi.fn<() => void>(),
        next: vi.fn<() => void>(),
        data: {},
      } as unknown as EventContext<Env, string, Record<string, unknown>>;

      const response = await onRequestGet(ctx);
      expect(response.status).toBe(404);
    }
  });

  it('handles verification get request when token matches GOOGLE_SITE_VERIFICATION_TOKEN', async () => {
    const request = new Request('http://localhost/google123456789.html', {
      method: 'GET',
    });

    const ctx = {
      request,
      env: createWebhookEnv({ GOOGLE_SITE_VERIFICATION_TOKEN: '123456789' }),
      waitUntil: vi.fn<() => void>(),
      next: vi.fn<() => void>(),
      data: {},
    } as unknown as EventContext<Env, string, Record<string, unknown>>;

    const response = await onRequestGet(ctx);
    expect(response.status).toBe(200);
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(await response.text()).toBe('google-site-verification: google123456789.html');
  });

  it('rejects unauthenticated webhook registration requests', async () => {
    global.fetch = vi.fn<typeof fetch>() as unknown as typeof fetch;

    const request = new Request('http://localhost/api/webhooks/drive', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        register: true,
        fileId: 'test-file-id',
        token: 'test-token',
      }),
    });

    const ctx = {
      request,
      env: createWebhookEnv(),
      waitUntil: vi.fn<() => void>(),
      next: vi.fn<() => void>(),
      data: {},
    } as unknown as EventContext<Env, string, Record<string, unknown>>;

    const response = await onRequestPost(ctx);
    expect(response.status).toBe(401);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('handles authenticated webhook registration securely', async () => {
    // Mock global fetch
    global.fetch = vi.fn<typeof fetch>().mockResolvedValue({
      status: 200,
      ok: true,
      json: () => Promise.resolve({ id: 'channel-id', resourceId: 'test-resource', expiration: '123456' }),
    } as unknown as Response) as unknown as typeof fetch;

    vi.mocked(getActiveChannels).mockResolvedValue([]);

    vi.mocked(saveActiveChannels).mockResolvedValue();

    const request = new Request('http://localhost/api/webhooks/drive', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-webhook-secret': TEST_SECRET,
      },
      body: JSON.stringify({
        register: true,
        fileId: '../../../test-file-id',
        token: 'test-token',
      }),
    });

    const ctx = {
      request,
      env: createWebhookEnv(),
      waitUntil: vi.fn<() => void>(),
      next: vi.fn<() => void>(),
      data: {},
    } as unknown as EventContext<Env, string, Record<string, unknown>>;

    const response = await onRequestPost(ctx);
    expect(response.status).toBe(200);

    expect(global.fetch).toHaveBeenCalledWith(
      'https://www.googleapis.com/drive/v3/files/..%2F..%2F..%2Ftest-file-id/watch',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-token',
        }),
        body: expect.stringContaining(`"token":"${TEST_SECRET}"`),
      }),
    );
    expect(getActiveChannels).toHaveBeenCalled();
    expect(saveActiveChannels).toHaveBeenCalled();
  });
});
