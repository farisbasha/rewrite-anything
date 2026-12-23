# Writes the neutral pictures that stand in for the 13 pictures the original's index route hot-links from
# user-images.githubusercontent.com (a stage photograph and twelve third-party logos; see ../../../proof/PREREG.md): same file
# name, same format, same intrinsic size (an SVG keeps the width, height and viewBox attributes of the picture it replaces), a
# flat grey with a thin darker frame. Run once by a maintainer; the output is committed and pinned by sha256 in ../apply-placeholders.sh,
# so the proof never runs this. Usage: python3 make.py   (needs Pillow for the JPEG and the PNG)
import os

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
SVG = {
    "158298926-e45dafff-3544-4b69-96d6-d3bcc33fc76a.svg": ('height="24"', "0 0 659 165"),
    "157764397-ccd8ea10-b8aa-4772-a99b-35de937319e1.svg": ("", "0 0 273 84"),
    "157764395-137ec949-382c-43bd-a3c0-0cb8cb22e22d.svg": ('width="381.8515" height="180.60349"', "0 0 381.8515 180.60349"),
    "157764484-ad64a21a-d7fb-47e3-8669-ec046da20c1f.svg": ('width="450" height="144"', "0 0 450 144"),
    "157764276-a516a239-e377-4a20-b44a-0ac7b65c8c14.svg": ("", "0 0 262 33"),
    "157764454-48ac8c71-a2a9-4b5e-b19c-edef8b8953d6.svg": ("", "0 0 216 61.2"),
    "157772386-75444196-0604-4340-af28-53b236faa182.svg": ('width="122px" height="122px"', "0 0 122 122"),
    "157772447-00fccdce-9d12-46a3-8bb4-fac612cdc949.svg": ('width="165" height="165"', "0 0 165 165"),
    "157772934-ce0a943d-e9d0-40f8-97f3-f464c0811643.svg": ('width="210px" height="210px"', "0 0 210 210"),
    "157772990-3968ff7c-b551-4c55-a25c-046a32709a8e.svg": ("", "0 0 294.825 258.982"),
    "157773063-20a0ed64-b9f8-4e0b-9d1e-0b65a3d4a6db.svg": ('width="512" height="512"', "0 0 512 512"),
}
for name, (size, box) in SVG.items():
    w, h = box.split()[2:]
    attrs = f" {size}" if size else ""
    with open(os.path.join(HERE, name), "w", encoding="utf-8") as f:
        f.write(
            f'<svg xmlns="http://www.w3.org/2000/svg"{attrs} viewBox="{box}">'
            f'<rect x="0" y="0" width="{w}" height="{h}" fill="#d9d9d9" stroke="#8c8c8c" stroke-width="2"/></svg>\n'
        )
for name, (w, h), fmt in [
    ("157774694-99820c51-8165-4908-a031-34fc371ac0d6.jpg", (2400, 1600), "JPEG"),
    ("157772662-92b0dd3a-453f-4d18-b8be-9fa6efde52cf.png", (128, 128), "PNG"),
]:
    img = Image.new("RGB", (w, h), (217, 217, 217))
    ImageDraw.Draw(img).rectangle([0, 0, w - 1, h - 1], outline=(140, 140, 140), width=2)
    kw = {"quality": 90, "optimize": False, "progressive": False} if fmt == "JPEG" else {}
    img.save(os.path.join(HERE, name), fmt, **kw)
