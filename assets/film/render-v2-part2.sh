#!/bin/bash
# Round-2 stage 2, part 2: night desk block (curved monitor + gaming PC + chibi, no laptop). Keyframes K13-K17 from batch-04.
cd "/c/Users/chahb/Documents/comp landing"
PY=C:/Users/chahb/AI/ComfyUI_windows_portable/python_embeded/python.exe
K=assets/generated/batch-02
N=assets/generated/batch-04
OUT=assets/film/segments
LOCK="Photoreal modern high-tech game-trailer cinematic, smooth steady camera, consistent lighting, crisp detail, the operator and the chibi figure keep the exact same outfit, helmet and glowing cyan goggles throughout."
NEG="blurry, low detail, smeared, warped body, extra limbs, melting, flicker, text, watermark, logo change, static frame, cartoon, oversaturated, jpeg artifacts, extra people, unmasked face, human face, laptop, glowing cube, glowing block, floating object, second chibi, text on screen, transparent monitor, ghost, translucent body, hologram"
seg () { # name start end seed prompt
  [ -f "$OUT/$1/clip.mp4" ] && { echo "skip $1"; return; }
  PYTHONIOENCODING=utf-8 $PY -I tools/comfy/wan_flf.py --start "$2" --end "$3" --seed $4 --prompt "$5 $LOCK" --negative "$NEG" --out "$OUT/$1" || echo "FAILED $1"
}
seg S13-v2 $K/K12.png $N/K13.png 42 "The camera pulls back up into the night sky and back through the window glass into the dark command room, where the operator sits in a gaming chair at the desk in front of a curved gaming monitor, a glass PC tower glowing cyan beside it and a small chibi figure standing on the desk next to the tower."
seg S14-v2 $N/K13.png $N/K14.png 42 "The camera pushes slowly forward over the operator's right shoulder toward the curved gaming monitor, the glowing PC tower and the small chibi figure beside it on the right. The operator types calmly."
seg S15-v2 $N/K14.png $N/K15.png 42 "The camera slides right along the desk past the operator's shoulder to the small chibi figure standing beside the glowing PC tower; its goggles light up and it raises one hand and waves hello."
seg S16-v2 $N/K15.png $N/K16.png 42 "The small chibi figure beside the glowing PC tower lowers its hand and turns slightly, then points with one arm toward the curved monitor on the left, the PC fans spin and glow cyan."
seg S17-v2 $N/K16.png $N/K17.png 42 "The camera pulls back and glides left along the desk until the curved gaming monitor faces the camera straight-on in the left-centre of the frame, its screen a plain, evenly lit blank glow; the glowing PC tower stands to its right with the small chibi figure beside it facing the camera."
echo PART2 DONE
