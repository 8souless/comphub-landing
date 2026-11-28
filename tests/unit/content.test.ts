import { describe, expect, it } from 'vitest';
import { ANCHORS, CONTENT, content, getContent } from '../../src/content/content';

const c = content.en;
const banned = /\b(paid|wager|bet|buy-in|entry fee|prize|seamless|elevate|unleash|dive in)\b/i;

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => strings(v, out));
  return out;
}

describe('content', () => {
  it('getContent defaults to en and CONTENT is the same object', () => {
    expect(getContent()).toBe(c);
    expect(CONTENT).toBe(c);
  });

  it('every nav and card anchor exists in the anchor list', () => {
    for (const item of c.nav) expect(ANCHORS).toContain(item.href.replace('#', ''));
    for (const card of c.s2.cards) expect(ANCHORS).toContain(card.href.replace('#', ''));
    expect(c.anchors.map((a) => a.id)).toEqual([...ANCHORS]);
  });

  it('has the expected hero shape', () => {
    expect(c.description.length).toBeLessThan(160);
    expect(c.captions).toHaveLength(4);
    expect(c.s2.title).toHaveLength(3);
    expect(c.s2.cards).toHaveLength(3);
    expect(c.ctas.primary.label).toBe('Join CompHub');
    expect(c.ctas.primary.href).toMatch(/^https:\/\/discord\.com\/invite\//);
    expect(c.ctas.secondary.label).toBe('Watch live');
    expect(c.ctas.secondary.href).toBe('https://www.twitch.tv/thelastsafe');
  });

  it('has a non-empty FAQ, partners, emotes and operator story', () => {
    expect(c.faq.items.length).toBeGreaterThan(0);
    c.faq.items.forEach((i) => {
      expect(i.q).not.toBe('');
      expect(i.a).not.toBe('');
    });
    expect(c.partners.items.map((p) => p.href)).toEqual(['https://www.twitch.tv/thelastsafe', 'https://wzlabs.it']);
    expect(c.desk.emotes.length).toBeGreaterThan(0);
    expect(c.desk.story.paragraphs.length).toBeGreaterThanOrEqual(3);
  });

  it('lists the three maps with two or more POIs each', () => {
    expect(c.maps.items.map((m) => m.name)).toEqual(['Hajin', 'Zodiac', 'Rebirth Island']);
    c.maps.items.forEach((m) => expect(m.pois.length).toBeGreaterThanOrEqual(2));
  });

  it('does not list teams that have played', () => {
    expect(c).not.toHaveProperty('teams');
    expect(c).not.toHaveProperty('history');
    expect(ANCHORS).not.toContain('teams');
  });

  it('has three numbered what-is rows and a final CTA', () => {
    expect(c.whatIs.items.map((i) => i.index)).toEqual(['01', '02', '03']);
    expect(c.whatIs.cta.href).toBe('#tournaments');
    expect(c.finalCta.primary.label).toBe('Join CompHub');
    expect(c.finalCta.secondary.href).toBe('https://www.twitch.tv/thelastsafe');
  });

  it('contains no banned words', () => {
    for (const s of strings(c)) expect(s).not.toMatch(banned);
  });
});
