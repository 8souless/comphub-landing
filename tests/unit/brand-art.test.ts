import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  HERO_ART_FALLBACK,
  HERO_ART_V3,
  TEXTURE_V3,
  getHeroArt,
  getPlate,
  getTextureCss,
  pickPlate,
  textureCss,
  inlineSvg,
  pickHeroArt,
  readMarkSvg,
} from '../../src/lib/brand-art';

describe('pickHeroArt', () => {
  it('prefers each v3 file independently and falls back to the current art', () => {
    expect(pickHeroArt(() => false)).toEqual(HERO_ART_FALLBACK);
    expect(pickHeroArt(() => true)).toEqual(HERO_ART_V3);
    const plateOnly = pickHeroArt((p) => p === HERO_ART_V3.plate.src);
    expect(plateOnly.plate).toBe(HERO_ART_V3.plate);
    expect(plateOnly.operator).toBe(HERO_ART_FALLBACK.operator);
  });

  it('getHeroArt resolves against public/ on disk', () => {
    const root = mkdtempSync(join(tmpdir(), 'comphub-art-'));
    expect(getHeroArt(root)).toEqual(HERO_ART_FALLBACK);
    mkdirSync(join(root, 'public', 'media', 'v3'), { recursive: true });
    writeFileSync(join(root, 'public', HERO_ART_V3.operator.src), 'x');
    expect(getHeroArt(root).operator).toBe(HERO_ART_V3.operator);
  });
});

describe('inlineSvg (strict build-time allow-list)', () => {
  it('rebuilds from allow-listed elements and attributes, drops prolog, comments, title and unknown elements', () => {
    const raw = `<?xml version="1.0"?><!-- c --><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" class="theirs"
      aria-hidden="false" data-x="1" width="10"><title>CompHub</title><desc>d</desc><metadata><rdf/></metadata>
      <g transform="translate(1 1)" id="g"><path d="M0 0" fill="currentColor" fill-rule="evenodd" stroke-width="2"/>
      <linearGradient id="a"><stop offset="0"/></linearGradient><circle cx="1" cy="1" r="1" fill="url(#a)"/></g></svg>`;
    const out = inlineSvg(raw, 'mark');
    expect(out).toBe(
      '<svg class="mark" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" width="10">' +
        '<g transform="translate(1 1)"><path d="M0 0" fill="currentColor" fill-rule="evenodd" stroke-width="2"/>' +
        '<circle cx="1" cy="1" r="1" fill="url(#a)"/></g></svg>',
    );
    for (const gone of ['<?xml', '<!--', '<title', 'CompHub', '<desc', '<metadata', 'linearGradient', 'data-x', 'theirs', 'id=']) {
      expect(out).not.toContain(gone);
    }
  });

  it.each([
    ['onload on the root without whitespace', '<svg/onload=alert(1)></svg>'],
    ['onload with whitespace', '<svg onload="x()"></svg>'],
    ['ONCLICK uppercase', '<svg viewBox="0 0 1 1"><path ONCLICK="x()" d="M0 0"/></svg>'],
    ['nested script', '<svg><g><script>alert(1)</script></g></svg>'],
    ['script with attributes', '<svg><script type="module" src="x.js"></script></svg>'],
    ['style element', '<svg><style>path{fill:red}</style></svg>'],
    ['foreignObject', '<svg><foreignObject><div>x</div></foreignObject></svg>'],
    ['animate with href', '<svg><animate href="#a" attributeName="href" to="javascript:alert(1)"/></svg>'],
    ['animateTransform', '<svg><animateTransform attributeName="transform"/></svg>'],
    ['set element', '<svg><set attributeName="fill" to="red"/></svg>'],
    ['use with href', '<svg><use href="#local"/></svg>'],
    ['xlink:href', '<svg><a xlink:href="https://evil.example"><path d="M0 0"/></a></svg>'],
    ['javascript: url', '<svg><path d="M0 0" fill="javascript:x"/></svg>'],
  ])('throws (fails the build) on %s', (_name, raw) => {
    expect(() => inlineSvg(raw, 'm')).toThrow(/Unsafe SVG/);
  });

  it('drops external url() paint and unquoted attribute values instead of keeping them', () => {
    const out = inlineSvg('<svg viewBox="0 0 1 1"><path d="M0 0" fill="url(https://evil.example/x.svg#a)"/><rect width=5 /></svg>', 'm');
    expect(out).not.toContain('evil.example');
    expect(out).not.toContain('<rect width');
  });

  it('rejects non-svg, empty or oversized input and sanitises the class', () => {
    expect(inlineSvg('', 'm')).toBeNull();
    expect(inlineSvg('<div></div>', 'm')).toBeNull();
    expect(inlineSvg(`<svg>${'a'.repeat(200_001)}</svg>`, 'm')).toBeNull();
    expect(inlineSvg('<svg></svg>', 'a"b<c')).toBe('<svg class="abc" aria-hidden="true" focusable="false"></svg>');
  });

  it('the shipped mark.svg passes, keeps its path and loses its <title>', () => {
    const out = readMarkSvg('nav-mark-art');
    expect(out).toMatch(/^<svg class="nav-mark-art" aria-hidden="true" focusable="false" /);
    expect(out).toContain('<path fill-rule="evenodd" d="M128.06');
    expect(out).not.toContain('<title');
  });

  it('readMarkSvg returns null without the file and the inline markup with it', () => {
    const root = mkdtempSync(join(tmpdir(), 'comphub-mark-'));
    expect(readMarkSvg('m', root)).toBeNull();
    mkdirSync(join(root, 'public', 'brand'), { recursive: true });
    writeFileSync(join(root, 'public', 'brand', 'mark.svg'), '<svg viewBox="0 0 1 1"></svg>');
    expect(readMarkSvg('m', root)).toBe('<svg class="m" aria-hidden="true" focusable="false" viewBox="0 0 1 1"></svg>');
    writeFileSync(join(root, 'public', 'brand', 'mark.svg'), '<svg/onload=alert(1)></svg>');
    expect(() => readMarkSvg('m', root)).toThrow(/Unsafe SVG/);
  });
});

describe('section plates and textures', () => {
  it('pickPlate prefers the v3 pair and falls back to the current plate when either size is missing', () => {
    const v3 = pickPlate('what', () => true);
    expect(v3.src).toBe('/media/v3/plates/what-1200.webp');
    expect(v3.srcset).toBe('/media/v3/plates/what-1200.webp 1200w, /media/v3/plates/what-2400.webp 2400w');
    expect(pickPlate('what', () => false).src).toBe('/media/plates/what-1200.webp');
    const halfDone = pickPlate('cta', (p) => p.endsWith('-1200.webp'));
    expect(halfDone.src).toBe('/media/plates/cta-1200.webp');
  });

  it('getPlate resolves against public/ on disk', () => {
    const root = mkdtempSync(join(tmpdir(), 'comphub-plate-'));
    expect(getPlate('faq', root).src).toBe('/media/plates/faq-1200.webp');
    mkdirSync(join(root, 'public', 'media', 'v3', 'plates'), { recursive: true });
    for (const size of ['1200', '2400']) writeFileSync(join(root, 'public', 'media', 'v3', 'plates', `faq-${size}.webp`), 'x');
    expect(getPlate('faq', root).src).toBe('/media/v3/plates/faq-1200.webp');
  });

  it('textureCss emits every texture variable, v3 file or fallback or none', () => {
    const all = textureCss(() => true);
    for (const [name, path] of Object.entries(TEXTURE_V3)) expect(all).toContain(`--tex-${name}:url('${path}')`);
    const none = textureCss(() => false);
    expect(none).toContain('--tex-concrete:none');
    expect(none).toContain('--tex-paper:none');
    expect(none).toContain("--tex-grain:url('/media/overlay/grain.png')");
    expect(none.startsWith(':root{')).toBe(true);
    expect(getTextureCss(mkdtempSync(join(tmpdir(), 'comphub-tex-')))).toContain('--tex-topo:none');
  });
});
