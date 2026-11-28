# Source audit: comp landing (read-only)

Audited: 2026-11-25. Source: `C:\Users\chahb\Documents\comp landing` (repo `8souless/comphub-landing`). Nothing in the source was changed.

## What the source is
CompHub landing page for Call of Duty: Warzone tournaments.
- Stack: Astro 7 + TypeScript (`site/`), Vitest, ESLint, Prettier, `@astrojs/vercel`, Node >= 22.
- Deploy: Vercel, Root Directory `site`, one on-demand function `/api/live`, cache headers in `vercel.json`.
- Structure: `site/src/{components,scripts,styles,lib,content,i18n}`, `site/public/media`, `site/tests`.
- Brand/media: `assets/brand` (CompHub logos), `assets/film` (film-v2.mp4, 20 MB), `assets/operator`, `assets/maps`.
- Process files: `.scratch/` (issues, research), `.impeccable/`, `docs/agents`, `GLOSSARY.md`.

## Connection to wzlabs.it and The Last Safe
- **wzlabs.it** is a third-party Italian platform, independent of CompHub, with tournament tools and public leaderboards. A Discord bot runs tournament sign-up, tickets and results, and results show on wzlabs.it/tournaments.
- **The Last Safe** (Twitch `thelastsafe`) is the host partner. It runs tournaments in its Discord server with the WZLabs bot, and wzlabs.it lists it as its only partner.
- **CompHub** is the organizer brand that owns the landing page.
- **The code link:** `site/src/lib/live.ts` calls `https://wzlabs.it` on the server (browsers can't call it directly) and merges Twitch status, last broadcast and Warzone news into `/api/live`. Everything is cached 60 s and a failing source gives partial data.
- Source for this: `GLOSSARY.md`, `site/DEPLOY.md`, `.scratch/comphub-landing/research/partner-and-cta-destinations.md`.

## What is reusable for Embers Foundry
| Item | Reuse? | Note |
|---|---|---|
| Astro + TS + Vitest + ESLint/Prettier setup | Yes (pattern) | Same stack as the plan; copy configs, not code |
| `vercel.json` cache headers, DEPLOY.md steps | Yes (pattern) | Deploy path is already proven |
| `live.ts` fetch pattern (timeouts, partial data) | Only if the new page needs live data | Embers Foundry's spec has none |
| CompHub brand, film, operator, maps, team logos | No | Different brand; not part of Embers Foundry |
| wzlabs / Twitch data | No, unless you want it on this page | Open question below |

## Not determined
- "The last safe guys": read as The Last Safe (Twitch partner), not a "last safe version". Needs your confirmation.
- Whether the new page is for CompHub / The Last Safe / WZLabs, or is a standalone Embers Foundry.
- The live site's domain and its hosting account (`DEPLOY.md` doesn't name a domain; WZLabs' Twitch channel is also unconfirmed there).
- The source working tree has uncommitted changes (about 3,300 deleted tooling files, new sections). Not touched.
