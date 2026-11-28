"""v3 material textures, all procedural and tileable by construction (periodic FFT noise, wrapped stamps).

  public/media/v3/texture/concrete.webp    1024, teal-ink concrete: 1/f cement mottling, sand aggregate, pits, form seams none
  public/media/v3/texture/paper.webp       1024, bone paper: soft cloud + short wrapped fibres + tooth
  public/media/v3/texture/glass-grain.png  1024, transparent fine grain for frosted glass (about 5 % opacity)
  public/media/v3/texture/topo.svg         512 unit tile of our own contour lines (periodic height field, marching squares)
  python tools/art/textures_v3.py"""
import io
import os

import numpy as np
from PIL import Image
from skimage import measure

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'public/media/v3/texture')
N = 1024
INK = np.array([11, 42, 51], np.float32)
BONE = np.array([236, 234, 228], np.float32)


def periodic_noise(rng: np.random.Generator, n: int, beta: float, lo: float = 0.0) -> np.ndarray:
    """1/f^beta noise via FFT (periodic, so it tiles seamlessly). lo removes frequencies below lo cycles/tile."""
    f = np.fft.fftfreq(n) * n
    r = np.sqrt(f[None, :] ** 2 + f[:, None] ** 2)
    amp = np.where(r > lo, 1 / np.maximum(r, 1) ** beta, 0)
    spec = np.fft.fft2(rng.normal(size=(n, n))) * amp
    x = np.real(np.fft.ifft2(spec))
    return (x - x.mean()) / (x.std() + 1e-9)


def wrapped_stamps(rng: np.random.Generator, n: int, count: int, rmin: float, rmax: float) -> np.ndarray:
    """Soft round pits placed with wrap-around so the tile stays seamless."""
    out = np.zeros((n, n), np.float32)
    yy, xx = np.mgrid[-8:9, -8:9]
    for _ in range(count):
        cx, cy, r = rng.integers(0, n), rng.integers(0, n), rng.uniform(rmin, rmax)
        k = np.clip(1 - np.sqrt(xx ** 2 + yy ** 2) / r, 0, 1) ** 0.7
        out[np.ix_((cy + np.arange(-8, 9)) % n, (cx + np.arange(-8, 9)) % n)] += k
    return np.clip(out, 0, 1)


def save_webp(a: np.ndarray, path: str, limit_kb: int) -> None:
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    for q in range(86, 40, -4):
        b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
        if b.tell() <= limit_kb * 1024:
            break
    open(path, 'wb').write(b.getvalue())
    print(os.path.basename(path), q, b.tell() // 1024, 'KB')


def concrete(rng: np.random.Generator) -> None:
    mottle = periodic_noise(rng, N, 1.6, lo=4)    # broad cement tone
    trowel = periodic_noise(rng, N, 0.8, lo=25)   # mid-scale float marks
    sand = periodic_noise(rng, N, 0.0, lo=250)    # fine sand tooth
    pits = wrapped_stamps(rng, N, 2200, 0.8, 2.6)  # air holes
    aggregate = wrapped_stamps(rng, N, 1600, 0.6, 1.6)  # pale grains
    light = 1 + 0.03 * mottle + 0.035 * trowel + 0.05 * sand - 0.32 * pits + 0.14 * aggregate
    tint = INK[None, None, :] * light[..., None] * 1.0 + np.array([3, 4, 4], np.float32) * mottle[..., None]
    save_webp(tint, os.path.join(OUT, 'concrete.webp'), 120)


def fibres(rng: np.random.Generator, count: int) -> np.ndarray:
    out = np.zeros((N, N), np.float32)
    for _ in range(count):
        x, y = rng.uniform(0, N, 2)
        ang, length, bend = rng.uniform(0, np.pi), rng.uniform(10, 46), rng.normal(0, 0.03)
        for t in range(int(length)):
            ang += bend
            x, y = x + np.cos(ang), y + np.sin(ang)
            out[int(y) % N, int(x) % N] += rng.uniform(0.4, 1.0)
    return np.clip(out, 0, 1)


def paper(rng: np.random.Generator) -> None:
    cloud = periodic_noise(rng, N, 1.4, lo=3)
    tooth = periodic_noise(rng, N, 0.0, lo=200)
    f = fibres(rng, 2600)
    f = np.real(np.fft.ifft2(np.fft.fft2(f) * np.fft.fft2(np.pad(np.ones((2, 2)) / 4, ((0, N - 2), (0, N - 2))))))
    light = 1 + 0.012 * cloud + 0.010 * tooth - 0.06 * f
    rgb = BONE[None, None, :] * light[..., None] + np.array([1.5, 1.0, -1.0], np.float32) * f[..., None] * 6
    save_webp(rgb, os.path.join(OUT, 'paper.webp'), 160)


def glass_grain(rng: np.random.Generator) -> None:
    # sparse specks (10 % of pixels, white or black, two opacity steps) keep the PNG small; white-noise is tileable
    u = rng.random((N, N))
    speck = u < 0.10
    v = np.where(rng.random((N, N)) < 0.5, 255, 0).astype(np.uint8) * speck
    alpha = np.where(speck, np.where(u < 0.035, 44, 26), 0).astype(np.uint8)
    Image.fromarray(np.dstack([v, alpha]), 'LA').save(os.path.join(OUT, 'glass-grain.png'), optimize=True)
    print('glass-grain.png', os.path.getsize(os.path.join(OUT, 'glass-grain.png')) // 1024, 'KB')


def topo_field(n: int, margin: int) -> np.ndarray:
    """Sum of sinusoids with integer cycles per tile -> exactly periodic height field, sampled with a margin."""
    rng = np.random.default_rng(73)
    t = (np.arange(-margin, n + margin) / n) * 2 * np.pi
    X, Y = np.meshgrid(t, t)
    h = np.zeros_like(X)
    for _ in range(14):
        kx, ky = rng.integers(-3, 4, 2)
        if kx == 0 and ky == 0:
            continue
        a = rng.uniform(0.4, 1.0) / np.hypot(kx, ky) ** 0.8
        h += a * np.sin(kx * X + ky * Y + rng.uniform(0, 2 * np.pi))
    return h


def topo_svg() -> None:
    n, m, step = 512, 24, 2  # tile units, margin, sample spacing in units
    h = topo_field(n // step, m // step)
    levels = np.linspace(h.min(), h.max(), 24)[1:-1]
    paths = []
    for lv in levels:
        for c in measure.find_contours(h, lv):
            c = measure.approximate_polygon(c, 0.35) * step - m
            if len(c) < 3:
                continue
            d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for y, x in c)
            paths.append(f'<path d="{d}"/>')
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" '
           'fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">'
           '<!-- CompHub topographic contour tile, procedural (tools/art/textures_v3.py), seamless on both axes -->'
           + ''.join(paths) + '</svg>\n')
    with open(os.path.join(OUT, 'topo.svg'), 'w') as f:
        f.write(svg)
    print('topo.svg', len(paths), 'paths', len(svg) // 1024, 'KB')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    concrete(np.random.default_rng(1))
    paper(np.random.default_rng(2))
    glass_grain(np.random.default_rng(3))
    topo_svg()
