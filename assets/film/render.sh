#!/bin/bash
# Render the 17 chained 5 s segments of the CompHub scroll film with Wan 2.2 first/last frame (local ComfyUI).
# Segment n goes from keyframe K(n-1) to K(n); each keyframe is shared by two segments, so the clips join exactly.
cd "/c/Users/chahb/Documents/comp landing"
PY=C:/Users/chahb/AI/ComfyUI_windows_portable/python_embeded/python.exe
K=assets/generated/batch-02
OUT=assets/film/segments
LOCK="Photoreal modern high-tech game-trailer cinematic, smooth steady camera, consistent lighting, crisp detail, the operator keeps the exact same outfit, helmet, glowing cyan goggles and CH logo throughout."
seg () { # n from to prompt
  [ -f "$OUT/$1/clip.mp4" ] && { echo "skip $1"; return; }
  PYTHONIOENCODING=utf-8 $PY -I tools/comfy/wan_flf.py --start "$K/$2.png" --end "$K/$3.png" --prompt "$4 $LOCK" --out "$OUT/$1" || echo "FAILED $1"
}
seg S01 K00 K01 "The thin cyan seam between the two blast doors flares bright, the heavy doors slowly part and slide open to the left and right, fog rolls in across the glossy floor, the camera pulls back into the room revealing the sofa and the desk with monitors, the sunset rooftop and the operator appear through the opening."
seg S02 K01 K02 "The camera glides forward through the open doorway and out onto the wet rooftop, moving up behind the operator who stands looking over the harbour city at sunset, clouds drifting, smoke rising slowly."
seg S03 K02 K03 "The operator slowly turns around on the rooftop to face the camera, his goggles glowing cyan, the camera holds steady, clouds drift and city lights twinkle behind him."
seg S04 K03 K04 "The operator walks toward the camera while the camera smoothly pulls backward through the glass window into the dark high-tech command room, he stops in the centre of the room facing the camera with the city behind him in the window."
seg S05 K04 K05 "The camera glides forward past the operator toward the big window until the glass and the city view beyond fill the frame, sky slowly darkening."
seg S06 K05 K06 "The camera flies forward through the window and out over the city, descending toward a beachfront district with a traditional pavilion, an elevated rail line and lit shops at blue hour."
seg S07 K06 K07 "The camera rises and sweeps up the forested ridge toward the radar domes on the mountain peak, city lights below, a red-orange storm haze glowing on the horizon."
seg S08 K07 K08 "The camera dives off the peak and races low over the dark sea into the fog toward a fortified prison island with a sweeping searchlight, dusk deepening."
seg S09 K08 K09 "The camera rises over the prison walls and descends into the yard, searchlight sweeping across wet ground, fog drifting over the fences."
seg S10 K09 K10 "The camera lifts out of the yard and flies across the island to the chemical plant by the harbour, steam venting from the chimneys, red warning lights blinking."
seg S11 K10 K11 "The camera flies out over the night sea toward dark mountains and descends into a valley with an industrial complex, wind turbines turning slowly on the ridges."
seg S12 K11 K12 "The camera descends into the valley toward the furnace hall, smoke pouring from the chimney, the red-orange storm haze looming over the ridge."
seg S13 K12 K13 "The camera pulls back up into the night sky and back through the window glass into the command room, where the operator now sits at the desk in front of a glowing laptop."
seg S14 K13 K14 "The camera pushes slowly over the operator's shoulder toward the laptop until its screen faces the camera and fills the centre of the frame."
seg S15 K14 K15 "The camera slides right along the desk past the laptop to reveal the small chibi figure standing beside it, its goggles light up and it waves hello."
seg S16 K15 K16 "The chibi figure hops onto the first glowing cyan tile on the desk and points toward the next tile, the tiles pulse with cyan light."
seg S17 K16 K17 "The camera rises and pulls back from the desk into a wide shot of the night command room, the operator standing at the window looking at the city, the chibi small on the desk in the foreground."
echo ALL DONE
