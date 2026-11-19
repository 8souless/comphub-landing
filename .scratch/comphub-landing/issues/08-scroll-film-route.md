Type: grilling
Status: open
Blocked by:

# What is the scroll film's route, shot by shot?

## Question

Write the film's beat sheet. The [scroll prototype](03-scroll-model-prototype.md) answer fixes the technique: one chained 30 fps film, with live overlays only. Decide:

- **Runtime and segments:** how many seconds of film the whole page scrubs through, split into segments that each start on the previous one's last frame.
- **The opening:**
  - the doors with the CH split
  - the reveal over Hajin
  - where the realistic Operator stands (a real Hajin POI rooftop)
  - how the logo and name dock to the top-left
- **The POI route:**
  - which POIs in Hajin, then Rebirth Island, then Zodiac, and in what order
  - how each map hands over to the next (camera move, weather, flight, cut through an object)
  - what happens when the visitor scrolls back up
- **Where the Operators appear:** realistic and chibi, each animated and placed in a location that exists in the map, plus what they do in each beat.
- **The live layers per beat:** which text, tournament data, buttons or the Twitch laptop ride on which frame range, and where they sit.
- **The sections after the maps:** what film keeps playing behind how it works, the partner section and the CTA, so no section is ever an empty background.

Use the `animated-short-film` skill's story rules (goal, obstacle, response, payoff; causal beats) and the `3d-animation` skill's scene-planning grammar.

## Draft (2026-11-19, waiting for the user's OK)

The beat sheet is in [prompts/film-plan.md](../prompts/film-plan.md), planned with the `animated-short-film` skill.

- **Story:** before the next tournament, CompHub's Operator scouts the drop zones across three maps while the storm circle closes in. He flies the route from his command room and sends it live; the match goes live on The Last Safe's Twitch, with an invitation to join.
- **Shape:** 17 segments of 5 s, about 85 s of 30 fps footage, one chain from K00 to K17.
- **Route:**

  | Map | Keyframes |
  |---|---|
  | Opening | Doors (K00–K01) → rooftop hero (K02 style key F) → the Operator turns (K03) → command room (K04) → window (K05) |
  | Hajin | Beachfront pavilion district (K06) → peak radar array (K07) |
  | Rebirth Island | Over the sea (K08) → prison yard (K09) → chemical plant (K10) |
  | Zodiac | Mountain valley complex (K11) → furnace hall (K12) |
  | After the maps | Back to the room, Operator at the laptop (K13) → laptop screen (K14, the live Twitch slot) → chibi on the desk: partner section (K15) and how it works (K16) → finale wide behind the CTA (K17) |

- **Scrolling back up** plays the frames in reverse.
- **Storm haze:** gets closer in each map, which gives the camera a reason to keep moving.
- **Time of day:** blue hour → dusk → night, only ever forward.
- **Keyframes done:** K00, K01, K03, K04–K14 are made locally, in `assets/generated/batch-02/`. K15–K17 wait on the chibi images from Google Flow ([prompts/flow-chibi.md](../prompts/flow-chibi.md)).
