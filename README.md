# Mobile Application Development — Study Notes

Beginner-friendly, exam-ready study notes for the Mobile Application Development course
(Chapters 1–4, the sample mid-exam topics, and three full mock exams). Every PDF is built
from Markdown in `src/` with Pandoc → HTML → WeasyPrint.

## Interactive study hub (HTML + simulations)

Live site (GitHub Pages): **https://hayredin950.github.io/mobile-app-study-notes/**

Open **`simulator/index.html`** in any browser (or the root `index.html`, which redirects there) —
no server or install is needed. It is the single hub that links everything:

- **Books 00–07** as navigable HTML pages (`simulator/books/00.html` … `07.html`) with a table of
  contents, scroll-spy outline, reading progress, checklists saved in `localStorage`, copyable code,
  and PDF downloads. The original PDFs in `output/` are unchanged and stay linked from every hub page.
- **Every code example** (417 blocks) rendered as a code card with an *Open in playground*,
  *Preview UI* or *Open simulation* link, plus *Run in browser* for Dart examples.
- **Simulations** — `simulator/sim.html?block=<id>` shows any single block with its expected
  output/UI/error, editable code or phone preview, and “Why it happens / What can fail” notes;
  `simulator/demos.html` lists 22 guided interactive labs (Provider, routes, forms, FutureBuilder,
  test runner, error decoder, …).
- **Code library** (`simulator/library.html`) — filter all 417 blocks by book, kind or keyword.
- **Search** (`simulator/search.html`) — full-text search across all books with highlighted matches.

The browser playground is a teaching simulator (a small Dart subset + a Flutter widget mock), not a
full Dart/Flutter runtime: unsupported features show a labelled error/placeholder. Real Dart and
Flutter behaviour was verified separately when the notes were written.

To rebuild the site after editing `src/*.md` or the simulator sources:

```bash
cd simulator
python3 tools/build_site.py     # regenerates books/, pages, catalog.js, search-index.js
```

Simulator sources live in `simulator/tools/js/` (concatenated into `simulator/assets/`) and
`simulator/assets/site.css`, `widgetmock.js` and `dartlite*.js`.

## What is in `output/`

| # | PDF | Pages | What it covers |
|---|---|---|---|
| 0 | `00_Study_Plan.pdf` | 10 | How to study, exam blueprint, diagnostic quiz, 7-day plan, what a “good” answer looks like |
| 1 | `01_Chapter1_Introducing_Flutter.pdf` | 16 | Flutter, Dart, native vs web vs cross-platform, the three trees, lifecycle, Hot Reload/Restart |
| 2 | `02_Chapter2_Hello_World_Project.pdf` | 13 | Project structure, `main()`/`runApp`, widgets, `MaterialApp`/`Scaffold`, `StatefulWidget`, keys, assets |
| 3 | `03_Chapter3_Dart_Basics.pdf` | 38 | Variables, null safety, operators, control flow, collections, functions, classes, inheritance, mixins, enums, async |
| 4 | `04_Chapter4_Common_Widgets.pdf` | 29 | `Container`, text, buttons, images, icons, `Row`/`Column`, `Expanded`, scrolling lists, `Stack`, `SafeArea`, layout debugging |
| 5 | `05_Exam_Skills.pdf` | 37 | Ephemeral vs app state, `ChangeNotifier`, Provider `watch`/`read`, routes, keys, forms and validators, testing, debugging playbook |
| 6 | `06_Workbook.pdf` | 44 | Exercise workbook: diagnostic, Drills 1–6, 50 Dart predict-output questions, find-the-error, write-code, widget tests, rapid-fire |
| 7 | `07_Mock_Exams.pdf` | 43 | Three 100-mark, 90-minute mock papers (Foundations, Sample Simulation, Integration Challenge) with full answer keys, marking schemes, score tracker and final checklist |

Book 7 papers:

- **Paper 1 — Foundations:** Chapters 1–4 only.
- **Paper 2 — Sample Simulation:** all sample mid-exam topics (ephemeral/app state, `watch`/`read`, Provider, routes, keys, notifiers, validators, tests).
- **Paper 3 — Integration Challenge:** harder mixed questions combining all topics.

Each paper follows the sample weighting: Part A 20% · Part B 25% · Part C 20% · Part D 20% · Part E 15%.

## Rebuilding the PDFs

From this folder:

```bash
python3 build.py            # rebuild every src/*.md into output/*.pdf
python3 build.py 07_        # rebuild only files whose name contains "07_"
python3 build.py 05_ 06_    # rebuild 05 and 06
```

Requirements: `pandoc`, `weasyprint`, Python 3 with `fitz` (PyMuPDF, used for page counts), and the
fonts used in `style.css` (Carlito, Caladea, DejaVu, JetBrains Mono). The Pandoc highlight-style
deprecation warning is harmless.

## Source layout

- `src/00_Study_Plan.md` … `src/07_Mock_Exams.md` — the Markdown files Pandoc actually builds.
- `src/parts/` — authoring parts for the longer books. They are concatenated into `src/*.md`:

  ```bash
  cd src/parts
  cat ch3_p1.md ch3_p2.md > ../03_Chapter3_Dart_Basics.md
  cat ch4_p1.md ch4_p2.md > ../04_Chapter4_Common_Widgets.md
  cat ch5_p1.md ch5_p2.md > ../05_Exam_Skills.md
  cat ch6_p1.md ch6_p2.md > ../06_Workbook.md
  cat ch7_p1.md ch7_p2.md ch7_p3.md > ../07_Mock_Exams.md
  cd ../.. && python3 build.py
  ```

  Edit the part files, not the concatenated book, so later rebuilds do not overwrite your changes.
- `style.css` — print stylesheet (callouts, tables, code blocks, TOC, checklists, page breaks).
- `template.html` — HTML cover/TOC template.
- `build/` — intermediate HTML generated by Pandoc (safe to delete; recreated on build).
- `output/` — final PDFs (linked from the hub, e.g. `simulator/index.html` → PDF).
- `simulator/` — static study-hub site: `index.html` hub, `books/` HTML replicas, `demos.html`,
  `sim.html`, `library.html`, `search.html`, generated `assets/catalog.js` / `search-index.js`,
  and `tools/build_site.py` + `tools/js/` sources.

## Verification

Dart outputs, Flutter lifecycle/layout/Provider error messages, and the unit/widget tests shown in
the books were checked by running Dart or Flutter tests before being written into the notes. If you
change a code snippet or its claimed output, run it again and update the question/solution and
marking scheme together.
