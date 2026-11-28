"""Maps section art: copy the user's real map images (read-only source) into web-sized webp variants.

Source (never modified): C:/Users/chahb/Documents/comp landing/assets/maps
Output: public/media/maps/<map>/<slug>-<width>.webp plus public/media/maps/index.json (sizes, for the docs).

Hajin and Zodiac POIs are ground-level screenshots (1920x1080): variants 1280 and 640 wide; the hero of each map also
gets a 1920 variant. Rebirth Island files are top-down tactical map crops (1080x1080, the POI zone highlighted): variants
1080 and 640. Run with the ComfyUI embedded Python (Pillow):
  C:/Users/chahb/AI/ComfyUI_windows_portable/python_embeded/python.exe tools/art/maps_build.py
"""
import json
import os

from PIL import Image

SRC = 'C:/Users/chahb/Documents/comp landing/assets/maps'
OUT = 'public/media/maps'
QUALITY = 78

# (source file, output slug, is the map's hero)
PICKS = {
    'hajin': [
        ('hajin/poi/DMZ_Hajin_POI_Prison.webp', 'prison', True),
        ('hajin/poi/DMZ_Hajin_POI_Citadel.webp', 'citadel', False),
        ('hajin/poi/DMZ_Hajin_POI_Songdo_Wharf.webp', 'songdo-wharf', False),
        ('hajin/poi/DMZ_Hajin_POI_Imjin_Farmland.webp', 'imjin-farmland', False),
        ('hajin/poi/DMZ_Hajin_POI_Hajin_River_Heights.webp', 'river-heights', False),
        ('hajin/poi/DMZ_Hajin_POI_Wolves_Stadium.webp', 'wolves-stadium', False),
        ('hajin/poi/DMZ_Hajin_POI_Cheonwang_Peak_Array.webp', 'cheonwang-peak', False),
    ],
    'zodiac': [
        ('zodiac/COD-WZ-ZODIAC-ADMIN.webp', 'admin', True),
        ('zodiac/COD-WZ-ZODIAC-TRACKLINE.webp', 'trackline', False),
        ('zodiac/COD-WZ-ZODIAC-FURNACE.webp', 'furnace', False),
        ('zodiac/COD-WZ-ZODIAC-OLD-MINES.webp', 'old-mines', False),
        ('zodiac/COD-WZ-ZODIAC-SOLAR.webp', 'solar', False),
        ('zodiac/COD-WZ-ZODIAC-DEPOT.webp', 'depot', False),
        ('zodiac/COD-WZ-ZODIAC-R-D.webp', 'r-and-d', False),
    ],
    'rebirth': [
        ('rebirth/WZM_RI_Full_BG.webp', 'full', True),
        ('rebirth/WZM_RI_PrisonBlock_BG.webp', 'prison-block', False),
        ('rebirth/WZM_RI_ControlCenter_BG.webp', 'control-center', False),
        ('rebirth/WZM_RI_HQ_BG.webp', 'headquarters', False),
        ('rebirth/WZM_RI_Harbor_BG.webp', 'harbor', False),
        ('rebirth/WZM_RI_ChemEng_BG.webp', 'chemical-engineering', False),
        ('rebirth/WZM_RI_BioLab_BG.webp', 'bioweapons', False),
        ('rebirth/WZM_RI_Living_BG.webp', 'living-quarters', False),
    ],
}


def widths_for(im: Image.Image, hero: bool) -> list[int]:
    if im.width == im.height:  # tactical square crops
        return [im.width, 640]
    return ([1920] if hero else []) + [1280, 640]


def main() -> None:
    index: dict[str, list[dict]] = {}
    for name, picks in PICKS.items():
        os.makedirs(f'{OUT}/{name}', exist_ok=True)
        index[name] = []
        for rel, slug, hero in picks:
            src = Image.open(f'{SRC}/{rel}').convert('RGB')
            files = []
            for w in widths_for(src, hero):
                w = min(w, src.width)
                im = src if w == src.width else src.resize((w, round(src.height * w / src.width)), Image.LANCZOS)
                out = f'{OUT}/{name}/{slug}-{w}.webp'
                im.save(out, 'WEBP', quality=QUALITY, method=6)
                files.append({'file': os.path.basename(out), 'width': im.width, 'height': im.height,
                              'kb': round(os.path.getsize(out) / 1024)})
                print(out, im.size, files[-1]['kb'], 'KB')
            index[name].append({'slug': slug, 'source': os.path.basename(rel), 'hero': hero, 'files': files})
    with open(f'{OUT}/index.json', 'w', encoding='utf-8') as fh:
        json.dump(index, fh, indent=2)


if __name__ == '__main__':
    main()
