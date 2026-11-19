Type: task
Status: open
Blocked by: 01, 03, 06, 08, 10

# Write the Higgsfield/Kling prompt list for every cinematic asset

## Question

Produce the full shot list and prompts the user will generate: hero stills (aerial Hajin plate, rooftop, Operator back-to-camera cutout, door panels carrying the split CH mark), Kling clips whose first and last frames match the layers exactly, the room plate (dark room, three-pane window in flat chroma colour, lit steps), the Operator facing camera on the steps, the laptop if it isn't CSS, and the per-map plates for Hajin, Rebirth Island and Zodiac that fill the window. The constraints come from round 2 of the [scroll prototype](03-scroll-model-prototype.md); the visor dive was replaced by the window pull-back. Each entry states resolution, duration and frame-matching requirements. Map prompts must make each map recognisable through detailed description (see [06](06-map-art-source.md)). Allowed AI references: the Operator, the logos and earlier generated frames, never official map imagery.

Round-2 update (2026-11-19): the deliverable is now the **production pack for one chained 30 fps scroll film**, in the **game-trailer cinematic** look:
- a style key
- character sheets for the realistic Operator and a new **chibi Operator**
- an environment plate per POI on the [route](08-scroll-film-route.md)
- one timed image-to-video prompt per segment, whose first frame is the previous segment's last frame

Build it with the downloaded `3d-animation` and `animated-short-film` skills' prompt craft. The real logo is [assets/brand/comphub-logo.png](../../../assets/brand/comphub-logo.png). If the [local generator](10-free-local-generator.md) is up, Claude runs the generations itself.

Blocked by the rights research, the map-art decision, the scroll prototype (the technique and constraints per segment), the film route and the generator setup. HITL: the user generates the assets and reports back where they are saved.

## Progress

**Still-image generator ready (2026-11-19).**

- **Model:** FLUX.2 Klein 4B (Apache-2.0), from `Comfy-Org/Flux-2-Klein-4B`. The files sit in the ComfyUI models folders:

  | Folder | File | Size |
  |---|---|---|
  | `diffusion_models` | `flux-2-klein-4b.safetensors` | 7.75 GB |
  | `text_encoders` | `qwen_3_4b.safetensors` | 8.04 GB |
  | `vae` | `flux2-vae.safetensors` | 0.34 GB |

- **Driver:** [`tools/comfy/klein_image.py`](../../../tools/comfy/klein_image.py) (`--prompt`, `--ref` repeatable, `--width`, `--height`, `--seed`, `--out`). With no `--ref` it does text-to-image. With one or more `--ref` images it does reference editing.
- **Test:** the user's [Operator sheet](../../../assets/operator/operator.png) as the reference, with the prompt "same operator on a dusk rooftop over a harbour city, back three-quarter".
  - Size: 1280×720, 4 steps.
  - Time: **10 s including the model load**.
  - Output: `C:\Users\chahb\AI\comphub-test\still01.png`
- **What held:** the helmet with its NVG mount, the cyan goggles, the black and white jacket with cyan piping, the shoulder CH patch, the CH mark on the back, the belt pouches and the gloves. The image reads as a game-trailer still, with photoreal, volumetric dusk lighting.
- **What drifted:**
  - The back CH mark is slightly re-drawn.
  - The face mask under the goggles was lost.
  - The trousers lost their cargo pockets.

  The fix is prompt detail (name the mask and the trousers) plus a second reference: a crop of the back view from the sheet, or [the real logo](../../../assets/brand/comphub-logo.png). Any frame where the logo is close to the camera gets the logo composited on in post, not generated.
- **Split decided (user, 2026-11-19):** the user writes "For images only, not the video, you can give it to me and I can generate it into a different AI." So **Claude writes the image prompts, and the user generates the stills** in an AI of their choice and saves them to `assets/generated/batch-NN/`. **Claude renders every video locally** (Wan 2.2) from those stills. Klein stays as Claude's fallback for quick fixes and in-between frames.
- **Batch 1** (style key, realistic turnaround, chibi sheet, doors closed and open, dark room): [prompts/batch-01-stills.md](../prompts/batch-01-stills.md). The map plates and the laptop wait for the route ([08](08-scroll-film-route.md)).
- **Batch 1 received (2026-11-19).** Saved in `assets/generated/batch-01/`: two style keys (1672×941) and two contact sheets (A and B, all six prompts each).
  - **Picks:**

    | Asset | Pick | Why |
    |---|---|---|
    | Style key | **B** | The pagoda hill and harbour read Korean, which fits Hajin; the face mask is present; the back logo is clean |
    | All five sheet images | **Sheet B** | Its chibi shows six distinct poses; its turnaround has a true side view; its door seam is symmetrical; its room has a matching city |

    Style key A (autumn trees) is kept as an alternate grade.
  - **Still needed:** the full-size original files of sheet B's six images. Each panel in the contact sheet is only about 836×313, too small to animate.
  - **Continuity fix:** the city behind the open doors and outside the room window should be the *same* city as style key B. If the originals don't match, regenerate those two with style key B attached.
- **Batch 1, round 2 (2026-11-19).** Five more style keys (C–G) and two more sheets (C, D) are saved in `assets/generated/batch-01/`. The user's AI still exports 1672×941 contact sheets.
  - **Picks updated:**

    | Asset | Pick | Why |
    |---|---|---|
    | Master style key | **F** | Pagoda hill, highway bridge, container port, clean back logo |
    | Alternate style key | B | |
    | Turnaround and chibi | Sheet B | |
    | Closed doors, open doors, room | **Sheet D** | Its city, smoke columns and sunset are the same in every panel, and close to style key F |
    | Sheet C | Rejected | Its chibi has a visible smiling mouth instead of the balaclava |
  - **No full-size originals needed after all:** Claude rebuilds a contact-sheet panel locally. The cropped panel goes in as the Klein reference, with a "recreate as a full 16:9 frame" prompt. This takes 8–12 s and gives a sharp 1280×720 frame. Done for `04-doors-closed.png` and `06-room.png`.
  - **Known flaw:** the room frame's chest text renders as garbled "CompHub". Like every logo, it gets replaced in post with [the real logo](../../../assets/brand/comphub-logo.png).
- **Batch 2: Claude makes the keyframes (2026-11-19).** The user's instruction: "make sure that you create everything yourself … If not needed, then just create them yourself."
  - **Made locally with Klein:** 14 keyframes for the [film plan](../prompts/film-plan.md), K00, K01, K03–K14, in `assets/generated/batch-02/`. They take 4–10 s each.
  - **Method:**

    | Keyframe type | How it's made |
    |---|---|
    | Environments | Text prompts only |
    | Character shots | Two references: a crop of the matching view from the user's Operator sheet (`start_front.png` / `end_back.png`), plus style key F for the city |

  - **Re-rolls and changes:**
    - K01's first roll came out in daylight; it was re-rolled at dusk (`K01-day.png` is kept).
    - K03's first roll kept the back view; it was re-rolled with the front crop (`K03-back.png` is kept).
    - K14 drops the chibi; the chibi enters at K15.
  - **The only Google Flow job:** the chibi Operator, 4 single images ([prompts/flow-chibi.md](../prompts/flow-chibi.md)). It's a new stylised character that has to stay identical across K15–K17, which suits Flow's multi-reference Nano Banana Pro better than the local 4B model ([research](../research/google-flow.md)).
  - **Batch 1's user prompts are superseded** except as references.
- **Consequence:** stills are cheap (about 10 s each), so every segment's first and last frame can be iterated freely. Video segments (about 6 min each) are the real budget.
