"""Composite a cut-out onto cyan, black and white for visual checks. usage: preview_bg.py in.webp out.png"""
import sys
from PIL import Image
o = Image.open(sys.argv[1]).convert('RGBA')
o = o.resize((o.width // 2, o.height // 2))
W = Image.new('RGB', (o.width * 3, o.height))
for i, c in enumerate([(25, 211, 255), (0, 0, 0), (255, 255, 255)]):
    bg = Image.new('RGBA', o.size, c + (255,))
    bg.alpha_composite(o)
    W.paste(bg.convert('RGB'), (i * o.width, 0))
W.save(sys.argv[2])
