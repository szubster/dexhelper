import { describe, it, expect, vi } from 'vitest';
import { MAX_SAVE_SIZE_BYTES, onRequestGet, onRequestPut } from '../[id]';
import type { Env } from '../../../types/env';
import type { R2Bucket } from '@cloudflare/workers-types';

describe('functions/api/saves/[id]', () => {
  const createMockContext = (
    id: string,
    email = 'user@example.com',
    options: { headers?: Record<string, string>; body?: BodyInit | null } = {},
  ) => {
    const mockGet = vi.fn<any>();
    const mockPut = vi.fn<any>();

    const mockBucket = {
      get: mockGet,
      put: mockPut,
    } as unknown as R2Bucket;

    const env: Env = {
      SAVES_BUCKET: mockBucket,
    } as any;

    const data = {
      cloudflareAccess: {
        JWT: {
          payload: {
            email,
          },
        },
      },
    };

    const request = new Request('https://example.com', {
      method: 'PUT',
      headers: new Headers(options.headers ?? { 'client-last-modified': '1234567890' }),
      body: options.body !== undefined ? options.body : 'test save data',
    });

    return {
      env,
      params: { id },
      data,
      request,
      mockGet,
      mockPut,
    };
  };

  describe('onRequestGet', () => {
    it('returns 400 Bad Request for path traversal or invalid save IDs', async () => {
      const invalidIds = ['../secret', '..\\secret', 'folder/id', 'sub/../id', '..', '.', 'bad id', 'a'.repeat(129)];
      for (const id of invalidIds) {
        const ctx = createMockContext(id);
        const response = await onRequestGet(ctx as any);
        expect(response.status).toBe(400);
        expect(ctx.mockGet).not.toHaveBeenCalled();
      }
    });

    it('allows valid save id and returns object with hardening headers', async () => {
      const ctx = createMockContext('valid-save-123.sav');
      const mockObject = {
        body: 'data',
        httpEtag: 'etag-123',
        writeHttpMetadata: vi.fn<any>(),
        customMetadata: { 'client-last-modified': '1234567890' },
      };
      ctx.mockGet.mockResolvedValue(mockObject);

      const response = await onRequestGet(ctx as any);
      expect(response.status).toBe(200);
      expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(response.headers.get('Content-Disposition')).toBe('attachment');
      expect(ctx.mockGet).toHaveBeenCalledWith('user@example.com/valid-save-123.sav');
    });
  });

  describe('onRequestPut', () => {
    it('returns 400 Bad Request for path traversal or invalid save IDs', async () => {
      const invalidIds = ['../secret', '..\\secret', 'folder/id', 'sub/../id', '..', '.', 'bad id', 'a'.repeat(129)];
      for (const id of invalidIds) {
        const ctx = createMockContext(id);
        const response = await onRequestPut(ctx as any);
        expect(response.status).toBe(400);
        expect(ctx.mockPut).not.toHaveBeenCalled();
      }
    });

    it('returns 400 Bad Request for invalid client-last-modified header', async () => {
      const ctx = createMockContext('valid-save-123', 'user@example.com', {
        headers: { 'client-last-modified': 'not-a-timestamp' },
      });
      const response = await onRequestPut(ctx as any);
      expect(response.status).toBe(400);
      expect(ctx.mockPut).not.toHaveBeenCalled();
    });

    it('returns 413 Payload Too Large when content-length exceeds max save size', async () => {
      const ctx = createMockContext('valid-save-123', 'user@example.com', {
        headers: {
          'client-last-modified': '1234567890',
          'content-length': String(MAX_SAVE_SIZE_BYTES + 1),
        },
      });
      const response = await onRequestPut(ctx as any);
      expect(response.status).toBe(413);
      expect(ctx.mockPut).not.toHaveBeenCalled();
    });

    it('returns 413 Payload Too Large when streamed body exceeds max save size', async () => {
      const oversizedPayload = new Uint8Array(MAX_SAVE_SIZE_BYTES + 1);
      const ctx = createMockContext('valid-save-123', 'user@example.com', {
        headers: { 'client-last-modified': '1234567890' },
        body: oversizedPayload,
      });
      const response = await onRequestPut(ctx as any);
      expect(response.status).toBe(413);
      expect(ctx.mockPut).not.toHaveBeenCalled();
    });

    it('allows valid save id and puts object', async () => {
      const ctx = createMockContext('valid-save-123');
      ctx.mockPut.mockResolvedValue(undefined);

      const response = await onRequestPut(ctx as any);
      expect(response.status).toBe(201);
      expect(ctx.mockPut).toHaveBeenCalledWith(
        'user@example.com/valid-save-123',
        expect.any(Uint8Array),
        expect.objectContaining({ customMetadata: { 'client-last-modified': '1234567890' } })
      );
    });
  });
});
