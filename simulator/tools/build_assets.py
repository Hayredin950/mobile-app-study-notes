#!/usr/bin/env python3
"""Rebuild the concatenated browser assets from the editable sources in tools/js/.

The site ships plain <script> files (no bundler), so each asset is a raw
concatenation of one or more source files. Run this after editing tools/js/*:

    python3 tools/build_assets.py          # write assets/
    python3 tools/build_assets.py --check  # report stale assets, write nothing
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent
JS = ROOT / "tools" / "js"
ASSETS = ROOT / "assets"

GROUPS = {
    "dartlite.js": [
        "dartlite_1_parser.js",
        "dartlite_2_values.js",
        "dartlite_3a_core.js",
        "dartlite_3b_expr.js",
        "dartlite_3c_collections.js",
        "dartlite_3d_objects.js",
    ],
    "widgetmock.js": [
        "widgetmock_1_eval.js",
        "widgetmock_2_render.js",
    ],
    "site.js": [
        "site_1_core.js",
        "site_2_pages.js",
    ],
    "labs.js": ["labs.js"],
    "demos-core.js": ["demos-core.js"],
    "demos-ch1.js": ["demos-ch1.js"],
    "demos-ch2.js": ["demos-ch2.js"],
    "demos-ch3.js": ["demos-ch3.js"],
    "demos-ch4.js": ["demos-ch4.js"],
    "demos-ch5.js": [
        "demos-ch5_1.js",
        "demos-ch5_2.js",
        "demos-ch5_3.js",
    ],
}


def main() -> int:
    check = "--check" in sys.argv[1:]
    stale = []
    for out_name, parts in GROUPS.items():
        chunks = []
        for part in parts:
            path = JS / part
            if not path.exists():
                print(f"missing source: {path}", file=sys.stderr)
                return 2
            chunks.append(path.read_text(encoding="utf-8"))
        data = "".join(chunks)
        out = ASSETS / out_name
        old = out.read_text(encoding="utf-8") if out.exists() else None
        if old != data:
            stale.append(out_name)
            if not check:
                out.write_text(data, encoding="utf-8")
    if check:
        if stale:
            print("stale assets: " + ", ".join(stale))
            return 1
        print("assets are up to date")
        return 0
    print("rebuilt: " + (", ".join(GROUPS) if not stale else ", ".join(stale)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
