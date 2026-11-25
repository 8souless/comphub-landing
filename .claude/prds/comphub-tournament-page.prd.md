# CompHub tournament page (round 3)

## Problem
Competitive Warzone teams that would play in CompHub's tournaments have no single place that tells them, at a glance, that CompHub runs recurring competitive events with The Last Safe, which ones are coming up, how past ones ended, and where to watch them. Today the page is a long scroll-scrubbed film through map points of interest that delays that information by several screens and reads as a showcase rather than a tournament page. Teams who don't find the next event quickly don't enter it.

## Evidence
- User, 2026-11-21, after reviewing the round-2 page: "its worst then before". In follow-up, the film, the new film, the layout and the text were all marked as worse.
- User brief, 2026-11-21: the page must become "the competitive Warzone tournament page so basically people know they can come here and subscribe", pull "Call of Duty Warzone the latest updates", and "especially promote the last safe".
- User, 2026-11-21: CompHub creates its tournaments on The Last Safe's tournament platform, which runs them. "They don't need to join any community because everything goes through them." On the page the platform is called **The Last Safe**, never by its technical provider's name.
- User, 2026-11-21: only the **TLS** and **Beru Scrims** circuits count; Pullze Check, EWC 2026, Atlanta and the others are not CompHub's and stay off the page.
- Tournament data (observed 2026-11-21 on the platform's public tournament list and a tournament page): each tournament belongs to a circuit and shows its date and time, its format ("Standard" or "MatchPoint 135/175"), its team count (14–48), the organiser and the winner, plus standings, round-by-round results and top fraggers.
- Assumption: teams decide whether to enter from date, format, team size and level. Needs validation via analytics on tournament links after launch.
- Assumption: viewers convert to followers when the last broadcast plays on the page. Needs validation via Twitch follow and referral data.

## Users
- **Primary:** Warzone players and teams (duos to quads), mostly Italian and European, looking for the next organised competitive event to enter. Trigger: they want a tournament this week and want to see format, date and level before committing.
- **Secondary:** The Last Safe's viewers, who want to watch matches live or catch the last broadcast and follow the channel.
- **Not for:** casual players looking for in-game help, sponsors or investors (no business pitch on this page), or anyone looking to buy anything. There are no paid, free-entry or prize claims.

## Hypothesis
We believe a **tournament-first page** will get more teams into CompHub's tournaments and more viewers to follow The Last Safe, for **competitive Warzone teams and The Last Safe's viewers**. The page opens on an automatic door reveal that settles on the hero, then shows the TLS and Beru Scrims tournaments, the last broadcast playing inside the in-world monitor, and the latest Warzone updates, all in an editorial, Apple-grade presentation.
We'll know we're right when **clicks from the page to tournament pages and to The Last Safe's Twitch rise against the round-2 page**, and the user approves the page as professional.

## Success Metrics
| Metric | Target | How measured |
|---|---|---|
| User approval of look and copy | Approved ("professional") before launch | Review of the built page with the user |
| Clicks to tournament pages per visit | TBD — needs a baseline via analytics on the round-2 page | Outbound-link analytics |
| Clicks to The Last Safe on Twitch per visit | TBD — needs a baseline via analytics | Outbound-link analytics / Twitch referrals |
| Time to the first tournament on screen | Visible within the first scroll after the hero | Manual check at desktop and phone widths |
| Hero ready to read after load | Door reveal finished and hero legible in ≤ 3 s on fast 4G | Performance trace |
| Quality bar | Smooth scrolling and motion (no dropped frames on a mid-range phone); WCAG 2.2 AA; Lighthouse accessibility ≥ 95 | Performance trace, accessibility audit, Lighthouse |

## Scope
**MVP**
- **Opening:** the doors open by themselves on load, with no scroll needed, and the page settles on the rooftop hero: the logo and the Operator. Editorial display type with depth, so the figure overlaps the wordmark, and a small metadata layer. A reduced-motion visitor sees the settled hero immediately.
- **The long scroll-scrubbed film and the map POI bands are removed.**
- **Tournaments (TLS and Beru Scrims only):** upcoming and recent events from those two circuits. Each shows date, format, team size and winner/standings highlights, and links to its tournament page. The two circuits are presented as distinct types. Everything is branded as The Last Safe; the provider's name never appears on the page.
- **The Last Safe, promoted:** who they are, the last broadcast playing *inside* the curved monitor of the desk scene (perspective, glow and reflection, so it reads as on-screen content), live status, and a clear follow/watch action.
- **Latest Warzone updates:** a short, current list of official Warzone news or patch headlines, each linking to the source. Text only, with no official imagery.
- **Explainer:** how a CompHub tournament works, with The Last Safe running it.
- **Copy:** all copy written with the humanizer skill, in all five languages.
- **Presentation:** layout, type, motion and materials judged against the apple-design skill (HIG motion, typography, layout, materials, accessibility), with the Deadpool recording as the quality bar for editorial composition only, not to be copied.

**Out of scope**
- Regenerating backgrounds, renders or the film. Existing frames, stills and clips are used as they are.
- Any other circuit (Pullze Check, EWC 2026, Atlanta, and others).
- Team registration or accounts on CompHub's page. The Last Safe's platform runs entry.
- Naming the tournament provider anywhere on the page.
- Prize pools, entry fees, "free" or "paid" wording (Activision rules; earlier decision).
- Official Call of Duty / Hajin artwork, and copying the Deadpool page's layout, assets or wording.
- The player hub (stats and history). It stays a hint at most.

## Delivery Milestones
| # | Milestone | Outcome | Status | Plan |
|---|---|---|---|---|
| 1 | Auto-reveal hero | Doors open on load and settle on the hero with editorial type; film scrub and map bands gone | done (60e1d87) | `.claude/plans/comphub-tournament-page.plan.md` |
| 2 | Tournament hub | TLS and Beru Scrims tournaments, upcoming and recent, each linking out, branded as The Last Safe | done | `.claude/plans/comphub-tournament-hub.plan.md` |
| 3 | The Last Safe on the monitor | Last broadcast playing convincingly inside the curved monitor, plus live status and follow action | done | `.claude/plans/comphub-tls-monitor.plan.md` |
| 4 | Warzone updates | Current official Warzone headlines with source links | done | `.claude/plans/comphub-warzone-updates.plan.md` |
| 5 | Copy and polish | Humanized copy in five languages; apple-design review passed; performance and accessibility targets met | done | — |

## Open Questions
- [x] **How do teams enter a TLS or Beru Scrims tournament?** Resolved (user, 2026-11-21): the page sends them to **The Last Safe's Discord** to find out more and enter, and the **streams playing** on the page are the hook. Discord is the main call to action; following on Twitch is the second.
- [x] **Tournament links:** Resolved (user, 2026-11-21): each event links out to its standings page, labelled "Standings"; the provider is never named in page text.
- [x] **Source for "latest Warzone updates":** Resolved (user, 2026-11-21): auto-pulled on the server from the official Warzone blog listing (robots.txt allows it; no feed exists), headline + date + link only, with a hand-edited fallback list; placed after the tournaments.
- [ ] **Data use:** the tournament data has no published terms. Do we have the provider's OK to show it?
- [x] **"Subscribe":** Resolved (user, 2026-11-21): joining The Last Safe's Discord to find out more, with the streams on the page. No new notification feature.
- [ ] **Hero wordmark:** "COMPHUB", or a tournament word, as the giant display word?

## Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| The tournament data source changes or blocks use (no published terms, no CORS) | Medium | High | Server-side fetch with caching and an honest fallback; ask for permission |
| The VOD "inside the monitor" looks pasted on | Medium | High | Treat it as a lighting and compositing problem; review with the user on the real frame before polish |
| Official Warzone news source is unavailable or disallowed | Medium | Medium | Fall back to a curated list the user edits |
| The editorial style drifts toward copying the reference | Low | Medium | Use the reference as a quality bar only; review against it for difference, not likeness |
| Removing the film loses the "wow" factor the user liked | Medium | Medium | Keep the door reveal and use depth and motion in the hero; check with the user at milestone 1 |
| Heavy motion hurts phones and accessibility | Medium | Medium | Performance budget and reduced-motion behaviour as acceptance criteria |

---
*Status: all five milestones built (2026-11-21); open questions above remain for launch.*
