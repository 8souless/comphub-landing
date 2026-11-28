"""Desk plate post-pass: measure the monitor screen quad, flatten the screen, clean the bezel badge, export.

Rebuilds the graded desk from grade_plates.grade_v3 (no double WebP compression), then:
  1. screen mask = bright, unsaturated component at the monitor centre; each edge fitted by least squares
     (x = a*y + b for left/right, y = c*x + d for top/bottom) and intersected -> sub-pixel corners;
  2. inside the quad (anti-aliased, 4x supersampled mask, 1 px inset) the screen is replaced by a very soft
     blur of itself (even, nearly flat light grey with a natural falloff, no specks);
  3. the small badge on the bottom bezel is painted with the bezel colour (no logos);
  4. writes public/media/v3/desk-{2400,1200}.webp, desk-screen.json and a debug overlay in tools/art/raw/v3/.
  python tools/art/desk_screen.py"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import grade_plates as gp  # noqa: E402

ROOT = gp.ROOT
OUT = os.path.join(ROOT, 'public/media/v3')
SEED_PX = (1160, 700)  # a pixel known to be on the screen
BADGE = (1150, 960, 1188, 984)  # x0, y0, x1, y1 of the bezel badge in 2400 space


def screen_mask(a: np.ndarray) -> np.ndarray:
    lum, sat = a.mean(2), a.max(2) - a.min(2)
    lab, _ = ndimage.label((lum > 0.72) & (sat < 0.12))
    return ndimage.binary_fill_holes(lab == lab[SEED_PX[1], SEED_PX[0]])


def fit_edges(m: np.ndarray) -> dict:
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    rows = np.arange(y0 + 12, y1 - 12)
    cols = np.arange(x0 + 12, x1 - 12)
    left = np.array([np.argmax(m[y]) for y in rows], np.float64)
    right = np.array([m.shape[1] - 1 - np.argmax(m[y][::-1]) + 1 for y in rows], np.float64)
    top = np.array([np.argmax(m[:, x]) for x in cols], np.float64)
    bot = np.array([m.shape[0] - 1 - np.argmax(m[::-1, x]) + 1 for x in cols], np.float64)
    L, R = np.polyfit(rows, left, 1), np.polyfit(rows, right, 1)
    T, B = np.polyfit(cols, top, 1), np.polyfit(cols, bot, 1)

    def meet(v: np.ndarray, h: np.ndarray) -> list:  # x = v0*y + v1 ; y = h0*x + h1
        y = (h[0] * v[1] + h[1]) / (1 - h[0] * v[0])
        return [round(float(v[0] * y + v[1]), 1), round(float(y), 1)]
    return {'tl': meet(L, T), 'tr': meet(R, T), 'br': meet(R, B), 'bl': meet(L, B)}


def quad_mask(q: dict, size: tuple, inset: float = 1.0) -> np.ndarray:
    ss = 4
    cx = np.mean([q[k][0] for k in q]); cy = np.mean([q[k][1] for k in q])
    pts = []
    for k in ('tl', 'tr', 'br', 'bl'):
        x, y = q[k]; d = np.hypot(cx - x, cy - y)
        pts.append(((x + (cx - x) * inset / d) * ss, (y + (cy - y) * inset / d) * ss))
    big = Image.new('L', (size[0] * ss, size[1] * ss)); ImageDraw.Draw(big).polygon(pts, fill=255)
    return np.asarray(big.resize(size, Image.LANCZOS), np.float32) / 255


def patch(im: Image.Image) -> tuple[Image.Image, dict]:
    a = np.asarray(im, np.float32) / 255
    q = fit_edges(screen_mask(a))
    m = quad_mask(q, im.size)
    w = (m > 0.99).astype(np.float32)
    den = ndimage.gaussian_filter(w, 60) + 1e-6
    soft = np.stack([ndimage.gaussian_filter(a[..., c] * w, 60) / den for c in range(3)], -1)
    a = a * (1 - m[..., None]) + soft * m[..., None]
    x0, y0, x1, y1 = BADGE
    ring = a[y0 - 4:y1 + 4, x0 - 30:x1 + 30].reshape(-1, 3)
    a[y0:y1, x0:x1] = np.median(ring[ring.mean(1) < 0.2], 0)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)), q


def debug(im: Image.Image, q: dict) -> None:
    d = im.copy(); dr = ImageDraw.Draw(d)
    pts = [tuple(q[k]) for k in ('tl', 'tr', 'br', 'bl')]
    dr.line(pts + [pts[0]], fill=(200, 243, 29), width=2)
    for p in pts:
        dr.ellipse([p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5], outline=(255, 0, 80), width=2)
    d.save(os.path.join(ROOT, 'tools/art/raw/v3/desk-screen-debug.png'))


if __name__ == '__main__':
    graded = gp.grade_v3(gp.V3['desk'], np.random.default_rng(31))
    im, q = patch(graded)
    W, H = im.size
    pct = {k: [round(v[0] / W * 100, 3), round(v[1] / H * 100, 3)] for k, v in q.items()}
    data = {**q, 'w': W, 'h': H, 'pct': pct}
    with open(os.path.join(OUT, 'desk-screen.json'), 'w') as f:
        json.dump(data, f, indent=1)
    base = os.path.join(OUT, 'desk')
    print(gp.save_fit(im, base + '-2400.webp', 240), gp.save_fit(im.resize((1200, 675), Image.LANCZOS), base + '-1200.webp', 90))
    debug(im, q)
    print(json.dumps(data))
