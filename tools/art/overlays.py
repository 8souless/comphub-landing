"""overlay/grain.png (512 tile, transparent, ~4% noise, tileable by construction) and overlay/fog-strip.png (2400x600 transparent)."""
import os
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'public/media/overlay'); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(5)

def grain():
    n = rng.normal(0.5, 0.22, (512, 512)).clip(0, 1)
    v = ((n * 15).round() * 17).astype(np.uint8)  # 16 grey levels keeps the PNG small
    a = np.full((512, 512), int(0.04 * 255 * 2.2), np.uint8)  # ~4% net opacity of mean-grey noise
    Image.fromarray(np.dstack([v, a]), 'LA').save(os.path.join(OUT, 'grain.png'), optimize=True)

def fog():
    # wrap-padded blurred noise, horizontally tileable, soft vertical envelope
    W, H = 2400, 600
    base = rng.random((H // 6, W // 6)).astype(np.float32)
    im = Image.fromarray((base * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
    pad = Image.new('L', (W * 3, H)); [pad.paste(im, (W * i, 0)) for i in range(3)]
    pad = pad.filter(ImageFilter.GaussianBlur(38)).crop((W, 0, 2 * W, H))
    a = np.asarray(pad, np.float32) / 255
    a = np.clip((a - a.min()) / (a.max() - a.min()), 0, 1) ** 1.6
    ys = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    env = np.clip(np.sin(np.pi * ys), 0, 1) ** 1.5
    alpha = (a * env * 0.55 * 255).astype(np.uint8)
    rgb = np.zeros((H, W, 3), np.uint8); rgb[...] = (150, 185, 195)
    Image.fromarray(np.dstack([rgb, alpha]), 'RGBA').save(os.path.join(OUT, 'fog-strip.png'), optimize=True)

grain(); fog()
for f in ('grain.png', 'fog-strip.png'): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
