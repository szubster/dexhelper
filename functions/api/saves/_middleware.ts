import cloudflareAccessPlugin from '@cloudflare/pages-plugin-cloudflare-access';
import type { Response as CfResponse, PagesFunction } from '@cloudflare/workers-types';
import type { Env } from '../../types/env';

function normalizeAccessDomain(rawDomain: string | undefined): `https://${string}.cloudflareaccess.com` | null {
  const trimmed = rawDomain?.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol !== 'https:' ||
      !parsed.hostname.endsWith('.cloudflareaccess.com') ||
      parsed.hostname === '.cloudflareaccess.com' ||
      parsed.pathname !== '/' ||
      parsed.search !== '' ||
      parsed.hash !== ''
    ) {
      return null;
    }

    return parsed.origin as `https://${string}.cloudflareaccess.com`;
  } catch {
    return null;
  }
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const domain = normalizeAccessDomain(context.env.CLOUDFLARE_ACCESS_DOMAIN);
  const aud = context.env.CLOUDFLARE_ACCESS_AUD?.trim();

  if (!domain || !aud) {
    return new globalThis.Response('Unauthorized', { status: 401 }) as unknown as CfResponse;
  }

  return cloudflareAccessPlugin({
    domain,
    aud,
  })(context);
};
