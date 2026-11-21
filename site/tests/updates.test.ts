import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/scripts/config';
import { validNews } from '../src/scripts/updates';

const ok = {
  title: 'Call of Duty: Warzone Season 1 Patch Notes',
  date: '2026-11-16',
  kind: 'patch',
  url: 'https://www.callofduty.com/patchnotes/2026/11/call-of-duty-mw4-warzone-season-1-patch-notes',
};

describe('validNews', () => {
  it('keeps well-formed items that link to the official site', () => {
    expect(validNews([ok])).toEqual([ok]);
  });

  it('drops anything else: other hosts, bad dates, unknown kinds, empty titles, non-lists', () => {
    expect(validNews([{ ...ok, url: 'https://evil.example/patchnotes/2026/11/x' }])).toEqual([]);
    expect(validNews([{ ...ok, url: 'javascript:alert(1)' }])).toEqual([]);
    expect(validNews([{ ...ok, date: 'Nov 16' }])).toEqual([]);
    expect(validNews([{ ...ok, kind: 'ad' }])).toEqual([]);
    expect(validNews([{ ...ok, title: ' ' }])).toEqual([]);
    expect(validNews(null)).toEqual([]);
  });

  it('the hand-edited fallback list is valid as written', () => {
    expect(validNews(CONFIG.newsFallback)).toHaveLength(CONFIG.newsFallback.length);
    expect(CONFIG.newsFallback.length).toBeGreaterThan(0);
  });
});
