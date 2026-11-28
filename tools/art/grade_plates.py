"""Unified grade + export for plates. raw/<name>.png (1920x1088) -> public/media/plates/<name>-2400.webp (+ -1200.webp).
Same pipeline for every plate: lanczos to 2400x1350, black lift to #05080b, teal-steel split tone, soft S-curve,
per-plate gain + directional shade (data below), vignette, fine grain + dither, WebP at the highest quality fitting the byte budget."""
import io, os, sys
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'public/media/plates')
BLACK = np.array([5, 8, 11], np.float32) / 255
SHADOW_TINT = np.array([0.94, 1.0, 1.06], np.float32)
# gain, left_shade (0..1 darkening over the left 60%), bottom_fade (0..1 to BLACK), blur px, seed
PLATES = {
 'what':        dict(gain=0.95, left=0.0,  bottom=0.0,  blur=0.0, ),
 'tournaments': dict(gain=1.05, left=0.45, bottom=0.25, blur=1.6),
 'desk':        dict(gain=0.78, left=0.0,  bottom=0.2,  blur=0.8),
 'maps':        dict(gain=0.85, left=0.0,  bottom=0.0,  blur=0.0),
 'faq':         dict(gain=0.62, left=0.0,  bottom=0.2,  blur=1.2),
 'cta':         dict(gain=1.0,  left=0.55, bottom=0.15, blur=0.0),
 'footer':      dict(gain=0.75, left=0.0,  bottom=0.6,  blur=1.0),
}

def curve(x):  # gentle S around mid-grey
    return x + 0.18 * x * (1 - x) * (2 * x - 1)

def shade_mask(h, w, left, bottom):
    xs = np.linspace(0, 1, w, dtype=np.float32)[None, :]
    ys = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    m = 1 - left * np.clip(1 - xs / 0.6, 0, 1) ** 1.3 * np.ones_like(ys)
    m = m * (1 - bottom * np.clip((ys - 0.55) / 0.45, 0, 1) ** 1.5)
    d = np.sqrt(((xs - 0.5) / 0.75) ** 2 + ((ys - 0.5) / 0.75) ** 2)
    return m * (1 - 0.45 * np.clip(d - 0.35, 0, 1) ** 1.6)

def grade(name, p, rng):
    im = Image.open(os.path.join(ROOT, f'tools/art/raw/{name}.png')).convert('RGB').resize((2400, 1350), Image.LANCZOS)
    if p['blur']:
        im = im.filter(ImageFilter.GaussianBlur(p['blur']))
    a = np.asarray(im, np.float32) / 255
    a = np.clip(a * p['gain'], 0, 1)
    a = np.clip(curve(a), 0, 1)
    lum = a.mean(axis=2, keepdims=True)
    a = a * (SHADOW_TINT * (1 - lum) + lum)  # tint shadows teal-steel only
    m = shade_mask(1350, 2400, p['left'], p['bottom'])[..., None]
    a = a * m
    a = BLACK + (1 - BLACK) * a  # lifted black level, shared by every plate
    a = a + rng.normal(0, 0.005, a.shape[:2])[..., None].astype(np.float32)  # luma grain
    a = a + rng.uniform(-0.5, 0.5, a.shape).astype(np.float32) / 255  # dither vs banding
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))

def save_fit(im, path, limit):
    for q in range(84, 40, -2):
        b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
        if b.tell() <= limit * 1024:
            break
    open(path, 'wb').write(b.getvalue()); return q, b.tell() // 1024

# ---- v3 grade ("bright broadcast in glass"): keep the daylight colour, tie every plate to the three-colour system.
# raw/v3/<src>.png (2048x1152) -> Lanczos 2400x1350, shadows pulled toward teal ink #0B2A33, highlights roll off
# toward bone #ECEAE4 (no clipped white), gentle S-curve, +sat, light vignette, fine luma grain + dither, WebP within
# budget (2400 <= 240 KB, 1200 <= 90 KB). Usage: python tools/art/grade_plates.py --v3 [name ...]
V3_OUT = os.path.join(ROOT, 'public/media/v3')
INK = np.array([11, 42, 51], np.float32) / 255
BONE = np.array([236, 234, 228], np.float32) / 255
# src raw, saturation, gain, out path (relative to public/media/v3)
V3 = {
 'hero':        dict(src='hero',              sat=1.08, gain=1.00, out='hero-plate'),
 'desk':        dict(src='desk-s3118',        sat=1.06, gain=1.00, out='desk'),
 'what':        dict(src='what',              sat=1.08, gain=0.98, out='plates/what'),
 'tournaments': dict(src='tournaments-s3113', sat=1.02, gain=0.96, out='plates/tournaments', cool=0.05),
 'maps':        dict(src='maps',              sat=1.06, gain=0.98, out='plates/maps', grain=0.002, soften=0.5),
 'faq':         dict(src='faq',               sat=0.92, gain=1.00, out='plates/faq'),
 'cta':         dict(src='cta',               sat=1.08, gain=1.00, out='plates/cta'),
 'footer':      dict(src='footer',            sat=1.00, gain=0.92, out='plates/footer'),
}


def grade_v3(p: dict, rng: np.random.Generator) -> Image.Image:
    im = Image.open(os.path.join(ROOT, f"tools/art/raw/v3/{p['src']}.png")).convert('RGB').resize((2400, 1350), Image.LANCZOS)
    if p.get('soften'):
        im = im.filter(ImageFilter.GaussianBlur(p['soften']))
    a = np.clip(np.asarray(im, np.float32) / 255 * p['gain'], 0, 1)
    lum = (a @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
    a = np.clip(lum + (a - lum) * p['sat'], 0, 1)
    a = np.clip(curve(a), 0, 1)
    if p.get('cool'):
        a = np.clip(a + p['cool'] * (np.array([-0.4, 0.1, 0.35], np.float32)) * (1 - lum), 0, 1)
    sh = np.clip(1 - lum / 0.35, 0, 1) ** 1.5  # deep shadows only
    a = a * (1 - 0.35 * sh) + INK * 0.35 * sh
    hi = np.clip((lum - 0.82) / 0.18, 0, 1) ** 1.2  # top highlights roll to bone
    a = a * (1 - 0.5 * hi) + BONE * 0.5 * hi
    h, w = a.shape[:2]
    xs = np.linspace(-1, 1, w, dtype=np.float32)[None, :]
    ys = np.linspace(-1, 1, h, dtype=np.float32)[:, None]
    a = a * (1 - 0.12 * np.clip(np.sqrt(xs ** 2 + ys ** 2) - 0.6, 0, 1) ** 1.4)[..., None]
    a = a + rng.normal(0, p.get('grain', 0.0045), a.shape[:2])[..., None].astype(np.float32)
    a = a + rng.uniform(-0.5, 0.5, a.shape).astype(np.float32) / 255
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


def export_v3(name: str) -> None:
    p = V3[name]
    im = grade_v3(p, np.random.default_rng(31))
    base = os.path.join(V3_OUT, p['out'])
    os.makedirs(os.path.dirname(base), exist_ok=True)
    r = [save_fit(im, base + '-2400.webp', 240), save_fit(im.resize((1200, 675), Image.LANCZOS), base + '-1200.webp', 90)]
    print(name, r)


if __name__ == '__main__' and sys.argv[1:2] == ['--v3']:
    for n in sys.argv[2:] or V3:
        export_v3(n)
    sys.exit(0)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in sys.argv[1:] or PLATES:
        im = grade(n, PLATES[n], np.random.default_rng(11))
        r = [save_fit(im, os.path.join(OUT, f'{n}-2400.webp'), 180),
             save_fit(im.resize((1200, 675), Image.LANCZOS), os.path.join(OUT, f'{n}-1200.webp'), 80)]
        print(n, r)
