import { describe, expect, it } from 'vitest';
import { MOBILE_MAX_WIDTH, chooseEncode } from '../src/scripts/film-media';

describe('chooseEncode', () => {
  it('sends wide screens on a good connection to the full encode', () => {
    expect(chooseEncode({ width: 1440, effectiveType: '4g' })).toBe('desktop');
    expect(chooseEncode({ width: MOBILE_MAX_WIDTH })).toBe('desktop');
  });

  it('sends narrow viewports to the small encode', () => {
    expect(chooseEncode({ width: 390, effectiveType: '4g' })).toBe('mobile');
    expect(chooseEncode({ width: MOBILE_MAX_WIDTH - 1 })).toBe('mobile');
  });

  it('respects Data Saver and slow connections on any width', () => {
    expect(chooseEncode({ width: 1920, saveData: true })).toBe('mobile');
    for (const t of ['slow-2g', '2g', '3g']) expect(chooseEncode({ width: 1920, effectiveType: t })).toBe('mobile');
  });
});
