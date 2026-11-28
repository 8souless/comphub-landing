---
name: CompHub
description: Bright broadcast in glass. A colourful harbour-city world, bone and teal ink grounds with physical textures, one lime accent that belongs to The Last Safe and lives only in their sections.
colors:
  bone: "#eceae4"
  bone-2: "#dcd8cf"
  teal: "#0b2a33"
  teal-2: "#123b47"
  teal-3: "#1c4e5c"
  teal-muted: "#4f6b73"
  lime: "#c8f31d"
  tls-lime: "#befe04"
  visor-cyan: "#22d3ee"
  glass-on-ink: "rgba(236,234,228,0.10)"
  glass-border-on-ink: "rgba(236,234,228,0.22)"
  glass-on-bone: "rgba(11,42,51,0.06)"
  glass-border-on-bone: "rgba(11,42,51,0.16)"
  nav-glass: "rgba(11,42,51,0.86)"
  sheet: "rgba(11,42,51,0.96)"
  live: "#f43f5e"
typography:
  wordmark:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "168px"
    fontWeight: 600
    letterSpacing: "-0.03em"
  display:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 1.2rem + 5.4vw, 5.5rem)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  section-title:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 0.9rem + 5.4vw, 6rem)"
    fontWeight: 600
    lineHeight: 1.0
    letterSpacing: "-0.03em"
  title-l:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1rem + 3vw, 3.75rem)"
    fontWeight: 600
  title-m:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.2rem + 1.6vw, 2.5rem)"
    fontWeight: 600
  title-close:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1rem + 2.4vw, 3.25rem)"
    fontWeight: 600
  title-s:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "clamp(1.375rem, 1rem + 0.9vw, 1.875rem)"
    fontWeight: 600
  card-title:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
  card-title-s:
    fontFamily: "Archivo Variable, Archivo, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
  lead:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 400
    lineHeight: 1.38
  body:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.47
  small:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  label:
    fontFamily: "Geist Mono Variable, Geist Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    letterSpacing: "0.02em"
rounded:
  control: "10px"
  card: "18px"
  pill: "999px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "24px"
  s-6: "32px"
  s-7: "48px"
  s-8: "64px"
  s-9: "96px"
  s-10: "128px"
components:
  button-primary:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.teal}"
    rounded: "{rounded.pill}"
    padding: "11px 22px"
    height: "44px"
  button-primary-tls:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.teal}"
    rounded: "{rounded.pill}"
    padding: "11px 22px"
    height: "44px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.bone}"
    rounded: "{rounded.pill}"
    padding: "11px 22px"
    height: "44px"
  card-glass:
    backgroundColor: "{colors.glass-on-ink}"
    textColor: "{colors.bone}"
    rounded: "{rounded.card}"
    padding: "32px"
  nav-pill:
    backgroundColor: "{colors.nav-glass}"
    textColor: "{colors.bone}"
    rounded: "{rounded.pill}"
---

# Design System: CompHub (v3)

## Overview

Bright broadcast in glass. The intro film opens the blast doors like a portal, then a huge Operator stands over a sunlit harbour city with COMPHUB spanning the full width behind him. Each section sits on a bone (paper) or teal ink (concrete) ground with its own colourful plate from the same harbour world, frosted glass cards, hairlines and corner mono meta labels. Direction: `docs/DIRECTION.md`. Superdesign: `.superdesign/design-system.md`, `.superdesign/resume.json`. Reference input: `DESIGN.apple.md` (principles only).

## Colors

Three colours. Bone (light neutral) and teal ink (dark colour) are ground and text for each other (12.5:1). Lime (#c8f31d, 121 deg from teal, the colour of The Last Safe) is the accent, scoped by `[data-partner="tls"]`: the tournaments section, the desk scene and the TLS partner card. Outside those scopes `--accent` resolves to the text colour. Lime is never text on bone (1.07:1). tls-lime (#befe04) exists only inside the redrawn TLS logo. visor-cyan belongs to the art (the Operator visor, the chibi eyes), never to chrome. live is only the live dot.

## Typography

Archivo 600 for display with tight negative tracking, Geist 17px / 1.47 for text, Geist Mono 12px for meta labels in sentence case with 0.02em tracking (no uppercase tracked labels). Headlines carry no trailing period. Tabular numerals on dates, times, durations and counts. Geist is kept on purpose for continuity; the detector note about overused fonts is accepted.

## Layout

Full canvas, not a centred column: a 12-column grid with asymmetric splits (7/5, 8/4), plates bleeding off one edge, corner meta rows (index and name left, context right). The hero wordmark runs edge to edge; the footer repeats COMPHUB cropped by the page bottom. Bone and ink tones alternate, so the ground change is the divider.

## Elevation & Depth

Depth comes from the plates, the textures (concrete, paper fibre, glass grain, our own topo contours) and frosted glass. No glow and no gradient fills; the only gradients are neutral scrims of the ground colour over the hero photo for legibility. A soft contact shadow sits only under cut-out subjects (the chibi).

## Shapes

Pills for actions, the nav and tabs. 18px for glass cards and framed media, 10px for controls. Full-bleed plates are never rounded.

## Components

- **Floating nav:** a glass pill 12px from the top with the mark slot, five links, Join CompHub. A highlight pill slides behind the hovered or current link. Hides on scroll down, returns on scroll up, never hides while focused or open.
- **Logo handoff:** one `[data-mark]` (the CH mark SVG) scales from the hero into the nav slot over the hero run and is never shown twice.
- **Tournament cards:** featured glass card, series index with a lime dot on the active series, a past-events rail of equal cards with the Twitch VOD thumbnail, the tournament name (never the VOD title), date, format, duration, Watch VOD and Event page. No teams, winners or past standings.
- **Desk scene:** the scene is the section itself: the desk plate spans the section and dissolves into the teal ground (feathered top and bottom), a teal scrim carries the copy with the faint giant TLS mark and topo lines, and the TLS mark is a decal on the window glass. The monitor (homography) replays the latest TLS broadcast from Twitch's storyboard frames while on screen. The chibi stands by the monitor, pointing at it, with happy ^ ^ SVG eyes looking at the screen.
- **States:** hover, focus-visible ring, press scale(.96), loading, designed empty and error states.

## Do's and Don'ts

- Do keep lime inside `[data-partner="tls"]` only, and one primary action per viewport.
- Do give every section its own image; never recycle a plate.
- Don't add uppercase tracked labels, trailing periods on headings, glow, gradient text or grey filled cards.
- Don't show the raw VOD title, teams, players or winners of finished events.
- Motion: hero scrub, logo handoff (the nav opens as an island when the mark lands), section content that rises in and hands off with the scroll (scrubbed), plate parallax, the desk camera push, once-only reveals, chibi idle. Reduced motion keeps the same scroll rhythm as fades only; the monitor replay still runs, with slower cuts.
