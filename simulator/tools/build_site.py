#!/usr/bin/env python3
"""Build the static interactive study companion under study-notes/simulator/.

Reads ../src/*.md, converts each book to a styled HTML page, wraps every
fenced code block in an interactive card, and writes the hub, simulation
gallery, search page and code library.

Usage:  python3 tools/build_site.py
"""
from __future__ import annotations

import html
import json
import pathlib
import re
import subprocess
import sys
import tempfile

import yaml
from pygments.lexers import DartLexer, YamlLexer, BashLexer
from pygments.token import Token

HERE = pathlib.Path(__file__).resolve().parent
SIM = HERE.parent
NOTES = SIM.parent
SRC = NOTES / "src"
ASSETS = SIM / "assets"
BOOKS_OUT = SIM / "books"

sys.path.insert(0, str(HERE))
from content import BOOKS, DEMOS, DEMO_RULES  # noqa: E402
from lab_concepts import LAB_CONCEPTS  # noqa: E402

BOOK_BY_ID = {b["id"]: b for b in BOOKS}
DEMO_BY_KEY = {d["key"]: d for d in DEMOS}
NUM_WORDS = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six",
             7: "seven", 8: "eight", 9: "nine", 10: "ten", 11: "eleven", 12: "twelve"}


def count_word(n: int) -> str:
    return NUM_WORDS.get(n, str(n))


# --------------------------------------------------------------------------
# Parsing
# --------------------------------------------------------------------------
def parse_front_matter(text: str):
    if text.startswith("---\n"):
        end = text.find("\n---", 4)
        meta = yaml.safe_load(text[4:end])
        body = text[end + 4:].lstrip("\n")
        return meta, body
    return {}, text


def md_inline_to_text(s: str) -> str:
    s = re.sub(r"`([^`]*)`", r"\1", s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"\1", s)
    s = re.sub(r"\*([^*]+)\*", r"\1", s)
    return s.strip()


def extract_blocks(body: str):
    """Replace fenced code blocks with placeholders and collect metadata.

    Returns (body_with_placeholders, blocks, headings) where headings is a
    list of (level, title) in document order.
    """
    lines = body.split("\n")
    out = []
    blocks = []
    headings = []
    cur_h: dict[int, str] = {}
    in_code = False
    fence = ""
    lang = ""
    buf: list[str] = []
    start_line = 0
    for idx, line in enumerate(lines, 1):
        stripped = line.strip()
        if not in_code:
            m = re.match(r"^(#{1,4})\s+(.*)$", line)
            if m:
                lvl = len(m.group(1))
                title = m.group(2).strip()
                cur_h = {k: v for k, v in cur_h.items() if k < lvl}
                cur_h[lvl] = title
                headings.append((lvl, title))
            if re.match(r"^(`{3,}|~{3,})", stripped):
                in_code = True
                fence = re.match(r"^(`{3,}|~{3,})", stripped).group(1)
                lang = stripped[len(fence):].strip().split()[0] if stripped[len(fence):].strip() else ""
                buf = []
                start_line = idx + 1
                continue
            out.append(line)
        else:
            if stripped.startswith(fence[0] * len(fence)) and stripped.strip(fence[0]) == "":
                in_code = False
                # block line number: line of opening fence (matching catalog earlier)
                line_no = start_line - 1
                bid = f"b{cur_book}-{line_no:04d}"
                h2 = cur_h.get(2, "")
                h3 = cur_h.get(3, "")
                blocks.append(dict(
                    id=bid, line=line_no, lang=lang, code="\n".join(buf),
                    h2=h2, h3=h3, heads=[cur_h[k] for k in sorted(cur_h)],
                ))
                out.append(f"\n\nQQBLOCKQQ{bid}QQENDQQ\n\n")
            else:
                buf.append(line)
    return "\n".join(out), blocks, headings


# --------------------------------------------------------------------------
# Classification
# --------------------------------------------------------------------------
FLUTTER_RE = re.compile(
    r"package:flutter|BuildContext|StatelessWidget|StatefulWidget|\bState<|\bWidget\b|"
    r"\bScaffold\b|\bContainer\b|\bMaterialApp\b|\bProvider\b|ChangeNotifier|"
    r"\bNavigator\b|\bTextFormField\b|\bElevatedButton\b|\bColumn\s*\(|\bRow\s*\(|\bStack\s*\(|"
    r"\bFutureBuilder\b|\bSafeArea\b|\bRichText\b|\bImage\.asset\b|\bForm\s*\(|"
    r"\bTextField\s*\(|\bListView\b|\bGestureDetector\b|\bIcon\s*\(|\bAppBar\s*\("
)
MAIN_RE = re.compile(r"\b(?:void\s+|Future\s*<\s*void\s*>\s+)?main\s*\(")


def classify(block):
    lang = block["lang"]
    code = block["code"]
    if lang == "dart":
        if FLUTTER_RE.search(code):
            return "flutter"
        if MAIN_RE.search(code):
            return "console"
        return "fragment"
    if lang == "bash" or lang == "sh" or lang == "shell":
        return "shell"
    if lang in ("yaml", "yml"):
        return "yaml"
    if lang == "text" or lang == "":
        return "diagram"
    return "other"


KIND_LABEL = {
    "console": "Dart program",
    "fragment": "Dart snippet",
    "flutter": "Flutter code",
    "shell": "Terminal",
    "yaml": "YAML",
    "diagram": "Diagram / output",
    "other": "Code",
}


# DEMO_RULES line numbers were recorded against the PDF source, which adds a
# YAML front-matter block plus a few layout lines.  These per-book offsets map
# a code-block opening-fence line to the matching DEMO_RULES key.
RULE_SHIFT = {"00": 16, "01": 13, "02": 14, "03": 13,
              "04": 13, "05": 14, "06": 14, "07": 14}


def demo_for(block):
    shift = RULE_SHIFT.get(cur_book, 0)
    key = DEMO_RULES.get((cur_book, block["line"] + shift))
    if key:
        return key
    return None


# --------------------------------------------------------------------------
# Code highlighting
# --------------------------------------------------------------------------
PYGMENT_STYLE = {
    Token.Comment: "c",
    Token.Keyword: "kw",
    Token.Keyword.Type: "kt",
    Token.Keyword.Declaration: "kw",
    Token.Keyword.Constant: "kc",
    Token.Name.Decorator: "at",
    Token.Name.Builtin: "bu",
    Token.Name.Class: "cls",
    Token.Name.Function: "fn",
    Token.Name.Variable: "var",
    Token.Literal.String: "st",
    Token.Literal.String.Interpol: "st",
    Token.Literal.Number: "num",
    Token.Operator: "op",
    Token.Operator.Word: "kw",
    Token.Name.Tag: "tag",
    Token.Name.Attribute: "at",
}


def hl_dart(code: str) -> str:
    out = []
    for ttype, value in DartLexer().get_tokens(code):
        esc = html.escape(value)
        cls = None
        t = ttype
        while t is not None:
            if t in PYGMENT_STYLE:
                cls = PYGMENT_STYLE[t]
                break
            t = t.parent
        if cls:
            out.append(f'<span class="t-{cls}">{esc}</span>')
        else:
            out.append(esc)
    return "".join(out).rstrip("\n")


def hl_yaml(code: str) -> str:
    out = []
    for ttype, value in YamlLexer().get_tokens(code):
        esc = html.escape(value)
        if ttype in Token.Comment:
            out.append(f'<span class="t-c">{esc}</span>')
        elif ttype in Token.Name.Tag:
            out.append(f'<span class="t-kw">{esc}</span>')
        elif ttype in Token.Literal.Scalar.Plain and value.strip() and value.strip() not in ("-",):
            out.append(f'<span class="t-st">{esc}</span>')
        else:
            out.append(esc)
    return "".join(out).rstrip("\n")


def hl_shell(code: str) -> str:
    out = []
    for ttype, value in BashLexer().get_tokens(code):
        esc = html.escape(value)
        if ttype in Token.Comment:
            out.append(f'<span class="t-c">{esc}</span>')
        elif ttype in Token.Keyword:
            out.append(f'<span class="t-kw">{esc}</span>')
        elif ttype in Token.Literal.String:
            out.append(f'<span class="t-st">{esc}</span>')
        elif ttype in Token.Name.Builtin:
            out.append(f'<span class="t-fn">{esc}</span>')
        else:
            out.append(esc)
    return "".join(out).rstrip("\n")


def highlight(block) -> str:
    lang = block["lang"]
    code = block["code"]
    if lang == "dart":
        return hl_dart(code)
    if lang in ("yaml", "yml"):
        return hl_yaml(code)
    if lang in ("bash", "sh", "shell"):
        return hl_shell(code)
    return html.escape(code)


# --------------------------------------------------------------------------
# Card rendering
# --------------------------------------------------------------------------
def section_label(block):
    # deepest heading, preferring h3 when present
    label = block["h3"] or block["h2"] or "Section"
    return md_inline_to_text(label)


def card_html(block, prefix="../"):
    kind = block["kind"]
    demo = block["demo"]
    demo_title = DEMO_BY_KEY[demo]["title"] if demo else ""
    label = section_label(block)
    lang_badge = {
        "console": "Dart", "fragment": "Dart", "flutter": "Flutter",
        "shell": "Terminal", "yaml": "YAML", "diagram": "Diagram", "other": block["lang"] or "Text",
    }.get(kind, kind)
    href = f"{prefix}sim.html?block={block['id']}"
    if demo:
        sim_label = "Open simulation"
    elif kind == "flutter":
        sim_label = "Preview UI"
    elif kind in ("console", "fragment"):
        sim_label = "Open in playground"
    else:
        sim_label = None

    actions = []
    if kind in ("console", "fragment"):
        actions.append(f'<button class="btn btn-run" type="button" data-run="{block["id"]}"><span class="play">▶</span> Run in browser</button>')
    if sim_label:
        actions.append(f'<a class="btn btn-sim" href="{href}"><span class="spark">✦</span> {sim_label}</a>')
    actions.append('<button class="btn btn-ghost btn-copy" type="button" title="Copy code">Copy</button>')
    if demo:
        actions.append(f'<a class="cc-demo-pill" href="{href}" title="{html.escape(demo_title)}">✨ {html.escape(demo_title)}</a>')

    out_html = ""
    if kind in ("console", "fragment"):
        out_html = (
            f'<div class="cc-output" hidden data-output="{block["id"]}">'
            '<div class="cc-output-head"><span class="dot"></span><span>Simulated output</span>'
            '<span class="cc-output-src">JavaScript Dart-subset simulator</span></div>'
            '<div class="cc-output-body"></div></div>'
        )

    return f'''
<div class="code-card kind-{kind}" id="{block['id']}" data-block="{block['id']}" data-kind="{kind}" data-demo="{demo or ''}">
  <div class="cc-head">
    <span class="cc-lang lang-{kind}">{lang_badge}</span>
    <span class="cc-ctx">{html.escape(label)}</span>
    <span class="cc-links">
      <a href="{href}" class="cc-perma" title="Direct link to this simulation" aria-label="Direct link">#</a>
    </span>
  </div>
  <pre class="code lang-{kind}"><code>{highlight(block)}</code></pre>
  <div class="cc-actions">{''.join(actions)}</div>
  {out_html}
</div>'''


# --------------------------------------------------------------------------
# Pandoc conversion
# --------------------------------------------------------------------------
PANDOC_TEMPLATE = """<!doctype html>
<html><body>
<nav id="TOC" role="doc-toc"><div class="toc-label">Contents</div>$table-of-contents$</nav>
<article id="book-body">$body$</article>
</body></html>
"""


def pandoc_convert(body_md: str):
    with tempfile.TemporaryDirectory() as td:
        tpl = pathlib.Path(td) / "tpl.html"
        tpl.write_text(PANDOC_TEMPLATE)
        proc = subprocess.run(
            ["pandoc", "-f", "markdown+fenced_divs+raw_html+pipe_tables+task_lists+smart",
             "-t", "html5", "--template", str(tpl), "--toc", "--toc-depth=3"],
            input=body_md, capture_output=True, text=True, check=True,
        )
        out = proc.stdout
    m = re.search(r'<nav id="TOC" role="doc-toc">(.*?)</nav>', out, re.S)
    toc = m.group(1) if m else ""
    m = re.search(r'<article id="book-body">(.*?)</article>', out, re.S)
    body = m.group(1) if m else out
    # unwrap toc-label wrapper duplication: pandoc includes our toc-label as raw inside nav? It is
    # part of the template, so it is outside $table-of-contents$.
    return toc, body


# --------------------------------------------------------------------------
# Search index (book text)
# --------------------------------------------------------------------------
HEADING_RE = re.compile(r'<h([234])\s+id="([^"]+)"[^>]*>(.*?)</h\1>', re.S)


def notes_entries(bid, body_html):
    """Slice rendered book HTML at h2/h3/h4 headings into searchable sections."""
    entries = []
    hits = list(HEADING_RE.finditer(body_html))
    for i, m in enumerate(hits):
        level = int(m.group(1))
        anchor = m.group(2)
        title = html.unescape(re.sub(r"<[^>]+>", "", m.group(3))).strip()
        title = re.sub(r"\s+", " ", title)
        end = hits[i + 1].start() if i + 1 < len(hits) else len(body_html)
        seg = body_html[m.end():end]
        chunks = []
        for _tag, inner in re.findall(r"<(p|li|blockquote)\b[^>]*>(.*?)</\1>", seg, re.S):
            txt = html.unescape(re.sub(r"<[^>]+>", " ", inner))
            txt = re.sub(r"\s+", " ", txt).strip()
            if txt:
                chunks.append(txt)
        text = " ".join(chunks)
        if len(text) > 2200:
            text = text[:2200].rsplit(" ", 1)[0] + " …"
        if not title and not text:
            continue
        entries.append({"b": bid, "id": anchor, "t": title, "l": level, "x": text})
    return entries


# --------------------------------------------------------------------------
# Main build
# --------------------------------------------------------------------------
cur_book = "00"


def build():
    global cur_book
    ASSETS.mkdir(parents=True, exist_ok=True)
    BOOKS_OUT.mkdir(parents=True, exist_ok=True)

    recorded = {}
    rec_file = HERE.parent / "data" / "recorded.json"
    if rec_file.exists():
        recorded = json.loads(rec_file.read_text())

    all_blocks = []
    catalog_books = []
    notes_index = []

    for book in BOOKS:
        bid_book = book["id"]
        cur_book = bid_book
        md_path = next(SRC.glob(f"{bid_book}_*.md"))
        text = md_path.read_text()
        meta, body = parse_front_matter(text)

        body_noh1 = re.sub(r"^# .*\n", "", body, count=1, flags=re.M)
        body_ph, blocks, headings = extract_blocks(body_noh1)

        for b in blocks:
            b["book"] = bid_book
            b["kind"] = classify(b)
            b["demo"] = demo_for(b)
            b["section"] = section_label(b)
            b["recorded"] = recorded.get(b["id"])
            # drop huge duplicate fields before serialising
            b.pop("heads", None)
            all_blocks.append(b)

        toc, body_html = pandoc_convert(body_ph)

        # wrap every table so wide tables scroll inside their box on phones
        body_html = re.sub(r"<table\b", '<div class="table-wrap"><table', body_html)
        body_html = body_html.replace("</table>", "</table></div>")

        # substitute cards
        card_map = {b["id"]: card_html(b, prefix="../") for b in blocks}

        def repl(m):
            return card_map.get(m.group(1), "")

        body_html = re.sub(r"<p>\s*QQBLOCKQQ(b\d\d-\d{4})QQENDQQ\s*</p>", repl, body_html)
        body_html = re.sub(r"QQBLOCKQQ(b\d\d-\d{4})QQENDQQ", repl, body_html)

        notes_index.extend(notes_entries(bid_book, body_html))

        # remove the leading cover-only TOC? (pandoc TOC in sidebar handles nav)
        pages = book["pages"]
        code_n = len(blocks)
        demo_n = sum(1 for b in blocks if b["demo"])
        catalog_books.append(dict(book, code_count=code_n, demo_count=demo_n, file=md_path.name))

        # prev / next
        idx = [x["id"] for x in BOOKS].index(bid_book)
        prev_b = BOOKS[idx - 1] if idx > 0 else None
        next_b = BOOKS[idx + 1] if idx < len(BOOKS) - 1 else None
        pager = ['<div class="book-pager">']
        if prev_b:
            pager.append(f'<a class="pager prev" href="{prev_b["id"]}.html"><span>← Previous</span><strong>{prev_b["icon"]} {html.escape(prev_b["short"])}</strong></a>')
        else:
            pager.append('<span></span>')
        if next_b:
            pager.append(f'<a class="pager next" href="{next_b["id"]}.html"><span>Next →</span><strong>{next_b["icon"]} {html.escape(next_b["short"])}</strong></a>')
        pager.append('</div>')
        pager_html = "".join(pager)

        page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(meta.get("title", book["title"]))} · Study Hub</title>
<meta name="description" content="{html.escape(meta.get("subtitle", ""))}">
{favicon_tags("../assets/")}
<link rel="stylesheet" href="../assets/site.css">
</head>
<body class="book-page" data-book="{bid_book}">
<a class="skip-link" href="#book-body">Skip to content</a>
<div class="read-progress"><span id="readBar"></span></div>
{topbar("../", active="books")}
<div class="mobile-bar">
  <button class="toc-toggle" type="button" aria-label="Open contents">☰ Contents</button>
  <span class="mobile-title">{book["icon"]} {html.escape(book["short"])}</span>
  <a class="mobile-pdf" href="../../output/{md_path.stem}.pdf" target="_blank" rel="noopener">PDF</a>
</div>
<div class="book-shell">
  <aside class="book-side" id="bookSide">
    <div class="side-head">
      <div class="side-kicker">Book {bid_book} · {pages} pages</div>
      <div class="side-title">{book["icon"]} {html.escape(book["short"])}</div>
      <div class="side-actions">
        <a href="../index.html">← All books</a>
        <a href="../../output/{md_path.stem}.pdf" target="_blank" rel="noopener">PDF ↗</a>
      </div>
    </div>
    <nav class="side-toc">{toc}</nav>
  </aside>
  <div class="side-scrim" id="sideScrim"></div>
  <main class="book-main" id="book-main">
    <header class="book-cover" style="--accent:{book['accent']}">
      <div class="cover-kicker">{html.escape(str(meta.get("kicker", "")))}</div>
      <h1>{html.escape(str(meta.get("title", book["title"])))}</h1>
      <p class="cover-sub">{html.escape(str(meta.get("subtitle", "")))}</p>
      <div class="cover-grid">
        <div class="cover-meta"><h4>At a glance</h4>{simple_md(str(meta.get("covermeta", "")))}</div>
        <div class="cover-box"><h4>{html.escape(str(meta.get("boxhead", "")))}</h4>{simple_md(str(meta.get("coverbox", "")))}</div>
      </div>
      <div class="cover-actions">
        <a class="btn btn-primary" href="../sim.html?book={bid_book}">✦ Browse simulations in this book</a>
        <a class="btn" href="../../output/{md_path.stem}.pdf" target="_blank" rel="noopener">Download PDF (A4)</a>
        <span class="cover-count">{code_n} code examples · {demo_n} guided simulations</span>
      </div>
    </header>
    <div class="book-content">
{body_html}
    </div>
    {pager_html}
    <footer class="site-footer">
      <p>Book {bid_book} of {len(BOOKS)} · Built from <code>src/{md_path.name}</code> · The PDF version stays available in <code>output/</code>.</p>
      <p><a href="../index.html">Hub</a> · <a href="../demos.html">All simulations</a> · <a href="../library.html">Code library</a> · <a href="../search.html">Search</a></p>
    </footer>
  </main>
</div>
<button class="to-top" id="toTop" type="button" aria-label="Back to top">↑</button>
<script src="../assets/catalog.js"></script>
<script src="../assets/dartlite.js"></script>
<script src="../assets/widgetmock.js"></script>
<script src="../assets/demos-core.js"></script>
<script src="../assets/demos-ch1.js"></script>
<script src="../assets/demos-ch2.js"></script>
<script src="../assets/demos-ch3.js"></script>
<script src="../assets/demos-ch4.js"></script>
<script src="../assets/demos-ch5.js"></script>
<script src="../assets/site.js"></script>
</body>
</html>'''
        (BOOKS_OUT / f"{bid_book}.html").write_text(page)
        print(f"  books/{bid_book}.html  ({code_n} blocks, {demo_n} guided)")

    # ---- catalog.js ---------------------------------------------------
    catalog = {
        "books": catalog_books,
        "blocks": [
            {k: b[k] for k in ("id", "book", "line", "lang", "kind", "h2", "h3", "section", "code", "demo")}
            for b in all_blocks
        ],
        "demos": DEMOS,
    }
    # js <script> safety
    cat_js = "window.STUDY_DATA = " + json.dumps(catalog, ensure_ascii=False).replace("</", "<\\/") + ";\n"
    (ASSETS / "catalog.js").write_text(cat_js)
    (HERE.parent / "data" / "blocks.json").write_text(json.dumps(all_blocks, indent=1, ensure_ascii=False))
    print(f"  assets/catalog.js  ({len(all_blocks)} blocks, {len(cat_js)//1024} KB)")

    notes_js = "window.STUDY_NOTES = " + json.dumps(notes_index, ensure_ascii=False).replace("</", "<\\/") + ";\n"
    (ASSETS / "search-index.js").write_text(notes_js)
    print(f"  assets/search-index.js  ({len(notes_index)} sections, {len(notes_js)//1024} KB)")

    write_hub(catalog_books, all_blocks)
    write_demos_page(catalog_books, all_blocks)
    write_library_page(catalog_books, all_blocks)
    write_search_page(catalog_books)
    write_sim_page(catalog_books, all_blocks)
    write_labs_page()


def simple_md(text: str) -> str:
    """Convert the small markdown used in cover metadata to HTML."""
    text = html.escape(text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"\*(.+?)\*", r"<em>\1</em>", text)
    text = text.replace("<br>", "<br>")
    # split paragraphs on blank lines, keep <br>
    paras = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    return "".join(f"<p>{p.replace(chr(10), '<br>')}</p>" for p in paras)


# --------------------------------------------------------------------------
# Shared page chrome
# --------------------------------------------------------------------------
BOOK_NAV_JS = """<script src="assets/catalog.js"></script>
<script src="assets/dartlite.js"></script>
<script src="assets/widgetmock.js"></script>
<script src="assets/demos-core.js"></script>
<script src="assets/demos-ch1.js"></script>
<script src="assets/demos-ch2.js"></script>
<script src="assets/demos-ch3.js"></script>
<script src="assets/demos-ch4.js"></script>
<script src="assets/demos-ch5.js"></script>
<script src="assets/site.js"></script>"""


def favicon_tags(prefix="assets/"):
    return (
        f'<link rel="icon" href="{prefix}favicon.svg" type="image/svg+xml">\n'
        f'<link rel="icon" href="{prefix}favicon-32x32.png" sizes="32x32" type="image/png">\n'
        f'<link rel="icon" href="{prefix}favicon.ico" sizes="any">\n'
        f'<link rel="apple-touch-icon" href="{prefix}apple-touch-icon.png">\n'
        f'<meta name="theme-color" content="#12365e">\n'
    )


def topbar(prefix="", active="hub"):
    def cls(name):
        return " active" if name == active else ""
    return f'''<header class="topbar" id="topbar">
  <div class="topbar-inner">
    <a class="brand" href="{prefix}index.html"><span class="brand-mark">F</span><span class="brand-text">Flutter<strong>Study</strong></span></a>
    <nav class="topnav" id="topnav" aria-label="Main">
      <a class="{cls("hub").strip()}" href="{prefix}index.html">Hub</a>
      <a class="{cls("books").strip()}" href="{prefix}index.html#books">Books</a>
      <a class="{cls("demos").strip()}" href="{prefix}demos.html">Simulations</a>
      <a class="{cls("labs").strip()}" href="{prefix}labs.html">Labs</a>
      <a class="{cls("library").strip()}" href="{prefix}library.html">Code library</a>
      <a class="{cls("search").strip()}" href="{prefix}search.html">Search</a>
    </nav>
    <a class="top-search" href="{prefix}search.html" aria-label="Search everything"><span>⌕</span><span class="top-search-text">Search notes &amp; code…</span></a>
    <button class="nav-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="topnav"><span class="nt-bars" aria-hidden="true"></span><span class="nt-lbl">Menu</span></button>
  </div>
</header>'''


def footer(prefix=""):
    return f'''<footer class="site-footer site-footer-wide">
  <div>
    <strong>FlutterStudy</strong> — interactive companion to the Mobile Application Development notes.
    <span class="muted">All {count_word(len(BOOKS))} PDFs in <code>output/</code> remain the print version.</span>
  </div>
  <div class="footer-links">
    <a href="{prefix}index.html">Hub</a>
    <a href="{prefix}index.html#books">All books</a>
    <a href="{prefix}demos.html">Simulations</a>
    <a href="{prefix}labs.html">Course labs</a>
    <a href="{prefix}library.html">Code library</a>
    <a href="{prefix}search.html">Search</a>
  </div>
</footer>'''


# --------------------------------------------------------------------------
# Hub
# --------------------------------------------------------------------------
def write_hub(books, blocks):
    total_blocks = len(blocks)
    book_cards = []
    for b in books:
        book_cards.append(f'''
<article class="book-card" style="--accent:{b['accent']}">
  <div class="bc-top">
    <span class="bc-num">{b['id']}</span>
    <span class="bc-icon">{b['icon']}</span>
  </div>
  <h3>{html.escape(b['short'])}</h3>
  <p class="bc-blurb">{html.escape(b['blurb'])}</p>
  <div class="bc-meta"><span>{b['pages']} pages</span><span>{b['code_count']} code examples</span><span>{b['demo_count']} guided sims</span></div>
  <div class="bc-actions">
    <a class="btn btn-primary" href="books/{b['id']}.html">Read online</a>
    <a class="btn" href="../output/{pathlib.Path(b['file']).stem}.pdf" target="_blank" rel="noopener">PDF ↗</a>
  </div>
</article>''')

    demo_cards = []
    for d in DEMOS:
        bk = BOOK_BY_ID[d["book"]]
        demo_cards.append(f'''
<a class="demo-card" href="sim.html?demo={d['key']}" style="--accent:{bk['accent']}">
  <div class="dc-icon">{d['icon']}</div>
  <div class="dc-body">
    <div class="dc-kicker">Book {d['book']} · {html.escape(bk['short'])}</div>
    <h3>{html.escape(d['title'])}</h3>
    <p>{html.escape(d['blurb'])}</p>
    <div class="dc-tags">{''.join(f'<span>{html.escape(t)}</span>' for t in d['tags'])}</div>
  </div>
  <span class="dc-go">Open →</span>
</a>''')

    pdf_rows = "".join(
        f'<a href="../output/{pathlib.Path(b["file"]).stem}.pdf" target="_blank" rel="noopener"><span>{b["id"]}</span>{html.escape(b["short"])} <em>.pdf</em></a>'
        for b in books
    )

    featured_labs = [lab for lab in COURSE_LABS if lab["id"] in ("taskmate", "formw", "coffee")]
    lab_cards = []
    for lab in featured_labs:
        lab_cards.append(f'''
<a class="demo-card" href="labs.html#lab-{lab['id']}" style="--accent:{lab.get('accent') or '#2f6db3'}">
  <div class="dc-icon">{lab['icon']}</div>
  <div class="dc-body">
    <div class="dc-kicker">Course lab · {html.escape(lab['source'])}</div>
    <h3>{html.escape(lab['title'])}</h3>
    <p>{lab['blurb']}</p>
    <div class="dc-tags">{''.join(f'<span>{html.escape(t)}</span>' for t in lab['tags'][:3])}</div>
  </div>
  <span class="dc-go">Open lab →</span>
</a>''')

    n_books = len(BOOKS)
    n_books_word = count_word(n_books)
    n_books_cap = n_books_word.capitalize()
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FlutterStudy — Interactive Study Hub</title>
<meta name="description" content="Interactive companion to the Mobile Application Development study notes: {n_books_word} books, 400+ code simulations, three mock exams and two past-year tests.">
{favicon_tags("assets/")}
<link rel="stylesheet" href="assets/site.css">
</head>
<body class="hub-page">
<a class="skip-link" href="#books">Skip to books</a>
{topbar("", active="hub")}
<main>
  <section class="hero">
    <div class="hero-bg"></div>
    <div class="hero-inner">
      <div class="hero-copy">
        <div class="hero-kicker">Mobile Application Development · Interactive study companion</div>
        <h1>Learn Flutter by <em>poking at it.</em></h1>
        <p class="hero-sub">All {n_books_word} study-note books in one place — including two transcribed past-year tests — with every code example turned into a simulation you can run, edit or step through, plus plain-English explanations of why it behaves that way and what breaks it.</p>
        <form class="hero-search" action="search.html" method="get">
          <span class="hs-icon">⌕</span>
          <input type="search" name="q" placeholder="Search all notes &amp; code: keys, Provider, setState, overflow…" aria-label="Search notes and code">
          <button class="btn btn-primary" type="submit">Search</button>
        </form>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="books/00.html">Start with the study plan</a>
          <a class="btn btn-ghost-light btn-lg" href="demos.html">✦ Explore {len(DEMOS)} interactive simulations</a>
          <a class="btn btn-ghost-light btn-lg" href="labs.html">🧩 {len(COURSE_LABS)} course labs</a>
        </div>
      </div>
      <div class="hero-visual" aria-hidden="true">
        <div class="phone phone-hero">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="ph-appbar">FlutterStudy</div>
            <div class="ph-body">
              <div class="ph-bubble">Why did it rebuild?</div>
              <div class="ph-bubble me">setState() → build() → new widgets</div>
              <div class="ph-bubble">And with Provider?</div>
              <div class="ph-bubble me">context.watch&lt;Cart&gt;() marks only this widget dirty</div>
              <div class="ph-run">▶ Run simulation</div>
            </div>
          </div>
        </div>
        <div class="float-chip chip1">🔑 keys</div>
        <div class="float-chip chip2">📡 watch vs read</div>
        <div class="float-chip chip3">📐 Row / Column</div>
        <div class="float-chip chip4">🧪 tests</div>
      </div>
    </div>
    <div class="hero-stats">
      <div><strong>{n_books}</strong><span>books, fully online</span></div>
      <div><strong>{total_blocks}</strong><span>code examples catalogued</span></div>
      <div><strong>{len(DEMOS)}</strong><span>guided simulations</span></div>
      <div><strong>{len(COURSE_LABS)}</strong><span>class labs, interactive</span></div>
      <div><strong>5</strong><span>mock &amp; past papers</span></div>
      <div><strong>100%</strong><span>offline-friendly</span></div>
    </div>
  </section>

  <section class="section" id="books">
    <div class="section-head">
      <div>
        <div class="eyebrow">The full library</div>
        <h2>{n_books_cap} books, one place</h2>
        <p>Read each book online exactly as it appears in the PDF — with every code block turned into a live example. The PDFs stay one click away.</p>
      </div>
      <a class="btn" href="library.html">Browse all {total_blocks} code examples →</a>
    </div>
    <div class="book-grid">{''.join(book_cards)}</div>
  </section>

  <section class="section section-alt" id="simulations">
    <div class="section-head">
      <div>
        <div class="eyebrow">Learn by changing things</div>
        <h2>Guided interactive simulations</h2>
        <p>Each simulation isolates one idea from the notes: press buttons, drag sliders, break things on purpose, and watch the output, widget tree or error message change.</p>
      </div>
      <a class="btn" href="demos.html">See all {len(DEMOS)} simulations →</a>
    </div>
    <div class="demo-grid">{''.join(demo_cards[:6])}</div>
  </section>

  <section class="section" id="labs">
    <div class="section-head">
      <div>
        <div class="eyebrow">From the classroom</div>
        <h2>Course labs — the class projects, interactive</h2>
        <p>Common widgets, forms, gestures, navigation, the coffee app and the practice snippet: tap through the projects built in class, read the original Dart source, and download a clean runnable zip for each.</p>
      </div>
      <a class="btn" href="labs.html">See all {len(COURSE_LABS)} class labs →</a>
    </div>
    <div class="demo-grid">{''.join(lab_cards)}</div>
  </section>

  <section class="section" id="exam">
    <div class="exam-band">
      <div class="eb-copy">
        <div class="eyebrow light">Exam mode</div>
        <h2>Sit a full mock or a real past paper, then mark it yourself</h2>
        <p>Three complete 100-mark, 90-minute papers in the real Parts A–E format, plus two transcribed past-year tests (20 MCQs, 4 output questions and 1 program each) — each with a detailed answer key, worked solutions and marking scheme. Every code answer links straight to the matching simulation.</p>
        <div class="eb-actions">
          <a class="btn btn-light" href="books/07.html#paper-1-foundations-paper-chapters-14">Mock Exams online</a>
          <a class="btn btn-ghost-light" href="books/08.html#part-i-multiple-choice-questions">Past-Year Test 1</a>
          <a class="btn btn-ghost-light" href="books/09.html#part-i-multiple-choice-questions">Past-Year Test 2</a>
          <a class="btn btn-ghost-light" href="../output/07_Mock_Exams.pdf" target="_blank" rel="noopener">Print PDF (43 pages)</a>
        </div>
      </div>
      <div class="eb-papers">
        <a href="books/08.html"><span>Past-Year 1</span>Actual exam paper <em>20 MCQs · output · program</em></a>
        <a href="books/09.html"><span>Past-Year 2</span>Another exam paper <em>20 MCQs · output · UI task</em></a>
        <a href="books/07.html#paper-1-foundations-paper-chapters-14"><span>Paper 1</span>Foundations <em>Chapters 1–4</em></a>
        <a href="books/07.html#paper-2-sample-simulation-all-sample-exam-topics"><span>Paper 2</span>Sample Simulation <em>all sample-exam topics</em></a>
        <a href="books/07.html#paper-3-integration-challenge-all-topics-harder"><span>Paper 3</span>Integration Challenge <em>harder, mixed</em></a>
        <a href="books/06.html"><span>Practice</span>Workbook drills <em>150+ exercises</em></a>
      </div>
    </div>
  </section>

  <section class="section section-alt" id="pdfs">
    <div class="section-head">
      <div>
        <div class="eyebrow">Print versions</div>
        <h2>The PDF library — all {n_books_word} books</h2>
        <p>Every PDF stays in <code>study-notes/output/</code> and opens in a new tab. The HTML books are generated from the same source files, so they stay in sync.</p>
      </div>
    </div>
    <div class="pdf-grid">{pdf_rows}</div>
  </section>
</main>
{footer("")}
<script src="assets/catalog.js"></script>
<script src="assets/site.js"></script>
</body>
</html>'''
    (SIM / "index.html").write_text(page)
    print("  index.html")


# --------------------------------------------------------------------------
# Demos gallery
# --------------------------------------------------------------------------
def write_demos_page(books, blocks):
    groups = {}
    for d in DEMOS:
        groups.setdefault(d["book"], []).append(d)
    sections = []
    for bk in books:
        ds = groups.get(bk["id"], [])
        if not ds:
            continue
        cards = []
        for d in ds:
            blocks_n = sum(1 for b in blocks if b["demo"] == d["key"])
            cards.append(f'''
<a class="demo-card" href="sim.html?demo={d['key']}" style="--accent:{bk['accent']}">
  <div class="dc-icon">{d['icon']}</div>
  <div class="dc-body">
    <div class="dc-kicker">{html.escape(bk['short'])} · {blocks_n} linked code examples</div>
    <h3>{html.escape(d['title'])}</h3>
    <p>{html.escape(d['blurb'])}</p>
    <div class="dc-tags">{''.join(f'<span>{html.escape(t)}</span>' for t in d['tags'])}</div>
  </div>
  <span class="dc-go">Open →</span>
</a>''')
        sections.append(f'''
<section class="section" style="--accent:{bk['accent']}">
  <div class="section-head compact">
    <div>
      <div class="eyebrow">{bk['icon']} Book {bk['id']}</div>
      <h2>{html.escape(bk['title'])}</h2>
      <p>{html.escape(bk['blurb'])} <a href="books/{bk['id']}.html">Read the book online →</a></p>
    </div>
  </div>
  <div class="demo-grid">{''.join(cards)}</div>
</section>''')

    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Interactive Simulations · FlutterStudy</title>
{favicon_tags("assets/")}
<link rel="stylesheet" href="assets/site.css">
</head>
<body class="hub-page">
<a class="skip-link" href="#demos">Skip to simulations</a>
{topbar("", active="demos")}
<main>
  <header class="page-hero">
    <div class="eyebrow light">Simulations</div>
    <h1>{len(DEMOS)} interactive labs for the ideas that matter</h1>
    <p>Every lab is tied to specific code examples in the books. Open a lab here, or press <em>Open simulation</em> next to any code block. Console snippets also run live in the Dart Playground.</p>
    <div class="page-hero-actions">
      <a class="btn btn-light" href="sim.html?demo=dart-playground">Open the Dart Playground</a>
      <a class="btn btn-ghost-light" href="sim.html?demo=keys-lab">Try the Keys lab</a>
    </div>
  </header>
  <div id="demos">{''.join(sections)}</div>
</main>
{footer("")}
{BOOK_NAV_JS}
</body>
</html>'''
    (SIM / "demos.html").write_text(page)
    print("  demos.html")


# --------------------------------------------------------------------------
# Library
# --------------------------------------------------------------------------
def write_library_page(books, blocks):
    chips = "".join(
        f'<button class="chip" type="button" data-lib-book="{b["id"]}"><span class="chip-dot" style="background:{b["accent"]}"></span>{b["id"]} · {html.escape(b["short"])} <em>{b["code_count"]}</em></button>'
        for b in books
    )
    kinds = [("all", "All types"), ("console", "Dart programs"), ("fragment", "Dart snippets"), ("flutter", "Flutter / widgets"),
             ("shell", "Terminal"), ("yaml", "YAML"), ("diagram", "Diagrams")]
    kind_chips = "".join(f'<button class="chip" type="button" data-lib-kind="{k}">{v}</button>' for k, v in kinds)
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Code Library · FlutterStudy</title>
{favicon_tags("assets/")}
<link rel="stylesheet" href="assets/site.css">
</head>
<body class="hub-page library-page">
<a class="skip-link" href="#libResults">Skip to results</a>
{topbar("", active="library")}
<main>
  <header class="page-hero slim">
    <div class="eyebrow light">Code library</div>
    <h1>Every code example in the notes, {len(blocks)} in total</h1>
    <p>Filter by book or type, search the code, and jump straight to a simulation or to the exact place in the book.</p>
  </header>
  <section class="lib-toolbar">
    <div class="lib-search"><span>⌕</span><input type="search" id="libQuery" placeholder="Filter code: e.g. ListView, keys, setState, fold…" aria-label="Filter code examples"></div>
    <button class="filters-toggle" id="libFilterToggle" type="button" aria-expanded="false" aria-controls="libFilters"><span class="ft-ico" aria-hidden="true">⚙</span><span class="ft-label">Book &amp; type filters</span><span class="ft-count" id="libFilterCount"></span><span class="ft-arrow" aria-hidden="true">▾</span></button>
    <div class="lib-filters" id="libFilters">
      <div class="chip-row" id="libBookChips"><button class="chip active" type="button" data-lib-book="all">All books</button>{chips}</div>
      <div class="chip-row small" id="libKindChips">{kind_chips}</div>
    </div>
    <div class="lib-count" id="libCount"></div>
  </section>
  <section class="lib-results" id="libResults"></section>
  <div class="lib-more"><button class="btn" id="libMore" type="button" hidden>Show more</button></div>
</main>
{footer("")}
{BOOK_NAV_JS}
</body>
</html>'''
    (SIM / "library.html").write_text(page)
    print("  library.html")


def write_search_page(books):
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Search · FlutterStudy</title>
{favicon_tags("assets/")}
<link rel="stylesheet" href="assets/site.css">
</head>
<body class="hub-page search-page">
<a class="skip-link" href="#searchResults">Skip to results</a>
{topbar("", active="search")}
<main>
  <header class="page-hero slim">
    <div class="eyebrow light">Search everything</div>
    <h1>Find any topic, code line or error message</h1>
    <form class="search-big" id="searchForm">
      <span>⌕</span>
      <input type="search" id="searchInput" name="q" placeholder="Try: “mounted”, “ValueKey”, “RenderFlex overflowed”, “watch vs read”…" autocomplete="off" aria-label="Search query">
      <button class="btn btn-light" type="submit">Search</button>
    </form>
    <p class="search-hint">Searches all {count_word(len(BOOKS))} books, every code example, and simulation descriptions. Use <kbd>/</kbd> to focus the box.</p>
  </header>
  <section class="search-body">
    <button class="filters-toggle search-filters-toggle" id="searchFilterToggle" type="button" aria-expanded="false" aria-controls="searchFilters" hidden><span class="ft-ico" aria-hidden="true">⚙</span><span class="ft-label">Filter results</span><span class="ft-current" id="searchFilterCurrent"></span><span class="ft-arrow" aria-hidden="true">▾</span></button>
    <div class="search-filters" id="searchFilters" hidden>
      <button class="chip active" type="button" data-sf="all">Everything</button>
      <button class="chip" type="button" data-sf="notes">Book text</button>
      <button class="chip" type="button" data-sf="code">Code examples</button>
      <button class="chip" type="button" data-sf="demos">Simulations</button>
    </div>
    <div id="searchMeta" class="search-meta"></div>
    <div id="searchResults" class="search-results"></div>
  </section>
</main>
{footer("")}
<script src="assets/search-index.js"></script>
{BOOK_NAV_JS}
</body>
</html>'''
    (SIM / "search.html").write_text(page)
    print("  search.html")


# --------------------------------------------------------------------------
# Simulation page
# --------------------------------------------------------------------------
def write_sim_page(books, blocks):
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Simulation · FlutterStudy</title>
{favicon_tags("assets/")}
<link rel="stylesheet" href="assets/site.css">
</head>
<body class="hub-page sim-page">
<a class="skip-link" href="#simRoot">Skip to simulation</a>
{topbar("", active="demos")}
<main id="simRoot" class="sim-root">
  <div class="sim-loading">Loading simulation…</div>
</main>
{footer("")}
{BOOK_NAV_JS}
</body>
</html>'''
    (SIM / "sim.html").write_text(page)
    print("  sim.html")


# --------------------------------------------------------------------------
# Course labs page (class projects: SemI2026/, resource/, coffee/, practice)
# --------------------------------------------------------------------------
LAB_GROUPS = [
    ("all", "All labs"),
    ("widgets", "Common widgets"),
    ("forms", "Forms"),
    ("gestures", "Gestures"),
    ("nav", "Navigation"),
    ("coffee", "Coffee"),
    ("practice", "Practice"),
]
GROUP_LABEL = {g: label for g, label in LAB_GROUPS}
GROUP_COLOR = {"widgets": "#b97a00", "forms": "#2f6db3", "gestures": "#0e7c86", "nav": "#6a4c93", "coffee": "#6d4c41", "practice": "#2e7d4f"}

COURSE_LABS = [
    dict(
        id="commonw", group="widgets", icon="🧱", accent="#b97a00",
        title="Common Widgets — completed app", status="Complete", status_kind="good",
        source="SemI2026/commonw", src="commonw", zip="commonw.zip",
        blurb="The finished CommonWidget screen: amber AppBar with action icons, a Wrap header, Container, Divider, Register/Cancel buttons, a PopupMenuButton that shows a SnackBar, an image asset, a notched FAB and a BottomAppBar.",
        tags=["StatelessWidget", "Wrap", "PopupMenuButton", "Scaffold"],
        files=["pubspec.yaml", "lib/main.dart", "lib/src/home.dart", "lib/src/demo.dart"],
        try_items=[
            "Tap the list button (▤) in the light-green box and pick <b>Food</b>, <b>Music</b> or <b>Flight</b> — the SnackBar shows the selected title.",
            "Compare the header with the starter: <code>Wrap</code> lets <em>Mobile Application Development</em> sit on the next line instead of overflowing.",
            "Register, Cancel, the FAB and the play icon all use <code>onPressed: () {}</code> — tap them: nothing happens, and the output strip explains why.",
        ],
        notes=[
            ("good", "<b>Fixed from the starter:</b> the first <code>Row</code> became a <code>Wrap</code>, so the two text runs wrap on narrow phones instead of throwing <code>RenderFlex overflowed</code>. The menu items are a typed <code>List&lt;ToDoMenuItem&gt;</code> with <code>const</code> and <code>required</code> fields, and the SnackBar uses <code>selectedItem.title</code> directly."),
            ("", "<b>Image asset:</b> <code>Image.asset('assets/images/photo1.png', width: 1000, height: 1000)</code> is scaled down by the constraints of the padded Column, and <code>assets/images/</code> is listed under <code>flutter: assets:</code> in <code>pubspec.yaml</code>. Without that entry the app throws <code>Unable to load asset</code>."),
            ("", "<b>Layout parts:</b> <code>Scaffold</code> gives the page its slots (AppBar, body, FAB, bottomNavigationBar). <code>BottomAppBar</code> with <code>CircularNotchedRectangle</code> leaves the notch for the FAB. The <code>PopupMenuButton</code> sits in a fixed-height, full-width light-green <code>Container</code>."),
            ("violet", "<b>There is more in this project:</b> <code>lib/src/demo.dart</code> is the complete TaskMate to-do app — try it in the next lab card."),
        ],
    ),
    dict(
        id="taskmate", group="widgets", icon="✅", accent="#0e7c86",
        title="TaskMate — add, complete, filter, undo", status="Demo app · taskmate.zip", status_kind="info",
        source="SemI2026/commonw (lib/src/demo.dart)", src="taskmate", zip="taskmate.zip",
        blurb="A single-file to-do app that demonstrates almost every common widget at once: stateful tasks, checkboxes, Dismissible swipe-to-delete with SnackBar UNDO, filter chips, a modal bottom sheet, NavigationBar, stats with LinearProgressIndicator, and dark mode via ThemeMode.",
        tags=["StatefulWidget", "Dismissible", "showModalBottomSheet", "NavigationBar", "ThemeMode"],
        files=[("lib/main.dart (demo.dart)", "lib/main.dart"), "pubspec.yaml"],
        try_items=[
            "Tick a task (tap the row or the box) — the title gets a line-through and the Stats counts update.",
            "Swipe a task left, or tap ✕, then press <b>UNDO</b> in the SnackBar — the task returns to its original position.",
            "Tap <b>All / Active / Done</b> chips, then open <b>Stats</b> to see Total, Done, Left, the progress bar and counts by category.",
            "Tap <b>＋ Add task</b>: leave it empty (ignored), type a title, pick a category chip, press <b>Add task</b> (or Enter).",
            "Open <b>Settings</b> and switch on <b>Dark mode</b> — <code>TaskApp</code> rebuilds with <code>ThemeMode.dark</code> and every page changes theme.",
        ],
        notes=[
            ("", "<b>How the state flows:</b> <code>_TaskAppState._isDark</code> lives in the root; <code>HomeShell</code> receives <code>isDark</code> and <code>onThemeChanged</code>. Tabs, filter chips, tasks and the add sheet live in <code>_HomeShellState</code>. A <code>setState()</code> in one of those objects rebuilds only that part of the tree."),
            ("", "<b>UNDO trick:</b> <code>onDismissed</code> remembers the removed task's index, removes it, then passes a <code>SnackBarAction(label: 'UNDO', onPressed: …)</code> that re-inserts it at the same index."),
            ("warn", "<b>Keys matter:</b> <code>ListView.builder</code> renders each card through <code>Dismissible(key: ObjectKey(task), …)</code>. Without unique keys, dismissing one item lets Flutter reuse the wrong element/state for the next one."),
            ("", "<b>Bottom sheet:</b> <code>showModalBottomSheet(isScrollControlled: true, showDragHandle: true)</code> + <code>StatefulBuilder</code> so the category chips inside the sheet can rebuild the sheet without rebuilding the whole page."),
            ("", "<b>Dark mode:</b> <code>MaterialApp</code> gets both <code>theme</code> and <code>darkTheme</code> built from the same teal seed, and <code>themeMode: _isDark ? ThemeMode.dark : ThemeMode.light</code> picks one. The Settings switch calls <code>widget.onThemeChanged</code>, which is <code>setState</code> in the parent."),
        ],
    ),
    dict(
        id="commonwidget-starter", group="widgets", icon="🧩", accent="#b97a00",
        title="Common Widgets — starter (bugs to fix)", status="Starter", status_kind="warn",
        source="resource/CommonWidget", src="commonwidget-starter", zip="commonwidget-starter.zip",
        blurb="The starter version shared as a zip: the same widget set, but with two real problems — a Row of unwrapped Texts that overflows on narrow phones, and an Image.asset('assets/images/CS.jpg') whose file was never shipped. The menu and SnackBar already work.",
        tags=["Row overflow", "Missing asset", "PopupMenuButton", "ToDoMenuItem"],
        files=["pubspec.yaml", "lib/main.dart", "lib/src/home.dart"],
        try_items=[
            "Look at the yellow-and-black stripe and the badge under the header: at this phone width the <code>Row</code> needs more pixels than it has. The overflow in pixels is measured live in the preview.",
            "Tap the list button and pick a menu item — the SnackBar still shows the title (that part works).",
            "The image area shows the runtime error you get because <code>assets/images/CS.jpg</code> is missing from the project.",
            "Open the completed <em>commonw</em> card above and compare: <code>Wrap</code> replaced <code>Row</code>.",
        ],
        notes=[
            ("bad", "<b>Bug 1 — RenderFlex overflow:</b> <code>Row(children: [Text('Elective I:  '), Text('Mobile Application Development')])</code> cannot wrap. On a phone narrower than the combined text width, Flutter paints the striped overflow marker and reports <code>A RenderFlex overflowed by N pixels on the right</code>. Replace <code>Row</code> with <code>Wrap</code> (as the completed project does), or wrap the second Text in <code>Expanded</code>/<code>Flexible</code>."),
            ("bad", "<b>Bug 2 — missing image asset:</b> <code>Image.asset('assets/images/CS.jpg', height: 100, width: 100)</code> fails at runtime with <code>Unable to load asset: \"assets/images/CS.jpg\"</code> because the shared zip only contained <code>lib/</code>. Add the file and keep <code>assets/images/</code> under <code>flutter: assets:</code> in <code>pubspec.yaml</code>."),
            ("", "<b>Smaller clean-ups in the completed version:</b> <code>ToDoMenuItem</code> uses <code>const</code> + <code>required</code> fields instead of nullable <code>late final</code>, the popup is typed <code>PopupMenuButton&lt;ToDoMenuItem&gt;</code>, and the SnackBar uses <code>selectedItem.title</code> instead of <code>valueSelected.title!</code>."),
            ("", "<b>Unused import:</b> <code>import 'dart:io';</code> at the top of the starter is not needed by this screen."),
            ("", "<b>Preview honesty:</b> the preview is a re-implementation of the starter UI; the overflow badge is measured from this preview's rendered width, so the exact pixel count depends on the phone width. On a wider real phone the original Row may just fit; the Wrap in the completed app removes the risk."),
        ],
    ),
    dict(
        id="formw", group="forms", icon="📝", accent="#2f6db3",
        title="Form Widgets — validated order form", status="Complete", status_kind="good",
        source="SemI2026/formw", src="formw", zip="formw.zip",
        blurb="The completed Form Demo: Item, Quantity and Email TextFormFields in a Form with per-field validators, AutovalidateMode.onUserInteraction, save() into an Order, and a SnackBar summarising the order.",
        tags=["Form", "TextFormField", "GlobalKey<FormState>", "validators"],
        files=["pubspec.yaml", "lib/main.dart", "lib/src/home.dart"],
        presets=[
            ("Valid order", '{"item":"coffee","qty":"2","email":"hayredin@gmail.com"}'),
            ("Quantity -3", '{"item":"coffee","qty":"-3","email":"hayredin@gmail.com"}'),
            ("Quantity abc", '{"item":"coffee","qty":"abc","email":"hayredin@gmail.com"}'),
            ("Bad email", '{"item":"coffee","qty":"2","email":"a@b"}'),
            ("Empty", '{"item":"","qty":"","email":""}'),
        ],
        try_items=[
            "Press <b>Submit</b> with everything empty: three errors appear and no SnackBar is shown.",
            "Type <code>coffee</code>, <code>2</code>, <code>hayredin@gmail.com</code> and Submit — the SnackBar reads <code>Ordered 2 x coffee, receipt to hayredin@gmail.com</code>.",
            "Try Quantity <code>abc</code>, <code>0</code>, <code>-3</code>; try Email <code>a@b</code> — each validator has its own message.",
            "Edit a field after touching it: with <code>AutovalidateMode.onUserInteraction</code> the error updates as you type; before you touch a field (or press Submit) it stays quiet.",
        ],
        notes=[
            ("", "<b>Flow on Submit:</b> <code>_form.currentState!.validate()</code> runs every <code>validator</code>; only if all return <code>null</code> does <code>save()</code> call each <code>onSaved</code> (storing <code>order.item</code>, <code>order.quantity</code>, <code>order.email</code>), then the SnackBar is shown."),
            ("good", "<b>Better than the starter:</b> Quantity uses <code>int.tryParse</code> and rejects <code>null</code> and values <code>&lt; 1</code> (the starter accepted <code>abc</code> and negative numbers); values are <code>trim()</code>-ed; an Email validator with a regex was added; validation runs <code>onUserInteraction</code> instead of <code>always</code>."),
            ("warn", "<b>Typo in the source:</b> the email error text says <code>Enter a valid email (example: hayredin===@mail.com)</code> — the extra <code>===</code> is a mistake in the original project; the regex itself is fine. The message was reproduced as written."),
            ("", "<b>Why save only when valid?</b> <code>int.parse(value!.trim())</code> in <code>onSaved</code> would throw a <code>FormatException</code> on <code>abc</code> if it ran before validation passed. <code>validate()</code> guarding <code>save()</code> keeps that safe."),
        ],
    ),
    dict(
        id="formwidget-starter", group="forms", icon="⚠️", accent="#2f6db3",
        title="Form Widgets — starter (validation bugs)", status="Starter", status_kind="warn",
        source="resource/FormWidget", src="formwidget-starter", zip="formwidget-starter.zip",
        blurb="The starter version shared as a zip. Its two validators only check for empty or zero, so negative numbers and non-numeric text pass Quantity, AutovalidateMode.always shows errors before you type, and there is no Email field.",
        tags=["AutovalidateMode.always", "int.tryParse", "validation bugs"],
        files=["pubspec.yaml", "lib/main.dart", "lib/src/home.dart"],
        presets=[
            ("Valid order", '{"item":"Coffee","qty":"2"}'),
            ("Quantity -3", '{"item":"Coffee","qty":"-3"}'),
            ("Quantity abc", '{"item":"Coffee","qty":"abc"}'),
            ("Item = spaces", '{"item":"   ","qty":"2"}'),
        ],
        try_items=[
            "Notice both errors are already visible on first load — that is <code>AutovalidateMode.always</code>.",
            "Type <code>Coffee</code> and Quantity <code>-3</code>, press Order — validation passes and the SnackBar prints <code>Quantity: -3</code>.",
            "Now type <code>abc</code> in Quantity and press Order — the validator also lets it through, <code>int.tryParse</code> returns <code>null</code>, and the order prints <code>Quantity: null</code>.",
            "Type <code>0</code> → <em>At least order one item</em>; type only spaces in Item — <code>value.isEmpty</code> is false, so whitespace passes as an item name.",
        ],
        notes=[
            ("bad", "<b>Bug 1 — negatives pass:</b> <code>int.tryParse('-3')</code> is <code>-3</code>, and the validator only rejects <code>== 0</code>. Fix: reject when <code>number == null || number &lt; 1</code>."),
            ("bad", "<b>Bug 2 — text passes as null:</b> for <code>abc</code>, <code>_valueAsInt</code> is <code>null</code>; <code>null == 0</code> is <code>false</code>, so no error is returned. Then <code>onSaved</code> stores <code>int.tryParse('abc')</code> = <code>null</code> in <code>int? quantity</code>. Fix: return an error when <code>_valueAsInt == null</code>."),
            ("warn", "<b>Bug 3 — errors before typing:</b> <code>autovalidateMode: AutovalidateMode.always</code> validates on the first build. Use <code>AutovalidateMode.onUserInteraction</code> (completed <em>formw</em>)."),
            ("", "<b>Bug 4 — no trim, no email:</b> <code>_validateItemRequired</code> only checks <code>value.isEmpty</code>, so <code>\"   \"</code> passes, and there is no email field. The completed form trims and adds Email with a regex."),
            ("", "<b>How Form works:</b> <code>GlobalKey&lt;FormState&gt;</code> lets the button call <code>_form.currentState!.validate()</code> and <code>save()</code>. Each <code>TextFormField</code> registers itself with the nearest <code>Form</code>, which fans the call out to every field."),
        ],
    ),
    dict(
        id="gesturedemo", group="gestures", icon="👆", accent="#0e7c86",
        title="Gestures — tap, double-tap, long-press, drag", status="Complete", status_kind="good",
        source="SemI2026/gesturedemo", src="gesturedemo", zip="gesturedemo.zip",
        blurb="A 200×200 teal GestureDetector box wired to onTap, onDoubleTap, onLongPress, onHorizontalDragUpdate and onPanUpdate — each callback shows a SnackBar.",
        tags=["GestureDetector", "onTap", "onDoubleTap", "onLongPress", "drag"],
        files=["pubspec.yaml", "lib/main.dart", "lib/src/home.dart"],
        try_items=[
            "Tap the teal box → <code>Container tapped</code>.",
            "Double-tap it (two quick taps) → <code>Container double tapped</code>.",
            "Press and hold for about half a second → <code>Container long pressed</code>.",
            "Drag mostly sideways → <code>Dragging to the right →</code> or <code>← Dragging to the left</code>.",
            "Drag mostly up/down → <code>Panning: dx, dy</code> with the last pointer delta.",
        ],
        notes=[
            ("", "<b>The gesture arena:</b> <code>GestureDetector</code> creates a recognizer per callback. Tap, double-tap and long-press compete: a double-tap wins only if the second press arrives before the double-tap timeout; holding still for ~500 ms lets the long-press recognizer win."),
            ("warn", "<b>Both drag handlers on one detector:</b> the source passes <code>onHorizontalDragUpdate</code> <em>and</em> <code>onPanUpdate</code>. They compete in the arena, so only one handles a given drag — this simulation reports a mostly-horizontal drag through the horizontal callback and a mostly-vertical drag through pan. For predictable widgets pick one (use <code>onPanUpdate</code> if you need both axes)."),
            ("", "<b>What is details?</b> <code>DragUpdateDetails.delta</code> is the movement since the previous event (<code>dx</code> horizontal, <code>dy</code> vertical, positive down). That is why the pan message is a small per-event delta rather than the total distance."),
            ("", "<b>Hit-testing:</b> the child <code>Container</code> has a <code>color</code>, so it is opaque to hit tests. A transparent container would not receive touches unless you wrap it or set <code>behavior: HitTestBehavior.opaque</code> on the detector."),
        ],
    ),
    dict(
        id="dragdemo", group="gestures", icon="↔️", accent="#0e7c86",
        title="Horizontal drag — box in a track (drag_demo.dart)", status="Extra file in gesturedemo", status_kind="info",
        source="SemI2026/gesturedemo (lib/src/drag_demo.dart)", src="gesturedemo", zip="gesturedemo.zip",
        blurb="The second GestureDetector example in the gesturedemo project: a draggable teal box positioned with Stack + Positioned inside a grey LayoutBuilder track, clamped to the track bounds.",
        tags=["LayoutBuilder", "Stack", "Positioned", "onHorizontalDragUpdate"],
        files=["lib/src/drag_demo.dart", "pubspec.yaml"],
        try_items=[
            "Drag the teal ⇄ box left and right — the title switches between <code>← Dragging to the left</code> and <code>Dragging to the right →</code>, and <code>Position: N</code> updates.",
            "Try to drag past either edge — it stops at <code>0</code> and at <code>c.maxWidth - box</code>.",
            "Release → <code>Released. Drag again</code>.",
        ],
        notes=[
            ("", "<b>How the clamp works:</b> <code>_x = (_x + details.delta.dx).clamp(0.0, c.maxWidth - box).toDouble()</code>. <code>LayoutBuilder</code> hands the builder the actual constraints of the track, so <code>c.maxWidth</code> is the real width on any phone. <code>box</code> is <code>static const double box = 80</code>."),
            ("", "<b>Why Positioned needs Stack:</b> <code>Positioned(left: _x, top: (c.maxHeight - box) / 2, child: …)</code> is only meaningful as a direct child of a <code>Stack</code>; the Stack overlays it on the track and centres it vertically."),
            ("", "<b>The extra state:</b> <code>_direction</code> is updated inside the same <code>setState</code> as <code>_x</code>; <code>onHorizontalDragEnd</code> resets the message. The simulation keeps the same logic and scales the box and track to fit the preview phone."),
            ("", "<b>Not wired into main.dart:</b> <code>lib/src/drag_demo.dart</code> is a separate example file — change <code>home:</code> in <code>main.dart</code> to <code>const DragDemo()</code> to run it."),
        ],
    ),
    dict(
        id="navi", group="nav", icon="🧭", accent="#6a4c93",
        title="Navigation — tabs, drawer and a missing route", status="Complete + latent bug", status_kind="warn",
        source="SemI2026/navi", src="navi", zip="navi.zip",
        blurb="Mainscreen with a BottomNavigationBar (Home / Search / Profile), a Drawer that switches tabs and closes itself, and an inactive Home widget whose About button calls Navigator.pushNamed(context, '/about') — a route that main.dart leaves commented out.",
        tags=["BottomNavigationBar", "Drawer", "Navigator.pushNamed", "routes"],
        files=["lib/main.dart", "lib/src/mainscreen.dart", "lib/src/homepage.dart", "lib/src/searchpage.dart", "lib/src/profilepage.dart", "lib/src/home.dart", "lib/src/aboutpage.dart", "pubspec.yaml"],
        try_items=[
            "Tap Home / Search / Profile in the bottom bar — the page swaps icons and AppBar title while the bar keeps its light-blue background.",
            "Tap ☰ to open the Drawer, then tap an item — the tab changes and <code>Navigator.pop(context)</code> closes the drawer. Tap the scrim to close it without changing tabs.",
            "In the <em>Home → About</em> panel below the phone, press the button without fixing the route: you get the real <code>Could not find a generator for route RouteSettings(\"/about\", null)</code> error.",
            "Turn on <em>Register the '/about' route</em>, press push again, then press the About button — it calls <code>Navigator.pop(context)</code> and returns Home.",
        ],
        notes=[
            ("bad", "<b>Latent bug in <code>lib/main.dart</code>:</b> <code>// '/about': (context) =&gt; const Aboutpage(title: 'John Doe', id: 123),</code> is commented out, so <code>pushNamed(context, '/about')</code> throws. It is latent because <code>Mainscreen</code> uses <code>Homepage</code>, <code>Searchpage</code> and <code>Profilepage</code>; the <code>Home</code> widget from <code>home.dart</code> is never shown by the running app."),
            ("good", "<b>Fix:</b> uncomment/create the route in the <code>routes</code> table (or use <code>onGenerateRoute</code>), then make <code>Home</code> reachable — for example as the first page in <code>pages</code> or via a button. The About panel lets you try both states."),
            ("", "<b>Routes table:</b> <code>MaterialApp(initialRoute: '/', routes: { '/': (context) =&gt; const Mainscreen(), '/about': (context) =&gt; const Aboutpage(title: 'John Doe', id: 123) })</code>. Named routes are convenient for small apps; for arguments that vary, pass them through the route builder or <code>onGenerateRoute</code>."),
            ("", "<b>Drawer + state:</b> the drawer items call <code>setState(() =&gt; _currentIndex = n)</code> and then <code>Navigator.pop(context)</code>. The drawer is a route itself, so pop closes the drawer, not the page. <code>BottomNavigationBar</code> with 3 fixed items shows all labels."),
        ],
    ),
    dict(
        id="coffee", group="coffee", icon="☕", accent="#6d4c41",
        title="Coffee — preferences with custom widgets", status="Complete", status_kind="good",
        source="coffee", src="coffee", zip="coffee.zip",
        blurb="The Coffee Preferences app: a brown Material 3 theme, a reusable StyleBodyText widget, a StyledButton wrapper around FilledButton, and a StatefulWidget Coffeeprefs that cycles strength (1–5) and sugar (0–5) while drawing beans and sugar cubes.",
        tags=["StatefulWidget", "FilledButton.styleFrom", "custom widgets", "Image.asset"],
        files=["pubspec.yaml", "lib/main.dart", "lib/src/home.dart", "lib/src/coffeeprefs.dart", "lib/src/styled_button.dart", "lib/src/style_body_text.dart"],
        try_items=[
            "Press <b>+</b> on the Strength row — beans are added one at a time: 1 → 2 → 3 → 4 → 5 → back to 1.",
            "Press <b>+</b> on the suger row — sugar cubes go 0 → 1 → … → 5 → back to 0.",
            "Notice both rows build their icons with a <code>for</code> loop inside the <code>children</code> list: <code>for (int i = 0; i &lt; strength; i++) Image.asset(...)</code>.",
        ],
        notes=[
            ("", "<b>Custom widgets:</b> <code>StyleBodyText</code> wraps a styled <code>Text</code> so the brown, bold, 20 px look is defined once. <code>StyledButton</code> wraps <code>FilledButton</code> and applies <code>FilledButton.styleFrom(backgroundColor: Colors.brown[600], foregroundColor: Colors.brown[100])</code>. Both are stateless and take their data through constructors."),
            ("warn", "<b>Typo in the source:</b> the second label is <code>StyleBodyText(\"suger\")</code> — it should be <em>sugar</em>. The simulation keeps the typo so you recognise it."),
            ("", "<b>Wrapping counters:</b> <code>strength = strength &lt; 5 ? strength + 1 : 1;</code> and <code>sugar = sugar &lt; 5 ? sugar + 1 : 0;</code> run inside <code>setState</code>. That ternary is the whole reset logic — note sugar starts at 0 while strength starts at 1."),
            ("", "<b>Constructor quirk:</b> the widgets declare <code>const new({super.key, ...})</code> — a constructor literally named <code>new</code> is legal Dart (the unnamed constructor can have any name), but it is unusual; the conventional form is <code>const StyledButton({super.key, ...})</code>."),
            ("", "<b>Asset weight:</b> the original <code>assets/img/coffee_bg.jpg</code> is 7500×3214 and 5.3 MB. It is declared in <code>pubspec.yaml</code> and drawn by <code>Image.asset(..., fit: BoxFit.fitWidth, alignment: Alignment.bottomCenter)</code> inside <code>Expanded</code>. The web preview and zip use a resized copy; in a real app downscale it to save bundle size and decode time."),
        ],
    ),
    dict(
        id="practice", group="practice", icon="🎨", accent="#2e7d4f",
        title="Practice — theme colours, not hard-coded numbers", status="Practice snippet", status_kind="info",
        source="test/practice", src="practice", zip="practice.zip",
        blurb="A tiny profile row built entirely from Theme.of(context): a 48 px circle in colorScheme.secondaryContainer with 'HT', a name using textTheme.titleMedium, and a Text.rich line mixing weights ('Lecturer · Room 214').",
        tags=["ThemeData(colorSchemeSeed)", "colorScheme", "Text.rich", "TextSpan"],
        files=["pubspec.yaml", "lib/main.dart"],
        try_items=[
            "Change <code>colorSchemeSeed</code> below the phone: the avatar background and 'HT' colour change together, because both come from the same generated <code>ColorScheme</code>.",
            "Read the code: <code>color: colors.onSecondaryContainer</code> keeps the letters readable on whatever container colour the theme picks — a hard-coded <code>Colors.white</code> or <code>0xFFFFFFFF</code> would not adapt.",
            "The name uses <code>maxLines: 1, overflow: TextOverflow.ellipsis</code>; the second line is <code>Text.rich</code> with a bold 'Lecturer' span and a plain ' · Room 214' span.",
        ],
        notes=[
            ("", "<b>One seed, a whole scheme:</b> <code>ThemeData(colorSchemeSeed: Colors.teal)</code> asks Material 3 to generate light and dark colour roles (primary, secondaryContainer, onSecondaryContainer, surface …) from one colour. <code>Theme.of(context)</code> then exposes them to every widget."),
            ("", "<b>Why <code>mainAxisSize: MainAxisSize.min</code>?</b> The outer <code>Row</code> and inner <code>Column</code> take only the width/height their children need, so the pair stays centred as a compact profile chip instead of stretching across the screen."),
            ("", "<b><code>const</code> where possible:</b> <code>const Demo({super.key})</code> and <code>const TextSpan</code> let Flutter skip rebuilding immutable subtrees — small here, but the same habit matters in long lists."),
            ("warn", "<b>Preview note:</b> the palette above uses representative Material 3 tonal values for each seed, so the exact hex shades may differ slightly from Flutter's generated scheme; the colour relationships (container / on-container / surface / on-surface) are the same."),
        ],
    ),
]


def _lc_rich(text):
    """Escape plain text while supporting `inline code` and **bold**."""
    s = html.escape(text, quote=False)
    s = re.sub(r"`([^`]+)`", lambda m: f"<code>{m.group(1)}</code>", s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    return s


def _lab_concepts_html(lab, guide):
    """Render the collapsible beginner concept guide for one lab."""
    lid = lab["id"]
    lessons = guide["lessons"]
    glossary = guide["glossary"]
    quiz = guide["quiz"]
    flow = "".join(f"<li>{_lc_rich(step)}</li>" for step in guide["flow"])

    lesson_html = []
    for i, ls in enumerate(lessons, 1):
        points = ""
        if ls.get("points"):
            points = '<ul class="lc-points">' + "".join(
                f"<li>{_lc_rich(p)}</li>" for p in ls["points"]
            ) + "</ul>"
        lesson_html.append(f'''
    <details class="lc-lesson" id="lab-{lid}-concept-{ls['id']}">
      <summary>
        <span class="lc-num" aria-hidden="true">{i}</span>
        <span class="lc-title">{_lc_rich(ls['title'])}</span>
        <span class="lc-chev" aria-hidden="true">▸</span>
      </summary>
      <div class="lc-lesson-body">
        <p class="lc-what">{_lc_rich(ls['what'])}</p>
        <div class="lc-inlab"><span class="lc-tag">In this lab</span> {_lc_rich(ls['inlab'])}</div>{('\n        ' + points) if points else ''}
        <div class="lc-example">
          <div class="lc-example-head"><span>Example</span><button class="lc-copy" type="button" data-lc-copy>Copy code</button></div>
          <pre class="lc-code"><code>{hl_dart(ls['example'])}</code></pre>
          <p class="lc-see"><b>What happens:</b> {_lc_rich(ls['see'])}</p>
        </div>
        <div class="lc-tip"><b>Remember:</b> {_lc_rich(ls['tip'])}</div>
      </div>
    </details>''')

    gloss_html = "".join(
        f"<div><dt>{_lc_rich(term)}</dt><dd>{_lc_rich(desc)}</dd></div>"
        for term, desc in glossary
    )
    quiz_html = "".join(
        f'''<details class="lc-q"><summary><span class="lc-qn">Q{i}.</span> {_lc_rich(q)}</summary><div class="lc-a">{_lc_rich(a)}</div></details>'''
        for i, (q, a) in enumerate(quiz, 1)
    )
    return f'''
  <details class="lab-concepts" id="lab-{lid}-concepts">
    <summary class="lc-summary">
      <span class="lc-arrow" aria-hidden="true">▸</span>
      <span class="lc-sum-title">📘 Concepts in this lab — beginner guide</span>
      <span class="lc-count">{len(lessons)} lessons · {len(glossary)} terms · {len(quiz)} self-check questions</span>
    </summary>
    <div class="lc-body">
      <div class="lc-intro">
        <p class="lc-lead">{_lc_rich(guide['intro'])}</p>
        <div class="lc-flow-wrap">
          <h4>How the code fits together</h4>
          <ol class="lc-flow">{flow}</ol>
        </div>
      </div>
      <div class="lc-controls">
        <span class="lc-controls-lbl">Lessons — tap a title to open one</span>
        <button class="btn btn-sm" type="button" data-lc-expand aria-expanded="false">Expand all lessons</button>
      </div>
      <div class="lc-lessons">{''.join(lesson_html)}
      </div>
      <h3 class="lc-h">Mini glossary</h3>
      <dl class="lc-glossary">{gloss_html}</dl>
      <h3 class="lc-h">Check yourself</h3>
      <p class="lc-hint">Try to answer before opening each question. Tap a question to reveal the answer.</p>
      <div class="lc-quiz">{quiz_html}</div>
    </div>
  </details>'''


def _lab_card(lab):
    base = SIM / "labs-source" / lab.get("src", lab["id"])
    file_tabs = []
    file_panels = []
    for i, entry in enumerate(lab["files"]):
        if isinstance(entry, tuple):
            label, rel = entry
        else:
            label = rel = entry
        path = base / rel
        code = path.read_text(encoding="utf-8")
        highlighted = hl_yaml(code) if rel.endswith((".yaml", ".yml")) else hl_dart(code)
        file_tabs.append(
            f'<button class="file-tab" type="button" role="tab" aria-selected="false" data-file-tab="{i}">{html.escape(label)}</button>'
        )
        file_panels.append(
            f'<div class="file-panel" role="tabpanel" data-file-panel="{i}" hidden><pre class="file-pre"><code>{highlighted}</code></pre></div>'
        )
    presets_html = ""
    if lab.get("presets"):
        btns = "".join(
            f'<button class="btn btn-sm" type="button" data-preset=\'{html.escape(json.dumps(json.loads(payload)), quote=True)}\'>{html.escape(name)}</button>'
            for name, payload in lab["presets"]
        )
        presets_html = f'''<div class="lab-presets" data-presets="{lab['id']}"><span class="lab-presets-lbl">Quick fill:</span>{btns}</div>'''
    notes_html = "".join(
        f'<div class="lab-callout{" " + kind if kind else ""}">{text}</div>'
        for kind, text in lab["notes"]
    )
    try_html = "".join(f"<li>{item}</li>" for item in lab["try_items"])
    tags_html = "".join(f"<span>{html.escape(t)}</span>" for t in lab["tags"])
    group_label = GROUP_LABEL.get(lab["group"], lab["group"])
    accent = lab.get("accent", "#2f6db3")
    concepts = LAB_CONCEPTS.get(lab["id"])
    concepts_html = _lab_concepts_html(lab, concepts) if concepts else ""
    concepts_btn = (
        f'<button class="btn btn-sm btn-concepts" type="button" data-open-concepts '
        f'aria-label="Open beginner concepts guide for this lab">📘 Concepts '
        f'<span class="lc-btn-count">({len(concepts["lessons"])})</span></button>'
        if concepts else ""
    )
    return f'''
<article class="lab-card" id="lab-{lab['id']}" data-lab="{lab['id']}" data-group="{lab['group']}" style="--accent:{accent}">
  <header class="lab-head">
    <div class="lab-ic" aria-hidden="true">{lab['icon']}</div>
    <div class="lab-head-main">
      <div class="lab-kicker">{html.escape(group_label)} · <code>{html.escape(lab['source'])}</code></div>
      <h2>{html.escape(lab['title'])}</h2>
      <p class="lab-blurb">{lab['blurb']}</p>
      <div class="lab-tags"><span class="pill {lab['status_kind']}">{html.escape(lab['status'])}</span>{tags_html}</div>
    </div>
    <div class="lab-head-actions">
      <a class="btn btn-primary btn-sm" href="labs-downloads/{lab['zip']}" download>⬇ Download project .zip</a>
      {concepts_btn}
      <a class="btn btn-sm" href="#lab-{lab['id']}-source" data-open-source>View source ↓</a>
    </div>
  </header>
  <div class="lab-body">
    <div class="lab-preview">
      <div class="lab-preview-host lab-render" data-lab-render="{lab['id']}"></div>
      {presets_html}
      <div class="lab-out" data-out aria-live="polite"><span class="lab-out-lbl">Phone output</span><span class="lab-out-msg">Tap or type inside the phone →</span></div>
    </div>
    <div class="lab-info">
      <div class="lab-try"><h3>Try it</h3><ul>{try_html}</ul></div>
      <div class="lab-notes">{notes_html}</div>
    </div>
  </div>{concepts_html}
  <details class="lab-source" id="lab-{lab['id']}-source">
    <summary><span class="src-arrow">▸</span> Source code — {len(lab['files'])} file{'s' if len(lab['files']) != 1 else ''} <span class="src-hint">same files as the downloaded project</span></summary>
    <div class="lab-files">
      <div class="file-bar">
        <div class="file-tabs" role="tablist" aria-label="Source files">{"".join(file_tabs)}</div>
        <button class="btn btn-sm" type="button" data-copy-file>Copy file</button>
      </div>
      <div class="file-panels">{"".join(file_panels)}</div>
    </div>
  </details>
</article>'''


def write_labs_page():
    group_chips = "".join(
        f'<button class="chip{" active" if g == "all" else ""}" type="button" data-lab-group="{g}">{html.escape(label)}</button>'
        for g, label in LAB_GROUPS
    )
    cards = "".join(_lab_card(lab) for lab in COURSE_LABS)
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Course Labs — Class Projects, Interactive · FlutterStudy</title>
<meta name="description" content="The Mobile Application Development class projects — common widgets, forms, gestures, navigation, the coffee app and practice — as interactive browser simulations with source code, runnable zips and beginner concept guides.">
{favicon_tags("assets/")}
<link rel="stylesheet" href="assets/site.css">
</head>
<body class="hub-page labs-page">
<a class="skip-link" href="#labs">Skip to labs</a>
{topbar("", active="labs")}
<main>
  <header class="page-hero">
    <div class="eyebrow light">Course labs · class projects</div>
    <h1>{len(COURSE_LABS)} class projects, running right here</h1>
    <p>Every project the class built — common widgets, forms, gestures, navigation, the coffee app and the practice snippet — as an interactive simulation you can tap, type in and break, with the original Dart source, a clean runnable <code>.zip</code>, and a beginner <strong>Concepts in this lab</strong> guide explaining every widget, keyword and API the code touches.</p>
    <div class="page-hero-actions">
      <a class="btn btn-light" href="demos.html">Guided simulations →</a>
      <a class="btn btn-ghost-light" href="library.html">Code library</a>
      <a class="btn btn-ghost-light" href="#labs">Browse labs ↓</a>
    </div>
  </header>
  <section class="labs-toolbar" id="labs">
    <div class="chip-row" id="labGroupChips" aria-label="Filter labs by topic">{group_chips}</div>
    <div class="labs-count" id="labCount">Showing all {len(COURSE_LABS)} class labs</div>
  </section>
  <div class="labs-list" id="labsList">{cards}
  </div>
  <section class="section labs-about" id="how">
    <div class="section-head">
      <div>
        <div class="eyebrow">How these work</div>
        <h2>Real class projects, re-built for the browser — with beginner concept guides</h2>
        <p>These labs are not compiled Flutter web builds. Each phone preview is a small JavaScript re-implementation of the project's widgets and state, written to behave like the Dart source so you can poke at it without installing Flutter. Below each preview you will also find a collapsible <strong>Concepts in this lab</strong> guide written for beginners.</p>
      </div>
    </div>
    <div class="labs-about-grid">
      <div class="lab-callout"><b>1 · The source is the real thing.</b> Every lab card includes the original files from <code>SemI2026/</code>, <code>resource/</code>, <code>coffee/</code> and <code>test/practice</code> — open <em>View source</em> to read them, and the downloaded <code>.zip</code> contains the same files plus a <code>pubspec.yaml</code> so it runs locally.</div>
      <div class="lab-callout good"><b>2 · The preview is a faithful simulation.</b> Layout, text and the interactions the source implements are reproduced (menus, validation, tabs, drawers, gestures, counters). Bugs in the starter projects are kept and labelled so you can see what goes wrong and what the completed version fixes.</div>
      <div class="lab-callout violet"><b>3 · Run a project locally.</b> Unzip it, run <code>flutter create .</code> once inside the folder to add the platform folders, then <code>flutter pub get</code> and <code>flutter run</code>. The two resource zips originally shipped only <code>lib/</code>; a starter <code>pubspec.yaml</code> and README were added for you.</div>
      <div class="lab-callout warn"><b>4 · New: learn every concept in the lab.</b> Press <em>📘 Concepts</em> on any lab (or open <em>Concepts in this lab</em> under its preview) for plain-language lessons, highlighted Dart examples with expected results, a mini glossary and self-check questions. Start with <em>How the code fits together</em>, then open lessons one at a time and keep the phone preview beside you. Deep links: <code>labs.html#lab-&lt;id&gt;-concepts</code> or <code>labs.html#lab-&lt;id&gt;-concept-&lt;lesson&gt;</code>.</div>
    </div>
  </section>
</main>
{footer("")}
<script src="assets/site.js"></script>
<script src="assets/labs.js"></script>
</body>
</html>'''
    (SIM / "labs.html").write_text(page)
    print("  labs.html")


if __name__ == "__main__":
    print("Building site…")
    build()
    print("done.")
