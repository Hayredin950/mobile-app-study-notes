#!/usr/bin/env python3
"""Build the Flutter/Dart study-note PDFs.

Usage:
    python3 build.py            # build every src/*.md that has a matching PDF
    python3 build.py 03         # build only files whose name contains "03"
"""
import subprocess
import sys
import pathlib
import re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
OUT = ROOT / "output"
TMP = ROOT / "build"
CSS = (ROOT / "style.css").read_text()
TEMPLATE = (ROOT / "template.html").read_text().replace("$style$", CSS)

OUT.mkdir(exist_ok=True)
TMP.mkdir(exist_ok=True)

filters = sys.argv[1:]


def build(md: pathlib.Path) -> None:
    name = md.stem
    html = TMP / f"{name}.html"
    pdf = OUT / f"{name}.pdf"

    subprocess.run(
        [
            "pandoc",
            str(md),
            "-f", "markdown+fenced_divs+raw_html+pipe_tables+task_lists+smart",
            "-t", "html5",
            "--template", str(TMP / "_template.html"),
            "--toc",
            "--toc-depth=2",
            "--highlight-style=tango",
            "--section-divs",
            "-o", str(html),
        ],
        check=True,
    )
    subprocess.run(["weasyprint", "-e", "utf-8", str(html), str(pdf)], check=True)
    pages = subprocess.run(
        ["python3", "-c",
         f"import fitz;print(fitz.open('{pdf}').page_count)"],
        capture_output=True, text=True,
    ).stdout.strip()
    size = pdf.stat().st_size / 1024
    print(f"  {pdf.name:52s} {pages:>4s} pages  {size:7.1f} KB")


(TMP / "_template.html").write_text(TEMPLATE)

mds = sorted(SRC.glob("*.md"))
if filters:
    mds = [m for m in mds if any(f in m.name for f in filters)]

for md in mds:
    print(f"building {md.name} ...")
    build(md)

print("done.")
