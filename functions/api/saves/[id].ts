import type { PagesFunction } from '@cloudflare/workers-types';
import type { PluginData } from '@cloudflare/pages-plugin-cloudflare-access';
import type { Env } from '../../types/env';

const MAX_SAVE_ID_LENGTH = 128;
const SAVE_ID_PATTERN = /^[a-zA-Z0-9._-]+$/;
const CLIENT_LAST_MODIFIED_PATTERN = /^\d{1,16}$/;
export const MAX_SAVE_SIZE_BYTES = 5 * 1024 * 1024;

function isValidSaveId(id: string): boolean {
  if (!id || typeof id !== 'string') return false;
  if (id.length > MAX_SAVE_ID_LENGTH) return false;
  if (id === '.' || id.includes('..')) return false;
  return SAVE_ID_PATTERN.test(id);
}

async function readBodyWithLimit(request: Request, maxBytes: number): Promise<Uint8Array | null> {
  if (!request.body) {
    return new Uint8Array(0);
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const result = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

export const onRequestGet: PagesFunction<Env, 'id', PluginData> = async ({ env, params, data }) => {
  const email = data.cloudflareAccess?.JWT?.payload?.email;
  if (!email) return new globalThis.Response('Unauthorized', { status: 401 }) as any;
  const id = params.id as string;
  if (!isValidSaveId(id)) {
    return new globalThis.Response('Bad Request', { status: 400 }) as any;
  }
  const object = await env.SAVES_BUCKET.get(`${email}/${id}`);
  if (!object) return new globalThis.Response('Not Found', { status: 404 }) as any;
  const headers = new Headers();
  object.writeHttpMetadata(headers as any);
  headers.set('etag', object.httpEtag);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Disposition', 'attachment');

  if (object.customMetadata?.['client-last-modified']) {
    headers.set('client-last-modified', object.customMetadata['client-last-modified']);
  }

  return new globalThis.Response(object.body as unknown as ReadableStream, { headers }) as any;
};

export const onRequestPut: PagesFunction<Env, 'id', PluginData> = async ({ request, env, params, data }) => {
  const email = data.cloudflareAccess?.JWT?.payload?.email;
  if (!email) return new globalThis.Response('Unauthorized', { status: 401 }) as any;
  const id = params.id as string;
  if (!isValidSaveId(id)) {
    return new globalThis.Response('Bad Request', { status: 400 }) as any;
  }

  const clientLastModified = request.headers.get('client-last-modified');
  if (clientLastModified !== null && !CLIENT_LAST_MODIFIED_PATTERN.test(clientLastModified)) {
    return new globalThis.Response('Bad Request', { status: 400 }) as any;
  }

  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader !== null) {
    if (!/^\d+$/.test(contentLengthHeader)) {
      return new globalThis.Response('Bad Request', { status: 400 }) as any;
    }
    if (Number.parseInt(contentLengthHeader, 10) > MAX_SAVE_SIZE_BYTES) {
      return new globalThis.Response('Payload Too Large', { status: 413 }) as any;
    }
  }

  const bodyBytes = await readBodyWithLimit(request as unknown as Request, MAX_SAVE_SIZE_BYTES);
  if (bodyBytes === null) {
    return new globalThis.Response('Payload Too Large', { status: 413 }) as any;
  }

  const customMetadata: Record<string, string> = {};
  if (clientLastModified) {
    customMetadata['client-last-modified'] = clientLastModified;
  }

  await env.SAVES_BUCKET.put(`${email}/${id}`, bodyBytes, {
    customMetadata,
  });
  return new globalThis.Response('Created', { status: 201 }) as any;
};
