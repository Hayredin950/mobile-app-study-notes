# Mobile Application Development — Study Notes

Beginner-friendly, exam-ready study notes for the Mobile Application Development course
(Chapters 1–4, the sample mid-exam topics, three full mock exams and two transcribed past-year
tests). Every PDF is built from Markdown in `src/` with Pandoc → HTML → WeasyPrint.

## Interactive study hub (HTML + simulations)

Live site (GitHub Pages): **https://hayredin950.github.io/mobile-app-study-notes/**

Open **`simulator/index.html`** in any browser (or the root `index.html`, which redirects there) —
no server or install is needed. It is the single hub that links everything:

- **Books 00–09** as navigable HTML pages (`simulator/books/00.html` … `09.html`) with a table of
  contents, scroll-spy outline, reading progress, checklists saved in `localStorage`, copyable code,
  and PDF downloads. Every PDF in `output/` stays linked from the hub and each book page.
- **Past-year tests** (`simulator/books/08.html` and `books/09.html`, Books 8 and 9) — two real
  past-year papers transcribed from photographed pages: Part I (20 MCQs), Part II (4
  determine-the-output snippets) and Part III (1 program-writing task), followed by a quick answer
  grid, an explanation for every MCQ, compiler-checked Dart outputs with corrected fixes, and a full
  runnable model program. Book 8 flags its badly worded Q12/Q14; Book 9 flags Q13/Q15/Q19/Q20
  (duplicate options, two valid syntaxes, and a Dart 3 null-safety problem) and ships a runnable
  `Click Multi color` Flutter UI app.
- **Every code example** (450 blocks) rendered as a code card with an *Open in playground*,
  *Preview UI* or *Open simulation* link, plus *Run in browser* for Dart examples.
- **Simulations** — `simulator/sim.html?block=<id>` shows any single block with its expected
  output/UI/error, editable code or phone preview, and “Why it happens / What can fail” notes;
  `simulator/demos.html` lists 22 guided interactive labs (Provider, routes, forms, FutureBuilder,
  test runner, error decoder, …).
- **Code library** (`simulator/library.html`) — filter all 450 blocks by book, kind or keyword.
- **Search** (`simulator/search.html`) — full-text search across all books with highlighted matches.
- **Course labs** (`simulator/labs.html`) — 10 interactive class-project labs built from
  `SemI2026/`, `resource/CommonWidget`, `resource/FormWidget`, `coffee/` and `test/practice/`:
  Common Widgets (completed + starter with its `Row` overflow bug), TaskMate to-do app, validated
  order form (completed + starter with its validation bugs), gesture + drag demos, Navigation
  (tabs, drawer, missing `/about` route with a fix toggle), Coffee preferences, and a
  `colorSchemeSeed` practice snippet. Each card has a tap/type phone preview, “Try it” steps,
  flow/bug notes, a **View source** panel with per-file tabs and copy, and a clean runnable
  project `.zip` in `simulator/labs-downloads/`. Each lab also has a collapsible beginner
  **Concepts in this lab** guide (lessons with Dart examples, expected results, a mini glossary
  and self-check questions) written in `tools/lab_concepts.py`. Deep links:
  `labs.html#lab-<id>`, `labs.html#group-<group>`, `labs.html#lab-<id>-concepts` and
  `labs.html#lab-<id>-concept-<lesson>` (opens the guide and that lesson).

Every page is responsive: a hamburger menu replaces the top navigation at ≤1020px, library/search
filters collapse behind a toggle at ≤720px, book chapters open their contents in a slide-in drawer,
wide tables scroll inside their own `.table-wrap` instead of widening the page, and lab concept
guides stack their glossary and controls on narrow phones (≤720px and ≤380px).

The browser playground is a teaching simulator (a small Dart subset + a Flutter widget mock), not a
full Dart/Flutter runtime: unsupported features show a labelled error/placeholder. Widget previews
with callbacks (`onPressed`, `onTap`, `setState`, …) are interactive in the browser; static ones say
so and link to a guided demo or lab. The course-lab previews are JavaScript re-implementations of
the class projects (not compiled Flutter web), and the starter projects' bugs are reproduced on
purpose and explained on the page. Real Dart and Flutter behaviour was verified separately when the
notes were written.

To rebuild the site after editing `src/*.md`, `tools/js/*` or the simulator sources:

```bash
cd simulator
python3 tools/build_assets.py          # concatenate tools/js/* sources into assets/*.js
python3 tools/build_site.py            # regenerate books/, pages, catalog.js, search-index.js
python3 tools/build_assets.py --check  # verify the concatenated assets are up to date
```

Edit sources in `simulator/tools/js/` and rerun `build_assets.py`; do not edit the generated
concatenations (`assets/site.js`, `assets/labs.js`, `assets/widgetmock.js`, `assets/dartlite.js`,
`assets/demos-*.js`) by hand. Lab concept-guide content lives in `simulator/tools/lab_concepts.py`
and is rendered into `labs.html` by `build_site.py`. Page styles live in
`simulator/assets/site.css`.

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
| 8 | `08_Past_Year_Test.pdf` | 15 | Transcribed past-year test: 20 MCQs, 4 determine-the-output snippets and 1 program-writing task, with verified answers, compiler-checked outputs and a full Dart model solution |
| 9 | `09_Past_Year_Test_2.pdf` | 16 | Second transcribed past-year test: 20 MCQs, 4 determine-the-output snippets and 1 Flutter UI program, with verified answers, compiler-checked outputs and a full runnable model app |

Book 7 papers:

- **Paper 1 — Foundations:** Chapters 1–4 only.
- **Paper 2 — Sample Simulation:** all sample mid-exam topics (ephemeral/app state, `watch`/`read`, Provider, routes, keys, notifiers, validators, tests).
- **Paper 3 — Integration Challenge:** harder mixed questions combining all topics.

Each paper follows the sample weighting: Part A 20% · Part B 25% · Part C 20% · Part D 20% · Part E 15%.

Books 8 and 9 are the past-year tests (Parts I–III, 40 marks each) with their answer keys: see
`books/08.html` and `books/09.html` online, or `output/08_Past_Year_Test.pdf` and
`output/09_Past_Year_Test_2.pdf`. Their printed wording is preserved. Book 8 flags Q12 and Q14 as
ambiguous/flawed; Book 9 flags Q13 (duplicate options), Q15 (two valid syntaxes), Q19 (non-nullable
optional parameter rejected by Dart 3) and Q20 (identical map literals), and gives the expected exam
key alongside the exact Dart behaviour.

## Rebuilding the PDFs

From this folder:

```bash
python3 build.py            # rebuild every src/*.md into output/*.pdf
python3 build.py 07_ 08_ 09_    # rebuild only Books 7, 8 and 9
python3 build.py 05_ 06_    # rebuild 05 and 06
```

Requirements: `pandoc`, `weasyprint`, Python 3 with `fitz` (PyMuPDF, used for page counts), and the
fonts used in `style.css` (Carlito, Caladea, DejaVu, JetBrains Mono). The Pandoc highlight-style
deprecation warning is harmless.

## Source layout

- `src/00_Study_Plan.md` … `src/09_Past_Year_Test_2.md` — the Markdown files Pandoc actually builds.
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
  `sim.html`, `labs.html`, `library.html`, `search.html`, generated `assets/catalog.js` /
  `search-index.js`, `assets/labs/` (web-resized class-project images), `labs-source/` (copied
  class-project sources behind the labs page and source viewer), `labs-downloads/` (clean runnable
  project zips), `assets/site.css`, and `tools/build_site.py`, `tools/build_assets.py`,
  `tools/lab_concepts.py` + `tools/js/` sources (`site_*`, `labs.js`, `widgetmock_*`, `dartlite_*`,
  `demos-*`).

## Verification

Dart outputs, Flutter lifecycle/layout/Provider error messages, and the unit/widget tests shown in
the books were checked by running Dart or Flutter tests before being written into the notes. The
past-year tests' Part II/III code and claimed outputs were run with Dart 3.13 (including the exact
compile errors), and Book 9's Flutter UI program was checked with Flutter 3.47 (`flutter analyze`
plus a widget test). If you change a code snippet or its claimed output, run it again and update the
question/solution and marking scheme together.
