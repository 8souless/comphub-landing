"""Replace the AI-generated "CH 7" lettering on the Operator's back (05 rooftop framing) with the real CH mark.

  python tools/film/patch_back_mark.py in.png out.png [--box x0 y0 x1 y1] [--center cx cy] [--width w]

Letters are found as bright pixels inside --box, removed by normalized-convolution fill from the surrounding
fabric, then assets/brand/CH-mark-transparent.png is composited (slightly dimmed and softened to sit in the frame).
"""
import argparse
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageFilter

MARK = 'assets/brand/CH-mark-transparent.png'


def fill(img, mask, radius):
    a = np.asarray(img).astype(np.float32)
    keep = (~mask).astype(np.float32)
    out = a.copy()
    for r in (radius, radius * 2, radius * 4):
        num = np.stack([gaussian_filter(a[..., c] * keep, r) for c in range(3)], -1)
        den = gaussian_filter(keep, r)[..., None]
        est = num / np.maximum(den, 1e-4)
        out[mask] = est[mask]
        break
    rng = np.random.default_rng(0)
    out[mask] += rng.normal(0, 2.0, (mask.sum(), 3))
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def main():
    p = argparse.ArgumentParser()
    p.add_argument('src'); p.add_argument('dst')
    p.add_argument('--box', type=int, nargs=4, default=[875, 292, 1002, 388])
    p.add_argument('--center', type=int, nargs=2, default=[928, 350])
    p.add_argument('--width', type=int, default=78)
    p.add_argument('--thresh', type=int, default=95)
    a = p.parse_args()
    img = Image.open(a.src).convert('RGB')
    arr = np.asarray(img).astype(np.int32)
    lum = arr.mean(-1)
    x0, y0, x1, y1 = a.box
    m = np.zeros(lum.shape, bool)
    m[y0:y1, x0:x1] = lum[y0:y1, x0:x1] > a.thresh
    mimg = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
    m = np.asarray(mimg) > 0
    out = fill(img, m, 6)
    mark = Image.open(MARK).convert('RGBA')
    bb = mark.getbbox(); mark = mark.crop(bb)
    h = round(mark.height * a.width / mark.width)
    mark = mark.resize((a.width, h), Image.LANCZOS)
    rgb = Image.eval(mark.convert('RGB'), lambda v: int(v * 0.82))
    alpha = mark.split()[3].point(lambda v: int(v * 0.95))
    mark = Image.merge('RGBA', (*rgb.split(), alpha)).filter(ImageFilter.GaussianBlur(0.7))
    out = out.convert('RGBA')
    out.alpha_composite(mark, (a.center[0] - a.width // 2, a.center[1] - h // 2))
    out.convert('RGB').save(a.dst)
    print('patched', a.dst, 'mask px', int(m.sum()))


if __name__ == '__main__':
    main()
