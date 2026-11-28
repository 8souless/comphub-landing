"""v3 cut-outs from green-screen Klein generations (no rembg model is installed, so this is a colour-difference key).

Model: a pixel C = a*F + (1-a)*B. The subject has no green excess (black, white, cyan, warm rim), so with
greenness g = G - max(R, B):  g(C) ~= (1-a) * g(B)  ->  a = 1 - g(C) / g(B).
B is a smooth background plate filled in from the sure-background pixels (handles the sun flare gradient).
Then: keep the main subject component, unmix F at the edges, despill (G <= max(R, B)), 1 px choke + 0.6 px feather.

  python tools/art/key_v3.py operator   -> public/media/v3/operator-hero.webp (2400 tall) + operator-hero-mobile.webp (1200 tall)
  python tools/art/key_v3.py chibi      -> public/media/v3/chibi-800.webp (800 tall)
Debug composites on bone #ECEAE4 and teal #0B2A33 land in tools/art/raw/v3/."""
import io
import os
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'tools/art/raw/v3')
OUT = os.path.join(ROOT, 'public/media/v3')
BONE, TEAL = (236, 234, 228), (11, 42, 51)
JOBS = {
    'operator': dict(src='operator-s3221.png', sizes={'operator-hero.webp': 2400, 'operator-hero-mobile.webp': 1200}, budget=250),
    'chibi': dict(src='chibi-s3311.png', sizes={'chibi-800.webp': 800}, budget=80),
    # Desk chibi v2: turned to the monitor, pointing at it (gen_plates.py chibi-point:3401).
    'chibi-point': dict(src='chibi-point-s3401.png', sizes={'chibi-point-800.webp': 800}, budget=80),
}


def greenness(a: np.ndarray) -> np.ndarray:
    return a[..., 1] - np.maximum(a[..., 0], a[..., 2])


def background_plate(rgb: np.ndarray, sure_bg: np.ndarray) -> np.ndarray:
    """Normalised-convolution fill of the background colour under the subject."""
    w = sure_bg.astype(np.float32)
    den = ndimage.gaussian_filter(w, 40) + 1e-6
    return np.stack([ndimage.gaussian_filter(rgb[..., c] * w, 40) / den for c in range(3)], -1)


def main_component(alpha: np.ndarray) -> np.ndarray:
    lab, n = ndimage.label(alpha > 0.5)
    if n == 0:
        return alpha
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    keep = ndimage.binary_dilation(lab == (1 + int(np.argmax(sizes))), iterations=6)
    return alpha * keep


def key(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    g = greenness(rgb)
    sure_bg = g > 0.15
    plate = background_plate(rgb, sure_bg)
    gb = np.maximum(greenness(plate), 0.08)
    alpha = np.clip(1 - g / gb, 0, 1)
    alpha = np.clip((alpha - 0.08) / 0.88, 0, 1)  # crush plate noise to clean 0/1
    alpha = main_component(alpha)
    holes = ndimage.binary_fill_holes(alpha > 0.5) & (alpha <= 0.5)
    small = holes & ~ndimage.binary_opening(holes, iterations=6)  # fill only tiny pinholes, real gaps stay open
    alpha = np.where(small, 1.0, alpha)
    a3 = alpha[..., None]
    fg = np.where(a3 > 0.02, (rgb - (1 - a3) * plate) / np.maximum(a3, 0.02), rgb)
    fg = np.clip(fg, 0, 1)
    fg[..., 1] = np.minimum(fg[..., 1], np.maximum(fg[..., 0], fg[..., 2]) + 0.02)  # despill
    return decontaminate(fg, alpha), alpha


def decontaminate(fg: np.ndarray, alpha: np.ndarray, weight: float = 0.85) -> np.ndarray:
    """Pull the semi-transparent edge band toward the nearby solid-interior colour (kills green / flare fringes)."""
    inside = ndimage.distance_transform_edt(alpha > 0.5)
    solid = (inside > 3).astype(np.float32)  # interior = more than 3 px inside the edge
    den = ndimage.gaussian_filter(solid, 3) + 1e-4
    interior = np.stack([ndimage.gaussian_filter(fg[..., c] * solid, 3) / den for c in range(3)], -1)
    band = ((inside <= 3) & (alpha > 0.0))[..., None]  # edge pixels, including the 3 px rim the key called solid
    return np.where(band, fg * (1 - weight) + interior * weight, fg)


def finish_alpha(alpha: np.ndarray) -> np.ndarray:
    im = Image.fromarray((alpha * 255).astype(np.uint8))
    im = im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    return np.asarray(im, np.float32) / 255


def save_fit(im: Image.Image, path: str, limit_kb: int) -> tuple[int, int]:
    for q in range(90, 40, -4):
        b = io.BytesIO()
        im.save(b, 'WEBP', quality=q, method=6, alpha_quality=92)
        if b.tell() <= limit_kb * 1024:
            break
    with open(path, 'wb') as f:
        f.write(b.getvalue())
    return q, b.tell() // 1024


def debug_composites(cut: Image.Image, name: str) -> None:
    for label, col in (('bone', BONE), ('teal', TEAL)):
        bg = Image.new('RGBA', cut.size, col + (255,))
        Image.alpha_composite(bg, cut).convert('RGB').save(os.path.join(RAW, f'{name}-on-{label}.png'))


def run(name: str) -> None:
    job = JOBS[name]
    rgb = np.asarray(Image.open(os.path.join(RAW, job['src'])).convert('RGB'), np.float32) / 255
    fg, alpha = key(rgb)
    alpha = finish_alpha(alpha)
    cut = Image.fromarray(np.dstack([fg * 255, alpha * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    bbox = cut.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    pad = 8
    cut = cut.crop((max(bbox[0] - pad, 0), max(bbox[1] - pad, 0), bbox[2] + pad, bbox[3] + pad))
    os.makedirs(OUT, exist_ok=True)
    for fname, h in job['sizes'].items():
        w = round(cut.width * h / cut.height)
        big = cut.resize((w, h), Image.LANCZOS)
        print(fname, big.size, save_fit(big, os.path.join(OUT, fname), job['budget'] if h > 1200 or name.startswith('chibi') else 120))
        if fname == next(iter(job['sizes'])):
            debug_composites(big, name)
            big.save(os.path.join(RAW, f'{name}-cut.png'))


if __name__ == '__main__':
    for n in sys.argv[1:] or list(JOBS):
        run(n)
