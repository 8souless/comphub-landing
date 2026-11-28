"""Contact sheet: python contact.py <dir> <out.png> name... (images named <dir>/<name>.<ext>)"""
import sys
from PIL import Image, ImageDraw
d, out, *names = sys.argv[1:]
import glob, os
W = Image.new('RGB', (1600, 450 * ((len(names) + 1) // 2)), (20, 20, 20))
for i, n in enumerate(names):
    f = glob.glob(os.path.join(d, n + '*'))[0]
    im = Image.open(f).convert('RGB').resize((800, 450))
    ImageDraw.Draw(im).text((10, 10), n, fill=(255, 255, 255))
    W.paste(im, ((i % 2) * 800, (i // 2) * 450))
W.save(out)
