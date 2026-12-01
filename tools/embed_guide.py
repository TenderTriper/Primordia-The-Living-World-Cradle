#!/usr/bin/env python3
"""Copies GUIDE.md into src/frontend/015-guide-text.js, so the in-panel Guide shows the same text.

Run it after editing GUIDE.md, then rebuild:
    python3 tools/embed_guide.py && node scripts/build.mjs
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
guide = (ROOT / "GUIDE.md").read_text(encoding="utf-8")
fe_path = ROOT / "src" / "frontend" / "015-guide-text.js"
fe = fe_path.read_text(encoding="utf-8")
pat = re.compile(r"/\* GUIDE:BEGIN \*/.*?/\* GUIDE:END \*/", re.S)
if not pat.search(fe):
    sys.exit("015-guide-text.js has no GUIDE:BEGIN / GUIDE:END markers")
# ensure_ascii keeps the file plain ASCII; </ is split so the text can never close a script tag
blob = json.dumps(guide, ensure_ascii=True).replace("</", "<\\/")
fe = pat.sub(lambda _: f"/* GUIDE:BEGIN */ {blob} /* GUIDE:END */", fe, count=1)
fe_path.write_text(fe, encoding="utf-8", newline="\n")   # LF on every OS, as the repo keeps it (Python 3.10+)
print(f"GUIDE.md ({len(guide)} characters) is now inside src/frontend/015-guide-text.js; run node scripts/build.mjs")
