"""v3 photographic grounds: FLUX.2 Klein material photos made seamless and graded to the section ground colours.

  raw:  tools/art/raw/v3/tex/ink-s4101.png   (dark teal painted lime plaster, 2048, see docs/ASSETS.md for the prompt)
        tools/art/raw/v3/tex/bone-s4201.png  (off-white cotton rag paper, 2048)
  out:  public/media/v3/texture/concrete-real.webp, paper-real.webp (1536 tileable, shown at 768 CSS px = 2x)

Steps per texture (luminance detail only, colour comes from the token):
  1. crop a 32 px border (VAE edge darkening), luminance, minus a wide Gaussian (sigma 110 px): drops the lighting falloff / vignette, keeps pores and trowel marks
  2. normalise, divide by the local RMS (sigma 70 px) so rough and smooth patches match, soft-clip at 2.6 sigma (tanh) so no single pit or fibre pops
  3. seamless: blend with its half-tile roll through a cosine edge window, variance-preserving
     (detail / sqrt(w^2 + (1-w)^2)), so the wrap edges are original interior pixels and no ghost dims the blend band
  4. Lanczos to 1536, re-normalise
  5. colour = ground * (1 + amp * detail) per channel (hue stays the token), mean shifted back to the exact ground
  6. WebP at the best quality under 240 KB
  python tools/art/textures_real.py
"""
import io
import os

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW = os.path.join(ROOT, 'tools/art/raw/v3/tex')
OUT = os.path.join(ROOT, 'public/media/v3/texture')
SIZE = 1536
LIMIT_KB = 240
HIGHPASS_SIGMA = 110.0
CLIP_SIGMA = 2.6
LOCAL_SIGMA = 70.0
BORDER = 32
EDGE_MARGIN = 0.22  # fraction of the tile over which the seam window ramps

# name, raw file, ground sRGB, relative amplitude (std of the luminance factor)
JOBS = (
    ('concrete-real', 'ink-s4101.png', (11, 42, 51), 0.11),
    ('paper-real', 'bone-s4201.png', (236, 234, 228), 0.0135),
)


def detail(path: str) -> np.ndarray:
    a = np.asarray(Image.open(path).convert('RGB'), np.float32) / 255
    a = a[BORDER:-BORDER, BORDER:-BORDER]  # the VAE darkens the outermost rows/cols; the seam blend would surface them
    lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    hp = lum - gaussian_filter(lum, HIGHPASS_SIGMA, mode='reflect')
    hp = (hp - hp.mean()) / (hp.std() + 1e-9)
    # Even out the relief: rough patches and smooth patches get the same local contrast, so no hotspot marks the repeat.
    local = np.sqrt(gaussian_filter(hp ** 2, LOCAL_SIGMA, mode='reflect'))
    hp = hp / (0.35 + 0.65 * local)
    hp = (hp - hp.mean()) / (hp.std() + 1e-9)
    return CLIP_SIGMA * np.tanh(hp / CLIP_SIGMA)


def seamless(d: np.ndarray) -> np.ndarray:
    n = d.shape[0]
    m = int(n * EDGE_MARGIN)
    t = np.ones(n, np.float32)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, m))
    t[:m], t[-m:] = ramp, ramp[::-1]
    w = np.outer(t, t)
    rolled = np.roll(d, (n // 2, n // 2), axis=(0, 1))
    out = (w * d + (1 - w) * rolled) / np.sqrt(w ** 2 + (1 - w) ** 2)
    return (out - out.mean()) / out.std()


def resize(d: np.ndarray, size: int) -> np.ndarray:
    # Tile 3x3 before resampling so the Lanczos kernel wraps at the edges, then keep the centre.
    n = d.shape[0]
    big = Image.fromarray(np.tile(d, (3, 3)).astype(np.float32), mode='F').resize((size * 3, size * 3), Image.LANCZOS)
    c = np.asarray(big)[size:2 * size, size:2 * size]
    assert n >= size
    return (c - c.mean()) / c.std()


def grade(d: np.ndarray, ground: tuple, amp: float) -> np.ndarray:
    g = np.array(ground, np.float32)
    rgb = g[None, None, :].astype(np.float64) * (1 + amp * d[..., None].astype(np.float64))
    rgb = rgb + (g - rgb.reshape(-1, 3).mean(0, dtype=np.float64))
    rng = np.random.default_rng(7)
    return np.clip(rgb + rng.uniform(-0.5, 0.5, rgb.shape), 0, 255)  # dither before 8-bit


def encode(a: np.ndarray) -> tuple:
    """Best quality under the size limit; returns (bytes, quality, decoded mean)."""
    im = Image.fromarray(np.clip(np.round(a), 0, 255).astype(np.uint8))
    for q in range(90, 40, -4):
        b = io.BytesIO()
        im.save(b, 'WEBP', quality=q, method=6, use_sharp_yuv=True)
        if b.tell() <= LIMIT_KB * 1024:
            break
    dec = np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGB'), np.float64).reshape(-1, 3)
    return b, q, dec.mean(0)


def save_webp(a: np.ndarray, ground: tuple, path: str) -> None:
    # WebP's YUV round trip shifts the mean of near-white / near-black grounds; nudge the input until it decodes on token.
    target = np.array(ground, np.float64)
    for _ in range(3):
        b, q, mean = encode(a)
        a = a + (target - mean)
    with open(path, 'wb') as f:
        f.write(b.getvalue())
    s = np.asarray(Image.open(path).convert('RGB'), np.float64).reshape(-1, 3)
    print(os.path.basename(path), 'q', q, b.tell() // 1024, 'KB', 'mean', s.mean(0).round(1), 'std', s.std(0).round(2))


def main() -> None:
    for name, raw, ground, amp in JOBS:
        d = resize(seamless(detail(os.path.join(RAW, raw))), SIZE)
        save_webp(grade(d, ground, amp), ground, os.path.join(OUT, f'{name}.webp'))


if __name__ == '__main__':
    main()
