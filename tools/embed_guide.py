#!/usr/bin/env python3
"""Copies GUIDE.md into src/frontend/015-guide-text.js, so the in-panel Guide shows the same text, and PERCH.md (the notes that
go with every question to Ask Perch) into src/frontend/016-perch-notes.js.

Run it after editing GUIDE.md or PERCH.md, then rebuild:
    python3 tools/embed_guide.py && node scripts/build.mjs
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def embed(source, part, mark):
    """Puts the text of `source` between the `mark`:BEGIN and `mark`:END markers of src/frontend/`part`."""
    text = (ROOT / source).read_text(encoding="utf-8")
    fe_path = ROOT / "src" / "frontend" / part
    fe = fe_path.read_text(encoding="utf-8")
    pat = re.compile(rf"/\* {mark}:BEGIN \*/.*?/\* {mark}:END \*/", re.S)
    if not pat.search(fe):
        sys.exit(f"{part} has no {mark}:BEGIN / {mark}:END markers")
    # ensure_ascii keeps the file plain ASCII; </ is split so the text can never close a script tag
    blob = json.dumps(text, ensure_ascii=True).replace("</", "<\\/")
    fe = pat.sub(lambda _: f"/* {mark}:BEGIN */ {blob} /* {mark}:END */", fe, count=1)
    fe_path.write_text(fe, encoding="utf-8", newline="\n")   # LF on every OS, as the repo keeps it (Python 3.10+)
    print(f"{source} ({len(text)} characters) is now inside src/frontend/{part}; run node scripts/build.mjs")


embed("GUIDE.md", "015-guide-text.js", "GUIDE")
embed("PERCH.md", "016-perch-notes.js", "PERCH")
