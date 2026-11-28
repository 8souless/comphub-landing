import { describe, expect, it } from 'vitest';
import { MAX_UPSTREAM_BYTES, UpstreamTooLargeError, readJsonCapped } from '../../src/lib/fetch-json';

const res = (body: string, headers: Record<string, string> = {}): Response => new Response(body, { headers });

describe('readJsonCapped', () => {
  it('parses a small JSON body', async () => {
    expect(await readJsonCapped(res('{"a":1}'))).toEqual({ a: 1 });
  });
  it('rejects when content-length exceeds the cap', async () => {
    const r = res('{}', { 'content-length': String(MAX_UPSTREAM_BYTES + 1) });
    await expect(readJsonCapped(r)).rejects.toBeInstanceOf(UpstreamTooLargeError);
  });
  it('rejects a streamed body that grows past the cap without a content-length', async () => {
    await expect(readJsonCapped(res(`"${'x'.repeat(2000)}"`), 1000)).rejects.toBeInstanceOf(UpstreamTooLargeError);
  });
  it('throws on invalid JSON', async () => {
    await expect(readJsonCapped(res('{nope'))).rejects.toThrow();
  });
  it('falls back to json() for body-less responses', async () => {
    const fake = { headers: new Headers(), body: null, json: async () => ({ ok: true }) } as unknown as Response;
    expect(await readJsonCapped(fake)).toEqual({ ok: true });
  });
});
