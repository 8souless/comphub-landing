// CompHub landing: one pre-rendered film scrubbed by scroll, with live layers on top, then normal page sections.
(() => {
  // ---- Settings you may edit ------------------------------------------------
  const CONFIG = {
    discord: 'https://discord.com/invite/PmqbyY7yVA', // The Last Safe's Discord invite. Empty = button shows "coming soon".
    // Twitch logins shown in the channel switcher; the first one is the default.
    // WZLabs' own Twitch channel name is still unconfirmed: add it here (and to TWITCH_CHANNELS on Vercel) once known.
    // Channels listed in TWITCH_CHANNELS are added to the switcher automatically too.
    channels: ['thelastsafe'],
    // Manual fallback: a Twitch VOD id (digits only, e.g. '2301234567') to play on the default channel when it is offline
    // and /api/live has no Twitch keys. Empty = Twitch's own offline screen. With keys, the last broadcast is found automatically.
    fallbackVod: '',
    film: 'media/film.mp4',
    // Map bands over the film: point-of-interest images per map, with names in each language.
    // To replace an image, put the new file in media/maps/ and change its `img` here (16:9 for Hajin/Zodiac, square for Rebirth).
    maps: {
      hajin: [
        { img: 'media/maps/hajin-chang-san-air-base.webp', name: { en: 'Chang-San Air Base', it: 'Base aerea di Chang-San', fr: 'Base aérienne de Chang-San', es: 'Base aérea de Chang-San', de: 'Luftwaffenstützpunkt Chang-San' } },
        { img: 'media/maps/hajin-cheonwang-peak-array.webp', name: { en: 'Cheonwang Peak Array', it: 'Antenne del picco Cheonwang', fr: 'Antennes du pic Cheonwang', es: 'Antenas del pico Cheonwang', de: 'Antennenfeld am Cheonwang' } },
        { img: 'media/maps/hajin-mirae-general-hospital.webp', name: { en: 'Mirae General Hospital', it: 'Ospedale generale Mirae', fr: 'Hôpital général Mirae', es: 'Hospital general Mirae', de: 'Mirae-Krankenhaus' } },
        { img: 'media/maps/hajin-prison.webp', name: { en: 'Prison', it: 'Prigione', fr: 'Prison', es: 'Prisión', de: 'Gefängnis' } },
        { img: 'media/maps/hajin-songdo-wharf.webp', name: { en: 'Songdo Wharf', it: 'Molo di Songdo', fr: 'Quai de Songdo', es: 'Muelle de Songdo', de: 'Songdo-Kai' } },
        { img: 'media/maps/hajin-wolves-stadium.webp', name: { en: 'Wolves Stadium', it: 'Stadio Wolves', fr: 'Stade des Wolves', es: 'Estadio Wolves', de: 'Wolves-Stadion' } },
      ],
      rebirth: [
        { img: 'media/maps/rebirth-full.webp', name: { en: 'The whole island', it: 'L’isola intera', fr: 'L’île entière', es: 'La isla entera', de: 'Die ganze Insel' } },
        { img: 'media/maps/rebirth-prisonblock.webp', name: { en: 'Prison Block', it: 'Blocco carcerario', fr: 'Bloc pénitentiaire', es: 'Bloque penitenciario', de: 'Gefängnisblock' } },
        { img: 'media/maps/rebirth-chemeng.webp', name: { en: 'Chemical Engineering', it: 'Ingegneria chimica', fr: 'Génie chimique', es: 'Ingeniería química', de: 'Chemietechnik' } },
        { img: 'media/maps/rebirth-controlcenter.webp', name: { en: 'Control Center', it: 'Centro di controllo', fr: 'Centre de contrôle', es: 'Centro de control', de: 'Kontrollzentrum' } },
        { img: 'media/maps/rebirth-harbor.webp', name: { en: 'Harbor', it: 'Porto', fr: 'Port', es: 'Puerto', de: 'Hafen' } },
      ],
      zodiac: [
        { img: 'media/maps/zodiac-admin.webp', name: { en: 'Admin', it: 'Amministrazione', fr: 'Administration', es: 'Administración', de: 'Verwaltung' } },
        { img: 'media/maps/zodiac-cooling.webp', name: { en: 'Cooling', it: 'Raffreddamento', fr: 'Refroidissement', es: 'Refrigeración', de: 'Kühlanlage' } },
        { img: 'media/maps/zodiac-furnace.webp', name: { en: 'Furnace', it: 'Fornace', fr: 'Fourneau', es: 'Horno', de: 'Hochofen' } },
        { img: 'media/maps/zodiac-sentinel.webp', name: { en: 'Sentinel', it: 'Sentinel', fr: 'Sentinel', es: 'Sentinel', de: 'Sentinel' } },
        { img: 'media/maps/zodiac-solar.webp', name: { en: 'Solar Farm', it: 'Parco solare', fr: 'Ferme solaire', es: 'Planta solar', de: 'Solarpark' } },
        { img: 'media/maps/zodiac-trackline.webp', name: { en: 'Trackline', it: 'Trackline', fr: 'Trackline', es: 'Trackline', de: 'Trackline' } },
      ],
    },
    // Server function for live status, last broadcast and WZLabs tournaments (api/live.js, see DEPLOY.md).
    // JSON: { channels: [{ name, live, title, viewers, lastVod }], tournaments: { upcoming, past }, updatedAt }.
    // If the request fails (e.g. plain static preview), the page quietly keeps its neutral copy and example cards.
    liveApi: '/api/live',
    // Round-2 cut (48.97 s). Start time in the film (s) of each clean part; see .scratch/comphub-landing-round-2/research/film-cut.md
    segments: [
      { at: 0.00,  what: 'doors' },
      { at: 0.57,  what: 'rooftop' },     // S02 2.0s → S05 (hard joins)
      { at: 13.60, what: 'office' },
      { at: 18.27, what: 'hajin' },       // S06 2.6s → S08
      { at: 25.70, what: 'rebirth' },     // S08 island, S09 plant, S10 prison yard + platform
      { at: 32.80, what: 'zodiac' },      // S11 3.5s → S12
      { at: 39.33, what: 'desk' },        // S13 → S14 0–1.4s
      { at: 45.37, what: 'laptop' },      // S14 3.7s → S15 2.3s (mascot steps in)
    ],
    duration: 48.95,                              // last usable time in the film (s)
    screen: { x: 150, y: 162, w: 500, h: 338 },   // laptop screen rect inside the 1280×720 film frame on the final shot
  };
  const LOGIN = /^[a-z0-9_]{3,25}$/;
  CONFIG.channels = [...new Set(CONFIG.channels.map(c => String(c).toLowerCase()).filter(c => LOGIN.test(c)))];
  if (!CONFIG.channels.length) CONFIG.channels = ['thelastsafe'];
  CONFIG.twitchChannel = CONFIG.channels[0];
  CONFIG.twitch = `https://www.twitch.tv/${CONFIG.twitchChannel}`;
  CONFIG.videos = `${CONFIG.twitch}/videos`;
  const vodUrl = id => `https://www.twitch.tv/videos/${id}`;

  // Scroll (in vh) → film time (in seconds). Flat runs are holds for reading.
  // Round 3: about half the old scroll (film ends at 595 vh, laptop holds 100 vh). Layer data-in/out in index.html follow this map.
  const KP = [[0, 0], [60, 0.9], [110, 3.6], [150, 3.6], [190, 8.6], [230, 13.6], [270, 18.27], [310, 20.7], [350, 25.7],
              [390, 30.6], [430, 31.9], [470, 34.33], [510, 39.33], [550, 44.33], [595, CONFIG.duration], [695, CONFIG.duration]];
  const TOTAL_VH = KP[KP.length - 1][0];
  const FADE = 16; // vh of fade at each end of a layer's range

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);
  const T = () => I18N[document.documentElement.lang] || I18N.en;

  // ---- Language ---------------------------------------------------------------
  const pickLang = () => {
    try { const s = localStorage.getItem('lang'); if (s && I18N[s]) return s; } catch {}
    for (const l of navigator.languages || [navigator.language || 'en']) { const k = l.slice(0, 2).toLowerCase(); if (I18N[k]) return k; }
    return 'en';
  };
  const applyLang = l => {
    const t = I18N[l]; document.documentElement.lang = l;
    $$('[data-i18n]').forEach(el => { const v = t[el.dataset.i18n]; if (v != null) el.textContent = v; });
    if (!CONFIG.discord) $$('[data-link="discord"]').forEach(a => { const f = a.querySelector('.face') || a; f.textContent = t.soon; });
    $('#langSel').value = l;
    renderTournaments(tournaments);
    renderMaps(l);
    renderLive();
    if (playerKey.startsWith('poster:')) playerKey = ''; // re-label the phone poster
  };
  $('#langSel').addEventListener('change', e => { try { localStorage.setItem('lang', e.target.value); } catch {} applyLang(e.target.value); });

  // ---- Links ------------------------------------------------------------------
  $$('[data-link="twitch"]').forEach(a => a.href = CONFIG.twitch);
  $$('[data-link="videos"]').forEach(a => a.href = CONFIG.videos);
  $$('[data-link="discord"]').forEach(a => {
    if (CONFIG.discord) a.href = CONFIG.discord;
    else { a.removeAttribute('href'); a.classList.add('disabled'); a.setAttribute('aria-disabled', 'true'); if (a.classList.contains('pill-link')) a.hidden = true; }
  });

  // ---- Map bands: point-of-interest images from CONFIG.maps ----------------------
  function renderMaps(l) {
    $$('.map[data-map]').forEach(sec => {
      const list = CONFIG.maps[sec.dataset.map] || [], ul = $('.poi-strip', sec);
      if (ul.children.length !== list.length) ul.replaceChildren(...list.map(p => {
        const li = el('li', 'poi-card'), img = el('img');
        img.src = p.img; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
        li.append(img, el('span')); return li;
      }));
      list.forEach((p, k) => { ul.children[k].querySelector('span').textContent = p.name[l] || p.name.en; });
    });
  }

  // ---- Tournaments (WZLabs data via /api/live) ----------------------------------
  // null = no data yet (or the API is unreachable): empty state + clearly marked example cards.
  // { upcoming, past } = real data. Prize info only appears when data/prizes.json marks the event freeEntry: true.
  let tournaments = null;
  const STEPS = ['upcoming', 'live', 'finished'];
  const statusKey = { upcoming: 'stUpcoming', live: 'stLive', finished: 'stDone' };
  const lang = () => document.documentElement.lang;
  const fmtDate = (iso, withTime) => {
    const d = new Date(iso); if (!iso || isNaN(d)) return '—';
    return d.toLocaleString(lang(), withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' });
  };
  const money = (n, cur) => {
    try { return new Intl.NumberFormat(lang(), { style: 'currency', currency: cur || 'EUR', maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n); }
    catch { return `${n} ${cur || ''}`.trim(); }
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const card = (x, example) => {
    const t = T(), i = STEPS.indexOf(x.status);
    const li = el('li', 't-card' + (example ? ' example' : '') + (x.prize ? ' prized' : ''));
    if (example) li.dataset.example = t.tExample;
    li.append(el('span', `t-status ${x.status}`, t[statusKey[x.status]]), el('h3', '', x.name));
    const rows = example ? [[t.tWhenL, '—'], [t.tHostL, '—'], [t.tEntryL, t.tFree]] : [
      [t.tWhenL, fmtDate(x.date, x.status !== 'finished')],
      [t.tHostL, x.host],
      x.status === 'finished' && x.winner && [t.tWinnerL, x.winner],
      x.prize && [t.tPrizeL, money(x.prize.prizePool, x.prize.currency)],
      x.prize && x.prize.freeEntry && [t.tEntryL, t.tFree],
    ].filter(r => r && r[1]);
    const dl = el('dl'); rows.forEach(([k, v]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); dl.append(d); }); li.append(dl);
    if (x.prize && x.prize.split && x.prize.split.length) {
      const sp = el('div', 't-split'); sp.append(el('span', 't-sub', t.tSplitL));
      const ol = el('ol'); x.prize.split.forEach(s => { const r = el('li'); r.append(el('b', '', `#${s.place}`), el('span', '', money(s.amount, x.prize.currency))); ol.append(r); });
      sp.append(ol); li.append(sp);
    }
    if (x.topTeams && x.topTeams.length) {
      const tp = el('div', 't-top'); tp.append(el('span', 't-sub', t.tTopL));
      const ol = el('ol'); x.topTeams.forEach(m => { const r = el('li'); r.append(el('b', '', `#${m.place}`), el('span', 'tm', m.team), el('em', '', m.score != null ? `${m.score} ${t.tPts}` : '')); ol.append(r); });
      tp.append(ol); li.append(tp);
    }
    const steps = el('ol', 't-steps');
    STEPS.forEach((s, k) => { const r = el('li', k < i ? 'past' : k === i ? 'now' : ''); r.append(el('i'), el('span', '', t[statusKey[s]])); steps.append(r); });
    li.append(steps);
    const act = el('a', 't-act', x.status === 'live' ? t.watch : x.status === 'finished' ? t.tResults : t.tDetails);
    const href = x.status === 'live' ? `https://www.twitch.tv/${x.stream && LOGIN.test(x.stream) ? x.stream : CONFIG.twitchChannel}`
      : typeof x.url === 'string' && /^https:\/\/wzlabs\.it\//.test(x.url) ? x.url : '';
    if (example || !href) { act.setAttribute('aria-disabled', 'true'); act.classList.add('off'); } else { act.href = href; act.target = '_blank'; act.rel = 'noopener'; }
    li.append(act);
    return li;
  };
  const group = (title, list, none) => {
    const wrap = el('div', 't-group'); wrap.append(el('h3', 't-group-h', title));
    if (list.length) { const ul = el('ul', 't-grid'); ul.append(...list.map(x => card(x, false))); wrap.append(ul); }
    else wrap.append(el('p', 't-none', none));
    return wrap;
  };
  function renderTournaments(d) {
    const t = T(), real = !!d, up = real ? d.upcoming : [], past = real ? d.past : [], any = up.length + past.length > 0;
    $('#tEmpty').hidden = any; $('#tNote').hidden = real; $('#tSource').hidden = !any;
    $('#tGrid').replaceChildren(...(real ? [] : STEPS.map(s => card({ status: s, name: t.tName }, true))));
    $('#tLive').replaceChildren(...(any ? [group(t.tUpcomingH, up, t.tNoUpcoming), ...(past.length ? [group(t.tPastH, past, '')] : [])] : []));
  }

  // ---- Live status + last broadcast (from /api/live) ----------------------------
  let liveData = null, channel = CONFIG.channels[0];
  const chData = n => (liveData && liveData.channels || []).find(c => c && c.name === n) || null;
  // What the laptop plays for channel n: the live channel, or (offline) its last broadcast.
  const playback = n => {
    const c = chData(n), fb = n === CONFIG.channels[0] && /^\d+$/.test(CONFIG.fallbackVod) ? CONFIG.fallbackVod : '';
    if (c && c.live === false) {
      if (c.lastVod && /^\d+$/.test(c.lastVod.id)) return { channel: n, vod: c.lastVod.id, title: c.lastVod.title, date: c.lastVod.date };
      if (fb) return { channel: n, vod: fb };
    }
    // No keys / unknown status: play the channel and, if a manual VOD is set, swap to it when Twitch says offline.
    return { channel: n, detect: (!c || c.live == null) && fb ? fb : '' };
  };
  function renderSwitcher() {
    const box = $('#chSwitch'), t = T(); box.setAttribute('aria-label', t.chSwitch);
    box.replaceChildren(...CONFIG.channels.map(n => {
      const c = chData(n), b = el('button', 'ch'); b.type = 'button'; b.dataset.ch = n;
      b.dataset.state = c && c.live === true ? 'live' : c && c.live === false ? 'offline' : 'unknown';
      b.setAttribute('aria-pressed', String(n === channel));
      b.append(el('i'), el('span', '', n)); return b;
    }));
  }
  $('#chSwitch').addEventListener('click', e => {
    const b = e.target.closest('button[data-ch]'); if (!b || b.dataset.ch === channel) return;
    channel = b.dataset.ch; renderLive();
  });
  let nowVod = null; // { title, date } while the laptop shows a last broadcast
  function renderLive() {
    const t = T(), c = chData(channel), st = $('#liveStatus');
    const state = c && c.live === true ? 'live' : (c && c.live === false) || nowVod ? 'offline' : 'unknown';
    st.dataset.state = state;
    st.querySelector('span').textContent = state === 'live' ? t.statusLive : state === 'offline' ? t.statusOff : t.statusUnknown;
    renderSwitcher();
    $$('#live [data-link="twitch"]').forEach(a => a.href = `https://www.twitch.tv/${channel}`);
    const np = $('#nowPlaying');
    if (nowVod) {
      np.hidden = false; np.querySelector('b').textContent = t.lastTitle;
      np.querySelector('span').textContent = [nowVod.title, nowVod.date && fmtDate(nowVod.date)].filter(Boolean).join(' · ');
    } else np.hidden = true;
    // "Missed it?" card: the default channel's last broadcast
    const main = chData(CONFIG.channels[0]), v = main && main.lastVod && /^\d+$/.test(main.lastVod.id) ? main.lastVod
      : /^\d+$/.test(CONFIG.fallbackVod) ? { id: CONFIG.fallbackVod } : null;
    if (v) {
      $('#vodTitle').textContent = v.title || t.lastTitle;
      $('#vodMeta').textContent = v.date ? fmtDate(v.date) : '';
      const a = $('#vodLink'); a.href = vodUrl(v.id); a.querySelector('span').textContent = t.vodWatch;
    }
  }
  const takeLive = d => {
    if (!d || typeof d !== 'object') return;
    liveData = d;
    for (const c of Array.isArray(d.channels) ? d.channels : []) // channels from TWITCH_CHANNELS join the switcher
      if (c && LOGIN.test(c.name) && !CONFIG.channels.includes(c.name)) CONFIG.channels.push(c.name);
    const tt = d.tournaments;
    if (tt && Array.isArray(tt.upcoming) && Array.isArray(tt.past)) { tournaments = tt; renderTournaments(tt); }
    renderLive();
  };
  if (CONFIG.liveApi && location.protocol !== 'file:') fetch(CONFIG.liveApi, { headers: { accept: 'application/json' } })
    .then(r => r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : null)
    .then(takeLive)
    .catch(() => {});

  // ---- Film -------------------------------------------------------------------
  const video = $('#film');
  const track = $('#track');
  track.style.height = `${TOTAL_VH + 100}vh`;
  let ready = false;

  const loadFilm = async () => {
    const bar = $('#loader i'), pct = $('#pct');
    try {
      const res = await fetch(CONFIG.film);
      const len = +res.headers.get('content-length') || 0;
      const reader = res.body.getReader(); const parts = []; let got = 0;
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        parts.push(value); got += value.length;
        if (len) { const p = Math.round(got / len * 100); bar.style.width = p + '%'; pct.textContent = p + '%'; }
      }
      video.src = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
    } catch { video.src = CONFIG.film; }
    await new Promise(r => video.readyState >= 1 ? r() : video.addEventListener('loadedmetadata', r, { once: true }));
    ready = true; $('#loader').classList.add('done');
  };
  loadFilm();

  const vhNow = () => scrollY / innerHeight * 100;
  const timeAt = vh => {
    for (let i = 1; i < KP.length; i++) {
      const [s0, u0] = KP[i - 1], [s1, u1] = KP[i];
      if (vh <= s1) return u0 + (u1 - u0) * clamp((vh - s0) / (s1 - s0));
    }
    return KP[KP.length - 1][1];
  };

  // ---- Layers -----------------------------------------------------------------
  const layers = $$('.layer').map(el => ({ el, a: +el.dataset.in, b: +el.dataset.out }));
  const layerAlpha = (vh, a, b) => {
    if (vh < a || vh > b) return 0;
    const fin = a === 0 ? 1 : clamp((vh - a) / FADE), fout = clamp((b - vh) / FADE);
    return ease(Math.min(fin, fout));
  };

  // ---- Brand: hero centre → dock in the island --------------------------------
  const brand = $('#brand'), slot = $('#dockSlot'), dock = $('#dock');
  const placeBrand = vh => {
    const natW = brand.offsetWidth, natH = brand.offsetHeight;
    const heroW = Math.min(innerWidth * 0.78, 900), heroScale = heroW / natW;
    const hx = (innerWidth - heroW) / 2, hy = innerHeight * 0.5 - natH * heroScale * 0.62;
    const r = slot.getBoundingClientRect(), dockScale = Math.min(r.width / natW, r.height / natH);
    const dx = r.left, dy = r.top + (r.height - natH * dockScale) / 2;
    const appear = clamp((vh - 68) / 25), dockP = ease(clamp((vh - 150) / 40));
    const x = hx + (dx - hx) * dockP, y = hy + (dy - hy) * dockP, s = heroScale + (dockScale - heroScale) * dockP;
    brand.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    brand.style.opacity = appear; brand.style.visibility = appear > 0 ? 'visible' : 'hidden';
    brand.style.pointerEvents = dockP > 0.95 ? 'auto' : 'none';
    dock.classList.toggle('on', vh > 165);
  };

  // ---- CH split on the doors (rides the first 120 vh) --------------------------
  const split = $('#split'), half = { c: $('#split .c'), h: $('#split .h') };
  const placeSplit = vh => {
    const u = clamp(vh / 60), p = ease(u), off = p * innerWidth * 0.34;
    half.c.style.transform = `translate(${-off}px, -50%)`;
    half.h.style.transform = `translate(${off}px, -50%)`;
    split.style.opacity = vh > 63 ? 0 : 1 - clamp((u - 0.7) / 0.3);
  };

  // ---- Live: Twitch player inside the laptop screen --------------------------
  const screen = $('#screen'), bezel = $('#bezel'), head = $('#liveHead'), liveBar = $('#liveBar');
  let playerKey = ''; // what the screen currently holds, e.g. 'frame:c:thelastsafe' or 'poster:v:123'
  const frameRect = () => {
    const vw = innerWidth, vhpx = innerHeight, s = Math.max(vw / 1280, vhpx / 720);
    const ox = (vw - 1280 * s) / 2, oy = (vhpx - 720 * s) / 2, r = CONFIG.screen;
    return { x: ox + r.x * s, y: oy + r.y * s, w: r.w * s, h: r.h * s, s, oy };
  };
  const placeScreen = () => {
    const fr = frameRect(); let { x, y, w, h } = fr;
    const small = w < 400 || innerWidth < 760 || x < 8;
    const g = Math.max(16, Math.min(56, innerWidth * 0.04));
    if (small) { // phones: Twitch needs 400×300 minimum, so show a link poster instead of the player
      w = Math.min(innerWidth - 2 * g, 460); h = w * 9 / 16; x = (innerWidth - w) / 2; y = Math.max(150, innerHeight * 0.42 - h / 2);
    }
    Object.assign(screen.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    Object.assign(bezel.style, { left: x + w / 2 + 'px', top: y + h + (small ? 12 : 10 * fr.s) + 'px' });
    // heading above the screen, status + CTA bar below the laptop (on the desk), never over the player
    const hh = head.offsetHeight;
    Object.assign(head.style, { left: (small ? g : x) + 'px', top: Math.max(84, y - hh - 18) + 'px', right: small ? g + 'px' : 'auto' });
    const barTop = small ? y + h + 56 : Math.min(fr.oy + 650 * fr.s, innerHeight - liveBar.offsetHeight - 16);
    Object.assign(liveBar.style, { left: (small ? g : x) + 'px', top: barTop + 'px', right: small ? g + 'px' : 'auto' });
    return small;
  };
  const playerSrc = p => `https://player.twitch.tv/?${p.vod ? `video=v${p.vod}` : `channel=${p.channel}`}`
    + `&parent=${encodeURIComponent(location.hostname)}&muted=true&autoplay=true`;
  const frame = p => {
    const f = document.createElement('iframe');
    f.src = playerSrc(p); f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true;
    f.title = `${p.channel} on Twitch`; return f;
  };
  let twitchJs = null; // Twitch's interactive player script, only loaded for the manual fallbackVod case
  const loadTwitchJs = () => twitchJs || (twitchJs = new Promise((ok, no) => {
    if (window.Twitch && Twitch.Player) return ok();
    const s = document.createElement('script'); s.src = 'https://player.twitch.tv/js/embed/v1.js';
    s.onload = ok; s.onerror = no; document.head.append(s);
  }));
  // Puts the right thing on the laptop: live channel, last broadcast, or (phones) a link poster.
  const mountPlayer = small => {
    const p = playback(channel);
    const key = `${small ? 'poster' : 'frame'}:${p.vod ? 'v:' + p.vod : 'c:' + p.channel + (p.detect ? ':d' + p.detect : '')}`;
    if (key === playerKey) return;
    playerKey = key;
    nowVod = p.vod ? { title: p.title, date: p.date } : null;
    if (small) { // phones: Twitch needs 400×300 minimum, so show a link poster instead of the player
      const a = el('a', 'poster', p.vod ? T().lastTitle : T().liveTitle);
      a.href = p.vod ? vodUrl(p.vod) : `https://www.twitch.tv/${p.channel}`; a.target = '_blank'; a.rel = 'noopener';
      a.append(el('b', '', `twitch.tv/${p.channel} ↗`));
      screen.replaceChildren(a);
    } else if (p.detect) {
      const host = el('div', 'tw-host'); screen.replaceChildren(host);
      loadTwitchJs().then(() => {
        if (playerKey !== key) return;
        const pl = new Twitch.Player(host, { channel: p.channel, parent: [location.hostname], width: '100%', height: '100%', muted: true, autoplay: true });
        pl.addEventListener(Twitch.Player.OFFLINE, () => {
          if (playerKey !== key || nowVod) return;
          pl.setVideo('v' + p.detect, 0); nowVod = { title: '', date: '' }; renderLive();
        });
      }).catch(() => { if (playerKey === key) screen.replaceChildren(frame(p)); });
    } else screen.replaceChildren(frame(p));
    renderLive();
  };

  // ---- Frame loop -------------------------------------------------------------
  let shown = 0;
  const tick = () => {
    const vh = vhNow();
    const target = timeAt(vh);
    shown = reduce ? target : shown + (target - shown) * 0.18;
    if (Math.abs(target - shown) < 0.001) shown = target;

    if (ready && video.duration) {
      const t = Math.min(video.duration - 0.02, CONFIG.duration, shown);
      if (!video.seeking && Math.abs(video.currentTime - t) > 1 / 90) video.currentTime = t;
    }

    for (const L of layers) {
      const a = layerAlpha(vh, L.a, L.b);
      L.el.style.opacity = a; L.el.style.visibility = a > 0.01 ? 'visible' : 'hidden';
      L.el.style.pointerEvents = a > 0.5 ? '' : 'none';
    }
    placeSplit(vh);
    placeBrand(vh);
    if (vh > 575 && vh < 790) mountPlayer(placeScreen());
    requestAnimationFrame(tick);
  };

  applyLang(pickLang());
  $('#yr').textContent = new Date().getFullYear();
  requestAnimationFrame(tick);
})();
