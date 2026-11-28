"""Generate section plates with local ComfyUI (FLUX.2 Klein 4B) via the old project's klein_image.py.
Reference #1 = public/media/hero/hold.webp (palette/world lock), one shared prefix, fixed seed, sequential.
Usage: python tools/art/gen_plates.py [name ...]   -> tools/art/raw/<name>.png (1920x1088)"""
import subprocess, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KLEIN = r'C:\Users\chahb\Documents\comp landing\tools\comfy\klein_image.py'
SEED = 4242
PREFIX = ("Cinematic still from one night-harbour sci-fi film, 35mm anamorphic lens, light film grain, low haze. "
          "Cold teal-steel shadows, near-black blacks, a single cyan accent light, warm amber only as a small glow at the horizon. "
          "Empty scene, no people, no characters, no text, no logos, no UI. Same world and palette as the reference image. ")
SCENES = {
 'what': "Interior of a dark hangar bunker corridor with heavy riveted steel walls, a thin vertical cyan light seam in the distance, wet concrete floor reflecting the cyan, drifting fog, deep perspective, very dark.",
 'tournaments': "Wide night harbour seen from a high vantage, cranes and city lights far away, softly out of focus with shallow depth of field, calm dark water, moody teal haze, the left-centre of the frame is dark and quiet and empty.",
 'desk': "Dark empty broadcast control room at night, a large window with blurred harbour lights far outside, soft blue monitor glow on a black desk, no people, no readable screens, shallow depth of field.",
 'maps': "Abstract cartographic topography, dark teal contour lines of terrain, faint grid, subtle glow, very dark, like a tactical map hologram seen from above, no labels, no text.",
 'faq': "Very dark foggy empty rooftop at night, thick low fog, barely visible steel shapes, extremely low contrast, muted teal black.",
 'cta': "Wide empty rooftop at dusk with wet concrete floor and a low parapet, the harbour and mountains beyond, warm amber glow at the horizon under dark teal clouds, left third of the frame dark and empty, small cyan accent lights.",
 'footer': "Almost black empty harbour rooftop at night, dense fog fading to pure black, faint teal glimmer, very dark and minimal.",
}
# ---- v3 "bright broadcast in glass": golden hour / daylight harbour city, physical textures, no night-only ----
# Usage: python tools/art/gen_plates.py --v3 [name[:seed] ...]  -> tools/art/raw/v3/<name>[-s<seed>].png
# Text-to-image for plates (the old night plates would drag the palette dark); the Operator / chibi use their
# character sheets as ReferenceLatent inputs so identity matches. 2048 px long edge = Klein 4B sweet spot here.
OLD = r'C:\Users\chahb\Documents\comp landing'
V3_PREFIX = ("Cinematic photograph from one bright, colourful harbour-city film, shot on 35mm, crisp natural detail, fine film grain. "
             "The same coastal city in every shot: teal-green sea water, orange and white container cranes, sunlit concrete "
             "and pastel painted buildings, green hills behind. Physical surfaces: weathered concrete, painted steel, frosted glass. "
             "Empty scene, no people, no text, no letters, no logos, no signage. ")
V3 = {
 'hero': dict(w=2048, h=1152, seed=3101, p="Golden hour, sun low near the horizon on the right. View from a concrete rooftop edge high above the harbour: "
      "the lower third is the rooftop parapet and the city falling away to the water with container cranes and ships; the upper half "
      "is a huge open saturated sky, deep cobalt blue at the top fading to warm apricot near the horizon, a few sunlit cumulus clouds. "
      "Long warm shadows, vivid but natural colour."),
 'what': dict(w=2048, h=1152, seed=3102, p="Bright late-morning daylight. Wide view along a sunlit harbour promenade of pale concrete slabs beside a container port: "
      "stacks of colourful shipping containers (rust red, teal, mustard, white), tall cranes, calm teal water with reflections, crisp blue sky with thin clouds."),
 'tournaments': dict(w=2048, h=1152, seed=3103, p="Daytime, cool teal light. An empty open-air rooftop broadcast stage above the harbour: a large steel truss rig, "
      "a raised concrete stage with frosted glass panels, empty tiered seating on both sides, cable runs, the harbour and cranes behind, "
      "bright overcast-blue sky with sun breaking through, cool teal and steel tones with sunlit highlights."),
 'maps': dict(w=2048, h=1152, seed=3104, p="Clear midday daylight. High aerial drone view looking straight down at an angle over the coastal city: a winding coastline, "
      "turquoise shallow water, a container port with rows of colourful containers, a grid of streets with terracotta and white roofs, "
      "green parks and hills, sharp shadows, like a detailed satellite photo but more vivid."),
 'faq': dict(w=2048, h=1152, seed=3105, p="Soft calm afternoon daylight. A quiet minimal interior with bone-white plaster walls and pale paper-toned surfaces, "
      "a tall frosted glass partition diffusing the light, a softly blurred glimpse of the harbour through a window on the right, "
      "warm off-white and pale sand tones, gentle shadows, very calm, mostly empty wall space."),
 'cta': dict(w=2048, h=1152, seed=3106, p="Dramatic sunset over the harbour, the sun just touching the sea on the horizon. Towering clouds lit in orange, pink and gold "
      "against deep teal-blue sky, the water reflecting a long golden path, silhouettes of container cranes and the city skyline along "
      "the shore, a concrete pier in the foreground."),
 'footer': dict(w=2048, h=1152, seed=3107, p="Late afternoon. Close-up of a large weathered board-formed concrete wall, deep teal-grey, raking warm harbour sunlight "
      "from the left with soft dappled reflections of water rippling across the surface, tiny pits and form-tie holes, rich physical texture, "
      "nothing else in frame."),
 'desk': dict(w=2048, h=1152, seed=3108, p="Late afternoon golden light. An empty modern room with a huge floor-to-ceiling window wall with thin black mullions, "
      "the colourful harbour city outside: teal water, orange cranes, sunlit towers, blue sky with warm clouds. In the foreground, centred, a "
      "dark wooden desk seen from the front. On the desk: one large flat gaming monitor facing the camera straight on, its screen is a plain "
      "evenly lit solid light grey rectangle with no image and no interface; to the right of the monitor a gaming PC tower with a tempered glass "
      "side panel showing three glowing teal and cyan RGB fans; a mechanical keyboard, a mouse on a mouse pad and a black headset on the desk. "
      "Empty clear desk surface at the far left and far right ends of the desk. Camera at desk height, symmetrical, straight-on."),
}
V3_CHAR = {
 'operator': dict(w=1152, h=2048, seed=3201, refs=[os.path.join(OLD, 'assets/operator/operator.png')], p=(
      "The same character as the first figure in the reference image (front view): masked soldier with a black tactical helmet with a "
      "night-vision mount on top and side rails, glowing cyan visor goggles, black balaclava mask, black tactical jacket with white "
      "sleeve panels, cyan piping, the white and cyan CH logo on the chest, black belt with pouches, black cargo trousers with a white "
      "stripe, black boots with bright cyan soles. Full body from helmet to boots, standing front-facing, heroic neutral stance, arms "
      "relaxed at the sides. The suit is matte jet black and neutral, never brown. Neutral soft daylight overall, plus a strong warm "
      "golden-hour sun rim light raking along his left side (camera left) only. Clean sharp edges. Isolated on a plain flat solid "
      "chroma-key green background, no floor, no shadow, no text, single character.")),
 'chibi': dict(w=1152, h=1536, seed=3301, refs=[os.path.join(OLD, 'assets/generated/batch-01/03-chibi-sheet.png')], p=(
      "The same chibi character as the first figure in the reference image: big black tactical helmet with a mount on top and ear "
      "cups, wide goggles, black face mask, black and white hoodie with the white CH letters on the chest, black belt, black cargo "
      "trousers, black boots with bright cyan soles. Standing in a three-quarter front view turned slightly to the left, full body. "
      "The goggle lenses are completely dark smoked black glass, empty, unlit, with no eyes, no glow and no drawings in them. "
      "Soft warm daylight from the left. Isolated on a plain flat solid chroma-key green background, no floor, no shadow, single character.")),
 # The desk chibi v2: turned towards the monitor on its right, one arm out pointing at the screen (the eyes are SVG).
 'chibi-point': dict(w=1152, h=1536, seed=3401, refs=[os.path.join(ROOT, 'tools/art/raw/v3/chibi-s3311.png')], p=(
      "The same chibi character as in the reference image, identical design and proportions: big black tactical helmet with a "
      "mount on top and ear cups, wide goggles, black face mask, black and white hoodie with the white CH letters on the chest, "
      "black belt, black cargo trousers, black boots with bright cyan soles. Full body. He stands in a three-quarter view turned "
      "to the right of the image, head and body facing right. His arm on the right side of the image is raised and stretched "
      "straight out to the right at shoulder height, hand pointing to the right with the index finger extended; the other arm "
      "rests at his side. Cheerful, excited pose, leaning slightly towards where he points. The goggle lenses are completely dark "
      "smoked black glass, empty, unlit, with no eyes, no glow and no drawings in them. Soft warm daylight from the left. "
      "Isolated on a plain flat solid chroma-key green background, no floor, no shadow, single character.")),
}


def run_v3(spec: str) -> None:
    name, _, seed_s = spec.partition(':')
    job = V3.get(name) or V3_CHAR[name]
    seed = int(seed_s) if seed_s else job['seed']
    prompt = (job['p'] if name in V3_CHAR else V3_PREFIX + job['p'])
    out = os.path.join(ROOT, 'tools/art/raw/v3', f"{name}{'-s' + seed_s if seed_s else ''}.png")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    cmd = [sys.executable, KLEIN, '--prompt', prompt, '--width', str(job['w']), '--height', str(job['h']),
           '--steps', '4', '--seed', str(seed), '--out', out]
    for r in job.get('refs', []):
        cmd += ['--ref', r]
    subprocess.run(cmd, check=False)


if __name__ == '__main__' and sys.argv[1:2] == ['--v3']:
    for spec in sys.argv[2:] or list(V3) + list(V3_CHAR):
        run_v3(spec)
    sys.exit(0)

if __name__ == '__main__':
    names = sys.argv[1:] or list(SCENES)
    os.makedirs(os.path.join(ROOT, 'tools/art/raw'), exist_ok=True)
    for n in names:
        out = os.path.join(ROOT, f'tools/art/raw/{n}.png')
        subprocess.run([sys.executable, KLEIN, '--prompt', PREFIX + SCENES[n], '--ref', os.path.join(ROOT, 'public/media/hero/hold.webp'),
                        '--width', '1920', '--height', '1088', '--steps', '4', '--seed', str(SEED), '--out', out], check=False)
