/**
 * Build-time guard: content that must never reach an inlined SVG. Any hit throws and fails the build, so a hostile or
 * careless mark.svg is fixed at the source instead of being silently half-cleaned.
 */
export const SVG_FORBIDDEN: ReadonlyArray<readonly [string, RegExp]> = [
  ['<script', /<script/i],
  ['<style', /<style/i],
  ['foreignObject', /foreignObject/i],
  ['<animate', /<animate/i],
  ['<set', /<set\b/i],
  ['event handler attribute', /(?:^|[^a-z0-9_-])on[a-z]+\s*=/i],
  ['href / xlink:href', /href\s*=/i],
  ['javascript:', /javascript\s*:/i],
];

/** Elements kept by the allow-list (everything else is dropped with its content). */
const SVG_ELEMENTS = new Set(['svg', 'g', 'path', 'circle', 'rect', 'polygon', 'polyline', 'line', 'ellipse', 'defs']);
/** Attributes kept by the allow-list (plus any stroke-*). Root class/aria/focusable are replaced by ours. */
const SVG_ATTRS = new Set([
  'viewbox', 'd', 'fill', 'stroke', 'transform', 'points', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2',
  'width', 'height', 'fill-rule', 'clip-rule', 'opacity', 'aria-hidden', 'focusable', 'class', 'xmlns',
]);
const ROOT_OWNED = new Set(['class', 'aria-hidden', 'focusable']);
/** Canonical casing for the one camelCase attribute we keep. */
const ATTR_CASE: Readonly<Record<string, string>> = { viewbox: 'viewBox' };
const TAG_RE = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>/g;
const ATTR_RE = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;
/** A paint/reference value may only point inside the document. */
const URL_RE = /url\s*\(/i;
const LOCAL_URL_RE = /^url\(#[\w-]+\)$/;

const allowedAttr = (name: string): boolean => SVG_ATTRS.has(name) || name.startsWith('stroke-');

function safeValue(value: string): string | null {
  if (/[<>]/.test(value)) return null;
  if (URL_RE.test(value) && !LOCAL_URL_RE.test(value.trim())) return null;
  return value.replace(/&(?![a-z]+;|#\d+;|#x[0-9a-f]+;)/gi, '&amp;');
}

function cleanAttrs(raw: string, isRoot: boolean): string {
  const out: string[] = [];
  for (const m of raw.matchAll(ATTR_RE)) {
    const name = (m[1] ?? '').toLowerCase();
    const value = m[2] ?? m[3];
    if (value === undefined || !allowedAttr(name) || (isRoot && ROOT_OWNED.has(name))) continue;
    const safe = safeValue(value);
    if (safe !== null) out.push(`${ATTR_CASE[name] ?? name}="${safe}"`);
  }
  return out.length ? ` ${out.join(' ')}` : '';
}

/** Throws when the source holds anything from SVG_FORBIDDEN. */
export function assertSvgSafe(raw: string): void {
  const hit = SVG_FORBIDDEN.find(([, re]) => re.test(raw));
  if (hit) throw new Error(`Unsafe SVG: contains ${hit[0]}. Clean the file; the build refuses to inline it.`);
}

/**
 * Rebuild the markup from allow-listed elements and attributes only. Text, comments and every other element (with
 * its whole subtree: title, desc, metadata, gradients, ...) are dropped. `rootAttrs` lead the root <svg> tag.
 */
export function rebuildSvg(body: string, rootAttrs: string): string {
  const out: string[] = [];
  let dropDepth = 0;
  let rootSeen = false;
  for (const m of body.matchAll(TAG_RE)) {
    const [, closing, rawName = '', attrs = '', selfClose] = m;
    const name = rawName.toLowerCase();
    const allowed = SVG_ELEMENTS.has(name);
    if (dropDepth > 0 || !allowed) {
      if (!selfClose) dropDepth += closing ? -1 : 1;
      dropDepth = Math.max(0, dropDepth);
      continue;
    }
    if (closing) {
      out.push(`</${name}>`);
      continue;
    }
    const isRoot: boolean = name === 'svg' && !rootSeen;
    rootSeen = rootSeen || isRoot;
    out.push(`<${name}${isRoot ? rootAttrs : ''}${cleanAttrs(attrs, isRoot)}${selfClose ? '/' : ''}>`);
  }
  return out.join('');
}
