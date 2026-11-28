"""Broadcast-desk precision assets (PIL only, no numpy).

Run from the project root:  python tools/art/v2_assets.py
Writes:
  public/media/og/og-1200x630.jpg            (replaces the old warm OG; same filename)
  public/media/tournaments/featured-1920.webp (wide event backdrop, no people, no text)
  public/media/maps/tiles/{map}-{n}-4x3.webp  (800x600 tiles cut from the 1080p sources)
The ComfyUI server was not running, so everything is derived from shipped art or drawn.
"""
import os
import random
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

M = 'public/media'
SRC_MAPS = 'C:/Users/chahb/Documents/comp landing/assets/maps'
CYAN = (34, 211, 238)


def save_under(img, path, budget, fmt, qs):
    for q in qs:
        if fmt == 'JPEG':
            img.convert('RGB').save(path, 'JPEG', quality=q, optimize=True, progressive=True)
        else:
            img.save(path, 'WEBP', quality=q, method=6)
        if os.path.getsize(path) <= budget:
            break
    print(path, img.size, os.path.getsize(path))


def make_og():
    """Doors poster (cool, near-black) + Operator cut-out + CH lockup. No baked claim text."""
    base = Image.open(f'{M}/hero/poster.webp').convert('RGB')
    base = base.resize((1200, 675), Image.LANCZOS).crop((0, 22, 1200, 652))
    base = ImageEnhance.Brightness(base).enhance(0.62)
    base = ImageEnhance.Color(base).enhance(0.85)
    # darken the left 55% so the lockup reads and the page can place its own text
    shade = Image.new('L', base.size)
    sd = ImageDraw.Draw(shade)
    for x in range(base.width):
        t = max(0.0, 1 - x / (base.width * 0.62))
        sd.line([(x, 0), (x, base.height)], fill=int(190 * t))
    base = Image.composite(Image.new('RGB', base.size, (4, 7, 11)), base, shade)
    op = Image.open(f'{M}/hero/operator-cutout.webp').convert('RGBA')
    h = 612
    op = op.resize((round(op.width * h / op.height), h), Image.LANCZOS)
    out = base.convert('RGBA')
    out.alpha_composite(op, (800, 630 - h + 6))
    lock = Image.open(f'{M}/brand/lockup.png').convert('RGBA')
    lw = 280
    lock = lock.resize((lw, round(lock.height * lw / lock.width)), Image.LANCZOS)
    out.alpha_composite(lock, (56, 630 - lock.height - 52))
    os.makedirs(f'{M}/og', exist_ok=True)
    save_under(out, f'{M}/og/og-1200x630.jpg', 150_000, 'JPEG', range(88, 50, -5))


def make_featured():
    """Abstract arena backdrop: perspective stage floor, one cyan light bar, soft top-light. 1920x800."""
    W, H = 1920, 800
    rnd = random.Random(7)
    img = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):  # near-black cool vertical gradient
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(5 + 6 * t), int(8 + 9 * t), int(12 + 14 * t)))
    hz = int(H * 0.56)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    vx = W * 0.5
    for i in range(-24, 25):  # floor lines converge on the vanishing point
        x_bot = vx + i * 150
        ld.line([(vx + i * 14, hz), (x_bot, H)], fill=CYAN + (30 if i % 4 else 52,), width=1)
    for k in range(1, 11):  # horizontal floor lines, spacing grows toward viewer
        y = hz + int((k / 10) ** 2.1 * (H - hz))
        ld.line([(0, y), (W, y)], fill=CYAN + (int(10 + 18 * k / 10),), width=1)
    ld.rectangle([0, hz - 1, W, hz], fill=CYAN + (235,))  # the one signal line: stage edge
    for x in (W * 0.18, W * 0.82):  # two quiet truss columns
        ld.rectangle([x - 1, 0, x + 1, hz], fill=(120, 150, 170, 40))
    img = Image.alpha_composite(img.convert('RGBA'), layer)
    soft = Image.new('RGBA', (W, H), (0, 0, 0, 0))  # soft cool top-light and a light spill on the edge
    sd = ImageDraw.Draw(soft)
    sd.ellipse([W * 0.25, -H * 0.9, W * 0.75, H * 0.35], fill=(90, 130, 160, 46))
    sd.ellipse([W * 0.2, hz - 40, W * 0.8, hz + 40], fill=CYAN + (60,))
    soft = soft.filter(ImageFilter.GaussianBlur(70))
    img = Image.alpha_composite(img, soft)
    noise = Image.effect_noise((W, H), 9).convert('RGB')  # dither against banding
    img = ImageChops.add(img.convert('RGB'), ImageEnhance.Brightness(noise).enhance(0.06))
    os.makedirs(f'{M}/tournaments', exist_ok=True)
    save_under(img, f'{M}/tournaments/featured-1920.webp', 150_000, 'WEBP', range(82, 40, -6))


def make_tiles():
    """Uniform 4:3 map tiles at 800x600, centre crop of the 1080p sources, no vignette."""
    import json
    idx = json.load(open(f'{M}/maps/index.json'))
    os.makedirs(f'{M}/maps/tiles', exist_ok=True)
    for name, items in idx.items():
        for i, it in enumerate(items, 1):
            rel = next(
                os.path.join(r, f) for r, _, fs in os.walk(f'{SRC_MAPS}/{name}') for f in fs if f == it['source']
            )
            im = Image.open(rel).convert('RGB')
            w = im.width
            h = round(w * 3 / 4)
            if h > im.height:
                h = im.height
                w = round(h * 4 / 3)
            x0, y0 = (im.width - w) // 2, (im.height - h) // 2
            tile = im.crop((x0, y0, x0 + w, y0 + h)).resize((800, 600), Image.LANCZOS)
            tile = tile.filter(ImageFilter.UnsharpMask(1.2, 40, 2))
            save_under(tile, f'{M}/maps/tiles/{name}-{i}-4x3.webp', 150_000, 'WEBP', range(82, 50, -4))


if __name__ == '__main__':
    make_og()
    make_featured()
    make_tiles()
