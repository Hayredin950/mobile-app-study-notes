---
title: "Start Here — Study Plan & Exam Blueprint"
subtitle: "How to use this pack, exactly what the exam asks, and the fastest route from “I know nothing about Flutter” to “I can write and debug it myself”."
kicker: "Mobile Applications Development · Exam Pack"
covermeta: |
  **Course:** Mobile Applications Development (B.Sc. Computer Science)<br>
  **Instructor material:** Chapters 1–4<br>
  **Exam coverage:** everything up to and including *Using Common Widgets*<br>
  **Mid exam:** 30% · Parts A–E<br>
  **Pack contents:** 7 books + this plan
coverbox: |
  **Read this book first.** It tells you what is examinable, in what form, and in what order to study the rest of the pack. Every other book follows the order of this plan.
boxhead: "How to use this pack"
---

# Start Here — Study Plan & Exam Blueprint

You have one goal: walk into the exam able to **explain**, **predict**, **fix**, **complete** and **test** Flutter/Dart code. Those five verbs are literally the five parts of the paper. This book maps every one of them to a section of the pack, then gives you a day-by-day plan and the answer templates that earn marks.

::: keyidea
You are not being tested on how much you can memorise. You are being tested on whether you understand **three models**:

1. **The tree model** — widgets → elements → render objects.
2. **The state model** — state changes, the UI is rebuilt from the new state.
3. **The constraint model** — parents pass constraints down, children report sizes up.

Almost every question in Parts B, C and D is one of those three models wearing a costume.
:::

## 1. What the exam covers

The instructor's coverage list stops at **Chapter 4 — Using Common Widgets**. Everything you can be asked comes from these topics:

| Chapter | Topics in the coverage list | Book in this pack |
|---|---|---|
| 1 | Introducing Flutter; widgets and elements; widget lifecycle events; StatelessWidget and StatefulWidget lifecycle; the widget tree | **Book 1** |
| 2 | Setting up the project; using Hot Reload | **Book 2** |
| 3 | Why Dart; commenting; referencing and declaring variables; operators; flow statements; functions; import packages; classes; inheritance; mixins; asynchronous programming | **Book 3** |
| 4 | Basic widgets; SafeArea; Container; Text; RichText; Column; Row; buttons; FloatingActionButton; AssetBundle; checking orientation | **Book 4** |

Book 5 (**Exam Skills**) adds the four things the sample paper tests that Chapter 4 does not cover: **ephemeral vs app state**, **`watch` / `read`**, **routes**, and **tests**. Book 6 is a drill workbook. Book 7 contains three full mock papers with answer keys and marking schemes.

::: note
The sample paper you were given (Parts A–E, 20/25/20/20/15 %) is the *shape* of the mid exam. Book 7 reproduces that shape three times, so by the exam you will have written the paper three times under time pressure.
:::

## 2. The paper, part by part

| Part | Item type | What it checks | Share | Your weapon |
|---|---|---|---|---|
| **A** | Explain a concept in two or three sentences | native / web / cross-platform compared; widget, element and render object; lifecycle; ephemeral and app state; `watch` and `read` | 20 % | The **Definition boxes** in Books 1 and 5 |
| **B** | Read the code, predict the output or the screen | Dart async order; null safety; layout constraints; rebuilds | 25 % | **Trace boxes** in Books 3 and 4 |
| **C** | Find the error and correct it | a layout error; a route; a provider used wrongly; a key | 20 % | The **Common trap** boxes + the error catalogue (§5) |
| **D** | Complete the code (fill blanks / put lines in order) | a notifier method; a form validator; a widget | 20 % | The **skeletons** in Book 5 |
| **E** | Write two test cases for a given function | unit or widget test with `expect` | 15 % | The **test template** in Book 5, §7 |

### The marking reality

- **Part A is free marks if you prepare five answers.** They name the topics in advance. Memorise the five definition boxes; they are written to be exactly 2–3 sentences.
- **Part B rewards method, not genius.** Never guess. Write the trace line by line in the margin, exactly as §4 teaches.
- **Part C is pattern recognition.** There are about 25 errors that account for 95 % of all Flutter beginner errors. Learn the catalogue and you will spot them in seconds.
- **Part D is muscle memory.** Type the skeletons yourself once; do not just read them.
- **Part E is a formula.** Arrange–Act–Assert. Two `expect`s per test is enough.

## 3. The only mental model you need on day one

Flutter is a **declarative** UI toolkit. You do not tell the screen “change this pixel”. You tell Flutter “given this state, the screen looks like *this*”, and Flutter works out the difference.

```text
        YOUR CODE                         FLUTTER
   ┌──────────────────┐          ┌─────────────────────────┐
   │  build() returns │  ──────► │  Widget tree  (cheap,    │
   │  a tree of       │          │  immutable, thrown away) │
   │  widgets         │          └───────────┬─────────────┘
   └──────────────────┘                      │ inflate
                                             ▼
                                 ┌─────────────────────────┐
                                 │  Element tree (long-     │
                                 │  lived, remembers state, │
                                 │  knows its position)     │
                                 └───────────┬─────────────┘
                                             │ create / update
                                             ▼
                                 ┌─────────────────────────┐
                                 │  Render tree (layout,    │
                                 │  paint, hit-testing)     │
                                 └─────────────────────────┘
```

When state changes, `setState` marks one element dirty. On the next frame Flutter calls **that element's** `build()` again, gets a *new* widget subtree, compares it with the old one (same `runtimeType` and same `key` → update in place, otherwise throw the element away and build a new one), and only touches the render objects that actually changed.

That single paragraph answers a surprising number of exam questions: why widgets are immutable, why `build` must be pure, why keys matter, why state survives a rebuild, and why the UI “updates itself”.

::: memory
**C**onstraints go **down**. **S**izes go **up**. **P**arents set **p**ositions.

**C-S-P** — say it out loud once a day until the exam. It is the answer to every layout question.
:::

## 4. How to answer each part (templates)

### Part A — explain in 2–3 sentences

Use this three-beat structure: **(1) what it is → (2) what it does / why it exists → (3) one concrete example or consequence.**

> *“A widget is an immutable configuration object that describes part of the UI. It is cheap and disposable: when state changes, Flutter builds a new widget tree and compares it with the old one. The element, not the widget, is the long-lived object that holds state and position in the tree.”*

That is 3 sentences, contains the definition, the reason, and the mechanism. Marks come from the **mechanism**, not the vocabulary.

::: exam
Never write a single sentence, and never write a paragraph. Two or three sentences that each carry one idea. If you can add “because …”, you are probably earning the mark.
:::

### Part B — predict the output

Do this in a fixed order, every time:

1. **Underline every `print`** in source order.
2. **Mark each line** as `SYNC`, `MICRO` (microtask) or `EVENT` (event queue).
3. Emit all `SYNC` first, then all `MICRO`, then `EVENT`.
4. For widgets: draw the tree, then apply C-S-P to find sizes, then apply `mainAxisAlignment` to place children.
5. Write the answer as a vertical list, one line per `print`.

### Part C — find the error

Use the **five-question sweep**:

1. Is the widget that needs `context` *below* the widget that provides it?
2. Is a scrollable (or `Expanded`) inside an unbounded parent?
3. Is `setState` called after `await` without a `mounted` check?
4. Does `Container` have both `color` and `decoration`?
5. Is a `GlobalKey` duplicated, or is a `ValueKey` missing in a reorderable list?

### Part D — complete the code

Fill blanks from the **inside out**: the smallest expression first (`notifyListeners()`, `value.isEmpty ? 'Required' : null`), then the wrapper (`ChangeNotifierProvider`), then the call site (`context.read<Cart>().add(item)`).

### Part E — write two tests

```dart
test('description of the behaviour', () {
  // Arrange
  final cart = Cart();
  // Act
  cart.add('Coffee');
  // Assert
  expect(cart.itemCount, 1);
  expect(cart.total, 3.50);
});
```

Two tests, each with at least one `expect`, is a complete answer. Test the **happy path** and the **edge case** (empty input, zero, negative, null).

## 5. The error catalogue (learn this once, use it all term)

These are the errors that appear in Part C and in real life. Book 5 expands each one.

| # | Message you see | Real cause | One-line fix |
|---|---|---|---|
| 1 | `A RenderFlex overflowed by 42 pixels` | Row/Column children too wide/tall | `Expanded` / `Flexible`, or scroll |
| 2 | `Vertical viewport was given unbounded height` | `ListView` inside `Column` | wrap in `Expanded` or `SizedBox(height:)` |
| 3 | `RenderFlex children have non-zero flex but incoming height constraints are unbounded` | `Expanded` inside a `Column` inside a scroll view | remove `Expanded`, or bound the height |
| 4 | `Cannot provide both a color and a decoration` | `Container(color:, decoration:)` | put the colour *inside* `BoxDecoration` |
| 5 | `Null check operator used on a null value` | `!` on something that is `null` | check first, or use `??` |
| 6 | `The following NoSuchMethodError was thrown building` | typo / wrong type / `dynamic` | fix the name or the type |
| 7 | `setState() called after dispose()` | async callback finished after the screen closed | `if (!mounted) return;` |
| 8 | `Could not find the correct Provider<X> above this widget` | provider is below, or in a sibling route | move provider above `MaterialApp` |
| 9 | `No Directionality widget found` | widget used outside `MaterialApp`/`Directionality` | wrap in `MaterialApp` |
| 10 | `Scaffold.of() called with a context that does not contain a Scaffold` | `context` is the Scaffold's own parent | wrap in `Builder` |
| 11 | `There are multiple heroes that share the same tag` | two `FloatingActionButton`s on one screen | give each a `heroTag` |
| 12 | `Unable to load asset: assets/x.png` | path mismatch or missing `pubspec.yaml` entry | fix path, add to `pubspec`, restart |
| 13 | `Duplicate GlobalKey detected in widget tree` | same `GlobalKey` used twice | one key per widget |
| 14 | `type 'int' is not a subtype of type 'String'` | wrong type at runtime (`dynamic`, JSON) | cast or parse |
| 15 | `LateInitializationError: Field 'x' has not been initialized` | `late` field read before assignment | assign in `initState` or drop `late` |

## 6. Eight-day study plan

Each day is 2–3 hours. Do not read passively: **type every code block** and run it.

| Day | Study | Produce |
|---|---|---|
| 1 | Book 1 §1–4 (what Flutter is, architecture, widget/element/render) | Write the 3 definitions from memory |
| 2 | Book 1 §5–7 (lifecycle, keys, widget tree) + Book 2 (project, hot reload) | Draw the lifecycle diagram from memory |
| 3 | Book 3 §1–5 (variables, null safety, operators, strings, collections) | Do Workbook drills A1–A20 |
| 4 | Book 3 §6–9 (flow, functions, classes, inheritance, mixins) | Do Workbook drills B1–B15 |
| 5 | Book 3 §10 (async) — the highest-value section for Part B | Do the 5 async-order traces |
| 6 | Book 4 §1–5 (layout, Container, Text, Row/Column) | Do the 8 layout debugging drills |
| 7 | Book 4 §6–9 (buttons, FAB, assets, orientation) + Book 5 (state, routes, forms, tests) | Write 4 tests without looking |
| 8 | Book 7 — Mock Paper 1 under time, then mark it | Redo every question you lost marks on |

::: exam
If you only have **one day**, do this: Book 0 §5 (error catalogue), Book 3 §10 (async), Book 4 §3 (layout), Book 5 §2–4 (`watch`/`read`, routes, validators), Book 5 §7 (tests). That is roughly 70 % of the paper.
:::

## 7. Master cram sheet

### Definitions (Part A)

**Flutter.** An open-source UI toolkit from Google that builds apps for mobile, web and desktop from one Dart codebase. It compiles to native machine code and draws every pixel with its own rendering engine instead of calling the platform's widgets.

**Widget / Element / RenderObject.** A widget is an immutable description of part of the UI — cheap and disposable. An element is the long-lived object that instantiates a widget, holds its state and its place in the tree, and is what `BuildContext` actually is. A render object does layout, painting and hit-testing, and it is the only one of the three that knows sizes and positions.

**Lifecycle.** The fixed sequence of callbacks a widget receives from creation to destruction: `createState → initState → didChangeDependencies → build → didUpdateWidget → deactivate → dispose`. You override these to start work once (`initState`), react to inherited-data changes (`didChangeDependencies`), and release resources (`dispose`).

**Ephemeral state.** State that belongs to one widget and that nobody else needs — a checkbox, an animation, the current page of a `PageView`. It lives in a `State` object and is changed with `setState`.

**App state.** State that many widgets share and that must outlive a single screen — the signed-in user, a cart, a list of orders loaded from a server. It lives above the widgets that use it (Provider, Riverpod, Bloc) so that every screen sees the same value.

**`watch` vs `read`.** `context.watch<T>()` subscribes the current widget to `T`, so the widget rebuilds whenever `T` notifies. `context.read<T>()` only looks the value up once, without subscribing, so it is the correct choice inside callbacks such as `onPressed`.

### Numbers and names

| Fact | Value |
|---|---|
| Flutter announced / 1.0 | 2017 / December 2018 |
| Language | Dart (AOT for release, JIT for debug) |
| Renderer | Skia, now Impeller |
| Frame budget | 16 ms at 60 fps, 8 ms at 120 fps |
| Hot reload | under ~2 s, keeps state |
| Entry point | `void main() => runApp(const MyApp());` |
| Root widget | `MaterialApp` (Material) or `CupertinoApp` (iOS look) |
| Screen skeleton | `Scaffold` |
| 3 trees | widget → element → render |
| 3 layout rules | constraints down, sizes up, parent positions |

## 8. Diagnostic quiz (10 minutes)

Answer before reading further; the answers are at the end of this book.

1. Name the three trees and say which one holds state.
2. Why can a widget be thrown away every frame without losing the counter value?
3. `7 ~/ 2` = ? `7 / 2` = ? `-7 % 2` = ?
4. What is printed?
   ```dart
   void main() {
     print('A');
     Future(() => print('B'));
     Future.microtask(() => print('C'));
     print('D');
   }
   ```
5. A `Column` contains a `ListView`. What error do you get, and what is the fix?
6. `Container(color: Colors.red, decoration: BoxDecoration(...))` — what happens?
7. What is the difference between hot reload and hot restart?
8. `initState` cannot use `context` to read an `InheritedWidget`. Why, and where do you do it instead?
9. Which is correct inside `onPressed` and why: `context.watch<Cart>()` or `context.read<Cart>()`?
10. Write one `expect` that checks a function `add(2,3)` returns 5.

::: answer
1. Widget, element, render object. The **element** holds state.
2. Because state lives in the `State` object owned by the element, not in the widget; the widget is only a configuration snapshot.
3. `3`, `3.5`, `1` (Dart's `%` with a positive divisor is never negative).
4. `A`, `D`, `C`, `B` — synchronous code first, then microtasks, then event-queue callbacks.
5. `Vertical viewport was given unbounded height`; wrap the `ListView` in `Expanded` (or give it a fixed height).
6. Assertion error: you may not pass both; put the colour inside the `BoxDecoration`.
7. Hot reload re-runs `build` and keeps state; hot restart restarts the app and loses state.
8. Because `initState` runs before the element is fully mounted and dependencies are resolved; use `didChangeDependencies` (or `WidgetsBinding.instance.addPostFrameCallback`).
9. `read` — `watch` inside a callback subscribes nothing useful and can throw when called outside `build`.
10. `expect(add(2, 3), 5);`
:::

## 9. What “good” looks like in the exam

A student who scores 90+ does four things differently:

1. **They draw.** Trees, boxes, arrows. Examiners give marks for a correct diagram even when the prose is weak.
2. **They name the mechanism.** Not “it rebuilds” but “`setState` marks the element dirty, so `build` runs again on the next frame”.
3. **They answer the question asked.** Part A says two or three sentences — they write three sentences, not three paragraphs.
4. **They budget time.** 20 % of the marks in 20 % of the time. Part A should take 12 minutes, not 35.

::: checklist
Before you close this book:

- [ ] I can say the three-tree model out loud in 30 seconds.
- [ ] I can say C-S-P and use it on a `Row`.
- [ ] I know the 15 errors in §5 by symptom.
- [ ] I have a study day for each of Books 1–7.
- [ ] I scored at least 7/10 on the diagnostic quiz.
:::

Now open **Book 1** and start at §1.
