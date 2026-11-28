"""Faithful vector redraw of The Last Safe mark from the only copy, public/media/brand/tls.webp (256 px).

Nothing is redesigned: every shape is measured from the raster.
  - circle: weighted least-squares circle fit on the ring pixels; stroke width = integrated coverage across the ring
  - flight path: weighted PCA line fit, two segments (the text block hides the middle), ends measured from coverage
  - letters, plane, stars: sub-pixel iso-0.5 contours of the lime coverage (8x cubic upsample, marching squares),
    simplified; near-axis letter edges snapped straight; stars refitted as regular five-point stars
  - topo background: centre-lines of the dim contour strokes (skeleton of the 4x upsample), own group id="topo"
Outputs public/media/brand/tls.svg, tls-mark.svg (lime only, transparent), tls-2048.png (via sharp) and the
comparison images tools/art/raw/tls-{render256,diff}.png.   python tools/art/tls_vector.py"""
import json
import os
import subprocess

import numpy as np
from PIL import Image
from scipy import ndimage
from skimage import measure, morphology

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'public/media/brand/tls.webp')
BRAND = os.path.join(ROOT, 'public/media/brand')
RAW = os.path.join(ROOT, 'tools/art/raw')
UP = 8


def load() -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    a = np.asarray(Image.open(SRC).convert('RGB'), np.float64)
    lime = np.median(a[a[..., 1] > 235], 0)
    luma = a @ np.array([0.299, 0.587, 0.114])  # luma: WebP 4:2:0 smears chroma on 1 px lines, luma survives
    cov = np.clip(luma / (lime @ np.array([0.299, 0.587, 0.114])), 0, 1)
    return a, lime, cov


def fit_circle(cov: np.ndarray) -> dict:
    yy, xx = np.mgrid[:256, :256]
    r0 = np.hypot(xx - 128, yy - 128)
    band = (np.abs(r0 - 100) < 7) & (cov > 0.35)
    w, x, y = cov[band], xx[band].astype(float), yy[band].astype(float)
    A = np.c_[2 * x, 2 * y, np.ones_like(x)]
    sol = np.linalg.lstsq(A * w[:, None], (x ** 2 + y ** 2) * w, rcond=None)[0]
    cx, cy = sol[0], sol[1]
    r = np.sqrt(sol[2] + cx ** 2 + cy ** 2)
    rr = np.hypot(xx - cx, yy - cy)
    ring = np.abs(rr - r) < 3
    # stroke width = coverage summed across the ring, averaged over the ring length (topo lines excluded by median)
    angles = np.arctan2(yy - cy, xx - cx)[ring]
    bins = np.digitize(angles, np.linspace(-np.pi, np.pi, 181))
    widths = np.bincount(bins, cov[ring] * (cov[ring] > 0.12)) / np.maximum(np.bincount(bins), 1) * 6
    return dict(cx=cx, cy=cy, r=r, w=float(np.median(widths[widths > 0])))


def fit_line(cov: np.ndarray, circle: dict, text_box: tuple) -> dict:
    yy, xx = np.mgrid[:256, :256]
    p0, p1 = np.array([9.0, 229.0]), np.array([212.0, 28.0])
    d = (p1 - p0) / np.linalg.norm(p1 - p0); nrm = np.array([-d[1], d[0]])
    dist = (xx - p0[0]) * nrm[0] + (yy - p0[1]) * nrm[1]
    rr = np.hypot(xx - circle['cx'], yy - circle['cy'])
    x0, y0, x1, y1 = text_box
    keep = (np.abs(dist) < 3) & (cov > 0.3) & (np.abs(rr - circle['r']) > 3) & ~((xx > x0 - 4) & (xx < x1 + 4) & (yy > y0 - 4) & (yy < y1 + 4))
    keep &= (xx < 200)  # stay off the plane
    w, x, y = cov[keep], xx[keep].astype(float), yy[keep].astype(float)
    m = np.array([np.average(x, weights=w), np.average(y, weights=w)])
    C = np.cov(np.c_[x - m[0], y - m[1]].T, aweights=w)
    ev, evec = np.linalg.eigh(C)
    d = evec[:, 1] * np.sign(evec[0, 1])
    nrm = np.array([-d[1], d[0]])
    t = (xx - m[0]) * d[0] + (yy - m[1]) * d[1]
    s = (xx - m[0]) * nrm[0] + (yy - m[1]) * nrm[1]
    in_text = (xx > x0 - 1) & (xx < x1 + 1) & (yy > y0 - 1) & (yy < y1 + 1)
    on = (np.abs(s) < 2.5) & (np.abs(rr - circle['r']) > 3) & ~in_text
    prof = cov * on
    tvals = np.arange(-240, 240, 0.5)
    lin = np.array([prof[(np.abs(t - tv) < 0.5)].sum() for tv in tvals])  # coverage in a 1 px slab = stroke width
    body = lin[(lin > 0.3) & (lin < 4)]
    width = float(np.median(body))
    present = lin > 0.5 * width
    segs, start = [], None
    for tv, p in zip(tvals, present):
        if p and start is None:
            start = tv
        if not p and start is not None:
            segs.append([start, tv]); start = None
    merged = []
    for s_ in segs:  # bridge the short gaps where the ring crossing was masked out
        if merged and s_[0] - merged[-1][1] < 9:
            merged[-1][1] = s_[1]
        else:
            merged.append(s_)
    segs = [(a_ + 0.25, b_ - 0.25) for a_, b_ in merged if b_ - a_ > 6]
    return dict(m=m.tolist(), d=d.tolist(), width=width, segs=segs)


def masked_cov(cov: np.ndarray, circle: dict, line: dict) -> np.ndarray:
    yy, xx = np.mgrid[:256, :256]
    rr = np.hypot(xx - circle['cx'], yy - circle['cy'])
    m, d = np.array(line['m']), np.array(line['d'])
    s = (xx - m[0]) * -d[1] + (yy - m[1]) * d[0]
    out = cov.copy()
    out[np.abs(rr - circle['r']) < circle['w'] / 2 + 1.6] = 0
    out[(np.abs(s) < line['width'] / 2 + 1.6) & ((xx < 78) | ((yy < 64) & (xx < 197)))] = 0
    return out


def contours(field: np.ndarray, tol: float) -> list:
    up = ndimage.zoom(field, UP, order=3)
    up = np.pad(up, 2)
    res = []
    for c in measure.find_contours(up, 0.5):
        c = (c - 2) * 255 / (256 * UP - 1)  # zoom maps output j -> input index j*255/(N-1); index i = pixel centre
        c = c[:, ::-1]
        c = measure.approximate_polygon(c, tol)
        if len(c) >= 4:
            res.append(c)
    return res


def snap_axes(poly: np.ndarray, deg: float = 2.5) -> np.ndarray:
    """Make near-vertical / near-horizontal edges exact (letters are drawn on a grid)."""
    p = poly.copy()
    for _ in range(2):
        for i in range(len(p) - 1):
            dx, dy = p[i + 1] - p[i]
            if np.hypot(dx, dy) < 3.0:
                continue
            ang = np.degrees(np.arctan2(abs(dy), abs(dx)))
            if ang > 90 - deg:
                x = (p[i, 0] + p[i + 1, 0]) / 2; p[i, 0] = p[i + 1, 0] = x
            elif ang < deg:
                y = (p[i, 1] + p[i + 1, 1]) / 2; p[i, 1] = p[i + 1, 1] = y
        p[-1] = p[0]
    return sharpen_corners(p)


def sharpen_corners(p: np.ndarray, max_span: float = 0.7) -> np.ndarray:
    """Anti-aliasing rounds the grid corners of the letters; where a horizontal and a vertical edge (each >= 3 px)
    meet through a short run of small segments, replace that run with the exact corner point."""
    q = p[:-1]
    n = len(q)
    def kind(i: int) -> str:
        a, b = q[i], q[(i + 1) % n]
        if np.hypot(*(b - a)) < 3.0:
            return ''
        return 'v' if abs(a[0] - b[0]) < 1e-6 else ('h' if abs(a[1] - b[1]) < 1e-6 else '')
    long_edges = [i for i in range(n) if kind(i)]
    drop, add = set(), {}
    for k, i in enumerate(long_edges):
        j = long_edges[(k + 1) % len(long_edges)]
        if {kind(i), kind(j)} != {'h', 'v'}:
            continue
        run = [(i + 1 + s) % n for s in range((j - i) % n)]  # vertices q[i+1] .. q[j]
        if len(run) < 2 or np.hypot(*(q[j] - q[run[0]])) > max_span * 2:
            continue
        corner = np.array([q[i][0], q[j][1]]) if kind(i) == 'v' else np.array([q[j][0], q[i][1]])
        add[run[0]] = corner
        drop.update(run[1:])
    out = [add.get(i, q[i]) for i in range(n) if i not in drop or i in add]
    out = np.array(out)
    return round_curves(np.vstack([out, out[:1]]))


def letter_outline(fine: np.ndarray, line_tol: float = 0.32, min_line: float = 6.0) -> np.ndarray:
    """Straight parts become exact lines, curved parts keep the fine trace (then rounded by round_curves).
    Douglas-Peucker returns a subset of its input, so each coarse edge maps back to a run of fine points."""
    coarse = measure.approximate_polygon(fine, line_tol)
    idx = [int(np.flatnonzero(np.all(np.isclose(fine, v), axis=1))[0]) for v in coarse]
    pts = []
    for k in range(len(idx) - 1):
        a, b = idx[k], idx[k + 1]
        pts.append(fine[a])
        dx, dy = np.abs(fine[b] - fine[a])
        length = np.hypot(dx, dy)
        axis = np.degrees(np.arctan2(min(dx, dy), max(dx, dy))) < 4.0
        if not ((axis and length >= 2.0) or length >= min_line):  # short diagonal facets are really curves
            pts.extend(fine[a + 1:b])
    pts = np.array(pts)
    return snap_axes(np.vstack([pts, pts[:1]]), 4.0)


def round_curves(p: np.ndarray, iters: int = 2, long_edge: float = 2.0) -> np.ndarray:
    """Chaikin on the curved parts only: vertices that end a long straight edge stay fixed (stems, bars, the
    diagonals of A stay straight and corners stay sharp); chains of short segments (the bowls of S) get rounded."""
    q = [tuple(v) for v in p[:-1]]
    hard = [False] * len(q)
    for i in range(len(q)):
        a, b = np.array(q[i]), np.array(q[(i + 1) % len(q)])
        dx, dy = np.abs(b - a)
        axis = min(dx, dy) < 1e-6  # exact after snap_axes
        if (axis and np.hypot(dx, dy) >= long_edge) or np.hypot(dx, dy) >= 6.0:
            hard[i] = hard[(i + 1) % len(q)] = True
    for _ in range(iters):
        nq, nh = [], []
        for i in range(len(q)):
            a, b = np.array(q[i]), np.array(q[(i + 1) % len(q)])
            ha, hb = hard[i], hard[(i + 1) % len(q)]
            nq.append(tuple(a) if ha else tuple(0.75 * a + 0.25 * b)); nh.append(ha)
            if not (ha and hb):
                nq.append(tuple(b) if hb else tuple(0.25 * a + 0.75 * b)); nh.append(hb)
        q, hard = nq, nh
    out = []
    for v in q:  # drop consecutive duplicates from fixed vertices
        if not out or np.hypot(v[0] - out[-1][0], v[1] - out[-1][1]) > 1e-6:
            out.append(v)
    arr = np.array(out)
    return np.vstack([arr, arr[:1]])


def regular_star(poly: np.ndarray) -> np.ndarray:
    c = poly[:-1].mean(0)
    d = np.hypot(*(poly[:-1] - c).T)
    tip = poly[:-1][np.argmax(d)]
    R = float(np.sort(d)[-5:].mean()); ri = float(np.sort(d)[:5].mean())
    a0 = np.arctan2(tip[1] - c[1], tip[0] - c[0])
    step = 2 * np.pi / 5  # both stars stand upright in the source: snap the tip to straight up
    a0 = -np.pi / 2 + np.round((a0 + np.pi / 2) / step) * step
    def star(scale: float) -> np.ndarray:
        pts = [(c[0] + scale * (R if k % 2 == 0 else ri) * np.cos(a0 + k * np.pi / 5), c[1] + scale * (R if k % 2 == 0 else ri) * np.sin(a0 + k * np.pi / 5)) for k in range(10)]
        return np.array(pts + [pts[0]])
    s = np.sqrt(abs(poly_area(poly)) / abs(poly_area(star(1.0))))  # same ink area as the traced star
    return star(s)


def poly_area(p: np.ndarray) -> float:
    return 0.5 * float(np.sum(p[:-1, 0] * p[1:, 1] - p[1:, 0] * p[:-1, 1]))


def chaikin(p: np.ndarray, closed: bool, n: int = 2) -> np.ndarray:
    for _ in range(n):
        q = p[:-1] if closed else p
        a, b = q, np.roll(q, -1, 0)
        pts = np.empty((2 * len(q), 2)); pts[0::2] = 0.75 * a + 0.25 * b; pts[1::2] = 0.25 * a + 0.75 * b
        if not closed:
            pts = np.vstack([p[0], pts[:-2], p[-1]])
        p = np.vstack([pts, pts[:1]]) if closed else pts
    return p
    return np.array(pts + [pts[0]])


def path_d(polys: list) -> str:
    return ' '.join('M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in p[:-1]) + ' Z' for p in polys)


def topo_paths(a: np.ndarray, solid: np.ndarray) -> tuple[str, str]:
    g = a[..., 1]
    lines = np.clip((g - 6) / 26, 0, 1) * ~ndimage.binary_dilation(solid, iterations=2)
    up = ndimage.zoom(lines, 4, order=3)
    sk = morphology.skeletonize(up > 0.45)
    sk = morphology.remove_small_objects(sk, max_size=12, connectivity=2)
    # walk skeleton pixels into polylines
    pts = set(zip(*np.nonzero(sk)))
    nb = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    def neigh(p): return [(p[0] + dy, p[1] + dx) for dy, dx in nb if (p[0] + dy, p[1] + dx) in pts]
    ends = [p for p in pts if len(neigh(p)) == 1]
    seen, polys = set(), []
    for start in ends + list(pts):
        if start in seen:
            continue
        chain, cur = [start], start; seen.add(start)
        while True:
            nxt = [q for q in neigh(cur) if q not in seen]
            if not nxt:
                break
            cur = nxt[0]; seen.add(cur); chain.append(cur)
        if len(chain) > 6:
            c = np.array(chain, float)[:, ::-1] * 255 / 1023
            c = ndimage.gaussian_filter1d(c, 2.5, axis=0, mode='nearest')  # remove skeleton stair-steps
            polys.append(chaikin(measure.approximate_polygon(c, 0.08), False))
    colour = np.median(a[(g > 24) & (g < 45) & ~ndimage.binary_dilation(solid, iterations=3)], 0)
    d = ' '.join('M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in p) for p in polys if len(p) > 1)
    return d, '#%02x%02x%02x' % tuple(int(v) for v in colour)


def build() -> dict:
    a, lime, cov = load()
    circle = fit_circle(cov)
    text_box = (79, 63, 178, 184)
    line = fit_line(cov, circle, text_box)
    field = masked_cov(cov, circle, line)
    polys = contours(field, 0.12)
    letters, plane, stars = [], [], []
    for p in polys:
        cx, cy = p[:, 0].mean(), p[:, 1].mean()
        if cy > 186:
            stars.append(regular_star(p))
        elif cx > 195 and cy < 40:
            plane.append(chaikin(measure.approximate_polygon(p, 0.08), True, 1))
        elif text_box[0] - 3 < cx < text_box[2] + 3 and text_box[1] - 3 < cy < text_box[3] + 3:
            letters.append(letter_outline(p))
    solid = cov > 0.5
    topo_d, topo_col = topo_paths(a, solid)
    return dict(lime='#%02x%02x%02x' % tuple(int(v) for v in lime), bg='#%02x%02x%02x' % tuple(int(v) for v in np.median(a[cov < 0.04], 0)),
                circle=circle, line=line, letters=letters, plane=plane, stars=stars, topo_d=topo_d, topo_col=topo_col)


def svg(g: dict, background: bool, topo_width: float) -> str:
    c, ln = g['circle'], g['line']
    m, d, w = np.array(ln['m']), np.array(ln['d']), ln['width']
    segs = ''.join(f'<line x1="{(m + d * s0)[0]:.2f}" y1="{(m + d * s0)[1]:.2f}" x2="{(m + d * s1)[0]:.2f}" y2="{(m + d * s1)[1]:.2f}"/>' for s0, s1 in ln['segs'])
    parts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">',
             '<title>The Last Safe</title>']
    if background:
        parts += [f'<rect id="bg" width="256" height="256" fill="{g["bg"]}"/>',
                  f'<g id="topo" transform="translate(0.5 0.5)" fill="none" stroke="{g["topo_col"]}" stroke-width="{topo_width}" stroke-linecap="round" stroke-linejoin="round"><path d="{g["topo_d"]}"/></g>']
    parts += [f'<g id="mark" transform="translate(0.5 0.5)" fill="{g["lime"]}">',
              f'<circle id="ring" cx="{c["cx"]:.2f}" cy="{c["cy"]:.2f}" r="{c["r"]:.2f}" fill="none" stroke="{g["lime"]}" stroke-width="{c["w"]:.2f}"/>',
              f'<g id="flight-path" stroke="{g["lime"]}" stroke-width="{w:.2f}" stroke-linecap="butt">{segs}</g>',
              f'<path id="plane" d="{path_d(g["plane"])}"/>',
              f'<path id="wordmark" fill-rule="evenodd" d="{path_d(g["letters"])}"/>',
              f'<path id="stars" d="{path_d(g["stars"])}"/>', '</g></svg>\n']
    return '\n'.join(parts)


def render(svg_path: str, out: str, size: int) -> None:
    js = ("const s=require('sharp');s(process.argv[1],{density:72*%d/256}).resize(%d,%d).png().toFile(process.argv[2]).then(()=>0)" % (size, size, size))
    subprocess.run(['node', '-e', js, svg_path, out], check=True, cwd=ROOT)


def compare(render_path: str) -> float:
    a = np.asarray(Image.open(SRC).convert('RGB'), np.float64)
    b = np.asarray(Image.open(render_path).convert('RGB'), np.float64)
    diff = np.abs(a - b).mean(2)
    Image.fromarray(np.clip(diff * 4, 0, 255).astype(np.uint8)).save(os.path.join(RAW, 'tls-diff.png'))
    return float(diff.mean())


def luma(x: np.ndarray) -> np.ndarray:
    return x @ np.array([0.299, 0.587, 0.114])


def zone_sums(img: np.ndarray, g: dict) -> tuple[float, float, float]:
    """Luma integrated over the ring band, the flight-path band and the topo-only area (same masks for both images)."""
    yy, xx = np.mgrid[:256, :256]
    c, ln = g['circle'], g['line']
    rr = np.hypot(xx - c['cx'], yy - c['cy'])
    m, d = np.array(ln['m']), np.array(ln['d'])
    s = (xx - m[0]) * -d[1] + (yy - m[1]) * d[0]
    t = (xx - m[0]) * d[0] + (yy - m[1]) * d[1]
    ring = (np.abs(rr - c['r']) < 2.5) & (np.abs(s) > 4)
    line = (np.abs(s) < 2.5) & (np.abs(rr - c['r']) > 4) & (((t > ln['segs'][0][0] + 2) & (t < ln['segs'][0][1] - 2)) | ((t > ln['segs'][1][0] + 2) & (t < ln['segs'][1][1] - 8)))
    src = np.asarray(Image.open(SRC).convert('RGB'), np.float64)
    topo = ~ndimage.binary_dilation(src[..., 1] > 120, iterations=3)
    Y = luma(img)
    return Y[ring].sum(), Y[line].sum(), Y[topo].mean()


def calibrate(g: dict) -> float:
    """Match stroke weights to the source by luma (anti-aliasing and WebP chroma loss make direct width reads biased)."""
    src = np.asarray(Image.open(SRC).convert('RGB'), np.float64)
    target = zone_sums(src, g)
    tw = 0.9
    for _ in range(3):
        open(os.path.join(BRAND, 'tls.svg'), 'w').write(svg(g, True, tw))
        render(os.path.join(BRAND, 'tls.svg'), os.path.join(RAW, 'tls-render256.png'), 256)
        got = zone_sums(np.asarray(Image.open(os.path.join(RAW, 'tls-render256.png')).convert('RGB'), np.float64), g)
        g['circle']['w'] *= target[0] / got[0]
        g['line']['width'] *= target[1] / got[1]
        tw *= (target[2] / got[2]) ** 0.8
        print('calibrate', [round(x, 1) for x in target], [round(x, 1) for x in got])
    return round(tw, 3)


if __name__ == '__main__':
    g = build()
    tw = calibrate(g)
    open(os.path.join(BRAND, 'tls.svg'), 'w').write(svg(g, True, tw))
    open(os.path.join(BRAND, 'tls-mark.svg'), 'w').write(svg(g, False, tw))
    render(os.path.join(BRAND, 'tls.svg'), os.path.join(RAW, 'tls-render256.png'), 256)
    render(os.path.join(BRAND, 'tls.svg'), os.path.join(BRAND, 'tls-2048.png'), 2048)
    err = compare(os.path.join(RAW, 'tls-render256.png'))
    print(json.dumps({'lime': g['lime'], 'bg': g['bg'], 'topo': g['topo_col'], 'circle': g['circle'], 'line_w': g['line']['width'],
                      'segs': g['line']['segs'], 'letters': len(g['letters']), 'plane': len(g['plane']), 'stars': len(g['stars']),
                      'mean_abs_err': round(err, 2)}, default=float))
