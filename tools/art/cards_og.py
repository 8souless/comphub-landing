"""Card crops (720x820) and the OG image (1200x630) from shipped stills."""
import os
from PIL import Image

M = 'public/media'
CARD_W, CARD_H = 720, 820


def crop_card(src, center_x, out, y0=0, scale=1.0):
    im = Image.open(f'{M}/{src}').convert('RGB')
    h = round((im.height - y0) / scale)
    w = round(h * CARD_W / CARD_H)
    x0 = min(max(0, center_x - w // 2), im.width - w)
    c = im.crop((x0, y0, x0 + w, y0 + h)).resize((CARD_W, CARD_H), Image.LANCZOS)
    path = f'{M}/cards/{out}.webp'
    for q in range(84, 40, -6):
        c.save(path, 'WEBP', quality=q, method=6)
        if os.path.getsize(path) <= 120_000:
            break
    print(path, os.path.getsize(path))


os.makedirs(f'{M}/cards', exist_ok=True)
crop_card('stills/command-room-1920.webp', 960, 'tournaments')
crop_card('desk/desk.webp', 420, 'watch')
crop_card('hero/hold.webp', 640, 'maps')
crop_card('hero/poster.webp', 640, 'teams')

# OG: command room still, dark gradient, CH lockup bottom-left
og = Image.open(f'{M}/stills/command-room-1920.webp').convert('RGBA')
og = og.crop((0, 36, 1920, 36 + 1008)).resize((1200, 630), Image.LANCZOS)
grad = Image.new('RGBA', og.size)
px = grad.load()
for y in range(og.height):
    for x in range(og.width):
        a = int(min(255, max(0, (y / og.height - 0.35) * 330) + max(0, (0.5 - x / og.width)) * 110))
        px[x, y] = (4, 8, 14, min(235, a))
og.alpha_composite(grad)
lock = Image.open(f'{M}/brand/lockup.png').convert('RGBA')
lw = 300
lock = lock.resize((lw, round(lock.height * lw / lock.width)), Image.LANCZOS)
og.alpha_composite(lock, (56, og.height - lock.height - 48))
os.makedirs(f'{M}/og', exist_ok=True)
path = f'{M}/og/og-1200x630.jpg'
for q in range(88, 50, -5):
    og.convert('RGB').save(path, 'JPEG', quality=q, optimize=True, progressive=True)
    if os.path.getsize(path) <= 150_000:
        break
print(path, os.path.getsize(path))
