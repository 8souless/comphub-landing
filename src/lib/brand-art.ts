import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assertSvgSafe, rebuildSvg } from './svg-sanitize';

/**
 * Build-time art choices for the hero and the CH mark. The v3 art (public/media/v3, public/brand/mark.svg) wins
 * when its file exists; otherwise the current files keep the page whole. Swap paths here, nowhere else.
 */
export interface ArtImage {
  src: string;
  width: number;
  height: number;
  /** Optional responsive candidates (`url Nw, ...`) with the matching `sizes`. */
  srcset?: string;
  sizes?: string;
}

export interface HeroArt {
  plate: ArtImage;
  operator: ArtImage;
}

export const HERO_ART_V3: HeroArt = {
  plate: {
    src: '/media/v3/hero-plate-2400.webp',
    width: 2400,
    height: 1350,
    srcset: '/media/v3/hero-plate-1200.webp 1200w, /media/v3/hero-plate-2400.webp 2400w',
    sizes: 'max(100vw, 178vh)',
  },
  operator: {
    src: '/media/v3/operator-hero.webp',
    width: 951,
    height: 2400,
    srcset: '/media/v3/operator-hero-mobile.webp 475w, /media/v3/operator-hero.webp 951w',
    sizes: '(max-width: 820px) 40vh, 58vh',
  },
};

export const HERO_ART_FALLBACK: HeroArt = {
  plate: { src: '/media/hero/hold.webp', width: 1280, height: 720 },
  operator: { src: '/media/hero/operator-cutout.webp', width: 700, height: 1874 },
};

export const MARK_SVG_PATH = '/brand/mark.svg';
export const MARK_PNG: ArtImage = { src: '/brand/mark.png', width: 256, height: 263 };

const MAX_SVG_BYTES = 200_000;

/** Pure: each image independently prefers its v3 file. `exists` takes a public URL path. */
export function pickHeroArt(exists: (publicPath: string) => boolean): HeroArt {
  return {
    plate: exists(HERO_ART_V3.plate.src) ? HERO_ART_V3.plate : HERO_ART_FALLBACK.plate,
    operator: exists(HERO_ART_V3.operator.src) ? HERO_ART_V3.operator : HERO_ART_FALLBACK.operator,
  };
}

/**
 * Pure: make an SVG file safe and CSP-clean for inlining (the strict CSP forbids style attributes).
 * Throws (fails the build) when the source holds script, style, foreignObject, animate/set, an on* handler, any href
 * or javascript: (src/lib/svg-sanitize.ts). Returns null when the input is not a single plain <svg> document (the PNG
 * is used then). Otherwise rebuilds it from allow-listed elements and attributes only, drops <title>, and marks the
 * root decorative (aria-hidden, focusable=false) with our class.
 */
export function inlineSvg(raw: string, className: string): string | null {
  if (raw.length === 0 || raw.length > MAX_SVG_BYTES) return null;
  assertSvgSafe(raw);
  const body = raw
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
    .trim();
  if (!/^<svg[\s>]/i.test(body) || !/<\/svg>$/i.test(body)) return null;
  const safeClass = className.replace(/[^a-z0-9 _-]/gi, '');
  return rebuildSvg(body, ` class="${safeClass}" aria-hidden="true" focusable="false"`);
}

/** Build time: the inline mark SVG if public/brand/mark.svg exists and is clean, else null (PNG is used). */
export function readMarkSvg(className: string, root: string = process.cwd()): string | null {
  const file = join(root, 'public', MARK_SVG_PATH);
  if (!existsSync(file)) return null;
  return inlineSvg(readFileSync(file, 'utf8'), className);
}

/** Build time: hero art resolved against the files in public/. */
export function getHeroArt(root: string = process.cwd()): HeroArt {
  return pickHeroArt((p) => existsSync(join(root, 'public', p)));
}

/* ---------- Section plates and material textures ---------- */

export type PlateName = 'what' | 'tournaments' | 'desk' | 'maps' | 'faq' | 'faq-lit' | 'partners' | 'cta' | 'footer';

/** A plate is always a 1200/2400 webp pair; the base has no size suffix. */
export interface PlateArt {
  src: string;
  srcset: string;
  width: number;
  height: number;
}

const PLATE_V3_DIR = '/media/v3/plates';
const PLATE_FALLBACK_DIR = '/media/plates';

const plateFrom = (dir: string, name: PlateName): PlateArt => ({
  src: `${dir}/${name}-1200.webp`,
  srcset: `${dir}/${name}-1200.webp 1200w, ${dir}/${name}-2400.webp 2400w`,
  width: 2400,
  height: 1350,
});

/** Pure: the v3 plate when both its sizes exist, else the current plate of the same name. */
export function pickPlate(name: PlateName, exists: (publicPath: string) => boolean): PlateArt {
  const v3 = plateFrom(PLATE_V3_DIR, name);
  const both = exists(`${PLATE_V3_DIR}/${name}-1200.webp`) && exists(`${PLATE_V3_DIR}/${name}-2400.webp`);
  return both ? v3 : plateFrom(PLATE_FALLBACK_DIR, name);
}

/** Build time: plate resolved against public/. */
export function getPlate(name: PlateName, root: string = process.cwd()): PlateArt {
  return pickPlate(name, (p) => existsSync(join(root, 'public', p)));
}

export type TextureName = 'concrete' | 'paper' | 'grain' | 'topo';

export const TEXTURE_V3: Readonly<Record<TextureName, string>> = {
  // Photographic grounds (FLUX.2 Klein material photos, tools/art/textures_real.py); the procedural
  // concrete.webp / paper.webp from textures_v3.py stay on disk as the previous version.
  concrete: '/media/v3/texture/concrete-real.webp',
  paper: '/media/v3/texture/paper-real.webp',
  grain: '/media/v3/texture/glass-grain.png',
  topo: '/media/v3/texture/topo.svg',
};
/** Without the v3 file the ground stays a flat token colour (null), except grain, which has a shipped copy. */
export const TEXTURE_FALLBACK: Readonly<Record<TextureName, string | null>> = {
  concrete: null,
  paper: null,
  grain: '/media/overlay/grain.png',
  topo: null,
};

const TEXTURE_NAMES: readonly TextureName[] = ['concrete', 'paper', 'grain', 'topo'];

/** Pure: CSS custom properties (`--tex-<name>`) for every texture, `none` when no file exists. */
export function textureCss(exists: (publicPath: string) => boolean): string {
  const decls = TEXTURE_NAMES.map((name) => {
    const path = exists(TEXTURE_V3[name]) ? TEXTURE_V3[name] : TEXTURE_FALLBACK[name];
    return `--tex-${name}:${path ? `url('${path}')` : 'none'}`;
  });
  return `:root{${decls.join(';')}}\n`;
}

/** Build time: the texture stylesheet body resolved against public/. */
export function getTextureCss(root: string = process.cwd()): string {
  return textureCss((p) => existsSync(join(root, 'public', p)));
}
