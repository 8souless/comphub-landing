# Plan: CompHub tournament page — The Last Safe on the monitor

**Source PRD**: `.claude/prds/comphub-tournament-page.prd.md`
**Selected Milestone**: 3 — The Last Safe on the monitor
**Complexity**: Medium–Large

## Summary
The Twitch section becomes a scene: the film's last frame (the curved monitor on the desk, the PC and the chibi) fills the width, and The Last Safe's broadcast plays *on* the monitor. The picture is projected onto the screen's real corners with a perspective transform and lit like a screen: black pillarbox bars on the ultrawide panel, an inner bezel shadow, curvature shading at the edges, a soft glass reflection, and light from the picture spilling onto the wall and desk. The screen powers on when the scene scrolls into view. Copy says who The Last Safe is, shows live status, and leads with Follow on Twitch.

## Decisions
- **Plate:** the last frame of film-v2 (front-on desk), 1280×720. Panel corners measured on it: TL 128,165 · TR 716,206 · BR 716,464 · BL 129,486.
- **Projection:** a 1024×480 "surface" element is mapped onto the four corners with a CSS `matrix3d` homography computed in JS (pure, tested). Everything on the screen lives in that surface, so it reads as on-screen content, not a box on top.
- **What the screen shows:** live → the channel's live preview; otherwise the last broadcast's thumbnail; with no data → the command-room still. Nothing from Twitch loads as an iframe until the visitor presses Play.
- **Where the player plays:** inside the monitor when the projected screen is at least 560 px wide on screen (large desktops); smaller → the player opens out of the monitor into a full-size player (Esc / Close returns), because Twitch needs at least 400×300 and a tiny skewed player is unwatchable.
- **The parked live layer goes:** `LiveLayer.astro` and `live-player.ts` are removed; the channel switcher (one channel) goes with them.
- **Motion:** power-on fade and glow when the scene enters view; a gentle scroll-linked push-in where `animation-timeline: view()` is supported. Reduced motion: no push-in, an instant screen.

## Files
| File | Action |
|---|---|
| `scripts/encode-film.mjs` | add `desk` output: `public/media/desk/desk.webp` (last frame) |
| `src/scripts/screen-quad.ts` + `tests/screen-quad.test.ts` | CREATE: homography → `matrix3d`, scene fit (scale/offset with a focus point), quad centroid and on-screen width |
| `src/scripts/config.ts` | `monitor { plate, quad, focus }` replaces `screen` |
| `src/components/sections/Twitch.astro` | REWRITE: scene + copy + status + actions |
| `src/scripts/last-broadcast.ts` | REWRITE: screen source, in-monitor or opened-out player, focus handling |
| `src/scripts/live.ts`, `src/scripts/live-screen.ts` | simplify to status for one channel; tests updated |
| `src/components/LiveLayer.astro`, `src/scripts/live-player.ts` | DELETE (Recycle Bin) |
| `src/pages/index.astro`, `src/i18n/*.ts` | drop the parked layer; new and rewritten keys, unused ones removed |

## Validation
`npm run check && npm run lint && npm test && npx prettier --check . && npm run build`; screenshots at 1920, 1440, 1024, 390; keyboard: Play → player focus → Esc returns; Lighthouse accessibility ≥ 95; review sub-agent.

## Risks
| Risk | Mitigation |
|---|---|
| The projected picture looks pasted on | Pillarbox, bezel shadow, edge shading, reflection, light spill; check against the plate at 2× |
| Twitch size rule on small screens | Open-out player below 560 px projected width |
| A skewed iframe is hard to use | Skew is mild (right edge 20 % shorter); the open-out player is one click away |
