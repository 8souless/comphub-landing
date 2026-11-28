"""Procedural foreground fog banks. Writes hero/fog.png (672x376, left bank in the left half and right bank in the
right half: the mounds mechanism shows one image twice, clipped to each half) plus fog-left.png / fog-right.png (336x376)."""
import numpy as np
from PIL import Image

W, H = 672, 376  # fog is soft: half resolution, stretched by the page (object-fit: fill)
CYAN = np.array([25, 211, 255], np.float32)
DEEP = np.array([8, 52, 78], np.float32)


def fbm(rng, w, h, octaves=6, base=4):
    acc = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        gw, gh = base * 2 ** o, max(2, round(base * 2 ** o * h / w * 1.6))
        g = rng.random((gh, gw)).astype(np.float32)
        acc += amp * np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
        tot += amp
        amp *= 0.55
    return acc / tot


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bank(seed, outer_left):
    rng = np.random.default_rng(seed)
    hw = W // 2
    n = fbm(rng, hw, H)
    n = smooth(0.30, 0.72, n)  # wispy contrast
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    x = np.linspace(0, 1, hw, dtype=np.float32)[None, :]
    outer = (1 - x) if outer_left else x          # 1 at the outer edge, 0 at the centre seam
    vert = smooth(0.50, 1.0, y)                    # soft top edge, dense at the bottom
    horiz = 0.25 + 0.75 * smooth(0.0, 0.95, outer)  # thin toward the centre, still present
    alpha = np.clip(n * vert * horiz * 0.78, 0, 0.62)
    # slow drift of the base so the seam never reads as a hard cut
    alpha *= smooth(0.0, 0.12, outer) * 0.0 + 1.0
    tint = DEEP + (CYAN - DEEP) * (0.25 + 0.55 * smooth(0.3, 0.9, n))[..., None]
    rgba = np.dstack([tint, alpha * 255]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')


left, right = bank(11, True), bank(23, False)
full = Image.new('RGBA', (W, H), (0, 0, 0, 0))
full.paste(left, (0, 0))
full.paste(right, (W // 2, 0))
def small(im):
    # palette PNG with per-entry alpha keeps the banks tiny
    return im.quantize(colors=96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)


opts = dict(optimize=True)
full, left, right = small(full), small(left), small(right)
full.save('public/media/hero/fog.png', **opts)
left.save('public/media/hero/fog-left.png', **opts)
right.save('public/media/hero/fog-right.png', **opts)
