// S2: the CSP ships as a response header (adapter staticHeaders), with frame-ancestors, and nothing loosened.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const config = readFileSync(join(process.cwd(), 'astro.config.mjs'), 'utf8');
const vercel = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8')) as {
  headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
};

describe('Content-Security-Policy delivery', () => {
  it('asks the Vercel adapter to emit the hashed CSP as a header, not a <meta>', () => {
    expect(config).toMatch(/vercel\(\{\s*staticHeaders:\s*isBuild\s*\}\)/);
    expect(config).toMatch(/const isBuild = process\.argv\.slice\(2\)\.includes\('build'\)/);
  });

  it('includes frame-ancestors none and keeps the strict directives', () => {
    for (const d of [
      "default-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      'frame-src https://player.twitch.tv',
    ]) {
      expect(config).toContain(d);
    }
    expect(config).not.toMatch(/unsafe-inline|unsafe-eval|\*\s*;|'\*'/);
  });

  it('vercel.json carries no second CSP that could override the hashed one, and still denies framing', () => {
    const all = vercel.headers.flatMap((h) => h.headers);
    expect(all.some((h) => h.key.toLowerCase() === 'content-security-policy')).toBe(false);
    expect(all.find((h) => h.key === 'X-Frame-Options')?.value).toBe('DENY');
  });
});
