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

BOOK_BY_ID = {b["id"]: b for b in BOOKS}
DEMO_BY_KEY = {d["key"]: d for d in DEMOS}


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
      <p>Book {bid_book} of 7 · Built from <code>src/{md_path.name}</code> · The PDF version stays available in <code>output/</code>.</p>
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
    return f'''<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="{prefix}index.html"><span class="brand-mark">F</span><span class="brand-text">Flutter<strong>Study</strong></span></a>
    <nav class="topnav" aria-label="Main">
      <a class="{cls("hub").strip()}" href="{prefix}index.html">Hub</a>
      <a class="{cls("books").strip()}" href="{prefix}index.html#books">Books</a>
      <a class="{cls("demos").strip()}" href="{prefix}demos.html">Simulations</a>
      <a class="{cls("library").strip()}" href="{prefix}library.html">Code library</a>
      <a class="{cls("search").strip()}" href="{prefix}search.html">Search</a>
    </nav>
    <a class="top-search" href="{prefix}search.html" aria-label="Search everything"><span>⌕</span><span class="top-search-text">Search notes &amp; code…</span></a>
  </div>
</header>'''


def footer(prefix=""):
    return f'''<footer class="site-footer site-footer-wide">
  <div>
    <strong>FlutterStudy</strong> — interactive companion to the Mobile Application Development notes.
    <span class="muted">The eight PDFs in <code>output/</code> remain the print version.</span>
  </div>
  <div class="footer-links">
    <a href="{prefix}index.html">Hub</a>
    <a href="{prefix}index.html#books">All books</a>
    <a href="{prefix}demos.html">Simulations</a>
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

    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FlutterStudy — Interactive Study Hub</title>
<meta name="description" content="Interactive companion to the Mobile Application Development study notes: eight books, 400+ code simulations and three mock exams.">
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
        <p class="hero-sub">All eight study-note books in one place — every code example has a simulation you can run, edit or step through, with plain-English explanations of why it behaves that way and what breaks it.</p>
        <form class="hero-search" action="search.html" method="get">
          <span class="hs-icon">⌕</span>
          <input type="search" name="q" placeholder="Search all notes &amp; code: keys, Provider, setState, overflow…" aria-label="Search notes and code">
          <button class="btn btn-primary" type="submit">Search</button>
        </form>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="books/00.html">Start with the study plan</a>
          <a class="btn btn-ghost-light btn-lg" href="demos.html">✦ Explore {len(DEMOS)} interactive simulations</a>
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
      <div><strong>8</strong><span>books, fully online</span></div>
      <div><strong>{total_blocks}</strong><span>code examples catalogued</span></div>
      <div><strong>{len(DEMOS)}</strong><span>guided simulations</span></div>
      <div><strong>3</strong><span>full mock exams</span></div>
      <div><strong>100%</strong><span>offline-friendly</span></div>
    </div>
  </section>

  <section class="section" id="books">
    <div class="section-head">
      <div>
        <div class="eyebrow">The full library</div>
        <h2>Eight books, one place</h2>
        <p>Read each book online exactly as it appears in the PDF — with every code block turned into a live example. The original PDFs stay one click away.</p>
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

  <section class="section" id="exam">
    <div class="exam-band">
      <div class="eb-copy">
        <div class="eyebrow light">Exam mode</div>
        <h2>Sit a full mock, then mark it yourself</h2>
        <p>Three complete 100-mark, 90-minute papers in the real Parts A–E format, each with a detailed answer key and marking scheme. Every code answer links straight to the matching simulation.</p>
        <div class="eb-actions">
          <a class="btn btn-light" href="books/07.html#paper-1-foundations-paper-chapters-14">Mock Exams online</a>
          <a class="btn btn-ghost-light" href="../output/07_Mock_Exams.pdf" target="_blank" rel="noopener">Print PDF (43 pages)</a>
        </div>
      </div>
      <div class="eb-papers">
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
        <h2>The original PDFs</h2>
        <p>Every PDF remains in <code>study-notes/output/</code> and opens in a new tab. The HTML books are generated from the same source files, so they stay in sync.</p>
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
    <div class="chip-row" id="libBookChips"><button class="chip active" type="button" data-lib-book="all">All books</button>{chips}</div>
    <div class="chip-row small" id="libKindChips">{kind_chips}</div>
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
    <p class="search-hint">Searches all eight books, every code example, and simulation descriptions. Use <kbd>/</kbd> to focus the box.</p>
  </header>
  <section class="search-body">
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


if __name__ == "__main__":
    print("Building site…")
    build()
    print("done.")
