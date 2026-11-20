// Tournaments (WZLabs data via /api/live).
// null = no data yet (or the API is unreachable): empty state + clearly marked example cards.
// { upcoming, past } = real data. Prize info only appears when src/data/prizes.json marks the event freeEntry: true.
import type { Dict } from '../i18n';
import type { Tournament, TournamentStatus, Tournaments } from '../lib/live-types';
import { LOGIN, mainChannel, twitchUrl } from './config';
import { $, el } from './dom';
import { fmtDate, money } from './format';
import { T } from './i18n';

const STEPS: readonly TournamentStatus[] = ['upcoming', 'live', 'finished'];
const statusKey: Record<TournamentStatus, keyof Dict> = { upcoming: 'stUpcoming', live: 'stLive', finished: 'stDone' };
const WZLABS_URL = /^https:\/\/wzlabs\.it\//;

let tournaments: Tournaments | null = null;

type CardData = Pick<Tournament, 'status' | 'name'> & Partial<Tournament>;

function infoRows(x: CardData, example: boolean, t: Dict): [string, string][] {
  if (example)
    return [
      [t.tWhenL, '—'],
      [t.tHostL, '—'],
      [t.tEntryL, t.tFree],
    ];
  const rows: (false | null | undefined | [string, string | null | undefined])[] = [
    [t.tWhenL, fmtDate(x.date, x.status !== 'finished')],
    [t.tHostL, x.host],
    x.status === 'finished' && x.winner ? [t.tWinnerL, x.winner] : null,
    x.prize && [t.tPrizeL, money(x.prize.prizePool, x.prize.currency)],
    x.prize && x.prize.freeEntry && [t.tEntryL, t.tFree],
  ];
  return rows.filter((r): r is [string, string] => !!r && !!r[1]);
}

function placeList(cls: string, label: string, items: HTMLLIElement[]): HTMLDivElement {
  const box = el('div', cls);
  box.append(el('span', 't-sub', label));
  const ol = el('ol');
  ol.append(...items);
  box.append(ol);
  return box;
}

function actionLink(x: CardData, example: boolean, t: Dict): HTMLAnchorElement {
  const act = el('a', 't-act', x.status === 'live' ? t.watch : x.status === 'finished' ? t.tResults : t.tDetails);
  const href =
    x.status === 'live'
      ? twitchUrl(x.stream && LOGIN.test(x.stream) ? x.stream : mainChannel)
      : typeof x.url === 'string' && WZLABS_URL.test(x.url)
        ? x.url
        : '';
  if (example || !href) {
    act.setAttribute('aria-disabled', 'true');
    act.classList.add('off');
  } else {
    act.href = href;
    act.target = '_blank';
    act.rel = 'noopener';
  }
  return act;
}

function card(x: CardData, example: boolean): HTMLLIElement {
  const t = T(),
    i = STEPS.indexOf(x.status);
  const li = el('li', 't-card' + (example ? ' example' : '') + (x.prize ? ' prized' : ''));
  if (example) li.dataset.example = t.tExample;
  li.append(el('span', `t-status ${x.status}`, t[statusKey[x.status]]), el('h3', '', x.name));
  const dl = el('dl');
  infoRows(x, example, t).forEach(([k, v]) => {
    const d = el('div');
    d.append(el('dt', '', k), el('dd', '', v));
    dl.append(d);
  });
  li.append(dl);
  const prize = x.prize;
  if (prize && prize.split && prize.split.length) {
    const rows = prize.split.map((s) => {
      const r = el('li');
      r.append(el('b', '', `#${s.place}`), el('span', '', money(s.amount, prize.currency)));
      return r;
    });
    li.append(placeList('t-split', t.tSplitL, rows));
  }
  if (x.topTeams && x.topTeams.length) {
    const rows = x.topTeams.map((m) => {
      const r = el('li');
      r.append(
        el('b', '', `#${m.place}`),
        el('span', 'tm', m.team),
        el('em', '', m.score != null ? `${m.score} ${t.tPts}` : ''),
      );
      return r;
    });
    li.append(placeList('t-top', t.tTopL, rows));
  }
  const steps = el('ol', 't-steps');
  STEPS.forEach((s, k) => {
    const r = el('li', k < i ? 'past' : k === i ? 'now' : '');
    r.append(el('i'), el('span', '', t[statusKey[s]]));
    steps.append(r);
  });
  li.append(steps, actionLink(x, example, t));
  return li;
}

function group(title: string, list: Tournament[], none: string): HTMLDivElement {
  const wrap = el('div', 't-group');
  wrap.append(el('h3', 't-group-h', title));
  if (list.length) {
    const ul = el('ul', 't-grid');
    ul.append(...list.map((x) => card(x, false)));
    wrap.append(ul);
  } else wrap.append(el('p', 't-none', none));
  return wrap;
}

export function renderTournaments(d: Tournaments | null = tournaments): void {
  const t = T(),
    real = !!d,
    up = d ? d.upcoming : [],
    past = d ? d.past : [],
    any = up.length + past.length > 0;
  $('#tEmpty').hidden = any;
  $('#tNote').hidden = real;
  $('#tSource').hidden = !any;
  $('#tGrid').replaceChildren(...(real ? [] : STEPS.map((s) => card({ status: s, name: t.tName }, true))));
  $('#tLive').replaceChildren(
    ...(any ? [group(t.tUpcomingH, up, t.tNoUpcoming), ...(past.length ? [group(t.tPastH, past, '')] : [])] : []),
  );
}

/** Takes the tournaments part of an /api/live answer if it has the right shape. */
export function takeTournaments(tt: unknown): void {
  const v = tt as Partial<Tournaments> | null | undefined;
  if (v && Array.isArray(v.upcoming) && Array.isArray(v.past)) {
    tournaments = { upcoming: v.upcoming, past: v.past };
    renderTournaments(tournaments);
  }
}
