#!/bin/bash
# Round-2 stage 2, part 1: door clip v3, rooftop bridge, frame-audit re-renders. New output dirs only.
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
seg S01-doors-v3 $B/door-start-04-1280.png $B/door-end-B2-chmark-1280.png 42 "The thin cyan seam between the two heavy dark blast doors widens as the doors slowly slide apart to the left and right, fog rolls out over the wet floor, and through the widening gap the blue-hour rooftop is revealed with the operator already standing there, solid and fully opaque, his back to the camera, looking over the harbour city at sunset; the camera glides forward through the opening onto the wet rooftop. A small chibi figure sits on the parapet block on the left."
seg S02-rooftop-v2 $B/door-end-B2-chmark-1280.png $K/K03.png 42 "The small chibi figure sitting on the left parapet hops down and scampers out of frame to the left. The operator slowly turns around on the rooftop to face the camera, his goggles glowing cyan, the camera holds steady and moves slightly closer, clouds drift and the city lights twinkle behind him."
seg S06-v2 $K/K05.png $K/K06.png 7 "The camera flies forward through the window glass and out over the empty city, descending toward a beachfront district with a traditional pavilion, an elevated rail line and lit shops at blue hour. No people anywhere."
seg S09-v2 $K/K08.png $K/K09.png 7 "The camera rises over the prison walls and descends into the empty yard, searchlight sweeping across wet ground, fog drifting over the fences. Nothing moves except the light and fog."
seg S10-v2 $K/K09.png $K/K10.png 7 "The camera lifts out of the empty yard and flies smoothly across the island to the chemical plant by the harbour, steam venting from the chimneys, red warning lights blinking. Empty sky, nothing flying."
seg S11-v2 $K/K10.png $K/K11.png 7 "The camera flies out over the empty night sea toward dark mountains and descends into a valley with an industrial complex, wind turbines turning slowly on the ridges. No people, no aircraft."
echo PART1 DONE
