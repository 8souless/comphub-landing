Label: wayfinder:map

# CompHub landing, round 2 (film and page fixes)

## Destination

A revised 85 s film and page that pass the user's round-2 review: only the requested subjects in every frame, an operator mask that reads as the user's own face, a laptop scene with a gaming PC and the mascot beside it in every relevant segment, a Twitch section split into clear sub-sections, and a transparent top island that matches the Summit reference. Ready to re-render the affected clips and rebuild `site/`.

## Notes

- **Parent effort:** `.scratch/comphub-landing/map.md`. Its standing rules still apply.
- **Standing rules:** official Call of Duty or Hajin map imagery is never AI input and never ships. Never upload, log in or post. Delete media via the Recycle Bin only. Ask before downloading anything.
- **Skills to consult:** `grilling` + `domain-modeling` for grilling tickets; `prototype` for prototype tickets; `research` for research tickets; `design-taste-frontend` / `impeccable` for the page and island.
- **Reference images:** Summit transparent island is in `.scratch/comphub-landing/references/summit-and-haldoren.md`.
- **Tracker:** local markdown. Folder is not a git repo, so research findings go to `research/`.

## Decisions so far

- [Operator face reference](issues/01-operator-face-reference.md): no real face. Only the Operator (original character) and the chibi mascot appear. No face photos are needed.
- [Frame audit](issues/02-frame-audit-other-subjects.md): re-render clips S06, S09, S10, S11, S14 (S08 optional); regenerate keyframes K01, K15, K16; no official CoD/Hajin imagery found.
- Real map images (user, 2026-11-19): the map sections use the real Hajin, Rebirth Island and Zodiac images from `assets/maps/` for now, reversing the original-art-only rule for those sections. The user accepts the licence risk and will replace them later. No downloads, and no YouTube footage.

## Not yet specified

- **Other subjects:** anything in the frames that is not the Operator or the mascot is removed or re-rendered. The frame audit ticket (02) should list every such subject.
- **Mascot cadence:** how often the mascot appears across the 17 segments once it stops being end-only. Hangs on the scene ticket.
- **Gaming PC layout:** monitors, lighting and placement next to the laptop. Hangs on the scene ticket.

## Out of scope

- Re-rendering the whole film from scratch: only the segments the round-2 tickets name are re-rendered.
- Any new Twitch feature (last broadcast fallback, WZLabs list): those stay in the parent map's later items.
