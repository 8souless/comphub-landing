"""Faithful single-colour vector of the CH mark from public/media/brand/mark.png (256x263, alpha).

The mark is built from straight edges only, so: iso-0.5 contour of the alpha (8x cubic upsample, marching squares),
Douglas-Peucker to the true corners, near-vertical edges snapped exact. fill="currentColor", even-odd, so the thin
gaps between the facets of the C and the C/H seam stay open wherever the source alpha is below 50 %.
Writes public/brand/mark.svg and tools/art/raw/mark-{render,diff}.png.   python tools/art/mark_vector.py"""
import os
import subprocess

import numpy as np
from PIL import Image
from scipy import ndimage
from skimage import measure

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'public/media/brand/mark.png')
OUT = os.path.join(ROOT, 'public/brand/mark.svg')
RAW = os.path.join(ROOT, 'tools/art/raw')
UP = 8


def trace(alpha: np.ndarray, tol: float) -> list:
    h, w = alpha.shape
    up = np.pad(ndimage.zoom(alpha, UP, order=3), 2)
    polys = []
    for c in measure.find_contours(up, 0.5):
        c = (c - 2) * np.array([(h - 1) / (h * UP - 1), (w - 1) / (w * UP - 1)])  # back to pixel-centre index
        c = measure.approximate_polygon(c[:, ::-1] + 0.5, tol)  # +0.5: index i is the centre of SVG pixel [i, i+1]
        if len(c) >= 4 and abs(area(c)) > 2:
            polys.append(snap_vertical(c))
    return polys


def area(p: np.ndarray) -> float:
    return 0.5 * float(np.sum(p[:-1, 0] * p[1:, 1] - p[1:, 0] * p[:-1, 1]))


def snap_vertical(p: np.ndarray, deg: float = 2.0) -> np.ndarray:
    p = p.copy()
    for i in range(len(p) - 1):
        dx, dy = p[i + 1] - p[i]
        if np.hypot(dx, dy) > 4 and np.degrees(np.arctan2(abs(dx), abs(dy))) < deg:
            x = (p[i, 0] + p[i + 1, 0]) / 2; p[i, 0] = p[i + 1, 0] = x
        elif np.hypot(dx, dy) > 4 and np.degrees(np.arctan2(abs(dy), abs(dx))) < deg:  # H crossbar
            y = (p[i, 1] + p[i + 1, 1]) / 2; p[i, 1] = p[i + 1, 1] = y
    p[-1] = p[0]
    return p


def svg(polys: list, w: int, h: int) -> str:
    d = ' '.join('M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in p[:-1]) + ' Z' for p in polys)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" fill="currentColor">'
            f'<title>CompHub</title><path fill-rule="evenodd" d="{d}"/></svg>\n')


def render(path: str, out: str) -> None:
    js = "const s=require('sharp');s(process.argv[1]).png().toFile(process.argv[2]).then(()=>0)"
    subprocess.run(['node', '-e', js, path, out], check=True, cwd=ROOT)


if __name__ == '__main__':
    src = np.asarray(Image.open(SRC).convert('RGBA'), np.float64)[..., 3] / 255
    h, w = src.shape
    polys = trace(src, 0.55)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w').write(svg(polys, w, h))
    render(OUT, os.path.join(RAW, 'mark-render.png'))
    got = np.asarray(Image.open(os.path.join(RAW, 'mark-render.png')).convert('RGBA'), np.float64)[..., 3] / 255
    diff = np.abs(src - got)
    Image.fromarray((np.clip(diff * 4, 0, 1) * 255).astype(np.uint8)).save(os.path.join(RAW, 'mark-diff.png'))
    print('polys', len(polys), 'vertices', sum(len(p) for p in polys), 'mean alpha err', round(diff.mean(), 4),
          'IoU', round(((src > .5) & (got > .5)).sum() / ((src > .5) | (got > .5)).sum(), 4), 'bytes', os.path.getsize(OUT))
