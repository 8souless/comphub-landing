# Tournament history and public data: wzlabs.it and The Last Safe

Ticket: `../issues/09-tournament-history.md`
Researched: 2026-11-19 (about 15:00 UTC), from public, unauthenticated sources only. No log-in, no Discord, no forms.

## Headline findings

1. **wzlabs.it has a public, unauthenticated JSON API.** The `/tournaments` page (Blazor WebAssembly) loads its data from these endpoints, which answer a plain `curl` with no cookie or key:
   - `GET https://wzlabs.it/api/tournament/recap`: the latest finished tournament (title, host, slug, start time, winner, top 3 with total score) plus `upcoming` and `followed` slots.
   - `GET https://wzlabs.it/api/tournament/virtualize?Start=0&Count=100`: the full list, paged. `Count` is capped at 100 (a larger value returns a validation error: "'Count' deve essere minore o uguale a '100'"). `totalItems` was **132** on the research date.
   - `GET https://wzlabs.it/api/tournament/groups`: the group/series names.
   - `GET https://wzlabs.it/api/tournament/{id}` and `GET https://wzlabs.it/api/tournament/slug/{slug}`: one tournament (both returned 200 for `famefirepower-12-11-26`).
   - Each tournament carries: `title`, `host`, `streamUrl`, `slug`, `startAtUtc`, `teamSize`, `totalGames`, `tournamentMode`, `targetScore`, `winner`, `group`, `isPrivate`, and `data.rows[]` with, per team, `displayTeamName`, `players[]` and per game `kills`, `placement`, `total`, `killsByPlayer[]`.
2. **The API sends no CORS headers** (no `Access-Control-Allow-Origin`, even with an `Origin` header). A browser on another domain cannot call it directly. The landing page would have to fetch it at build time or through its own small server proxy.
3. **There is no map field anywhere in the data.** Map (Hajin, Rebirth Island, Zodiac, etc.) is not recorded by wzlabs.it. Map is **a gap**; only the user or The Last Safe can supply it.
4. **There is no official API documentation or terms of use for the API.** It is an internal endpoint behind the site. Using it is a judgement call for the user (see "What the user must confirm").
5. **Team and player names are already public** on wzlabs.it, consistent with its Privacy Policy, which says team name and player names (Activision ID before the `#`) appear on public leaderboards. https://wzlabs.it/legal/privacy-policy. Every one of the 132 tournaments has `isPrivate: false`.
6. **Nothing is "upcoming" right now.** `recap.upcoming` was `null`. The latest tournament is **FAME&FIREPOWER, 12 Nov 2026**.

All tournament facts below come from `https://wzlabs.it/api/tournament/virtualize?Start=0&Count=100` and `...?Start=100&Count=100`, fetched 2026-11-19. Each row can be checked individually at `https://wzlabs.it/api/tournament/slug/<slug>`. Where a cell says "computed", I summed the per-game `total` values the API publishes; for FAME&FIREPOWER the computed totals match the `totalScore` values in `/api/tournament/recap` exactly (96.4 / 93.8 / 90.6).

## How scoring works (as published in the data)

- **Points = kills × placement multiplier.** Visible in the per-game rows: 7 kills at 2nd place = 9.8 (×1.4), 5 kills at 6th = 6 (×1.2), 16 kills at 1st = 25.6 (×1.6), kills outside the top 10 = ×1. One tournament spells it out in `data.multipliers`: 1st ×1.6, top 5 ×1.4, top 10 ×1.2 (Beru Scrims 04/11, slug `beru-scrims-0411-04-11-26`).
- **Two formats** (`tournamentMode`):
  - `0`: fixed number of games, highest total wins. `winner` is usually left `null` here, so the podium is **computed** from points.
  - `1`: has a `targetScore` (130, 150 or 200) and usually 15 games. This looks like a **match-point** format (a team reaches the target, then must win a game). Evidence: `winner` often differs from the top points team (e.g. INSIGHT GAMING 07/04: top points TEAM 1, winner TEAM 8). The meaning of mode codes is **inferred, not documented**; confirm with the user.
- Team size is 3 (trios) everywhere except FAME&FIREPOWER, which is duos (`teamSize: 2`).

## Which tournaments belong to The Last Safe?

wzlabs.it hosts tournaments for several organizers (132 in total). I counted a tournament as **TLS-linked** when its `host` names TLS / The Last Safe, its `streamUrl` is `twitch.tv/thelastsafe`, or its `group` starts with `TLS_`. Other organizers on the site include Cod Warzone Italia (`twitch.tv/codwarzoneitalia`), Most Wanted, UnReal, Insight Gaming, PCL, Beru and EWC.

**Three kinds of TLS-linked events, and the user must say which the page may claim:**
- **A. TLS's own series** ("Privata dei Soldati", "Switch", TLS x BV / TLS x IG, BNC days hosted as TLS).
- **B. Partner scrims streamed on TLS** (Insight Gaming scrims, Last Call Scrim, Pullze Check ladder).
- **C. Big third-party events streamed on TLS**, where `host` is "CALL OF DUTY" (EWC 2026 Championship Qualifiers, Atlanta 2026 open LAN). These look like TLS co-streams that tracked scores on wzlabs.it, **not events TLS organized**. Do not present them as TLS tournaments without the user's confirmation.

## Data sheet: TLS-linked tournaments

Columns: date (UTC start), title as published, slug, host field, format, teams (rows in the leaderboard), result. "Winner" = the API `winner` field. "Top 3 (computed)" = by points when `winner` is null. Kills = team total kills across all games.

### A. The Last Safe's own series

| Date | Title | Slug | Host | Format | Teams | Result |
|---|---|---|---|---|---|---|
| 2025-09-25 | Privata dei Soldati | privata-dei-soldati-25-09-25 | Cod Warzone Italia (group TLS_Private dei Soldati, streamed on codwarzoneitalia) | trios, 5 games | 15 | Top 3 (computed): N!sha 228.8 (120 kills), u a v x fox esports x libra 121.2, NOIR ORIAX 111.0 |
| 2025-10-17 | Privata dei Soldati | privata-dei-soldati-17-10-25 | same | trios, 5 | 15 | WZTH 210.0, LEGIONARI 144.4, qneeL 127.0 |
| 2025-10-29 | Privata dei Soldati | privata-dei-soldati-29-10-25 | same | trios, 5 | 15 | AKAsq #1 245.8 (128 kills), NOIR ORIAX 120.2, NOIR DRAFT X FRIENDS 118.4 |
| 2025-11-05 | Privata dei Soldati | privata-dei-soldati-05-11-25 | same | trios, 5 | 15 | AKAsq Rapidi 212.2, Noxus ?LITE test 137.2 (one character garbled in source), Aoway D&G 136.2 |
| 2025-12-11 | Privata dei Soldati | privata-dei-soldati-11-12-25 | same | trios, 5 | 17 | libra folgorati 170.2, rr4mz1 160.8, noir esports oriax 143.4 |
| 2026-01-07 | Privata dei Soldati | privata-dei-soldati-07-01-26 | same | trios, 5 | 17 | SMS 157.8, NOIR ORIAX 145.0, NOIR DRAFT AURA 93.2 |
| 2026-01-13 | Privata dei Soldati | privata-dei-soldati-13-01-26 | same | trios, 5 | 17 | NOIR DRAFT AURA 176.0, MKD 170.4, PBXMAMBAXLOLLINO 121.2 |
| 2026-01-19 | Privata dei Soldati | privata-dei-soldati-19-01-26 | same | trios, 5 | 17 | CRW X TNS 165.6, AKASQ X SHARDANA 88.2, AKASQ X FB 81.8 |
| 2026-02-16 | Privata dei Soldati | privata-dei-soldati-16-02-26 | CWI | trios, 6 | 17 | TEAM OMG 237.8 (147 kills), CROW 142.4, LIBRA X TNS 138.8 |
| 2026-03-04 | PRIVATE DEI SOLDATI | private-dei-soldati-04-03-26 | codwarzoneitalia | trios, 5 | 17 | AKASQ X TNS 169.8, BOMBING 106.04, NOIR AURA 105.2 |
| 2026-03-10 | PRIVATA DEI SOLDATI | privata-dei-soldati-10-03-26 | CODWARZONEITALIA | trios, 6 | 16 | CRW 177.8, AKASQ X TNS 146.4, UCCELLACCI RAPIDI 129.2 |
| 2026-03-16 | PRIVATE DEI SOLDATI | private-dei-soldati-16-03-26 | CWI | trios, 6 | 17 | AKASQ X TNS X BXSCHE 166.6, LIBRA X NOIR 129.8, CRW 115.6 |
| 2026-04-01 | PRIVATA DEI SOLDATI | privata-dei-soldati-01-04-26 | CWI | trios, 6 | 17 | NOIR ESPORTS HSG 187.2, MADAMA X BEA X SHARDANA 132.0, DSZ 117.8 |
| 2026-04-28 | TLS X INSIGHT | tls-x-insight-28-04-26 | TLS | trios, 15, target 150 | 16 | Winner: NOVO (also top points 243.2) |
| 2026-04-29 | PRIVATA DEI SOLDATI | privata-dei-soldati-29-04-26 | TLS | trios, 6 | 16 | NOIR INVICTUS 216.8, ELEMENTS ESPORTS BTS 135.2, MIJ 134.0 |
| 2026-06-02 | SWITCH DEI SOLDATI | switch-dei-soldati-02-06-26 | thelastsafe | trios, 15, target 130 | 16 | Winner: TEAM 3 (team names anonymised as TEAM n) |
| 2026-06-10 | TRIALS OF FORTUNE'S KEEP | trials-of-fortunes-keep-10-06-26 | TLS X IG (group TLS_IG) | trios, 15, target 150 | 16 | Winner: TEAM HIBANA; 2nd TEAM GROMALOK, 3rd NINJAS IN PYJAMAS (by points) |
| 2026-06-11 | SWITCH BATTLE TLS vs BV | switch-battle-tls-vs-bv-11-06-26 | TLS x BV (group TLS_BV) | trios, 15, target 130 | 16 | Winner: TEAM LIPTON |
| 2026-06-24 | LA PRIVATA DEI SOLDATI | la-privata-dei-soldati-24-06-26 | Tls | trios, 6 | 16 | AKASQ X NOIR 197.6, TKGOW LOS GRILLOS DEL SUR 150.6, LIBRA X S7 X ANDU 143.6 |
| 2026-06-29 | LA PRIVATA DEI SOLDATI | la-privata-dei-soldati-29-06-26 | TLS | trios, 6 | 16 | **No scores recorded** (all zero) |
| 2026-08-06 | BV x TLS SWITCH | bv-x-tls-switch-06-08-26 | bv x tls | trios, 15, target 150 | 16 | Winner: TEAM MELVN; top points TEAM GHOSTANDRE 315.6 (209 kills, the highest total found) |
| 2026-08-13 | TLS x BV scrim BR | tls-x-bv-scrim-br-13-08-26 | TLS x BV | trios, 6 | **48** | MelvLen 160.2, MGN 134.8, ZSC 118.2 |
| 2026-08-20 | LA PRIVATA DEI SOLDATI | la-privata-dei-soldati-20-08-26 | TLS | trios, 6 | 16 | NOS 161.0, CRW 142.4, INT'L COQ 137.6 |
| 2026-08-26 | LA PRIVAYA DEI SOLDATI 26/08 (sic) | la-privaya-dei-soldati-2608-26-08-26 | TLS | trios, 6 | 16 | TOURNEX MAIN 173.2, EMT 146.6, TKGOW ZOOM 132.0 |
| 2026-09-10 | LA PRIVATA DEI SOLDATI | la-privata-dei-soldati-10-09-26 | TLS | trios, 6 | 16 | EVX 81.4, NOIR BLOCK 59.6, MAZE 2 47.4 (low totals; may be incomplete) |
| 2026-09-16 | LA PRIVATA DEI SOLDATI 16/09 | la-privata-dei-soldati-1609-16-09-26 | TLS | trios, 6 | 16 | NOTW 171.0, TKGOW FULL STARS 125.4, NOIR T1 124.6 |
| 2026-09-23 | LA PRIVATA DEI SOLDATI 23/09 | la-privata-dei-soldati-2309-23-09-26 | TheLastSafe | trios, 6 | 16 | COMPA 222.8, NOIR T1 154.2, EMT 127.2 |
| 2026-09-30 | PRIVATA DEI SOLDATI 30/09/2026 | privata-dei-soldati-30092026-30-09-26 | TheLastSafe | trios, 6 | 16 | COMPA 158.4, CRW X LIBRA GALLACCI 146.6, NOIR T1 116.8 |
| 2026-10-07 | PRIVATA DEI SOLDATI 07/10 | privata-dei-soldati-0710-07-10-26 | TLS | trios, 6 | 16 | Winner: NOIR NO REGAIN 208.8; EVX 163.64, NOIR BLOCK 130.6 |
| 2026-10-14 | BNC DAY THREE | bnc-day-three-14-10-26 | TheLastSafe | trios, 6 | 16 | Winner: NOTW 174.4; DMG 154.8, LIBRA 124.6 |
| 2026-10-16 | BNC DAY FOUR | bnc-day-four-16-10-26 | TLS | trios, 6 | 16 | Winner: NOTW. **Results identical to Day Three; probably a copied board.** Confirm before use |
| 2026-10-19 | PRIVATA DEI SOLDATI 19/10 | privata-dei-soldati-1910-19-10-26 | TLS | trios, 6 | 16 | Winner: TEAM GALLO 239.8 (151 kills); EMT X LIBRA 149.0, NOIR T1 LEGENDS 138.6 |
| 2026-10-21 | BNC DAY FIVE | bnc-day-five-21-10-26 | TLS | trios, 6 | 16 | Winner: NOXUS ESPORTS 168.2; LIBRA 149.4, DMG 148.4 |
| 2026-11-04 | Beru Scrims 04/11 | beru-scrims-0411-04-11-26 | The Last Safe | trios, 6 | 16 | NOIR MSH 208.8, Noxus Aura 185.0, ToroLollo x 111.4 |

BNC Day One, Day Two and the BNC global standings (7 to 9 Oct 2026) are hosted as "BERU", not TLS (slugs `bnc-day-one-08-10-26`, `bnc-day-two-09-10-26`, `bnc-global-standings-07-10-26`). "Privata dei Soldati" is TLS's longest-running series: **24 editions** on wzlabs.it between 25 Sep 2025 and 19 Oct 2026 (counting the Privata/Private dei Soldati rows above; one of them has no scores).

### B. Partner scrims and ladders streamed on twitch.tv/thelastsafe

| Date | Title | Slug | Host | Format | Teams | Result |
|---|---|---|---|---|---|---|
| 2026-04-07 | INSIGHT GAMING | insight-gaming-07-04-26 | INSIGHT GAMING | trios, 15, target 150 | 17 | Winner: TEAM 8 (anonymised names) |
| 2026-04-13 to 05-06 | PULLZE CHECK LADDER (A vs B, A vs C, B vs C, Day 1 and Day 2) | pullze-check-ladder-* | PULLZE CHECK | trios, 8 per day | 16 each | Day winners by points: T1, TWISTED MINDS, (B vs C day 1 has no scores), GEN.G ESPORTS, TWISTED MINDS, G2 |
| 2026-05-11 | PULLZE CHECK LADDER S2 FINAL | pullze-check-ladder-s2-final-11-05-26 | PULLZE CHECK | trios, 15, target 200 | 16 | **Winner: BRS** (240.4 pts, 172 kills); FALCONS 239.8, TWISTED MINDS 235.2 |
| 2026-05-12 | LAST CALL SCRIM | last-call-scrim-12-05-26 | TLS x INSIGHT | trios, 15, target 150 | 16 | Winner: NOVO 273.2 (181 kills); M8 202.2, GEEKAY ESPORTS 197.8 |
| 2026-07-23 | INSIGHT GAMING EWC SCRIM | insight-gaming-ewc-scrim-23-07-26 | INSIGHT | trios, 15, target 150 | 16 | Winner: GEN.G ESPORTS |
| 2026-07-24 | INSIGHT GAMING EWC SCRIM 24/07 | insight-gaming-ewc-scrim-2407-24-07-26 | IG | trios, 15, target 130 | 16 | Winner: LEVIATÁN (accent garbled in source) |
| 2026-07-26 | INSIGHT GAMING EWC SCRIM 26/07 | insight-gaming-ewc-scrim-2607-26-07-26 | IG | trios, 15, target 150 | 16 | Winner: TEAM ORCHID |
| 2026-11-12 | FAME&FIREPOWER | famefirepower-12-11-26 | Repullze (group PULLZE CHECK 2026) | **duos**, 8 games | **22** | Winner: METAPHOR & SHIFTY 96.4; CHOWH1 & NIASEN 93.8; PUNKILL & ENKEO 90.6 (matches `/api/tournament/recap`) |

### C. Third-party events streamed on TLS (host "CALL OF DUTY")

- **EWC 2026 Championship Qualifiers, EU** (group `EWC 2026_EU Quals`), 21 to 24 May 2026: 16 Round-of-16 lobbies (13 to 14 teams each), 8 Round-of-8 lobbies, 4 Round-of-4, 2 Round-of-2, then the **EU Final** (slug `championship-qualifier-final-24-05-26`, trios, 10 games, 16 teams): top by points Gentlemates 234.8, EKLETYC 211.0, NIP 193.2.
- **EWC 2026 NA Final** (slug `championship-qualifier-na-final-26-05-26`, dated 2026-05-24, 10 games, 16 teams): Vitality 260.4, Fun Esports 199.6, Gen.G 190.4.
- **Atlanta 2026 open LAN** (16 to 17 May 2026): Group A (no scores recorded), Group B (JackalDevoTappa top), Qualifier Finals (JD Gaming 187.8, BRS 153.0, Team Vitality 126.2; best single game 40 kills by JD Gaming), Global Final (**board empty**, 0 teams).
- The EWC group stage, survival round and matchpoint final (30 Jul to 2 Aug 2026, host "EWC") have no stream URL, so are not counted as TLS-linked.

## Standout published stats (TLS-linked, from the API)

- **Highest team total**: TEAM GHOSTANDRE, 315.6 points and 209 kills, BV x TLS SWITCH, 6 Aug 2026 (they did not win; TEAM MELVN won the match-point).
- **Most kills in one game by a team**: 52, Lotus 8, EWC EU qualifier Round of 16 lobby 9, 21 May 2026 (a third-party event, group C).
- **Most kills in one game by a team, TLS's own events**: 40, TEAM HIBANA, SWITCH BATTLE TLS vs BV, 11 Jun 2026.
- **Most kills in one game by a player, TLS's own events**: 22, SLAPPY, BV x TLS SWITCH, 6 Aug 2026.
- **Largest field**: 48 teams, TLS x BV scrim BR, 13 Aug 2026.
- **Repeat champions in Privata dei Soldati** (by points): AKAsq teams (29 Oct 2025, 5 Nov 2025, 4 Mar 2026 as AKASQ X TNS, 24 Jun 2026 as AKASQ X NOIR); COMPA (23 Sep and 30 Sep 2026).

Per-player kills (`killsByPlayer`) are missing for the five earliest Privata dei Soldati editions (Sep to Dec 2025), so player stats only start in January 2026.

## Gaps

- **Map**: not in the API, not in titles (except one non-TLS event, "Haven's Hollow Matchpoint"). Ask the user or The Last Safe.
- **Mode** (resurgence, battle royale, etc.): not a field. Only hints in titles ("scrim BR", "INSIGHT GAMING BR"). Ask the user.
- **Prizes, entry fees**: not in the data.
- **Which events count as "ours"** for the page (groups A, B, C above).
- **Instagram, Twitch VODs, YouTube, Discord announcements**: not checked for results or names in this pass. Instagram and Twitch need a browser session for post content; Discord announcements need joining, which was out of scope. So I cannot say whether The Last Safe itself publishes winners or player names on its own pages.
- **Per-tournament page URL on wzlabs.it**: the API slug works, but I could not confirm the human-facing page route. `https://wzlabs.it/tournaments/<slug>` returns 404; `https://wzlabs.it/tournament/<anything>` returns the site shell (200) even for a nonexistent slug, so it proves nothing. The user should copy a real leaderboard link from the site.
- **Data quality**: some boards are empty or zero (Privata 29 Jun 2026, Pullze B vs C day 1, Atlanta Group A and Global Final, several CWI boards); BNC Day Four duplicates Day Three; some names have broken accents; `streamUrl` is often a placeholder (".", "..", "00", "Aaa"); host spellings vary ("TLS", "Tls", "TheLastSafe", "thelastsafe", "The Last Safe"). Any automatic feed needs filtering.
- **API stability and permission**: undocumented. It could change or be closed at any time. The objects also include an `editors` list of internal user IDs, which the page must not show.

## Consent and names

- Team names and players' Activision IDs (before `#`) are public on wzlabs.it leaderboards by design: https://wzlabs.it/legal/privacy-policy. All 132 tournaments are public (`isPrivate: false`).
- Public on wzlabs.it is not the same as permission to republish on a marketing page. Lower-risk options, in order: (1) team names and podium only, which are already shown on the stream overlay and site; (2) player handles only for headline stats, with a link back to the wzlabs.it leaderboard as the source; (3) ask The Last Safe / WZLabs before using player names in marketing copy. **The user must decide.**

## Keeping it fresh: options

1. **Build-time snapshot (recommended).** A script fetches `/api/tournament/virtualize` (pages of 100), filters TLS-linked events, computes podiums and stats, and writes a JSON file the static page reads. Re-run on deploy or on a schedule (e.g. daily). Works despite the missing CORS headers, and the page still renders if wzlabs.it is down.
2. **Small server proxy / edge function** that calls `/api/tournament/recap` and caches it for a few minutes, for a "latest result" or "live now" widget.
3. **Hand-curated JSON** of 5 to 10 highlights, checked by the user, plus a "Live leaderboards" link to https://wzlabs.it/tournaments. Zero dependency on the undocumented API.
4. **Embed**: no embed or iframe widget was found on wzlabs.it. The `/wz-overlay` product is a stream overlay, not a page embed.

Before relying on options 1 or 2, ask WZLabs (info@wzlabs.it, per https://wzlabs.it/legal/tos) whether reading the API is allowed.

## What the user must confirm

1. Which events the page may present as The Last Safe / CompHub tournaments (A only, A + B, or also C).
2. Maps and modes for the events to feature (not in any public data found).
3. Whether to show player handles, or team names only.
4. Whether to use the wzlabs.it API (with WZLabs' blessing) or a hand-curated list.
5. The correct public leaderboard URL format on wzlabs.it, by copying one from the site.
6. Whether BNC Day Four's duplicated result and the empty boards should be excluded.
