import { describe, expect, it } from 'vitest';
import { content } from '../../src/content/content';
import { buildJsonLd, faqLd, jsonLdScript, organizationLd, websiteLd } from '../../src/lib/seo';

const opts = { siteUrl: 'https://comphub.example/', sameAs: ['https://www.twitch.tv/thelastsafe'] };
const c = content.en;

describe('seo', () => {
  it('builds an Organization with logo and sameAs', () => {
    const o = organizationLd(c, opts);
    expect(o['@type']).toBe('Organization');
    expect(o.logo).toBe('https://comphub.example/media/brand/lockup.png');
    expect(o.url).toBe('https://comphub.example');
    expect(o.sameAs).toEqual(['https://www.twitch.tv/thelastsafe']);
  });

  it('defaults sameAs to an empty list and honours a custom logo path', () => {
    const o = organizationLd(c, { siteUrl: 'https://x.test', logoPath: '/l.png' });
    expect(o.sameAs).toEqual([]);
    expect(o.logo).toBe('https://x.test/l.png');
  });

  it('builds a WebSite', () => {
    const w = websiteLd(c, opts);
    expect(w['@type']).toBe('WebSite');
    expect(w.description).toBe(c.description);
  });

  it('builds a FAQPage from the FAQ data', () => {
    const f = faqLd(c.faq.items) as unknown as { mainEntity: { name: string }[] };
    expect(f.mainEntity).toHaveLength(c.faq.items.length);
    expect(f.mainEntity[0]?.name).toBe(c.faq.items[0]?.q);
  });

  it('buildJsonLd returns the three objects', () => {
    expect(buildJsonLd(c, opts).map((x) => x['@type'])).toEqual(['Organization', 'WebSite', 'FAQPage']);
  });

  it('jsonLdScript escapes script terminators and line separators', () => {
    const sep = String.fromCharCode(0x2028, 0x2029);
    const input = { a: '</script><!--', b: 'x' + sep + 'y' };
    const out = jsonLdScript(input);
    expect(out).not.toContain('<');
    expect(out).not.toContain(String.fromCharCode(0x2028));
    expect(out).not.toContain(String.fromCharCode(0x2029));
    expect(JSON.parse(out)).toEqual(input);
  });
});
