import type { PagesFunction } from '@cloudflare/workers-types';
import type { Env } from '../../types/env';
import { timingSafeEqualSecret } from '../../utils/security';
import { getActiveChannels, saveActiveChannels } from '../../utils/webhook-manager';

const MAX_FILE_ID_LENGTH = 256;

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const expectedSecret = env.GOOGLE_DRIVE_WEBHOOK_SECRET;
  if (!expectedSecret) {
    return new globalThis.Response('Unauthorized', { status: 401 }) as any;
  }

  const resourceState = request.headers.get('x-goog-resource-state');

  if (resourceState === 'sync' || resourceState === 'update' || resourceState === 'add') {
    const channelToken = request.headers.get('x-goog-channel-token');
    if (!(await timingSafeEqualSecret(channelToken, expectedSecret))) {
      return new globalThis.Response('Unauthorized', { status: 401 }) as any;
    }

    if (resourceState === 'sync') {
      return new globalThis.Response('Sync successful', { status: 200 }) as any;
    }

    return new globalThis.Response('Webhook received', { status: 200 }) as any;
  }

  const providedSecret = request.headers.get('x-webhook-secret');
  if (!(await timingSafeEqualSecret(providedSecret, expectedSecret))) {
    return new globalThis.Response('Unauthorized', { status: 401 }) as any;
  }

  // Safe body parsing
  let body: any = null;
  try {
    const text = await request.text();
    if (text) {
      body = JSON.parse(text);
    }
  } catch {
    // ignore parse errors
  }

  // Handle authenticated registration request
  if (
    body?.register &&
    typeof body.fileId === 'string' &&
    body.fileId.length > 0 &&
    body.fileId.length <= MAX_FILE_ID_LENGTH &&
    typeof body.token === 'string' &&
    body.token.length > 0
  ) {
    const fileId = encodeURIComponent(body.fileId);
    const url = `https://www.googleapis.com/drive/v3/files/${fileId}/watch`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${body.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id: crypto.randomUUID(),
          type: 'web_hook',
          address: `${new URL(request.url).origin}/api/webhooks/drive`,
          token: expectedSecret,
        })
      });
      if (!response.ok) {
        return new globalThis.Response('Failed to register', { status: response.status }) as any;
      }
      const result = await response.json() as any;
      const channels = await getActiveChannels(env);
      channels.push({ channelId: result.id, resourceId: result.resourceId, expiration: parseInt(result.expiration, 10) });
      await saveActiveChannels(env, channels);
      return new globalThis.Response(JSON.stringify(result), { status: response.status }) as any;
    } catch {
      return new globalThis.Response('Failed to register', { status: 500 }) as any;
    }
  }

  return new globalThis.Response('Unhandled state', { status: 200 }) as any;
};
