# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Call of Duty: Warzone players and squads who want organised competition, and viewers who follow the broadcasts. They arrive from Twitch, Discord or a shared link on desktop or phone, and need to learn in seconds what CompHub is, when the next event is, and how to register or watch. (Inferred from the project brief; not interviewed.)

## Product Purpose
CompHub runs competitive Warzone tournaments hosted by The Last Safe (TLS) and BERU, streamed live on Twitch, with registration in Discord and standings published on WZLabs. The page's job is to make the visitor join the Discord or watch live. (Inferred.)

## Positioning
Warzone competition presented like a broadcast: a desk, a live stream and real tournament data from WZLabs, not a generic esports brand site. (Inferred.)

## Operating Context
Tournament data is pulled server-side from the public WZLabs API (BERU and TLS events only). Events are streamed on Twitch by thelastsafe. Registration happens in Discord. (From docs/research/wzlabs.md.)

## Capabilities and Constraints
- No wagers, entry fees or prizes. Not affiliated with Activision.
- Show tournaments only (name, date, format, status). Never show teams that already played, winners or past participants. Standings only while an event is live.
- No fabricated stats, logos, testimonials or tournament data. Partners are The Last Safe and WZLabs only.
- Strict CSP (no inline style attributes). Astro + TypeScript, GSAP and Lenis for scroll, vanilla WAAPI engine for the opening stage.
- Deploy, commit and push need the user's approval. Real Twitch keys live in Vercel env only.

## Brand Commitments
- Name CompHub, written COMPHUB as the giant word ("Comp" white, "Hub" cyan). CH mark and lockup in public/brand.
- The Operator (masked, cyan-visor character in a dark tactical suit) is the mascot and hero subject, with a chibi companion. Both were chosen by the user; keep them.
- Opening: the blast doors open automatically on load and reveal the Operator.

## Evidence on Hand
Shipped art in public/media (doors poster, rooftop plate, intro film, Operator cutout, desk with TV, chibi, maps, cards). Real WZLabs data via /api/tournaments. Absent: customer quotes, audience numbers, prize or partner logos beyond TLS. Do not invent them.

## Product Principles
1. Real artifacts over decoration: every section shows a real thing (event, map, desk, stream).
2. One clear action per screen: join Discord or watch live.
3. Broadcast-grade finish: images and backgrounds look art-directed and consistent, not placeholder.
4. Honest data: empty states are designed, nothing is faked.

## Accessibility & Inclusion
WCAG 2.2 AA target, keyboard operable, reduced-motion respected, content readable without JavaScript, 44px targets.
