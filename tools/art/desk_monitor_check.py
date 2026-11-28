"""Overlay the DESK_MONITOR quad on desk.webp. usage: desk_monitor_check.py out.png  (corners in px below)"""
import sys
from PIL import Image, ImageDraw
Q = [(127, 167), (716, 204), (719, 466), (124, 487)]  # tl tr br bl
im = Image.open('public/media/desk/desk.webp').convert('RGBA')
ov = Image.new('RGBA', im.size, (0, 0, 0, 0))
ImageDraw.Draw(ov).polygon(Q, fill=(255, 40, 200, 200))
im.alpha_composite(ov)
im.convert('RGB').crop((60, 120, 800, 540)).save(sys.argv[1])
