# Partner and CTA destinations: wzlabs.it and The Last Safe

Ticket: `../issues/02-partner-and-cta-destinations.md`
Researched: 2026-11-19, from public pages only (no sign-in, no forms).

## Headline findings

1. **The partner's public name is "The Last Safe", not "The Last Save".** Every primary source spells it "Safe": the wzlabs.it nav ("Partner: The Last Safe" linking to `https://twitch.tv/thelastsafe`), the Twitch channel (`thelastsafe`, bio "Account Ufficiale The Last Safe"), and the Instagram account `@thelastsafe` ("THE LAST SAFE"). Searches for "The Last Save" + Warzone found nothing. **Confirm with the user before any copy ships.**
   - https://wzlabs.it/
   - https://www.twitch.tv/thelastsafe
   - https://www.instagram.com/thelastsafe/
2. **The scoring bot is WZLabs' bot, not The Last Safe's own.** The wzlabs.it Terms describe "il bot Discord di WZLabs" that organizers add to their own Discord server; it handles sign-up requests, private team tickets, lobby codes, result submission and the leaderboard on wzlabs.it. So The Last Safe hosts in its server, using the WZLabs bot. https://wzlabs.it/legal/tos
3. **No entry fee or payment appears anywhere on wzlabs.it.** The Terms and Privacy Policy cover accounts, the bot, results and leaderboards, and never mention payments, entry fees, refunds or prizes. https://wzlabs.it/legal/tos, https://wzlabs.it/legal/privacy-policy

## What wzlabs.it is

- **Purpose.** "una piattaforma online di supporto dedicata ai giocatori di Warzone" with tools ("game board", "powerdeck", other modes) to help organize and manage tournaments, offer alternative game modes, and support players. Independent of Activision. https://wzlabs.it/legal/tos
- **Sections (nav).** Competitivo > Tutti i tornei (`/tournaments`, described as viewing the leaderboards of active tournaments); Overlay > Overlay Warzone (`/wz-overlay`); Partner > The Last Safe (Twitch link); Login (`/account/login`). https://wzlabs.it/
- **What it does NOT appear to do.** No public registration form, payment or stats pages are linked. The tournament list is rendered client-side (Blazor) and did not load for a non-browser fetch, so the live list could not be read. https://wzlabs.it/tournaments
- **Languages.** Italian by default, with an Italian/English switcher (flags `/flags/it.svg`, `/flags/en.svg`). https://wzlabs.it/
- **Accounts.** A WZLabs account (email) is needed to use the site's tools, **except** for joining tournaments run through the Discord bot: that needs only a Discord account. https://wzlabs.it/legal/tos
- **Leaderboards are public.** The team name and player names (the Activision ID before the `#`) are shown on the tournament leaderboard on wzlabs.it, visible to anyone if the tournament is public. https://wzlabs.it/legal/privacy-policy
- **Operator.** The Privacy Policy names an individual as data controller (Valente Simone, contact `valente.simone@pec.it`); the site contact is `info@wzlabs.it`. Disputes with businesses go to the courts of Imperia (Italy). It is **not** stated to belong to The Last Safe or CompHub. https://wzlabs.it/legal/privacy-policy, https://wzlabs.it/legal/tos
- **Deepest useful URL for "join a tournament".** `https://wzlabs.it/tournaments` (the list of all tournaments and their leaderboards). There is no public per-tournament sign-up URL; joining happens in Discord through the bot (see the entry flow below). Individual tournament page URLs could not be read without a browser. **Flag:** the user should confirm whether a specific tournament or organizer page URL exists for The Last Safe.

## The Last Safe's public footprint

| Channel | URL | What is public |
|---|---|---|
| Twitch | https://www.twitch.tv/thelastsafe | Bio: "Account Ufficiale The Last Safe" and "The home of Warzone competitive"; streams Call of Duty: Warzone |
| Instagram | https://www.instagram.com/thelastsafe/ | "THE LAST SAFE", about 1,772 followers and 259 posts (snapshot on the research date) |
| Discord | **Not found** | No public invite or Discord server listing turned up; `discord.gg/thelastsafe` does not resolve (Discord's invite lookup returns 404: https://discord.com/api/v10/invites/thelastsafe) |
| TikTok, YouTube, X | **Not verified** | TikTok and YouTube pages did not return profile data without a browser or consent page |

- **Branding.** The Twitch and Instagram profile images are the only public brand assets found. No logo files or usage guidelines are published. **Flag:** ask the user for the logo files and whether The Last Safe has usage rules.
- **Language and market.** Italian ("Account Ufficiale") on Twitch, and partnered with an Italian site. https://www.twitch.tv/thelastsafe

## How the two relate

- wzlabs.it lists The Last Safe as its single "Partner" and links to its Twitch. https://wzlabs.it/
- WZLabs provides the Discord bot and the website leaderboards; organizers (here, The Last Safe) add the bot to their own server and are responsible for the server, roles, rules and decisions (accepting teams, lobby codes, fixing results). https://wzlabs.it/legal/tos
- Nothing public says wzlabs.it belongs to The Last Safe or to CompHub. The named operator is an individual. **Flag:** confirm with the user whether CompHub, The Last Safe and WZLabs are separate parties, and whether CompHub is "the organizer" in WZLabs' terms.

## A team's entry flow today (from the WZLabs bot terms)

Sources: https://wzlabs.it/legal/tos, https://wzlabs.it/legal/privacy-policy

1. **Join the organizer's Discord server.** A Discord account is needed; a WZLabs account is not.
2. **The captain sends a sign-up request through the bot** (bot commands, buttons and forms): team name, players' Activision IDs, the captain's Discord ID and optionally the teammates' Discord IDs, plus notes. The captain declares they may share teammates' data.
3. **Staff review it.** The request is accepted, pending, waitlisted, rejected or withdrawn. The team confirms or drops out before the start.
4. **The team gets a private ticket channel** in Discord.
5. **Staff send lobby codes** through the bot.
6. **After each match, the team submits results**: placement and kills per player, with screenshots. Screenshots stay in the private Discord ticket. Staff can correct, block or reject results.
7. **The leaderboard updates on wzlabs.it**, public if the tournament is public.
8. **Afterwards**, the organizer may delete the tournament channels. Tickets and screenshots are then gone, and the leaderboard stays on the site.

- **Entry fee: not public.** Nothing on wzlabs.it covers payment. If CompHub charges entry, it happens outside WZLabs (e.g. in Discord or another payment link). **Flag for the user:** is there an entry fee, how much, and where and when is it paid?

## Recommendation: which CTA is primary

- **Primary CTA: Discord ("Join on Discord" / "Enter a tournament").** Teams register, get lobby codes and submit results in Discord through the bot; no website account is needed. This rests on the Terms above. It is blocked on getting the real invite link from the user, since none is public.
- **Secondary CTA: wzlabs.it ("Live leaderboards" / "See results") → `https://wzlabs.it/tournaments`.** That is where standings are published. It should not be labelled "register" or "sign up", since site sign-up is not how teams enter.
- **Optional:** Twitch (`https://www.twitch.tv/thelastsafe`) as a "Watch live" link, and Instagram in the footer.

## Open questions for the user

1. Is the partner's name "The Last Safe" (as on Twitch, Instagram and wzlabs.it), or is "The Last Save" intentional?
2. What Discord invite should the CTA use (The Last Safe's server, or a CompHub server)? Should it be a permanent, non-expiring invite?
3. Is there an entry fee? If so, how much, and where and when is it paid (Discord, PayPal, another site)? Are there prizes?
4. Is there a specific wzlabs.it tournament or organizer URL to deep-link, rather than `/tournaments`?
5. Who owns what: is CompHub the organizer running the bot in The Last Safe's server, and how should the page credit WZLabs (scoring and leaderboards)?
6. Can we get The Last Safe's logo files, and are there usage rules? Should the WZLabs logo appear too?
7. Should the page be Italian, English or both, given that wzlabs.it and The Last Safe are Italian-first?
