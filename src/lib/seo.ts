// Pure JSON-LD builders. No side effects, no DOM.
import type { Content } from '../content/content';

export interface JsonLd {
  '@context': 'https://schema.org';
  '@type': string;
  [key: string]: unknown;
}

export interface SeoOptions {
  siteUrl: string; // origin, e.g. https://comphub.example
  logoPath?: string;
  sameAs?: readonly string[];
}

const DEFAULT_LOGO = '/media/brand/lockup.png';

const trimSlash = (url: string): string => url.replace(/\/+$/, '');

export function organizationLd(c: Pick<Content, 'title'>, o: SeoOptions): JsonLd {
  const base = trimSlash(o.siteUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: c.title,
    url: base,
    logo: base + (o.logoPath ?? DEFAULT_LOGO),
    sameAs: [...(o.sameAs ?? [])],
  };
}

export function websiteLd(c: Pick<Content, 'title' | 'description'>, o: SeoOptions): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: c.title,
    url: trimSlash(o.siteUrl),
    description: c.description,
    inLanguage: 'en',
  };
}

export function faqLd(items: readonly { q: string; a: string }[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

export function buildJsonLd(c: Content, o: SeoOptions): JsonLd[] {
  return [organizationLd(c, o), websiteLd(c, o), faqLd(c.faq.items)];
}

// Safe inside <script type="application/ld+json">: "<" is escaped, so "</script>" and
// "<!--" cannot appear; U+2028 and U+2029 are escaped for older parsers.
export function jsonLdScript(obj: unknown): string {
  const bs = String.fromCharCode(92);
  const esc = (code: number): string => bs + "u" + code.toString(16).padStart(4, "0");
  return JSON.stringify(obj).replace(new RegExp("[<" + String.fromCharCode(0x2028, 0x2029) + "]", "g"), (ch) => esc(ch.charCodeAt(0)));
}
