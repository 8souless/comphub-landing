// GET /api/live — live Twitch status + last broadcast, and WZLabs tournaments, as one small JSON.
// Vercel Node serverless function (no framework, no npm dependencies; uses global fetch). Also imported by serve.mjs.
//
// Env (set in the Vercel dashboard, never in these files):
//   TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET  optional. Missing = channels come back with live: null, no error.
//   TWITCH_CHANNELS                         optional, comma-separated logins. Default: thelastsafe.
//
// Response: { channels: [{ name, live, title, viewers, lastVod: { id, title, date } | null }],
//             tournaments: { upcoming: [...], past: [...] }, updatedAt }
// Every upstream call times out after ~5 s; a failing source gives partial data, never a failed response.
import { readFile } from 'node:fs/promises';

const TIMEOUT = 5000;
const WZ = 'https://wzlabs.it';
const LIVE_WINDOW_H = 6;   // a started tournament without a winner counts as live for this many hours
const PAST_LIMIT = 6;      // most recent finished tournaments returned
const UPCOMING_LIMIT = 6;

const get = async (url, init = {}) => {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT) });
  if (!r.ok) throw new Error(`${r.status} ${url.split('?')[0]}`);
  return r.json();
};
const str = (v, max = 140) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '') || null;
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// ---- Twitch (Helix, app access token via client credentials) ------------------
let token = null; // { value, exp } — reused while the function instance stays warm

async function appToken(id, secret) {
  if (token && token.exp > Date.now() + 60_000) return token.value;
  const body = new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials' });
  const r = await get('https://id.twitch.tv/oauth2/token', { method: 'POST', body });
  token = { value: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000 };
  return token.value;
}

export function channelList(env = process.env) {
  const list = String(env.TWITCH_CHANNELS || 'thelastsafe').split(',').map(s => s.trim().toLowerCase())
    .filter(s => /^[a-z0-9_]{3,25}$/.test(s));
  return [...new Set(list)].slice(0, 10);
}

async function twitch(env) {
  const names = channelList(env);
  const blank = names.map(name => ({ name, live: null, title: null, viewers: null, lastVod: null }));
  const id = env.TWITCH_CLIENT_ID, secret = env.TWITCH_CLIENT_SECRET;
  if (!id || !secret) return blank;
  try {
    const headers = { 'Client-Id': id, Authorization: `Bearer ${await appToken(id, secret)}` };
    const q = key => names.map(n => `${key}=${encodeURIComponent(n)}`).join('&');
    const [users, streams] = await Promise.all([
      get(`https://api.twitch.tv/helix/users?${q('login')}`, { headers }),
      get(`https://api.twitch.tv/helix/streams?${q('user_login')}`, { headers }),
    ]);
    const userId = new Map((users.data || []).map(u => [u.login.toLowerCase(), u.id]));
    const live = new Map((streams.data || []).filter(s => s.type === 'live').map(s => [s.user_login.toLowerCase(), s]));
    const vods = await Promise.all(names.map(n => !userId.has(n) ? null
      : get(`https://api.twitch.tv/helix/videos?user_id=${userId.get(n)}&type=archive&first=1`, { headers })
          .then(v => v.data && v.data[0]).catch(() => null)));
    return names.map((name, i) => {
      const s = live.get(name), v = vods[i];
      return {
        name,
        live: userId.has(name) ? !!s : null,
        title: s ? str(s.title, 200) : null,
        viewers: s ? num(s.viewer_count) : null,
        lastVod: v && /^\d+$/.test(v.id) ? { id: v.id, title: str(v.title, 200), date: str(v.created_at, 40) } : null,
      };
    });
  } catch {
    token = null; // drop a possibly bad token; next request gets a new one
    return blank;
  }
}

// ---- WZLabs (public, undocumented API; no CORS, so it is fetched here) ---------
const twitchLogin = url => {
  const m = typeof url === 'string' && /^https?:\/\/(?:www\.)?twitch\.tv\/([a-z0-9_]{3,25})\/?$/i.exec(url.trim());
  return m ? m[1].toLowerCase() : null; // placeholder junk like "..", "00", "Aaa" -> null
};

// Standings from the raw rows (sum of round totals); WZLabs' own recap is used when it covers the tournament.
const standings = rows => (Array.isArray(rows) ? rows : [])
  .map(r => ({ team: str(r.displayTeamName || r.teamName, 80),
               score: (r.rounds || []).reduce((a, x) => a + (num(x.total) || 0) + (num(x.extraScore) || 0), 0) }))
  .filter(r => r.team && r.score > 0)
  .sort((a, b) => b.score - a.score);

const round1 = n => Math.round(n * 10) / 10;

function mapTournament(t, recap, prizes, now) {
  const slug = str(t.slug, 120);
  if (!slug || !/^[a-z0-9-]+$/i.test(slug)) return null;
  const start = Date.parse(t.startAtUtc);
  const winner = str(t.winner, 80);
  const status = !Number.isFinite(start) || start > now ? 'upcoming'
    : !winner && now - start < LIVE_WINDOW_H * 3600_000 ? 'live' : 'finished';
  const top = recap && recap.slug === slug && Array.isArray(recap.topTeams)
    ? recap.topTeams.map(x => ({ team: str(x.displayTeamName || x.teamName, 80), score: num(x.totalScore) })).filter(x => x.team)
    : standings(t.data && t.data.rows);
  const out = {
    slug,
    name: str(t.title, 120) || slug,
    date: Number.isFinite(start) ? new Date(start).toISOString() : null,
    host: str(t.host, 60),
    status,
    winner,
    topTeams: status === 'upcoming' ? [] : top.slice(0, 3).map((x, i) => ({ place: i + 1, team: x.team, score: x.score == null ? null : round1(x.score) })),
    stream: twitchLogin(t.streamUrl),
    url: `${WZ}/tournament/${encodeURIComponent(slug)}`,
  };
  const p = prizes[slug];
  if (p && p.freeEntry === true && num(p.prizePool) != null) {
    out.prize = {
      prizePool: num(p.prizePool),
      currency: /^[A-Z]{3}$/.test(p.currency || '') ? p.currency : 'EUR',
      split: (Array.isArray(p.split) ? p.split : [])
        .filter(s => Number.isInteger(s.place) && s.place > 0 && num(s.amount) != null)
        .map(s => ({ place: s.place, amount: s.amount })).sort((a, b) => a.place - b.place).slice(0, 10),
      freeEntry: true,
    };
  }
  return out;
}

async function loadPrizes() {
  try {
    const p = JSON.parse(await readFile(new URL('../data/prizes.json', import.meta.url), 'utf8'));
    return p && typeof p === 'object' && !Array.isArray(p) ? p : {};
  } catch { return {}; }
}

async function tournaments() {
  const [list, recap, prizes] = await Promise.all([
    get(`${WZ}/api/tournament/virtualize?Start=0&Count=100`).catch(() => null),
    get(`${WZ}/api/tournament/recap`).catch(() => null),
    loadPrizes(),
  ]);
  const now = Date.now();
  const items = (list && Array.isArray(list.tournaments) ? list.tournaments : [])
    .filter(t => t && !t.isPrivate)
    .map(t => mapTournament(t, recap && recap.latest, prizes, now))
    .filter(Boolean);
  const byPrize = (a, b) => (b.prize ? 1 : 0) - (a.prize ? 1 : 0); // prize-backed events first in each group (stable sort)
  const upcoming = items.filter(x => x.status !== 'finished')
    .sort((a, b) => (a.status === 'live' ? -1 : 0) - (b.status === 'live' ? -1 : 0) || String(a.date).localeCompare(String(b.date)))
    .slice(0, UPCOMING_LIMIT).sort(byPrize);
  const past = items.filter(x => x.status === 'finished')
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, PAST_LIMIT).sort(byPrize);
  return { upcoming, past };
}

export async function buildLive(env = process.env) {
  const [channels, tours] = await Promise.all([
    twitch(env).catch(() => channelList(env).map(name => ({ name, live: null, title: null, viewers: null, lastVod: null }))),
    tournaments().catch(() => ({ upcoming: [], past: [] })),
  ]);
  return { channels, tournaments: tours, updatedAt: new Date().toISOString() };
}

export default async function handler(req, res) {
  let body;
  try { body = await buildLive(); }
  catch { body = { channels: [], tournaments: { upcoming: [], past: [] }, updatedAt: new Date().toISOString() }; }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
  res.end(JSON.stringify(body));
}
