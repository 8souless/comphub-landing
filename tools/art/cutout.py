"""Operator cut-out from stills/command-room-1920.webp using rembg. Run with a Python that has rembg, Pillow, numpy, scipy-free."""
import sys
import numpy as np
from PIL import Image, ImageFilter
from rembg import new_session, remove

SRC = 'public/media/stills/command-room-1920.webp'
OUT = 'public/media/hero/operator-cutout.webp'
OUT_M = 'public/media/hero/operator-cutout-mobile.webp'
MODEL = sys.argv[1] if len(sys.argv) > 1 else 'isnet-general-use'

img = Image.open(SRC).convert('RGB')
# work on a crop around the subject so the model sees a tighter frame
box = (640, 40, 1300, 1040)
crop = img.crop(box)
sess = new_session(MODEL)
cut = remove(crop, session=sess, only_mask=True, post_process_mask=True)
a = cut.convert('L')
# sharpen the soft model mask: push mid values toward 0/1 around a 0.5 threshold
a = a.point(lambda v: 0 if v < 70 else (255 if v > 190 else int((v - 70) * 255 / 120)))
# fill enclosed holes (pocket highlights the model drops); real gaps stay open
from skimage.morphology import closing, disk, remove_small_holes
m = np.asarray(a) > 128
m = remove_small_holes(m, 350)
a = Image.fromarray(np.maximum(np.asarray(a), m.astype(np.uint8) * 255).astype(np.uint8))
# erode 1px, feather slightly
a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
rgb = np.asarray(crop, np.float32)
al = np.asarray(a, np.float32) / 255.0
# decontaminate: on the edge band pull colour toward interior colour (blur of opaque-weighted colour)
solid = (al > 0.98).astype(np.float32)
def blur(arr, r):
    return np.asarray(Image.fromarray(arr.astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32)
num = np.stack([blur(rgb[..., c] * solid, 4) for c in range(3)], -1)
den = blur(solid * 255, 4)[..., None] / 255.0 + 1e-4
interior = num / den
edge = ((al > 0.02) & (al < 0.98))[..., None]
w = 0.75
rgb2 = np.where(edge, rgb * (1 - w) + interior * w, rgb)
out = Image.fromarray(np.dstack([np.clip(rgb2, 0, 255), al * 255]).astype(np.uint8), 'RGBA')
bb = out.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
out = out.crop(bb)
print('bbox in crop', bb, 'size', out.size)
W = 700
big = out.resize((W, round(out.height * W / out.width)), Image.LANCZOS)
q = 82
while True:
    big.save(OUT, 'WEBP', quality=q, method=6, alpha_quality=90)
    import os
    if os.path.getsize(OUT) <= 300_000 or q <= 50:
        break
    q -= 6
sm = out.resize((420, round(out.height * 420 / out.width)), Image.LANCZOS)
sm.save(OUT_M, 'WEBP', quality=80, method=6, alpha_quality=90)
print(MODEL, big.size, os.path.getsize(OUT), os.path.getsize(OUT_M), 'q', q)
