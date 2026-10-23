"""Build the project photo strip used in the email signature.

Usage: python3 scripts/email-strip.py OUT.jpg PHOTO1 PHOTO2 PHOTO3 PHOTO4
Makes a 1200x300 JPG (shown at 600x150 in email) of square center crops with
thin white gaps. Source files are only read, never renamed or changed.
Needs Pillow.
"""
import sys
from PIL import Image, ImageOps

TILE, GAP = 300, 6


def main(out, photos):
    n = len(photos)
    tile_w = (1200 - GAP * (n - 1)) // n
    strip = Image.new("RGB", (1200, TILE), "white")
    for i, path in enumerate(photos):
        img = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
        img = ImageOps.fit(img, (tile_w, TILE), Image.LANCZOS, centering=(0.5, 0.5))
        strip.paste(img, (i * (tile_w + GAP), 0))
    strip.save(out, "JPEG", quality=82, optimize=True, progressive=True)
    print(f"wrote {out}")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2:])
