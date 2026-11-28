import type { APIRoute } from 'astro';
import { CHIBI, DESK_DECAL, DESK_MONITOR } from '../content/desk-monitor';

const pct = (n: number): string => `${+(n * 100).toFixed(3)}%`;
const num = (n: number): string => `${+n.toFixed(6)}`;

/** Desk scene geometry as CSS custom properties (no inline styles under CSP).
 * --dm-k / --dm-ki: plate width/height ratio and its inverse (the cover crop in desk.css uses them with cq units).
 * --dm-x/y/w/h: monitor glass bounding box; --dm-quad: the glass polygon relative to that box (no-JS fallback; the
 * script replaces it with an exact matrix3d). --chibi-*: the figure's box on the plate, feet on the desk surface. */
export function deskMonitorCss(): string {
  const { screen: s, quad, width, height } = DESK_MONITOR;
  const polygon = quad.map((p) => `${pct((p.x - s.x) / s.w)} ${pct((p.y - s.y) / s.h)}`).join(', ');
  const { place } = CHIBI;
  const chibiW = (place.height * height * (CHIBI.width / CHIBI.height)) / width;
  return (
    `:root{--dm-ar:${width} / ${height};--dm-k:${num(width / height)};--dm-ki:${num(height / width)};` +
    `--dm-x:${pct(s.x)};--dm-y:${pct(s.y)};--dm-w:${pct(s.w)};--dm-h:${pct(s.h)};--dm-quad:polygon(${polygon});` +
    `--chibi-x:${pct(place.cx - chibiW / 2)};--chibi-bottom:${pct(1 - place.foot)};` +
    `--chibi-w:${pct(chibiW)};--chibi-h:${pct(place.height)};` +
    `--decal-cx:${pct(DESK_DECAL.cx)};--decal-cy:${pct(DESK_DECAL.cy)};--decal-h:${pct(DESK_DECAL.height)}}\n`
  );
}

export const GET: APIRoute = () =>
  new Response(deskMonitorCss(), { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
