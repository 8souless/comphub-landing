import { describe, expect, it } from 'vitest';
import { STRIP_FRAMES, safeStoryboard, stripFrames } from '../../src/lib/storyboard';

const OK =
  'https://d3fi1amfgojobc.cloudfront.net/b9d77d014393725927f2_thelastsafe_319558023910_1795634108/storyboards/2940592228-strip-0.jpg';

describe('safeStoryboard', () => {
  it('keeps a Twitch storyboard strip on its CDN', () => {
    expect(safeStoryboard(OK)).toBe(OK);
    expect(safeStoryboard(`  ${OK}  `)).toBe(OK);
    expect(safeStoryboard(OK.replace('d3fi1amfgojobc', 'dgeft87wbj63p'))).not.toBeNull();
  });

  it('rejects anything else: other hosts, http, ports, credentials, queries, other paths, junk', () => {
    for (const bad of [
      OK.replace('https:', 'http:'),
      OK.replace('d3fi1amfgojobc.cloudfront.net', 'evil.example.com'),
      OK.replace('d3fi1amfgojobc.cloudfront.net', 'cloudfront.net.evil.example'),
      OK.replace('d3fi1amfgojobc', 'attackerdist'),
      OK.replace('d3fi1amfgojobc', 'd3fi1amfgojobcxyz'),
      OK.replace('cloudfront.net/', 'cloudfront.net:8443/'),
      OK.replace('https://', 'https://user:pw@'),
      `${OK}?x=1`,
      `${OK}#x`,
      OK.replace('-strip-0.jpg', '-info.json'),
      OK.replace('/storyboards/', '/thumb/'),
      'javascript:alert(1)',
      `https://abcdef.cloudfront.net/x/storyboards/1-strip-0.jpg${'a'.repeat(600)}`,
      42,
      null,
      undefined,
    ]) {
      expect(safeStoryboard(bad)).toBeNull();
    }
  });
});

describe('stripFrames', () => {
  it('counts 16:9 frames stacked in the strip', () => {
    expect(stripFrames(320, 1800)).toBe(10);
    expect(stripFrames(320, 900)).toBe(5);
    expect(stripFrames(320, 180)).toBe(1);
  });

  it('falls back to the default for unknown sizes and clamps the count', () => {
    expect(stripFrames(0, 1800)).toBe(STRIP_FRAMES);
    expect(stripFrames(320, Number.NaN)).toBe(STRIP_FRAMES);
    expect(stripFrames(320, 10)).toBe(1);
    expect(stripFrames(320, 180 * 500)).toBe(60);
  });
});
