"""Blur the menu boards in outlet photos, so no prices can be read on the site.

Corners are in pixels of the finished .webp in public/img/gallery/.
Add a new photo here if it shows a menu board.

Run once on freshly generated images: python scripts/blur_boards.py
"""
import os

from PIL import Image, ImageDraw, ImageFilter

GALLERY = os.path.join(os.path.dirname(__file__), "..", "public", "img", "gallery")

BOARDS = {
    "o1": [[(186, 590), (472, 592), (472, 686), (186, 684)]],
    "o3": [[(186, 590), (472, 592), (472, 686), (186, 684)]],
    "o5": [[(88, 0), (379, 0), (380, 220), (94, 126)]],
    "o10": [[(595, 260), (884, 188), (872, 403), (593, 381)]],
    "o11": [[(498, 372), (694, 292), (697, 562), (503, 536)]],
    "o13": [
        [(0, 338), (163, 392), (164, 499), (0, 506)],
        [(452, 376), (600, 365), (600, 418), (452, 424)],
    ],
    "o15": [[(352, 367), (616, 369), (617, 507), (352, 509)]],
    "o21": [[(162, 254), (603, 212), (608, 300), (168, 340)]],
}


def blur(name, path):
    im = Image.open(path).convert("RGB")
    mask = Image.new("L", im.size, 0)
    draw = ImageDraw.Draw(mask)
    for corners in BOARDS[name]:
        draw.polygon(corners, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(3))
    soft = im.filter(ImageFilter.GaussianBlur(9))
    Image.composite(soft, im, mask).save(path, "WEBP", quality=80, method=6)


if __name__ == "__main__":
    for name in BOARDS:
        blur(name, os.path.join(GALLERY, f"{name}.webp"))
    print("blurred", len(BOARDS), "photos")
