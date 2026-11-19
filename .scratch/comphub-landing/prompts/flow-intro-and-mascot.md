# Google Flow: intro film + mascot scroll film

Everything here is done by you in Google Flow. Copy each prompt as is.

## How it works (read once)

- **Two films.**
  - **Intro** plays by itself when the page opens: Hajin-style aerial → balcony → he turns and walks in → sits at the desk → push into the monitor.
  - **Mascot** is scrubbed by scrolling: the chibi appears beside the monitor, then does eye expressions.
- **Make the still frames first, then the videos.** Each video clip uses *Frames to Video* with a **start frame and an end frame**. The end frame of one clip is the start frame of the next, so the clips join with no jump.
- **Mascot clips start and end on the same frame** (the "home pose"). That way the clips can go in any order, and scrolling back and forth always lines up.
- **Camera is locked in all mascot clips.** The page puts its own content on the monitor screen, so the screen must stay in exactly the same spot.
- **30 fps:** Flow always exports 24 fps and you can't change it. That's fine: the final step converts to 30 fps and makes it scrub smoothly (see the end).
- **Never upload the official Hajin screenshot** (or any Call of Duty image). The aerial is made from a text description only.
- **Credits:** the free Flow tier gives about 2 video clips a day. This plan has 7 clips, so either spread it over several days or use a paid plan. Images are cheap.

## Reference images to have ready

Upload these into Flow as images (ingredients) once, and reuse them.

| Name in this guide | Which image |
|---|---|
| **REF-ROOM** | The Operator standing in the dark room: couch left, desk right, big three-pane window on the city at sunset |
| **REF-BALCONY** | The Operator from behind on the balcony looking at the city and harbour cranes (use the biggest version you have) |
| **REF-CHIBI** | The chibi CompHub sheet (thumbs-up chibi plus turnaround and emote rows) |
| **REF-EYES** | The strip of 4 chibi heads with glowing cyan eye shapes |

Settings for everything: **16:9 landscape**, highest quality available.

---

# Part 1: still frames (Flow image generation)

Generate each, pick the best of the 4 results, and **download it**. Name it as shown (F1, F2…). If a result is close but has one problem, use Flow's edit on that image rather than starting over.

### F1: aerial over the city (original, Hajin-like)

Upload: **REF-BALCONY** (for the city's look only)

```
Original cinematic aerial establishing shot high above a fictional modern East Asian city at dusk, camera looking down at a steep angle. A wide river curves through the left side under a big multi-lane elevated highway with a sweeping curved flyover ramp. Dense mid-rise apartment and office blocks with green-tiled rooftops, a few taller glass towers in the centre, one tall dark concrete high-rise on the right, snow-capped mountains and haze in the far distance. In the centre of the frame a tall dark glass skyscraper with a lit penthouse balcony on its top floor. Colours match the reference image: deep blue clouds, orange sunset on the horizon, warm window lights, cyan neon accents. Photoreal game-trailer look, sharp detail, no text, no logos, no people visible.
```

### F2: balcony, back view

Upload: **REF-BALCONY**, **REF-ROOM** (for the outfit)

```
Recreate the reference balcony shot as a clean 16:9 frame. The Operator stands on a penthouse balcony with his back to the camera, centred, looking out over the coastal city at sunset with harbour cranes and mountains. Camera close behind him at shoulder height, he fills about half the frame height. Outfit exactly as the reference: black tactical helmet, black hoodie jacket with white sleeve panels, cyan-trimmed harness, the white-and-cyan CH hexagon logo on the back, black cargo pants with white side stripe, black boots with cyan soles. Glass balustrade with a thin cyan light strip. Dusk light, cinematic, photoreal, no text.
```

### F3: seated at the desk, facing the city

Upload: **REF-ROOM**, **F2**

```
Inside the same dark penthouse room as the reference: black leather couch on the left, polished dark reflective floor, big three-pane floor-to-ceiling window with cyan light strips, the coastal city at sunset outside. A modern desk now stands in front of the middle window facing the city, with a large curved gaming monitor that is switched off (pure black screen), a keyboard and headphones. The Operator, same outfit as the reference, sits in a black gaming chair at the desk with his back to the camera, facing the monitor and the city. Camera behind and slightly to the right, mid-wide shot. Moody, dark interior with cyan neon accents, cinematic, photoreal, no text.
```

### F4: monitor close-up (empty screen)

Upload: **F3**

```
Same room and desk as the reference, camera pushed in close behind the Operator's right shoulder: the curved gaming monitor fills about 70% of the frame, centred, perfectly front-on and level. The screen is dark black with only a very faint cyan glow at the edges, nothing displayed. The edge of his helmet and shoulder are soft in the lower left foreground, the city lights blur through the window around the monitor. Cinematic, photoreal, no text.
```

### M0: mascot home pose (the frame every mascot clip starts and ends on)

Upload: **F4**, **REF-CHIBI**, **REF-EYES**

```
Same shot as the first reference, same monitor in exactly the same position and size, screen still dark and empty. Standing on the desk to the right of the monitor is the chibi CompHub mascot from the second reference: big black helmet with headset, large cyan visor, black hoodie with the white CH logo, black and white outfit, cyan-soled boots, standing on a small glowing cyan disc. Front view, relaxed pose, arms by his sides. The face is a black mask with NO mouth: the only expression is two glowing cyan eye shapes on the visor, here two calm soft ovals, as in the third reference. 3D stylised collectible-figure look, lit to match the room. No text.
```

> Check M0 carefully before going on: monitor same place as F4, no mouth, logo clean. Every mascot clip depends on it.

---

# Part 2: video clips (Flow → Frames to Video)

For each clip: choose **Frames to Video**, set the **first frame** and **last frame** as listed, paste the prompt, generate, and download the best take. 8 seconds each. Ignore Flow's audio; the page doesn't use it.

## Intro (plays by itself)

### Clip A: aerial dive to the balcony

First frame: **F1** · Last frame: **F2**

```
Fast, smooth cinematic drone dive: the camera rushes down from high above the city straight towards the penthouse balcony at the centre, the buildings rising past the edges of the frame, then slows and settles close behind the Operator standing on the balcony looking at the sunset. One continuous move, no cuts. Dusk light, photoreal game trailer. No text.
```

### Clip B: turns around, walks in, sits

First frame: **F2** · Last frame: **F3**

```
The Operator stands still for a beat looking at the city, then turns around and walks calmly inside through the open glass door, past the black leather couch, to the desk facing the window, and sits down in the gaming chair facing the switched-off monitor and the city. The camera starts close behind him and pulls slowly backwards into the room as he walks, ending on a steady mid-wide shot from behind the chair. Natural, confident walk, one continuous shot, no cuts. Same outfit throughout, dark room with cyan neon accents. No text.
```

### Clip C: push into the monitor

First frame: **F3** · Last frame: **F4**

```
Slow, smooth camera push-in over the Operator's right shoulder towards the curved gaming monitor until it fills most of the frame. He stays still, hands resting near the keyboard. The screen stays dark the whole time. Steady, cinematic, one continuous move, no cuts. No text.
```

## Mascot (scrubbed by scroll)

**Every mascot prompt includes the lock line.** Don't remove it.

### Clip D: the mascot appears

First frame: **F4** · Last frame: **M0**

```
Locked-off camera, no camera movement at all, the monitor stays exactly in place and its screen stays dark. On the desk to the right of the monitor, small cyan light particles swirl together and the chibi CompHub mascot pops into existence with a cute little bounce, landing on a glowing cyan disc. His eyes start as two closed lines, then blink open into two calm cyan ovals. He has no mouth and never speaks: all expression is in the glowing eyes. Cute, playful, smooth 3D animation. No text.
```

### Clip E1: happy

First frame: **M0** · Last frame: **M0**

```
Locked-off camera, no camera movement, monitor stays exactly in place with a dark screen. The chibi mascot on the desk does a happy little moment: his glowing cyan eyes turn into two upward arcs (^ ^), he bounces on his toes twice and gives a thumbs-up, then settles back into the exact starting pose with calm oval eyes. No mouth, never speaks, all expression is in the eyes. Cute, smooth 3D animation. No text.
```

### Clip E2: curious, then idea

First frame: **M0** · Last frame: **M0**

```
Locked-off camera, no camera movement, monitor stays exactly in place with a dark screen. The chibi mascot tilts his head and looks towards the monitor, his glowing cyan eyes shift sideways and one squints in curiosity, he taps his helmet as if thinking, then his eyes go wide and bright with an idea and he points at the monitor screen. He then returns to the exact starting pose with calm oval eyes. No mouth, never speaks, all expression is in the eyes. Cute, smooth 3D animation. No text.
```

### Clip E3: wave and love

First frame: **M0** · Last frame: **M0**

```
Locked-off camera, no camera movement, monitor stays exactly in place with a dark screen. The chibi mascot waves at the viewer with one hand, winks with one glowing cyan eye, then his eyes turn into two small glowing hearts and he makes a heart shape with his hands. He then returns to the exact starting pose with calm oval eyes. No mouth, never speaks, all expression is in the eyes. Cute, smooth 3D animation. No text.
```

Want more expressions later (determined, sleepy, surprised)? Copy any E prompt, keep the first and last lines, and change only the middle.

---

## If a clip goes wrong

| Problem | Fix |
|---|---|
| Camera moves in a mascot clip | Regenerate; put "static tripod shot" at the very start of the prompt too |
| The mascot grows a mouth | Regenerate; add "the lower face is a smooth black mask" |
| Outfit or logo changes mid-clip | Regenerate; if it keeps happening, remake the still frame so the logo is bigger and clearer |
| Clip B is too much for 8 s | Make an extra still **F2b** (him half-way into the room, by the couch) and split B into two clips: F2 → F2b, F2b → F3 |
| Monitor shows images or a website | Regenerate with "the screen stays completely black" |

## Last step: 30 fps and smooth scrolling

You'll have 7 files: A, B, C (intro) and D, E1, E2, E3 (mascot). Flow gives them at 24 fps.

For scrolling, the important part is that **every frame is a keyframe**; that's what makes scrubbing smooth, more than 30 vs 24 fps. This is one free `ffmpeg` command per film. When the clips are done, hand me the folder and I'll run it in a minute, or ask me for the command and run it yourself.
