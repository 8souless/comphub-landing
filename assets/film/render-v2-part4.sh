#!/bin/bash
# Round-2 stage 2, part 2: night desk block (curved monitor + gaming PC + chibi, no laptop). Keyframes K13-K17 from batch-04.
cd "/c/Users/chahb/Documents/comp landing"
PY=C:/Users/chahb/AI/ComfyUI_windows_portable/python_embeded/python.exe
K=assets/generated/batch-02
N=assets/generated/batch-04
OUT=assets/film/segments
LOCK="Photoreal modern high-tech game-trailer cinematic, smooth steady camera, consistent lighting, crisp detail, the operator and the chibi figure keep the exact same outfit, helmet and glowing cyan goggles throughout."
NEG="blurry, low detail, smeared, warped body, extra limbs, melting, flicker, text, watermark, logo change, static frame, cartoon, oversaturated, jpeg artifacts, extra people, unmasked face, human face, laptop, glowing cube, glowing block, floating object, second chibi, text on screen, transparent monitor, ghost, translucent body, hologram, warm golden light, amber cast, brown jacket, khaki, colour shift, gold figure"
seg () { # name start end seed prompt
  [ -f "$OUT/$1/clip.mp4" ] && { echo "skip $1"; return; }
  PYTHONIOENCODING=utf-8 $PY -I tools/comfy/wan_flf.py --start "$2" --end "$3" --seed $4 --prompt "$5 $LOCK" --negative "$NEG" --out "$OUT/$1" || echo "FAILED $1"
}
seg S15-v3 $N/K14.png $N/K15.png 7 "The camera slides right along the desk past the operator's shoulder to the small chibi figure standing beside the glowing PC tower; its goggles light up and it raises one hand and waves hello. The lighting stays dark night blue and cyan throughout."
echo PART4 DONE
