import type { PagesFunction } from '@cloudflare/workers-types';
import type { Env } from './types/env';
import { timingSafeEqualSecret } from './utils/security';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const match = url.pathname.match(/^\/google([a-z0-9]+)\.html$/);

  if (match?.[1] && (await timingSafeEqualSecret(match[1], env.GOOGLE_SITE_VERIFICATION_TOKEN?.trim()))) {
    return new globalThis.Response(`google-site-verification: google${match[1]}.html`, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
      status: 200,
    }) as any;
  }

  return new globalThis.Response('Not found', { status: 404 }) as any;
};
