import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// WCAG 2.2 contrast for the v3 palette, read from tokens.css so a token edit cannot silently break AA.
const CSS = readFileSync(join(process.cwd(), 'src', 'styles', 'tokens.css'), 'utf8');

function token(name: string): string {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(CSS);
  if (!m?.[1]) throw new Error(`token --${name} not found as a hex value`);
  return m[1];
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(channel);
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

const AA_TEXT = 4.5;
const bone = token('bone');
const bone2 = token('bone-2');
const teal = token('teal');
const teal2 = token('teal-2');
const muted = token('teal-muted');
const lime = token('lime');
const inkLabel = token('text-2');

describe('v3 palette contrast (WCAG AA)', () => {
  it('uses the design-system hex values', () => {
    expect([bone, bone2, teal, teal2, muted, lime].map((h) => h.toLowerCase())).toEqual([
      '#eceae4',
      '#dcd8cf',
      '#0b2a33',
      '#123b47',
      '#4f6b73',
      '#c8f31d',
    ]);
  });

  it.each([
    ['bone text on teal', bone, teal],
    ['bone-2 body on teal', bone2, teal],
    ['bone text on teal-2', bone, teal2],
    ['ink label on teal', inkLabel, teal],
    ['ink label on teal-2', inkLabel, teal2],
    ['teal text on bone', teal, bone],
    ['teal text on bone-2', teal, bone2],
    ['teal-2 body on bone', teal2, bone],
    ['muted label on bone', muted, bone],
    ['lime accent on teal', lime, teal],
    ['teal ink on a lime fill', teal, lime],
    ['teal ink on a bone fill (default primary button)', teal, bone],
  ])('%s passes AA for body text', (_label, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('lime on bone fails, which is why lime is scoped to ink TLS sections only', () => {
    expect(contrast(lime, bone)).toBeLessThan(3);
  });

  it('computes the reference ratios (sanity)', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast(bone, bone)).toBeCloseTo(1, 5);
  });
});

describe('nav pill glass over bright plates (A4)', () => {
  const m = /--nav-glass:\s*rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)/.exec(CSS);
  const toHex = (rgb: number[]): string => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

  it('is the DESIGN.md value rgba(11,42,51,0.86)', () => {
    expect(m?.slice(1).map(Number)).toEqual([11, 42, 51, 0.86]);
  });

  it('keeps bone link text >= 4.5:1 even over a pure white sky (worst case, no blur credit)', () => {
    const [r, g, b, a] = (m?.slice(1) ?? []).map(Number) as [number, number, number, number];
    const over = (c: number): number => c * a + 255 * (1 - a);
    const glassOnWhite = toHex([over(r), over(g), over(b)]);
    expect(contrast(bone, glassOnWhite)).toBeGreaterThanOrEqual(AA_TEXT);
  });
});
