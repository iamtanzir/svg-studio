"""Generate app icons (PWA + desktop) from the master logo SVG.

Requires: pip install resvg-py Pillow
Source: output/logos/svg-studio-logo.svg (512 tile logo)
Outputs: icons/icon-192.png, icons/icon-512.png, icons/icon-maskable-512.png,
         icons/apple-touch-icon.png, desktop/build/icon.png, desktop/build/icon.ico
"""
import io
import os

import resvg_py
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def render(size):
    svg = open(os.path.join(ROOT, "output", "logos", "svg-studio-logo.svg"), encoding="utf-8").read()
    png = resvg_py.svg_to_bytes(svg_string=svg, width=size, height=size)
    return Image.open(io.BytesIO(png)).convert("RGBA")


def save(img, rel):
    out = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.save(out)
    print(rel, img.size)


def main():
    save(render(192), "icons/icon-192.png")
    img512 = render(512)
    save(img512, "icons/icon-512.png")
    save(render(180), "icons/apple-touch-icon.png")
    # Maskable: logo padded on the dark tile colour so any crop stays safe.
    canvas = Image.new("RGBA", (512, 512), (13, 20, 36, 255))
    inner = img512.resize((410, 410))
    canvas.paste(inner, (51, 51), inner)
    save(canvas, "icons/icon-maskable-512.png")
    save(img512, "desktop/build/icon.png")
    ico = os.path.join(ROOT, "desktop", "build", "icon.ico")
    img512.save(ico, format="ICO", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    print("desktop/build/icon.ico")
    icns = os.path.join(ROOT, "desktop", "build", "icon.icns")
    img512.save(icns, format="ICNS", sizes=[(16, 16), (32, 32), (64, 64), (128, 128), (256, 256), (512, 512)])
    print("desktop/build/icon.icns")


if __name__ == "__main__":
    main()
