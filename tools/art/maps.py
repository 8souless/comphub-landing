"""Pick 3 hero images per map from the read-only source and write public/media/maps/*.webp + index.json."""
import json, os
from PIL import Image

SRC = 'C:/Users/chahb/Documents/comp landing/assets/maps'
OUT = 'public/media/maps'
PICKS = {
    'hajin': [('hajin/poi/DMZ_Hajin_POI_Citadel.webp', 'Citadel'),
              ('hajin/poi/DMZ_Hajin_POI_Songdo_Wharf.webp', 'Songdo Wharf'),
              ('hajin/poi/DMZ_Hajin_POI_Cheonwang_Peak_Array.webp', 'Cheonwang Peak Array')],
    'rebirth': [('rebirth/WZM_RI_Full_BG.webp', 'Full'),
                ('rebirth/WZM_RI_Harbor_BG.webp', 'Harbor'),
                ('rebirth/WZM_RI_HQ_BG.webp', 'HQ')],
    'zodiac': [('zodiac/COD-WZ-ZODIAC-ADMIN.webp', 'Admin'),
               ('zodiac/COD-WZ-ZODIAC-COOLING.webp', 'Cooling'),
               ('zodiac/COD-WZ-ZODIAC-R-D.webp', 'R&D')],
}
os.makedirs(OUT, exist_ok=True)
index = {}
for name, picks in PICKS.items():
    index[name] = []
    for i, (rel, poi) in enumerate(picks, 1):
        im = Image.open(f'{SRC}/{rel}').convert('RGB')
        if im.width > 1280:
            im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
        out = f'{OUT}/{name}-{i}.webp'
        for q in range(82, 40, -6):
            im.save(out, 'WEBP', quality=q, method=6)
            if os.path.getsize(out) <= 140_000:
                break
        index[name].append({'file': f'{name}-{i}.webp', 'poi': poi, 'source': os.path.basename(rel),
                            'width': im.width, 'height': im.height})
        print(out, im.size, os.path.getsize(out))
json.dump(index, open(f'{OUT}/index.json', 'w'), indent=2)
