"""Cuts the Operator's upper body out of the hero hold frame, so the page can lay it over the CompHub lockup.

    python scripts/cut-hero-matte.py public/media/hero/hold.png              (writes into public/media/hero/)
    python scripts/cut-hero-matte.py hold.png --out some/dir --preview preview.png

PIL only (no numpy). The Operator is dark against a bright sky, so the cut is a luminance key:
  1. pixels darker than DARK inside the search box seed the mask;
  2. a closing (dilate, then erode) joins the seeds across the bright details on the jacket (logo, light, sleeve trim);
  3. only the region connected to the torso is kept, and enclosed holes are filled;
  4. a 1 px choke and a soft feather keep sky pixels out of the edge.
Writes operator-matte.webp (RGBA, only the search box, so it stays small) and prints the box in frame pixels; copy
those four numbers into CONFIG.intro.matteBox (src/scripts/config.ts) whenever the hold frame changes.
"""

import argparse
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

# Search box around the Operator's head and shoulders, in pixels of the 1280×720 hold frame (t = CONFIG.intro.hold).
BOX = (536, 120, 776, 330)
# A pixel inside the torso, in frame pixels: the connected region around it is the Operator.
TORSO = (640, 200)
DARK = 62  # luminance (0–255) below which a pixel counts as the Operator
CLOSE = 5  # closing filter size (odd); joins the dark seeds across small bright details
CHOKE = 3  # erosion filter size (odd) after the fill; 3 = 1 px
FEATHER = 0.8  # Gaussian blur radius of the alpha edge, px


def key(frame: Image.Image) -> Image.Image:
    crop = frame.crop(BOX).convert("L")
    seed = crop.point(lambda v: 255 if v < DARK else 0)
    closed = seed.filter(ImageFilter.MaxFilter(CLOSE)).filter(ImageFilter.MinFilter(CLOSE))

    # Keep the region connected to the torso: flood it with a marker value, then keep only that value.
    marked = closed.copy()
    ImageDraw.floodfill(marked, (TORSO[0] - BOX[0], TORSO[1] - BOX[1]), 128)
    figure = marked.point(lambda v: 255 if v == 128 else 0)

    # Fill enclosed holes: flood the background from the box edge; whatever it cannot reach belongs to the figure.
    # The box's bottom edge cuts through the body, so the flood starts from the top corners only.
    outside = figure.copy()
    for corner in ((0, 0), (outside.width - 1, 0)):
        if outside.getpixel(corner) == 0:
            ImageDraw.floodfill(outside, corner, 64)
    filled = outside.point(lambda v: 0 if v == 64 else 255)

    choked = filled.filter(ImageFilter.MinFilter(CHOKE))
    return choked.filter(ImageFilter.GaussianBlur(FEATHER))


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("hold", type=Path, help="hold frame, 1280×720")
    ap.add_argument("--out", type=Path, default=None, help="output folder (default: the hold frame's folder)")
    ap.add_argument("--preview", type=Path, default=None, help="optional preview: the cut over a magenta field")
    args = ap.parse_args()

    frame = Image.open(args.hold).convert("RGB")
    if frame.size != (1280, 720):
        print(f"expected a 1280×720 frame, got {frame.size[0]}×{frame.size[1]}", file=sys.stderr)
        return 1
    alpha = key(frame)
    cut = frame.crop(BOX).convert("RGBA")
    cut.putalpha(alpha)

    out_dir = args.out or args.hold.parent
    out_dir.mkdir(parents=True, exist_ok=True)
    target = out_dir / "operator-matte.webp"
    cut.save(target, "WEBP", quality=88, method=6, exact=True)
    print(f"{target.name}: {target.stat().st_size / 1e3:.0f} kB, box x={BOX[0]} y={BOX[1]} w={BOX[2] - BOX[0]} h={BOX[3] - BOX[1]}")

    if args.preview:
        field = Image.new("RGBA", cut.size, (255, 0, 255, 255))
        field.alpha_composite(cut)
        field.convert("RGB").resize((cut.width * 3, cut.height * 3), Image.NEAREST).save(args.preview)
        print(f"preview: {args.preview}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
