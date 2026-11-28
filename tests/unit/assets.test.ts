import { describe, expect, test } from 'vitest';
import { resolveAssets, type AssetManifest } from '../../src/lib/assets';
import { readFileSync } from 'node:fs';

const entry = (path: string, extra = {}) => ({ path, status: 'placeholder' as const, width: 1, height: 1, ...extra });
const manifest: AssetManifest = {
  heroPlate: entry('hero/poster.webp'),
  section2Plate: entry('hero/hold.webp'),
  mounds: entry('hero/fog.png', { alpha: true }),
  cards: entry('cards/tournaments.webp'),
  cardWatch: entry('cards/watch.webp'),
  cardMaps: entry('cards/maps.webp'),
  cardTeams: entry('cards/teams.webp'),
  operator: entry('hero/operator-cutout.webp', { alpha: true }),
  operatorMobile: entry('hero/operator-cutout-mobile.webp', { alpha: true }),
  camera: entry('camera/camera.mp4'),
};

const placeholders = new Set(['/assets/_placeholder/poster.webp', '/assets/_placeholder/fog.png']);

describe('resolveAssets', () => {
  test('falls back to the placeholder when the real file is missing', () => {
    const r = resolveAssets((p) => placeholders.has(p), manifest);
    expect(r.heroPlate?.url).toBe('/assets/_placeholder/poster.webp');
    expect(r.heroPlate?.status).toBe('placeholder');
  });

  test('real file under /media wins over the placeholder', () => {
    const r = resolveAssets((p) => placeholders.has(p) || p === '/media/hero/poster.webp', manifest);
    expect(r.heroPlate?.url).toBe('/media/hero/poster.webp');
    expect(r.heroPlate?.status).toBe('real');
    expect(r.mounds?.status).toBe('placeholder');
  });

  test('camera resolves to null when neither file exists', () => {
    expect(resolveAssets((p) => placeholders.has(p), manifest).camera).toBeNull();
  });

  test('camera resolves to /media/camera/camera.mp4 as real when the clip exists', () => {
    const r = resolveAssets((p) => p === '/media/camera/camera.mp4', manifest);
    expect(r.camera?.url).toBe('/media/camera/camera.mp4');
    expect(r.camera?.status).toBe('real');
  });

  test('the shipped manifest points at the hero plates and the camera clip', () => {
    const shipped = JSON.parse(readFileSync('public/assets/assets.manifest.json', 'utf8')) as AssetManifest;
    expect(shipped.camera.path).toBe('camera/camera.mp4');
    expect(shipped.heroPlate.path).toBe('hero/poster.webp');
    expect(shipped.section2Plate.path).toBe('hero/hold.webp');
  });
});
