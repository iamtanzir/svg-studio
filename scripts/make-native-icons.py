"""Generate native app icon sets (Android mipmaps + iOS AppIcon set)
from the master logo SVG. Requires: pip install resvg-py Pillow

Outputs (committed, copied into generated native projects by CI):
  mobile/icons/android/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher*.png
  mobile/icons/ios/AppIcon.appiconset/*.png + Contents.json
"""
import io
import json
import os

import resvg_py
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def master(size):
    svg = open(os.path.join(ROOT, "output", "logos", "svg-studio-logo.svg"), encoding="utf-8").read()
    png = resvg_py.svg_to_bytes(svg_string=svg, width=size, height=size)
    return Image.open(io.BytesIO(png)).convert("RGBA")


def save(img, rel):
    out = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.save(out)
    print(rel, img.size)


def circle_crop(img):
    mask = Image.new("L", img.size, 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([0, 0, img.size[0] - 1, img.size[1] - 1], fill=255)
    out = img.copy()
    out.putalpha(mask)
    return out


def main():
    src = master(1024)
    # Android launcher icons
    for name, size in [("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)]:
        img = src.resize((size, size), Image.LANCZOS)
        save(img, f"mobile/icons/android/mipmap-{name}/ic_launcher.png")
        save(circle_crop(img), f"mobile/icons/android/mipmap-{name}/ic_launcher_round.png")
    # iOS AppIcon set
    ios = [
        ("iphone", "20x20", 1), ("iphone", "20x20", 2), ("iphone", "20x20", 3),
        ("iphone", "29x29", 1), ("iphone", "29x29", 2), ("iphone", "29x29", 3),
        ("iphone", "40x40", 1), ("iphone", "40x40", 2), ("iphone", "40x40", 3),
        ("iphone", "60x60", 2), ("iphone", "60x60", 3),
        ("ipad", "20x20", 1), ("ipad", "20x20", 2),
        ("ipad", "29x29", 1), ("ipad", "29x29", 2),
        ("ipad", "40x40", 1), ("ipad", "40x40", 2),
        ("ipad", "76x76", 1), ("ipad", "76x76", 2),
        ("ipad", "83.5x83.5", 2),
        ("ios-marketing", "1024x1024", 1),
    ]
    images = []
    for idiom, size_name, scale in ios:
        pt = float(size_name.split("x")[0])
        px = int(round(pt * scale))
        # iOS requires no transparency: flatten on the tile dark colour
        img = src.resize((px, px), Image.LANCZOS).convert("RGBA")
        bg = Image.new("RGBA", (px, px), (13, 20, 36, 255))
        bg.alpha_composite(img)
        fname = f"Icon-App-{size_name}@{scale}x.png"
        save(bg.convert("RGB"), f"mobile/icons/ios/AppIcon.appiconset/{fname}")
        images.append({"filename": fname, "idiom": idiom, "scale": f"{scale}x", "size": size_name})
    contents = {"images": images, "info": {"author": "xcode", "version": 1}}
    out = os.path.join(ROOT, "mobile", "icons", "ios", "AppIcon.appiconset", "Contents.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump(contents, f, indent=2)
    print("mobile/icons/ios/AppIcon.appiconset/Contents.json")


if __name__ == "__main__":
    main()
