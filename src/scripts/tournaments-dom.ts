// DOM builders for #tournaments. textContent only (never innerHTML); every href comes from a validated RowView
// (wzlabs.it tournament URL or twitch.tv/videos/<id>), and a row without one renders as plain text.
// Past slides show name, date, format and the archive: never teams, winners, standings or the raw VOD title.
import { TOURNAMENTS_COPY } from '../content/tournaments-copy';
import { durationLabel, formatDuration, formatLocal, formatLocalDate } from '../lib/tournaments-view';
import type { RowView, SeriesGroup } from '../lib/tournaments-view';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function el(tag: string, cls?: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function timeEl(iso: string | null, cls: string, text: string): HTMLElement {
  const t = el('time', cls, text);
  if (iso) t.setAttribute('datetime', iso);
  return t;
}

const localTime = (row: RowView, cls: string): HTMLElement =>
  timeEl(row.iso, `${cls} num`, row.iso ? formatLocal(row.iso) : row.utcText);

const chip = (row: RowView): HTMLElement => el('span', `chip chip--${row.status}`, row.statusLabel);

/** External link that opens in a new tab; the accessible name says so (aria-label, or a hidden hint). */
function externalLink(href: string, cls: string, text: string, label?: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.className = cls;
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.append(text);
  if (label) a.setAttribute('aria-label', `${label} (opens in a new tab)`);
  else a.append(el('span', 'sr-only', ' (opens in a new tab)'));
  return a;
}

function leaderboard(row: RowView): HTMLElement | null {
  if (row.status !== 'live' || !row.leaderboard.length) return null;
  const ol = el('ol', 'tfeat-board');
  ol.setAttribute('aria-label', `Live standings for ${row.name}`);
  for (const r of row.leaderboard) {
    const li = el('li', 'tfeat-board-row');
    li.append(el('span', 'num', String(r.position)), el('span', 'tfeat-team', r.team), el('span', 'num', String(r.score)));
    ol.append(li);
  }
  return ol;
}

export function featuredCard(row: RowView): HTMLElement {
  const card = el('article', `tfeat tfeat--${row.status}`);
  const top = el('div', 'tfeat-top');
  top.append(el('p', 'tour-label', row.series), chip(row));
  const facts = el('div', 'tfeat-facts');
  facts.append(localTime(row, 'tfeat-time'), el('p', 'tfeat-format', row.formatText));
  card.append(top, el('h3', 'tfeat-name', row.name), facts);
  const board = leaderboard(row);
  if (board) card.append(board);
  if (row.url) {
    const text = row.status === 'live' ? 'Follow live' : 'View event';
    card.append(externalLink(row.url, 'btn btn--primary tfeat-cta', text, `${text}: ${row.name} on WZLabs`));
  }
  return card;
}

function seriesRow(row: RowView, featured: RowView | null): HTMLElement {
  const li = el('li', row === featured ? 'srow is-featured' : 'srow');
  const label = `${row.name}, ${row.statusLabel}, ${row.formatText} on WZLabs`;
  const box = row.url ? externalLink(row.url, 'srow-link', '', label) : el('div', 'srow-link');
  box.prepend(el('span', 'srow-name', row.name), localTime(row, 'srow-time'));
  li.append(box);
  return li;
}

export function seriesIndex(groups: readonly SeriesGroup[], active: string | null, featured: RowView | null): HTMLElement {
  const list = el('ol', 'series-list');
  for (const g of groups) {
    const item = el('li', g.series === active ? 'series is-active' : 'series');
    const head = el('div', 'series-head');
    const count = el('span', 'series-count num', String(g.rows.length));
    count.append(el('span', 'sr-only', g.rows.length === 1 ? ' event' : ' events'));
    head.append(el('span', 'series-dot'), el('span', 'series-name', g.series), count);
    const rows = el('ul', 'series-rows');
    rows.append(...g.rows.map((r) => seriesRow(r, featured)));
    item.append(head, rows);
    list.append(item);
  }
  return list;
}

function glyph(cls: string, d: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', cls);
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}
const PLAY = 'M8 5.5v13l11-6.5z';

/** Visible "3:42:10" for the eye; the spoken form ("Length 3 h 42 min") replaces it for screen readers. */
function durationEl(cls: string, sec: number): HTMLElement | null {
  const length = formatDuration(sec);
  if (!length) return null;
  const node = el('span', cls);
  const shown = el('span', '', length);
  shown.setAttribute('aria-hidden', 'true');
  node.append(el('span', 'sr-only', `Length ${durationLabel(sec)}`), shown);
  return node;
}

function slideMedia(row: RowView): HTMLElement {
  const media = el('div', 'pc-media');
  const vod = row.vod ?? null;
  if (vod?.thumbnail) {
    const img = document.createElement('img');
    img.className = 'pc-thumb';
    img.src = vod.thumbnail;
    img.alt = '';
    img.width = 640;
    img.height = 360;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    media.append(img);
  } else {
    // Our own topo contours stand in for a missing thumbnail; the play glyph only when a VOD exists.
    const ph = el('div', 'pc-ph');
    if (vod) ph.append(glyph('pc-play', PLAY));
    media.append(ph);
  }
  return media;
}

/** One slide: a labelled group ("2 of 8: name") holding the thumbnail, its series tag and length. No controls. */
export function pastSlide(row: RowView, index: number, total: number): HTMLElement {
  const slide = el('div', 'pc-slide');
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', `${index + 1} of ${total}: ${row.name}`);
  slide.dataset.slide = String(index);
  slide.dataset.key = row.slug;
  const tag = el('span', 'pc-tag', row.series);
  tag.setAttribute('aria-hidden', 'true');
  slide.append(slideMedia(row), tag);
  const badge = row.vod ? durationEl('pc-dur num', row.vod.durationSec) : null;
  if (badge) slide.append(badge);
  return slide;
}

function fact(cls: string, child: Node | string): HTMLElement {
  const li = el('li', cls);
  li.append(child);
  return li;
}

function detailActions(row: RowView): HTMLElement[] {
  const copy = TOURNAMENTS_COPY.past;
  const out: HTMLElement[] = [];
  if (row.vod) {
    const vod = externalLink(row.vod.url, 'btn btn--secondary pc-vod', copy.watch, `${copy.watch}: ${row.name} on Twitch`);
    vod.prepend(glyph('pc-vod-glyph', PLAY));
    vod.dataset.action = 'vod';
    out.push(vod);
  } else {
    out.push(el('span', 'pc-novod meta', copy.noVod));
  }
  if (row.url) {
    const page = externalLink(row.url, 'btn btn--tertiary pc-event', copy.event, `${copy.event}: ${row.name} on WZLabs`);
    page.dataset.action = 'event';
    out.push(page);
  }
  return out;
}

const slot = (root: HTMLElement, name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-d-${name}]`);

/** Fills the details under the carousel for the active slide: tournament NAME (never the VOD title), meta, actions. */
export function fillPastDetail(detail: HTMLElement, row: RowView, index: number, total: number): void {
  slot(detail, 'pos')?.replaceChildren(`Event ${index + 1} of ${total}`);
  slot(detail, 'series')?.replaceChildren(row.series);
  slot(detail, 'name')?.replaceChildren(row.name);
  slot(detail, 'index')?.replaceChildren(String(index + 1).padStart(2, '0'));
  slot(detail, 'total')?.replaceChildren(`/ ${String(total).padStart(2, '0')}`);
  const facts: HTMLElement[] = [
    fact('pc-fact', timeEl(row.iso, 'num', formatLocalDate(row.iso))),
    fact('pc-fact', row.formatText),
  ];
  const length = row.vod ? durationEl('num', row.vod.durationSec) : null;
  if (length) facts.push(fact('pc-fact', length));
  slot(detail, 'facts')?.replaceChildren(...facts);
  slot(detail, 'actions')?.replaceChildren(...detailActions(row));
}
