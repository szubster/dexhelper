import type { PagesFunction } from '@cloudflare/workers-types';
import { onRequestGet as googleVerification } from './google-verification';
import type { Env } from './types/env';

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);

  // Intercept Google domain verification files
  if (/^\/google([a-z0-9]+)\.html$/.test(url.pathname)) {
    return googleVerification(context);
  }

  return context.next();
};
