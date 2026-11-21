#!/bin/bash
# Round-2 stage 2, part 3: retakes (door ghost, audit clips via fog transitions). New output dirs only.
cd "/c/Users/chahb/Documents/comp landing"
PY=C:/Users/chahb/AI/ComfyUI_windows_portable/python_embeded/python.exe
K=assets/generated/batch-02
B=assets/generated/batch-03
OUT=assets/film/segments
LOCK="Photoreal modern high-tech game-trailer cinematic, smooth steady camera, consistent lighting, crisp detail, the operator keeps the exact same outfit, helmet and glowing cyan goggles throughout."
NEG="blurry, low detail, smeared, warped body, extra limbs, melting, flicker, text, watermark, logo change, static frame, cartoon, oversaturated, jpeg artifacts, extra people, unmasked face, human face, person, crowd, pilot, vehicle, crane truck, drone, flying creature, bird, ghost, translucent body, glowing body, hologram, double exposure, fade in"
seg () { # name start end seed prompt
  [ -f "$OUT/$1/clip.mp4" ] && { echo "skip $1"; return; }
  PYTHONIOENCODING=utf-8 $PY -I tools/comfy/wan_flf.py --start "$2" --end "$3" --seed $4 --prompt "$5 $LOCK" --negative "$NEG" --out "$OUT/$1" || echo "FAILED $1"
}
DOOR="The two heavy dark blast doors unlock, the cyan seam light between them switches off and goes dark, then the doors slide apart to the left and right in one smooth motion, fog rolling out over the wet floor; the opening reveals the blue-hour rooftop where the operator already stands, solid, opaque and unlit, his back to the camera, looking over the harbour city at sunset, a small chibi figure sitting on the parapet block on the left; the camera glides forward through the opening onto the rooftop."
seg S01-doors-v4 $B/door-start-04-1280.png $B/door-end-B2-chmark-1280.png 7 "$DOOR"
seg S01-doors-v5 $B/door-start-04-1280.png $B/door-end-B2-chmark-1280.png 123 "$DOOR"
seg S06-v3 $K/K05.png $K/K06.png 99 "The camera moves straight forward into the window glass, the glass mists over with soft white haze filling the whole frame, then the haze thins as the camera descends out of low cloud over an empty beachfront district with a traditional pavilion, an elevated rail line and lit shops at blue hour."
seg S09-v3 $K/K08.png $K/K09.png 99 "The camera rises into thick white sea fog that fills the whole frame, then sinks out of the fog into the empty prison yard, a searchlight sweeping across the wet ground and fences. The scene is completely empty, only fog and light move."
seg S10-v3 $K/K09.png $K/K10.png 99 "The camera tilts up from the empty yard into the low grey night clouds, the clouds fill the whole frame, then it descends out of the clouds toward the chemical plant on the harbour platform, steam venting from the chimneys, red warning lights blinking. The sky is empty."
seg S11-v3 $K/K10.png $K/K11.png 99 "The camera rises steadily into dark storm clouds that fill the whole frame, a soft red glow inside them, then descends out of the clouds over a night valley with an industrial complex and wind turbines turning slowly on the ridges. Aerial landscape only, no cockpit, nobody in frame."
echo PART3 DONE
