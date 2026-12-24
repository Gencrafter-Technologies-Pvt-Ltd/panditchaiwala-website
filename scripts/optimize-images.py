"""Build the web-ready images in public/img from the raw brand assets.

Usage:  python scripts/optimize-images.py <assets-dir>
<assets-dir> holds: menu-images/ (product photos), live-site/ (gallery, hero, team, logo).
Raw files are not stored in the repo; only the optimised output is.
"""
import os, re, sys
from PIL import Image

src = sys.argv[1] if len(sys.argv) > 1 else r"D:/panditchai-assets"
out = os.path.join(os.path.dirname(__file__), "..", "public", "img")

def slug(name):
    name = os.path.splitext(name)[0].lower().replace("_", "-")
    return re.sub(r"[^a-z0-9-]+", "-", name).strip("-")

def save_webp(im, path, max_side, q):
    im = im.convert("RGB")
    im.thumbnail((max_side, max_side), Image.LANCZOS)
    im.save(path, "WEBP", quality=q, method=6)
    return os.path.getsize(path) // 1024

total = 0
# 1. product photos (square, dark backdrop)
d = os.path.join(src, "menu-images")
for f in sorted(os.listdir(d)):
    total += save_webp(Image.open(os.path.join(d, f)), os.path.join(out, "menu", slug(f) + ".webp"), 640, 84)
# 2. outlet gallery
d = os.path.join(src, "live-site", "gallery")
for f in sorted(os.listdir(d)):
    n = re.match(r"g(\d+)", f).group(1)
    total += save_webp(Image.open(os.path.join(d, f)), os.path.join(out, "gallery", f"g{n}.webp"), 1200, 80)
# 3. hero illustrations + team
for i, f in enumerate(["hero-chai-illustration.png", "hero-chai-illustration-2.png",
                       "hero-chai-illustration-3.png", "hero-chai-illustration-4.png"], 1):
    total += save_webp(Image.open(os.path.join(src, "live-site", f)), os.path.join(out, "brand", f"kulhad-art-{i}.webp"), 1400, 78)
for f in ["Arun-jain-Director.jpeg", "Prachi-Saini-CFO.jpeg"]:
    total += save_webp(Image.open(os.path.join(src, "live-site", "team", f)), os.path.join(out, "team", slug(f) + ".webp"), 720, 82)

# 4. logo: original (for light surfaces) + a light variant for dark surfaces.
#    Only the slate wordmark is recoloured to cream; orange, green and shape are untouched.
from PIL import ImageFilter
raw = Image.open(os.path.join(src, "live-site", "logo.png")).convert("RGBA")
# The supplied logo has a hard 1-bit edge (no anti-aliasing). Smooth the contour once
# at 4x, then store a 2x version so it stays crisp on retina screens.
import numpy as np
from scipy import ndimage
big = raw.resize((raw.width * 4, raw.height * 4), Image.NEAREST)
arr = np.array(big)
opaque = arr[..., 3] > 0
# give every transparent pixel the colour of its nearest opaque pixel, so smoothing the
# contour never pulls black into the edge
idx = ndimage.distance_transform_edt(~opaque, return_distances=False, return_indices=True)
arr[..., :3] = arr[idx[0], idx[1], :3]
big = Image.fromarray(arr, "RGBA")
mask = Image.fromarray(np.where(opaque, 255, 0).astype("uint8")).filter(ImageFilter.GaussianBlur(6)).point(lambda v: 255 if v > 127 else 0)
big.putalpha(mask)
logo = big.convert("RGBa").resize((raw.width * 2, raw.height * 2), Image.LANCZOS).convert("RGBA")
logo.save(os.path.join(out, "brand", "logo-dark.png"), optimize=True)
la = np.array(logo)
r, g, b_ = la[..., 0].astype(int), la[..., 1].astype(int), la[..., 2].astype(int)
keep = ((r > 190) & (g < 175) & (b_ < 130)) | (g > r + 25)      # orange wordmark parts + green leaf
la[..., :3] = np.where(keep[..., None], la[..., :3], np.array([255, 246, 234], dtype="uint8"))
logo = Image.fromarray(la, "RGBA")
logo.save(os.path.join(out, "brand", "logo-light.png"), optimize=True)

# 5. social card 1200x630
card = Image.new("RGB", (1200, 630), (20, 18, 19))
hero = Image.open(os.path.join(src, "menu-images", "Pandit_Chai_Special.jpg")).convert("RGB").resize((630, 630), Image.LANCZOS)
card.paste(hero, (600, 0))
lg = Image.open(os.path.join(out, "brand", "logo-light.png")).convert("RGBA"); lg = lg.resize((500, int(500 * logo.height / logo.width)), Image.LANCZOS)
card.paste(lg, (50, 215), lg)
card.save(os.path.join(out, "brand", "og.jpg"), quality=86)
print("done, ~", total, "KB of webp")


# ───────────────────────── 6. Dec 2026 supplement: real outlet photos, videos, Heera Saini ─────────────────────────
# Run with the folder that holds the unzipped "website images and details" package:
#   python scripts/optimize-images.py <assets-dir>     (looks for <assets-dir>/details-zip)
extra = os.path.join(src, "details-zip")
if os.path.isdir(extra):
    import glob, shutil, json
    from PIL import ImageOps
    from blur_boards import BOARDS, blur
    photos = sorted(glob.glob(os.path.join(extra, "outlet-images", "*.jpeg")))
    sizes = []
    for n, f in enumerate(photos, 1):
        im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
        p = os.path.join(out, "gallery", f"o{n}.webp")
        save_webp(im, p, 1200, 80)
        if f"o{n}" in BOARDS:
            blur(f"o{n}", p)  # menu boards show prices; the site shows none
        sizes.append((f"o{n}", *Image.open(p).size))
    json.dump(sizes, open(os.path.join(extra, "outlet_sizes.json"), "w"))
    hp = glob.glob(os.path.join(extra, "website images", "heera*"))
    if hp:
        save_webp(ImageOps.exif_transpose(Image.open(hp[0])), os.path.join(out, "team", "heera-saini.webp"), 720, 82)
    for n, v in enumerate(sorted(glob.glob(os.path.join(extra, "outlet-images", "*.mp4"))), 1):
        if n == 2:
            continue  # close-up of the menu board, with prices
        shutil.copyfile(v, os.path.join(out, "..", "video", f"outlet-{n}.mp4"))
        pj = os.path.join(extra, f"poster{n}.jpg")
        if os.path.exists(pj):
            save_webp(Image.open(pj), os.path.join(out, "video", f"outlet-{n}.webp"), 800, 80)
    print("supplement done:", len(photos), "photos")
