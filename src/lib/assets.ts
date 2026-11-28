import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type AssetKey =
  | 'heroPlate'
  | 'section2Plate'
  | 'mounds'
  | 'cards'
  | 'cardWatch'
  | 'cardMaps'
  | 'cardTeams'
  | 'operator'
  | 'operatorMobile'
  | 'camera';
export interface AssetEntry {
  path: string;
  status: 'placeholder' | 'real';
  width: number;
  height: number;
  alpha?: boolean;
}
export type AssetManifest = Record<AssetKey, AssetEntry>;
/** Each entry carries the resolved URL, or null when no file exists (camera and the cut-outs). */
export type ResolvedAssets = Record<AssetKey, (AssetEntry & { url: string }) | null>;

/** Real art lives under /media/<path>; the old placeholders (flat file names) stay under /assets/_placeholder/. */
const BASE = '/media/';
const PLACEHOLDER_BASE = '/assets/_placeholder/';

export function loadManifest(): AssetManifest {
  const file = join(process.cwd(), 'public', 'assets', 'assets.manifest.json');
  return JSON.parse(readFileSync(file, 'utf8')) as AssetManifest;
}

/** Pure: real file wins, then placeholder, else null. `exists` takes a /assets/... URL path. */
export function resolveAssets(
  exists: (publicPath: string) => boolean,
  manifest: AssetManifest = loadManifest(),
): ResolvedAssets {
  const out = {} as ResolvedAssets;
  for (const key of Object.keys(manifest) as AssetKey[]) {
    const entry = manifest[key];
    const real = BASE + entry.path;
    const placeholder = PLACEHOLDER_BASE + (entry.path.split('/').pop() ?? entry.path);
    if (exists(real)) out[key] = { ...entry, status: 'real', url: real };
    else if (exists(placeholder)) out[key] = { ...entry, status: 'placeholder', url: placeholder };
    else out[key] = null;
  }
  return out;
}

/** Thin filesystem wrapper, for build time. */
export function getAssets(): ResolvedAssets {
  return resolveAssets((p) => existsSync(join(process.cwd(), 'public', p)));
}
