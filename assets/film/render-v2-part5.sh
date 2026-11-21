#!/bin/bash
# Round-2 stage 2, part 2: night desk block (curved monitor + gaming PC + chibi, no laptop). Keyframes K13-K17 from batch-04.
cd "/c/Users/chahb/Documents/comp landing"
PY=C:/Users/chahb/AI/ComfyUI_windows_portable/python_embeded/python.exe
K=assets/generated/batch-02
N=assets/generated/batch-04
OUT=assets/film/segments
LOCK="Photoreal modern high-tech game-trailer cinematic, smooth steady camera, consistent lighting, crisp detail, the operator and the chibi figure keep the exact same outfit, helmet and glowing cyan goggles throughout."
NEG="blurry, low detail, smeared, warped body, extra limbs, melting, flicker, text, watermark, logo change, static frame, cartoon, oversaturated, jpeg artifacts, extra people, unmasked face, human face, laptop, glowing cube, glowing block, floating object, second chibi, text on screen, transparent monitor, ghost, translucent body, hologram, warm golden light, amber cast, brown jacket, khaki, colour shift, gold figure, rotating monitor, spinning screen, figure merging into glass"
seg () { # name start end seed prompt
  [ -f "$OUT/$1/clip.mp4" ] && { echo "skip $1"; return; }
  PYTHONIOENCODING=utf-8 $PY -I tools/comfy/wan_flf.py --start "$2" --end "$3" --seed $4 --prompt "$5 $LOCK" --negative "$NEG" --out "$OUT/$1" || echo "FAILED $1"
}
seg S17-v3 $N/K16.png $N/K17.png 7 "Slow smooth dolly: the camera pulls straight back and slightly left along the desk; the curved gaming monitor stays perfectly still on its stand and ends facing the camera straight-on in the left-centre of the frame, its screen fading to a plain, evenly lit blank glow; the small chibi figure stays standing on the desk in front of the glowing PC tower on the right and turns to face the camera. Nothing rotates or passes through anything."
echo PART5 DONE
