# CompHub scroll film: story, beats and keyframe plates

Planned with the `animated-short-film` skill, adapted in two ways:

- **Look:** the source look is photoreal game-trailer, not painterly, so the style lock describes style key F, not a painting.
- **Pipeline:** the local video model (Wan 2.2) animates **from a first frame to a last frame**. So the "reference pack" is a chain of **keyframes**. Each 5 s segment runs from one keyframe to the next, and the segment's motion prompt is written after the keyframes exist (skill §7: never before the plates).

The user generates the images (batch 2 below). Claude renders the video locally (user decision, 2026-11-19).

## 1. Duration and format

- **Footage:** about **85 s**: 17 segments of 5 s at 30 fps, about 2,550 frames, scrubbed by scroll.
- **Size:** 16:9 at 1280×720 native, upscaled for desktop. Never called native 1080p.
- **Logo:** the logo, the COMPHUB wordmark and every UI element are live page layers, not part of the film.

## 2. Visual world lock (from style key F and sheet D)

- **Palette:** teal-blue sky with an amber sunset band low on the right; warm sodium city lights; electric-cyan accent lights; deep black and cool white on the Operator.
- **Time:** blue hour at Hajin, getting darker as the route goes on (deep dusk over Rebirth Island, night at Zodiac and back in the room). Time only moves forward. It never jumps from night back to day.
- **Texture:** wet reflective concrete, orange autumn trees, haze and smoke columns, anamorphic lens feel, fine grain, crisp detail.
- **The threat:** a distant wall of red-orange storm haze on the horizon (the closing circle). It moves closer in every map, which is why the camera keeps moving on.

**Operator lock (one sentence, used in every prompt):** the same operator as the attached Operator reference: black tactical helmet with a night-vision mount and headset, glowing cyan goggles, black balaclava, black hooded techwear jacket with white side panels and thin cyan piping, a white CH logo on the chest and back, a CH patch on the left shoulder, black gloves, a utility belt with pouches, black cargo trousers with a white side stripe, black boots with cyan soles.

**Chibi lock:** the same operator as a 2.5-heads-tall premium vinyl figure: oversized helmet with a tiny NVG mount, big glowing cyan goggles, black balaclava (**no visible mouth**), the same jacket, belt and cyan-soled boots.

## 3. Story

**In one sentence:** before the next tournament drops, CompHub's Operator scouts the drop zones across three maps while the storm circle closes in (goal and obstacle). He flies the route from his command room and sends it live (response), and the match goes live on The Last Safe's Twitch with an invitation to join (payoff).

| # | Segment (5 s each) | From → to keyframe | What happens (cause → effect) | Page layer on top |
|---|---|---|---|---|
| S01 | Doors | K00 → K01 | The cyan seam flares and the blast doors part. The CH mark splits, C to the left and H to the right, riding the doors. The rooftop and city appear | The real CH logo, split along the seam |
| S02 | Reveal | K01 → K02 | The camera pushes through the doorway onto the rooftop and settles behind the Operator, who looks over Hajin | Hero: COMPHUB wordmark, giant letters |
| S03 | He turns | K02 → K03 | A distant storm wall glows on the horizon. The Operator turns his head, then his body, to face the camera | Logo and name dock to the top-left |
| S04 | Pull back | K03 → K04 | He walks toward the camera. The camera retreats through the glass wall into the dark command room, and he stops facing us with the city in the window behind | Intro line |
| S05 | Into the window | K04 → K05 | The camera glides past his shoulder toward the window until the glass fills the frame with Hajin from above | Map title: HAJIN |
| S06 | Hajin POI 1 | K05 → K06 | Through the glass and down over the beachfront district: traditional pavilion, sand, curved elevated rail line, high-rises | POI name, one line |
| S07 | Hajin POI 2 | K06 → K07 | The camera rises along the ridge to the radar array on the peak. The storm wall is closer now | POI name |
| S08 | Crossing | K07 → K08 | The camera leaves the coast and races low over dark water into sea fog. A prison island emerges, lit by searchlights | Map title: REBIRTH ISLAND |
| S09 | Rebirth POI 1 | K08 → K09 | The camera crests the wall into the prison yard: cell block, watchtower, sweeping searchlights | POI name |
| S10 | Rebirth POI 2 | K09 → K10 | It flies across the roofs to the chemical plant by the harbour: storage tanks, pipe racks, venting stacks | POI name |
| S11 | Crossing | K10 → K11 | Over the sea toward night mountains. A valley lit by an industrial complex opens up, with wind turbines turning on the ridges | Map title: ZODIAC |
| S12 | Zodiac POI | K11 → K12 | Down into the valley to the furnace hall: chimney smoke, glowing doors, rail tracks. The storm wall is now right over the ridge | POI name |
| S13 | Back to the room | K12 → K13 | The camera pulls back up and out through the window glass into the night command room. The Operator now sits at the desk with a small laptop open | Route complete |
| S14 | The laptop | K13 → K14 | The camera pushes over his shoulder until the laptop screen is centred and front-on | **Twitch player in the screen** (live, or the last VOD). Link on the bezel |
| S15 | The chibi | K14 → K15 | The camera slides right along the desk to the chibi figure beside the laptop. Its goggles light up and it waves | Partner section (The Last Safe) |
| S16 | How it works | K15 → K16 | The chibi hops down onto three glowing cyan floor tiles on the desk (join, compete, watch), pointing at each | How-it-works steps; upcoming WZLabs tournaments |
| S17 | Finale | K16 → K17 | The camera rises from the desk to a wide shot: the Operator standing at the window, the storm wall closed around a lit city, the chibi small in the foreground | CTA: Discord + Twitch 3D buttons, footer |

**Scrolling back up** plays the same frames in reverse, so the route returns map by map with no extra footage.

**Map art:** every location is original. It is written as a description that evokes the map, and the official images are never attached to any AI.

## 4. Keyframe plate prompts (batch 2)

Rules:
- **One prompt per generation:** no grids or contact sheets. Under this skill a contact sheet can't be used as a reference.
- **Size:** 16:9, the biggest size your AI allows.
- **Saving:** save each image to `assets/generated/batch-02/` named by its keyframe (`K03.png` and so on), then tell Claude.
- **Test first:** generate K03, and only do the rest once it looks right.
- **References:** "Operator" = `assets/operator/operator.png`. "Style F" = `assets/generated/batch-01/01-style-key-f.webp`. Attach them in the order listed.
- **Remakes:** K00, K01 and K04 are re-made as single images. Claude's two rebuilt panels were repaints, which the skill doesn't allow for approved frames.
- K02 = style key F as it is (no new image).

### K00 · Doors closed

```text
Front-on symmetrical view of two massive closed dark-gunmetal blast doors meeting exactly in the centre of the frame, angled panel seams and rivets, a thin vertical seam of bright cyan light down the middle reflecting on a wet floor, vertical cyan light strips on the side walls, low fog drifting over the floor, darkness above. Photoreal game-trailer cinematic, anamorphic lens, fine film grain, crisp detail. No text, no logo.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | none |

### K01 · Doors open

```text
The same two massive dark-gunmetal blast doors, now fully open and pushed to the left and right edges of the frame, cyan light strips on their edges, fog rolling out over a wet floor. Through the doorway: the exact city and sky of reference 2 (blue-hour port city, pagoda on a forested hill, harbour cranes, smoke columns, amber sunset on the right). In the centre of the doorway stands the operator from reference 1, seen from behind, small in frame, looking at the city: black helmet with NVG mount, glowing cyan goggles, black hooded jacket with white side panels and cyan piping, white CH logo on the back, black cargo trousers with a white stripe, boots with cyan soles. Photoreal game-trailer cinematic, crisp detail, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Operator, 2 Style F |

### K03 · Rooftop, the Operator faces the camera (test this one first)

```text
The same rooftop, city and sky as reference 2, but the camera now looks back at the operator: he stands near the parapet facing the camera, relaxed and alert, the blue-hour port city, pagoda hill, harbour cranes and smoke columns behind him, amber sunset low on the right, and far away on the horizon a faint wall of red-orange storm haze. The operator is exactly reference 1: black tactical helmet with night-vision mount and headset, glowing cyan goggles, black balaclava, black hooded techwear jacket with white side panels and thin cyan piping, white CH logo on the chest, CH patch on the left shoulder, black gloves, utility belt with pouches, black cargo trousers with a white side stripe, black boots with cyan soles. Wet concrete, orange autumn trees, haze. Photoreal game-trailer cinematic, anamorphic lens, crisp detail, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Operator, 2 Style F |

### K04 · Command room, the Operator faces the camera

```text
Cinematic interior of a dark minimalist concrete command room at the top of a tower. A wide three-pane floor-to-ceiling glass wall fills the back, showing the exact city and sky of reference 2 from high above (blue-hour port city, harbour cranes, smoke columns, amber sunset on the right). The operator from reference 1 stands in the centre facing the camera, full body, goggles glowing cyan. A black leather sofa on the left, equipment cases on the right, a low desk off to the side with a closed small laptop on it, cyan floor light strips, glossy reflective floor. Operator details exactly as reference 1: black helmet with NVG mount, black balaclava, black hooded jacket with white side panels and cyan piping, CH logo on the chest, utility belt, black cargo trousers with a white stripe, boots with cyan soles. Photoreal game-trailer cinematic, symmetrical, crisp detail, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Operator, 2 Style F |

### K05 · The window fills the frame

```text
Close view through a large floor-to-ceiling glass window at blue hour, the thin dark window mullions just visible at the frame edges and faint cyan reflections on the glass. Beyond it, filling the frame, a high aerial view of the coastal port city of reference 1: dense mid-rise blocks, a curving elevated rail line, a sandy beach, harbour cranes, forested hills and a pagoda, amber sunset low on the right, light haze. Photoreal game-trailer cinematic, crisp detail, no people, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Style F |

### K06 · Beachfront district (Hajin, POI 1)

```text
Aerial three-quarter view at blue hour over an original Korean coastal district: a wide sandy beach in the foreground with a small traditional wooden pavilion with a tiled curved roof on a round stone platform, a beachfront promenade and bike path, a curving elevated concrete rail viaduct sweeping through the midground, three- to five-storey shop buildings with lit windows and blank colourful signboards, two damaged high-rise towers behind, one with a huge blank billboard, autumn trees, forested hills and snowy mountains in the far distance, amber sunset band, warm street lights coming on, light haze. Photoreal game-trailer cinematic, crisp detail, no people, no readable text or brand names.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Style F (for light and palette only) |

### K07 · Peak array (Hajin, POI 2)

```text
Aerial view at late blue hour of a forested mountain peak above an original Korean port city: on the summit a cluster of large white radar domes, tall lattice antenna towers with red warning lights and a concrete control bunker, a winding road climbing to it, the city lights and harbour far below, and on the horizon a towering wall of red-orange storm haze, closer and brighter than before. Photoreal game-trailer cinematic, crisp detail, atmospheric depth, no people, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Style F |

### K08 · Prison island from the sea (Rebirth Island, wide)

```text
Low wide view from just above dark choppy sea at deep dusk toward an original fortified prison island emerging from sea fog: a rocky island with high grey concrete walls, a multi-storey cell block, a tall watchtower with a sweeping searchlight beam, industrial chimneys and storage tanks on one side, a small harbour with cranes, scattered sodium lights, the red-orange storm haze on the far horizon behind it. Photoreal game-trailer cinematic, moody, crisp detail, no people, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Style F (for light and palette only) |

### K09 · Prison yard (Rebirth Island, POI 1)

```text
High three-quarter view at deep dusk into an original island prison yard: a long weathered grey cell block with rows of barred windows, a central yard with chain-link fences and razor wire, a tall concrete watchtower with a searchlight sweeping across wet ground, an old water tower, rusted gates, puddles reflecting sodium lights, sea fog drifting over the walls, dark sea beyond. Photoreal game-trailer cinematic, crisp detail, no people, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 K08 (same island, same light) |

### K10 · Chemical plant (Rebirth Island, POI 2)

```text
Aerial view at deep dusk over an original island chemical plant by a small harbour: large round white storage tanks, tangled pipe racks and catwalks, two tall chimneys venting pale steam, a warehouse with a corrugated roof, a dock with a rusted crane, warning lights blinking red, wet surfaces reflecting sodium lights, dark sea, the red-orange storm haze nearer on the horizon. Photoreal game-trailer cinematic, crisp detail, no people, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 K08 (same island, same light) |

### K11 · Mountain valley complex (Zodiac, wide)

```text
Wide aerial view at night over an original Korean mountain valley research and industrial complex: white and grey modern buildings with sweeping curved blue-and-white striped roofs, a smoking furnace hall, a solar panel field, a rail line with freight wagons, a winding river, rows of white wind turbines turning slowly on the moonlit ridges, blossom trees, warm and cyan site lights, low cloud on the peaks, the red-orange storm haze glowing just behind the ridge. Photoreal game-trailer cinematic, crisp detail, no people, no readable text or brand names.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Style F (for light and palette only) |

### K12 · Furnace hall (Zodiac, POI)

```text
Low three-quarter view at night of an original mountain furnace hall: a long white corrugated industrial building with teal trim and a bold yellow stripe, tall silver exhaust pipes, a chimney pouring smoke lit orange from below, glowing open loading doors, rail tracks and a parked box truck with a blank trailer, a small lattice crane on the roof, forested slopes and floodlit antenna towers above, the red-orange storm wall now looming over the ridge. Photoreal game-trailer cinematic, crisp detail, no people, no readable text or brand names.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 K11 (same valley, same light) |

### K13 · Back in the room: the Operator at the laptop

```text
The same dark concrete command room as reference 2, now at night: the glass wall behind shows the city lights with the red-orange storm haze on the horizon. The operator from reference 1 sits at a low black desk on the right side of the frame, seen from behind at three-quarter, leaning toward a small open laptop whose screen glows cyan; a small chibi vinyl figure of the same operator stands on the desk beside the laptop. Cyan floor strips, reflective floor, soft rim light. Operator details exactly as reference 1. Photoreal game-trailer cinematic, crisp detail, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Operator, 2 K04 |

### K14 · The laptop screen, front-on

```text
Close front-on view of a small slim black laptop on a dark desk at night, the screen perfectly facing the camera and centred, occupying about the middle half of the frame, the screen a flat even dark-grey rectangle with a soft cyan edge glow and nothing displayed, thin bezel, keyboard edge visible; on the right a small chibi vinyl figure of the operator from reference 1 stands beside the laptop, slightly out of focus; city lights blurred through a window behind. Photoreal, game-trailer lighting, crisp detail, no text, no logo on the screen.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Operator (for the chibi colours), 2 K13 |

*The screen stays empty on purpose: the live Twitch player is placed into it on the page.*

### K15 · The chibi on the desk, waving

```text
Close desk-level view at night: a small premium vinyl chibi figure of the operator from reference 1 stands on a dark desk next to the edge of a small open laptop, waving at the camera, big glowing cyan goggles, black balaclava with no visible mouth, oversized helmet with a tiny NVG mount, black jacket with white panels and cyan piping, CH logo on the chest, utility belt, boots with cyan soles. Shallow depth of field, city lights as bokeh through the window behind, cyan rim light. Photoreal toy photography, crisp detail, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Operator, 2 chibi sheet from batch 1 if you have a single image of it |

### K16 · The chibi on three glowing tiles

```text
The same desk and chibi figure as reference 1: the chibi now stands on the first of three small square tiles glowing cyan, laid in a row across the dark desk from left to right, pointing toward the next tile, the laptop edge on the left, city bokeh behind. Same figure design, black balaclava with no visible mouth. Photoreal toy photography, cyan glow reflected on the desk, crisp detail, no text, no icons on the tiles.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 K15 |

### K17 · Finale wide

```text
Wide shot of the same night command room as reference 2: the operator from reference 1 stands at the glass wall, seen from behind, looking at the city lights; the red-orange storm haze has closed into a ring around the city on the horizon; in the foreground on the desk, small and slightly out of focus, the chibi figure stands on its glowing cyan tile beside the open laptop. Cyan floor strips, reflective floor, calm and heroic. Photoreal game-trailer cinematic, crisp detail, generous empty space in the upper third, no text.
```
| Setting | Value |
|---|---|
| Model | your image AI |
| Type | image |
| Aspect | 16:9 |
| References | 1 Operator, 2 K13 |

## 5. Next

1. The user generates K03 as the test, then the rest, and saves them to `assets/generated/batch-02/`.
2. Claude inspects them (identity, logo, city continuity, time of day) and asks for re-rolls where needed.
3. Claude writes the 17 timed segment prompts (style lock, opening frame, motion, continuity, closing lock) and renders them locally, about 6 min each.
4. Sound: the page is silent by default. A music or SFX version is optional, cued later from the actual rendered event times.
