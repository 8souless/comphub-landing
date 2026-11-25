// The tournament board: The Last Safe's two circuits from /api/live, as a "Next up" lead and a board of recent results.
// null = no data yet (or the API is unreachable): the "Next up" panel points to the Discord and the board stays empty.
// No placeholder or example events, ever. DOM is built with el() (no innerHTML: names come from an outside source).
import type { Dict } from '../i18n';
import type { Tournament, Tournaments } from '../lib/live-types';
import { CONFIG, LOGIN, mainChannel, twitchUrl } from './config';
import { $, $$, el } from './dom';
import { fmtDate } from './format';
import { T, currentLang, markNewTabs } from './i18n';
import {
  CIRCUIT_NAME,
  byCircuit,
  fill,
  formatChips,
  isCircuitFilter,
  runnersUp,
  type CircuitFilter,
} from './tournament-view';

/** Standings pages live on the tournament platform; only links to its tournament pages are followed. */
const STANDINGS_URL = /^https:\/\/wzlabs\.it\/tournament\/[a-z0-9-]+$/i;

let tournaments: Tournaments | null = null;
let filter: CircuitFilter = 'all';
/** Rows the board shows before "Show all results". */
const BOARD_ROWS = 5;
let expanded = false;

function tag(x: Tournament): HTMLSpanElement {
  return el('span', `t-tag ${x.circuit}`, CIRCUIT_NAME[x.circuit]);
}

function chips(x: Tournament, t: Dict): HTMLUListElement {
  const ul = el('ul', 't-chips');
  ul.append(...formatChips(x, t).map((c) => el('li', '', c)));
  return ul;
}

/** An external link that opens in a new tab, or null when the URL is not one we follow. */
function outLink(href: string, cls: string, label: string): HTMLAnchorElement | null {
  if (!href) return null;
  const a = el('a', cls, label);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

/** The event's standings page; the event name rides along for screen readers, so twelve "Standings" links differ. */
function standings(x: Tournament, label: string, cls: string): HTMLAnchorElement | null {
  const a = outLink(typeof x.url === 'string' && STANDINGS_URL.test(x.url) ? x.url : '', cls, label);
  a?.append(el('span', 'sr', ` · ${x.name}`));
  return a;
}

/** The day of the month large, the month and weekday small, in the page language. */
function dateBlock(iso: string | null): HTMLTimeElement {
  const time = el('time', 't-date');
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) {
    time.append(el('b', '', '—'));
    return time;
  }
  const lang = currentLang();
  time.dateTime = d.toISOString();
  time.append(
    el('b', '', d.toLocaleDateString(lang, { day: 'numeric' })),
    el('span', '', d.toLocaleDateString(lang, { month: 'short' })),
    el('span', 't-wd', d.toLocaleDateString(lang, { weekday: 'short' })),
  );
  return time;
}

function discordButton(t: Dict): HTMLAnchorElement {
  const a = el('a', 't-cta', t.tEnter);
  a.dataset.link = 'discord';
  if (CONFIG.discord) {
    a.href = CONFIG.discord;
    a.target = '_blank';
    a.rel = 'noopener';
  } else {
    a.classList.add('disabled');
    a.setAttribute('aria-disabled', 'true');
  }
  return a;
}

/** The next (or live) event, with the way in; or the panel that says where the next date will appear. */
function nextUp(x: Tournament | undefined, t: Dict): HTMLElement {
  const box = el('div', x ? 't-next' : 't-next none');
  box.append(el('p', 't-next-k', x && x.status === 'live' ? t.stLive : t.tNextH));
  if (!x) {
    box.append(el('p', 't-next-none', t.tNoUpcoming), discordButton(t));
    return box;
  }
  const head = el('div', 't-next-head');
  head.append(tag(x), el('h3', '', x.name));
  const when = el('p', 't-next-when', fmtDate(x.date, true));
  const actions = el('div', 't-next-act');
  if (x.status === 'live') {
    const live = outLink(twitchUrl(x.stream && LOGIN.test(x.stream) ? x.stream : mainChannel), 't-cta', t.watch);
    if (live) actions.append(live);
  } else actions.append(discordButton(t));
  const page = standings(x, t.tDetails, 't-link');
  if (page) actions.append(page);
  box.append(head, when, chips(x, t), actions);
  return box;
}

function row(x: Tournament, t: Dict): HTMLLIElement {
  const li = el('li', 't-row');
  li.dataset.circuit = x.circuit;
  const main = el('div', 't-main');
  main.append(tag(x), el('h4', '', x.name), chips(x, t));
  const result = el('div', 't-result');
  const winner = x.winner || x.topTeams[0]?.team;
  const rest = runnersUp(x.topTeams, winner);
  if (winner) result.append(el('span', 't-lbl', t.tWonBy), el('b', 't-win', winner));
  if (rest.length) {
    const ol = el('ol', 't-podium');
    ol.start = 2;
    ol.append(
      ...rest.map((m) => {
        const r = el('li');
        r.append(el('span', '', m.team), el('em', '', m.score != null ? `${m.score} ${t.tPts}` : ''));
        return r;
      }),
    );
    result.append(ol);
  }
  li.append(dateBlock(x.date), main, result);
  const link = standings(x, t.tResults, 't-link');
  if (link) li.append(link);
  return li;
}

export function renderTournaments(d: Tournaments | null = tournaments): void {
  const t = T();
  const up = byCircuit(d ? d.upcoming : [], filter),
    past = byCircuit(d ? d.past : [], filter);
  $('#tNext').replaceChildren(nextUp(up[0], t));
  $('#tBoard').replaceChildren(...(expanded ? past : past.slice(0, BOARD_ROWS)).map((x) => row(x, t)));
  const more = $<HTMLButtonElement>('#tMore');
  more.hidden = past.length <= BOARD_ROWS;
  more.setAttribute('aria-expanded', String(expanded));
  more.textContent = expanded ? t.tShowLess : t.tShowAll;
  // The board stays while there is any data, so a filter with nothing in it says so instead of vanishing.
  $('#tPast').hidden = !d || d.past.length === 0;
  $('#tCount').textContent = past.length
    ? `${fill(t.tCount, past.length)} · ${filter === 'all' ? t.tAll : CIRCUIT_NAME[filter]}`
    : t.tNoResults;
  $('#tSource').hidden = !d || d.upcoming.length + d.past.length === 0;
  markNewTabs(t, $('#tournaments'));
}

/** The All · TLS · Beru Scrims control: one pressed button; arrow keys move between them. */
function initFilter(): void {
  const buttons = $$<HTMLButtonElement>('#tFilter button');
  const select = (b: HTMLButtonElement) => {
    const v = b.dataset.circuit;
    if (!isCircuitFilter(v)) return;
    filter = v;
    buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderTournaments();
  };
  $('#tMore').addEventListener('click', () => {
    expanded = !expanded;
    renderTournaments();
  });
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => select(b));
    b.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = buttons[(i + step + buttons.length) % buttons.length];
      next?.focus();
    });
  });
}
initFilter();

/** Takes the tournaments part of an /api/live answer if it has the right shape. */
export function takeTournaments(tt: unknown): void {
  const v = tt as Partial<Tournaments> | null | undefined;
  if (v && Array.isArray(v.upcoming) && Array.isArray(v.past)) {
    tournaments = { upcoming: v.upcoming, past: v.past };
    renderTournaments(tournaments);
  }
}
