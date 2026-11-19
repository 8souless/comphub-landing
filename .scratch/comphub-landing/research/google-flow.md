# Google Flow: images, video, plans, terms (for keyframe split vs FLUX.2 Klein 4B)

Researched: 2026-11-19. Public Google pages only (Flow Help Centre, blog.google, Google DeepMind, Google AI Studio docs, Google One, policies.google.com). No login, no forms. Some pages were served in their UK version to the fetcher (noted where it matters). Anything not found on a Google page is marked **unconfirmed**.

## Summary (short)

- **Images in Flow are free of credits, with daily caps.** No-plan accounts get **20 Nano Banana Pro images/day** and **400/day** from the shared Nano Banana 2.1 + 2 Lite pool; 2K upscale 200/day; 4K upscale is Ultra only (https://support.google.com/flow/answer/16729550). Flow's in-app image limits (base resolution, aspect-ratio list, max references, download format) are **not stated** on Flow's own pages; model-level specs come from the API docs.
- **Nano Banana Pro is the model to use for hard keyframes:** multiple references (API: up to 6 objects + 5 characters + 3 style images, 14 total), 1K/2K/4K output, legible text (https://aistudio.google.com/docs/image-generation, https://deepmind.google/models/gemini-image/pro/).
- **Video:** the main model is now **Gemini Omni Flash 1.2** (3–10 s free, up to 15 s on paid plans, 360p/720p, upscale to 1080p on paid plans and 4K on Ultra, 16:9 or 9:16, native audio). Veo 3.1 Lite remains (720p, 4/6/8 s). **Veo 3.1 Fast, Veo 3.1 Quality and Omni Flash 1.1 retire on 5 December 2026** (https://support.google.com/flow/answer/16352836).
- **Free account:** 50 credits/day; one 8 s Veo 3.1 Lite clip costs 10 credits, an Omni 1.2 720p clip costs 3 credits/second, so about 16 s of 720p Omni per day. No 1080p upscale and no Extend without a plan (https://support.google.com/flow/answer/16526234).
- **Italy is supported** (18+). Avatars and editing uploaded videos are unavailable in the EEA/CH/UK. Google "won't claim ownership" of outputs. No Flow-specific ban on commercial use was found, but there is no explicit commercial licence either. Every output carries an invisible SynthID watermark; the visible watermark is optional outside India, South Korea and Vietnam (https://support.google.com/flow/answer/16353333).

## 1. Image generation in Flow

**Models** (https://support.google.com/flow/answer/16352836; https://support.google.com/flow/answer/16729550):
- **Nano Banana Pro**: "complex designs and detailed control". Default for Ultra. The images page says Flow defaults to Nano Banana Pro for everyone, while the models page says Nano Banana 2 Lite is "the default model available at no charge". The two pages disagree; check in the app.
- **Nano Banana 2.1**: fast, high-quality generation and editing.
- **Nano Banana 2 Lite**: fastest and cheapest.
- Image generation became fully part of Flow on 25 Feb 2026 ("you can generate images for free in Flow"), with a lasso tool, drawing on images to mark edits, and `@` references to library assets (https://blog.google/innovation-and-ai/models-and-research/google-labs/flow-updates-february-2026/).

**Resolution.** Flow's pages give only upscales: **2K (200/day, all plans)** and **4K (200/day, Ultra only)** (https://support.google.com/flow/answer/16729550). The base output resolution in Flow is **unconfirmed**; since 2K is an upscale, it is probably about 1K. At model level (API): Nano Banana Pro outputs "1K images by default but can also output 2K, 4K"; Nano Banana 2.1 supports 1K/2K/4K; Nano Banana 2 Lite is **1K only** (https://aistudio.google.com/docs/image-generation, https://aistudio.google.com/docs/models/gemini-3.1-flash-lite-image).

**Aspect ratios.** Flow lets you set an aspect ratio but doesn't list the values (https://support.google.com/flow/answer/16729550). At model level, 2 Lite supports "a discrete set of 14 aspect ratios" including 1:1, 3:2, 2:3, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9 (https://aistudio.google.com/docs/models/gemini-3.1-flash-lite-image); Nano Banana 2 adds 1:4, 4:1, 1:8, 8:1 (https://blog.google/innovation-and-ai/technology/developers-tools/build-with-nano-banana-2/). **16:9 is available; whether Flow's picker shows all of these is unconfirmed.**

**References ("ingredients").** In Flow you drag images into the prompt, `@`-mention assets or characters, or use `@me` for your avatar. **No maximum is stated** (https://support.google.com/flow/answer/16729550). Model-level limits from the Gemini API docs (https://aistudio.google.com/docs/image-generation):
- Nano Banana Pro: up to 6 object images, up to 5 character images, up to 3 style images (14 total across models).
- Nano Banana 2 / 2.1: up to 10 object images, up to 4 character images, no style references.
- Nano Banana 2 Lite: "Not optimized for multiple reference inputs or multi-turn sequential editing."
- DeepMind says Pro keeps "up to five characters and the fidelity of up to fourteen objects in a single workflow", but "can still struggle with small faces, accurate spelling, and fine details" (https://deepmind.google/models/gemini-image/pro/).
- Whether Flow exposes the same caps is **unconfirmed**.

**Single images vs grids.** You choose the "number of outputs"; the Agent can produce many variations ("Give me 20 variations…") (https://support.google.com/flow/answer/16729550). The pages describe each output as a separate asset with its own edit history, not a grid. One image per output appears to be the behaviour, but nothing states this word for word: **unconfirmed in wording**.

**Editing.** Agent edits from one or more images are saved to the asset's stack, the original is kept, and the History panel lists versions; there is also a Crop tool (https://support.google.com/flow/answer/16729550).

**Download format and resolution: unconfirmed.** Flow's asset page names only GIF (270p) for video and gives no image format (https://support.google.com/flow/answer/16935308). The API returns `image/png` or `image/jpeg` (https://aistudio.google.com/docs/image-generation), but that is not Flow's download.

## 2. Video in Flow

Source for the table: https://support.google.com/flow/answer/16352836 (models) and https://support.google.com/flow/answer/16526234 (credits).

| Model | Text→video | Frames (first / first+last) | Ingredients/References | Length | Notes |
|---|---|---|---|---|---|
| **Omni Flash 1.2** (main) | yes | yes (web only) | yes | 3–10 s free; 3–15 s on Plus/Pro/Ultra | 360p (1/3 the cost) or 720p; upscale to 1080p (paid), 4K (Ultra); video-to-video edit; Extend (paid only) |
| **Veo 3.1 Lite** | yes | yes | 8 s only | 4/6/8 s | "standard 720p"; no video-to-video, no Extend |
| Veo 3.1 Fast | yes | yes | 8 s only | 4/6/8 s | **retires 5 Dec 2026** |
| Veo 3.1 Quality | yes | yes | no | 4/6/8 s | **retires 5 Dec 2026** |
| Omni Flash 1.1 | yes | yes | yes | 4–10 s | **retires 5 Dec 2026** |

- **Omni Flash 1.2** launched 5 Nov 2026: clips up to 15 s, "holds reference character, product, or style details", better dialogue and lip-sync; drafts at 360p/720p, upscale to 1080p or 4K (https://blog.google/innovation-and-ai/technology/developers-tools/introducing-gemini-omni-1-2-flash/).
- **Omni API limits** (may differ from Flow): aspect ratio "9:16" or "16:9" only; up to **6 reference images, "up to 3 images per character for up to 2 characters"**; first/last frame and each extension 3–10 s; extended videos up to 30 s in total; output `video/mp4` with native audio (https://aistudio.google.com/docs/omni).
- **Frames to Video:** in Flow, pick Video → Frames, then "+ Add start frame" and/or "+ Add end frame"; "Certain image types may not be supported" (https://support.google.com/flow/answer/16353334). Any paused frame can be saved with **Save frame** and reused as an ingredient or start/end frame (https://support.google.com/flow/answer/16935718).
- **Ingredients to Video:** drag files in, `@`-mention assets, or upload; no max given in Flow (example uses 3) (https://support.google.com/flow/answer/16353334).
- **Extend:** Plus/Pro/Ultra only and Omni Flash 1.2 only, adds 3–10 s, up to 3 image references; Veo Extend retired **5 Nov 2026** (https://support.google.com/flow/answer/16935718, https://support.google.com/flow/answer/16352836).
- **Edit uploaded video:** .mov/.mp4/.avi/.wmv, up to 60 s and 1 GB, trimmed to a 10 s window (15 s on paid plans), up to 3 conversational refinement turns; restricted to certain countries (https://support.google.com/flow/answer/16935718). **Not available in the EEA, Switzerland or UK** (https://support.google.com/flow/answer/16353544).
- **Scenebuilder:** arrange, reorder, trim and preview clips, then download the scene (https://support.google.com/flow/answer/16935718). Scene export format and resolution: **unconfirmed**.
- **Audio:** Veo generates audio natively (SFX, ambience, dialogue) (https://deepmind.google/models/veo/). Omni 1.2 has native audio and voice references; voice references only work with ingredient generations (https://support.google.com/flow/answer/16353334, https://aistudio.google.com/docs/omni).
- **Frame rate: unconfirmed.** Not stated on any Google page read for Veo 3.1 or Omni.
- **Export:** video download offers a file-type choice and a 270p GIF; YouTube upload uses "the highest generated resolution available for your selected model" (https://support.google.com/flow/answer/16935308). Exact MP4 resolutions per plan: **unconfirmed** beyond the upscale rules above.

## 3. Plans, credits, limits, watermarks, countries

**Credits** (https://support.google.com/flow/answer/16526234):
- Everyone: **50 credits/day**. They refresh 24 h after the first generation and don't roll over. Non-subscribers may be blocked from video "during peak hours, roughly 2 PM to 5 PM UTC"; images and the Agent stay available.
- Monthly extras: **Plus 200, Pro 1,000, Ultra ($100) 10,000, Ultra ($200) 25,000**. They don't roll over. Top-up AI credits can be bought on paid plans (not in Japan).
- Qualifying Workspace plans: access at no extra charge with 50 daily credits (https://support.google.com/flow/answer/16353333).
- The Google One plans page lists the same Flow credits and "Omni Flash" for all tiers; plan prices weren't in the page text (UK version) (https://one.google.com/about/google-ai-plans/). **EUR prices: unconfirmed.**

**Video credit costs** (same page):
- Omni Flash 1.2: **1 credit/s at 360p, 3 credits/s at 720p** (up to 10 s, all users). Seconds 11–15 cost 2 or 6 credits/s (paid plans only). Extend: 1 or 3 credits per added second. Upscale to 720p/1080p is free up to 10 s on paid plans. 4K costs 50 credits (Ultra).
- Veo 3.1 Lite: **10 credits per clip** (5 on Ultra).
- Retiring: Veo 3.1 Fast 20 credits (10 on Ultra), Veo 3.1 Quality 100 credits.
- Free day examples: 50 credits ≈ 5 Veo Lite clips of 8 s, ≈ 16 s of Omni at 720p, or ≈ 50 s at 360p. No 1080p (free accounts can't upscale).

**Image limits:** images don't use credits. Daily caps by plan (https://support.google.com/flow/answer/16729550):

| | No plan | Plus/Pro | Ultra |
|---|---|---|---|
| Nano Banana Pro | 20 | 100 | 500 |
| Nano Banana 2.1 + 2 Lite (shared) | 400 | 1,000 | 1,000 |
| 2K upscale | 200 | 200 | 200 |
| 4K upscale | — | — | 200 |

Failed or safety-blocked generations don't count toward the caps.

**Watermarks:**
- "All outputs generated in Google Flow using Veo, Omni, or Nano Banana include invisible SynthID watermarks". Visible watermarks can be toggled in the profile menu, and are forced on for users in India, South Korea and Vietnam who aren't on Ultra 20x (https://support.google.com/flow/answer/16353333).
- The SynthID watermark "should not be tampered with or removed" (https://support.google.com/flow/answer/16935308).

**Countries:** the supported list **includes Italy and every EU state** (plus IS, LI, NO). Age 18+. **Editing uploaded videos and Avatars are unavailable in the EEA, Switzerland and UK** (https://support.google.com/flow/answer/16353544). Omni API: images with "certain recognizable people" can't be uploaded or edited, and images of minors can't be uploaded in the EEA/CH/UK (https://aistudio.google.com/docs/omni).

## 4. Terms for a commercial landing page

- **Ownership:** "Google won't claim ownership over that content" (https://support.google.com/flow/answer/16353333; Google ToS, "Your content": https://policies.google.com/terms, served as the UK version, effective 30 July 2026).
- **Commercial use:** Flow points to the ToS ("must be consulted and followed in their entirety") and gives **no explicit commercial grant or ban** (https://support.google.com/flow/answer/16353333). The ToS defines "consumer" as personal, non-commercial use and says a business using the services needs an authorised representative to accept the terms (https://policies.google.com/terms). **Using Flow for a commercial page is not prohibited by any text found, but it is not expressly licensed either: unconfirmed.** The old Generative AI Additional Terms stopped applying on 22 May 2024 (https://policies.google.com/terms/generative-ai).
- **Restrictions that apply:**
  - Prohibited Use Policy (last modified 17 Dec 2024): no content that "Violates the rights of others, including privacy and intellectual property rights"; no impersonation; no passing AI content off as human-made "in order to deceive" (https://policies.google.com/terms/generative-ai/use-policy).
  - The ToS also bars using Google AI outputs to train ML models (https://policies.google.com/terms).
  - **No rule specific to video games or trademarks was found.** Recreating a game's logos, HUD, operators or key art (for example Call of Duty / Warzone) falls under the general IP clause. Keep game-brand marks out of generated frames and add real logos in compositing only where the user has rights.
- Don't remove SynthID. Disclosing AI imagery is the safer choice given the "claiming it was created solely by a human" clause.

## 5. Recommendation: Flow vs FLUX.2 Klein 4B (1280×720, reference editing)

**Make in Flow (Nano Banana Pro, 20/day free):**
- Photoreal **recurring characters from several references** (Pro: up to 5 character images + style images), where the same face and kit must hold across keyframes.
- **Complex, many-object scenes** (crowded LAN/arena, desks with monitors, several people) and anything that needs **legible text in the image**: screen UI, banners, jerseys with your own wordmark. Still check spelling, since Google notes it "can still struggle with … accurate spelling".
- **First/last-frame pairs meant for Flow video**, so the frames come from the same model family and can be reused via `@` with no re-upload. Clips: Omni 1.2 (16:9, 720p free) or Veo 3.1 Lite (8 s, 10 credits). Avoid Veo Fast/Quality, which retire 5 Dec.
- Use 2K upscale (free, 200/day) for hero stills above 1280×720.

**Make locally with FLUX.2 Klein 4B:**
- Backgrounds, textures, abstract or atmospheric plates, single-subject shots, lighting and colour variants, and small reference edits of a frame that's already right (recolour, crop, outfit tweak).
- Frames that must be exactly 1280×720, many-iteration exploration (no daily cap), and anything you'd rather not upload (Flow sends data to Google and may use it for human review; see https://labs.google/fx/faq).
- Final brand logos: composite real vector logos in post. Don't ask either model to draw them.

**Practical split:** Flow for the 3–6 "anchor" keyframes with recurring people and readable text; FLUX for everything around them. If Flow output is about 1K, the 16:9 base size is unconfirmed; check whether it is already 1280×720 or larger, otherwise upscale to 2K in Flow first.

## Open questions / unconfirmed

- Flow's base image resolution, list of aspect ratios, max ingredients per prompt, and image download format (help pages are silent).
- Which image model is the default for free users (the Flow help pages conflict).
- Video frame rate; exact MP4 export resolutions; Scenebuilder export format.
- EUR prices of Plus/Pro/Ultra in Italy.
- Whether ownership plus the ToS amounts to permission for commercial marketing use. Read the full ToS or ask Google if it matters legally.
