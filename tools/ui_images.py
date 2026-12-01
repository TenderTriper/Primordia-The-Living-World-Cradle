#!/usr/bin/env python3
"""Makes the small pictures the panel carries inside dist/frontend.js from the full-size art in assets/.

The extension is two script files (spindle.json), so every picture it shows is a data: URL inside the frontend. The
originals in assets/ are 1.5 MB or more each; the panel shows them at 54 to 72 CSS pixels, so it gets small WebP
copies instead (about 2.5x the shown size, for phone screens):
  assets/mascot-perch.png    -> PERCH_L         200 x 200   the Perch card (the Guide's welcome card, the empty World State)
  assets/primordia-seal.png  -> PRIMORDIA_SEAL  160 x 160   the round button on the screen (a centred square; the button's
                                                            CSS makes it a circle)
The copies are also written to assets/ui/ to look at. Needs Python 3 and Pillow (pip install pillow). Run it after
changing the art, then rebuild:
    python3 tools/ui_images.py && node scripts/build.mjs
"""
import base64
import io
import pathlib
import re
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
FE = ROOT / "src" / "frontend" / "040-render-clock.js"
OUT = ROOT / "assets" / "ui"


def square(im):
    """The largest centred square of the picture."""
    w, h = im.size
    s = min(w, h)
    x, y = (w - s) // 2, (h - s) // 2
    return im.crop((x, y, x + s, y + s))


def webp(src, size, name):
    art = Image.open(ROOT / "assets" / src)
    im = square(art.convert("RGBA" if art.mode in ("RGBA", "LA", "P") else "RGB")).resize((size, size), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=82, method=6)
    data = buf.getvalue()
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / name).write_bytes(data)
    return "data:image/webp;base64," + base64.b64encode(data).decode("ascii"), len(data)


fe = FE.read_text(encoding="utf-8")
made = []
for const, src, size, name in (("PERCH_L", "mascot-perch.png", 200, "perch-200.webp"),
                               ("PRIMORDIA_SEAL", "primordia-seal.png", 160, "seal-160.webp")):
    url, n = webp(src, size, name)
    line = f"    const {const} = '{url}';"
    pat = re.compile(rf"^    const {const} = 'data:image/[a-z]+;base64,[A-Za-z0-9+/=]*';$", re.M)
    if pat.search(fe):
        fe = pat.sub(lambda _: line, fe, count=1)
    elif const == "PRIMORDIA_SEAL" and re.search(r"^    const PERCH_L = .*$", fe, re.M):
        fe = re.sub(r"^(    const PERCH_L = .*)$", lambda m: m.group(1) + "\n" + line, fe, count=1, flags=re.M)
    else:
        sys.exit(f"040-render-clock.js has no line 'const {const} = ...' to replace")
    made.append(f"{const}: {src} -> {size}x{size} WebP, {n} bytes ({len(url)} characters inline)")
FE.write_text(fe, encoding="utf-8", newline="\n")   # LF on every OS, as the repo keeps it (Python 3.10+)
print("\n".join(made))
print("now run node scripts/build.mjs")
