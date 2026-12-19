---
title: "Mock Exams & Answer Keys"
subtitle: "Three full papers in the sample mid-exam format — sit them under timed conditions, then mark yourself with the detailed scheme and see exactly which rule you missed."
kicker: "Book 7 · Mock Exams"
covermeta: |
  **Format of every paper:** Part A definitions (20%) · Part B predict/explain (25%) · Part C find the error (20%) · Part D complete the code (20%) · Part E write tests (15%)<br>
  **Time:** 90 minutes per paper · **Total:** 100 marks<br>
  **Papers:** 1 Foundations (Ch 1–4) · 2 Sample Simulation (all sample-paper topics) · 3 Integration Challenge (harder mixed)
coverbox: |
  A mock exam is not a test of how you feel — it is a rehearsal of the exact moves the real paper needs. Sit each paper closed-book, in one 90-minute block, writing answers by hand or typing them in a single file. Then mark yourself strictly with the scheme and fill in the tracker at the end.
boxhead: "Before you start"
---

# Mock Exams & Answer Keys

## 0. How to sit these papers

| Rule | Why |
|---|---|
| **Closed-book, no IDE** for Parts A–C | The real exam asks you to recall and read code, not autocomplete it. |
| **90 minutes, one sitting** | Trains pacing: Part A ≈ 15 min, B ≈ 25, C ≈ 20, D ≈ 20, E ≈ 10. |
| **Write Dart for every code answer** | Part C/D/E marks reward syntactically valid Flutter/Dart, not pseudocode. |
| **Attempt every sub-question** | Part C/D/E marks are per idea; a partial answer usually earns half. |
| **Mark strictly, then read the answer** | Give yourself a mark only for something you actually wrote down. |

**Mark allocation in every paper:** Part A 20 marks · Part B 25 marks · Part C 20 marks · Part D 20 marks · Part E 15 marks = **100 marks**.

| Score | Verdict | What to do next |
|---|---|---|
| 85–100 | Exam-ready | Keep the error notebook warm; redo only missed questions two days before the exam. |
| 70–84 | Solid | Re-read the sections mapped to your lost marks, redo those drills in Book 6. |
| 50–69 | Shaky | Re-read the chapter books for the weak parts, redo the matching drills, then re-sit the same paper a day later. |
| below 50 | Foundations missing | Go back to Books 1–5, work through Book 6 drills for each chapter, then return to the mocks. |

### Which paper should you sit?

| Paper | Covers | Sit it when |
|---|---|---|
| **Paper 1 — Foundations** | Chapters 1–4 only: Flutter, trees, lifecycle, Hot Reload, Dart, common widgets/layout. No Provider or routes required. | First, to test the mandatory exam coverage exactly as stated. |
| **Paper 2 — Sample Simulation** | Everything in the sample mid-exam: ephemeral/app state, `watch`/`read`, Provider, routes, validators, keys, notifier, tests — plus Chapters 1–4 basics. | Second, after Book 5. This is the closest to the real sample paper. |
| **Paper 3 — Integration Challenge** | Harder, mixed: more code writing, combined bugs, deeper explanations across all topics. | Last, once Papers 1 and 2 are both above 70. |

::: note
Model answers show the **expected** answer. In Parts C, D and E, any equivalent valid Dart earns full marks. In Part E, marks depend on structure, a meaningful happy-path test and a genuinely different second test — not on guessing our variable names.
:::

## Paper 1 — Foundations Paper (Chapters 1–4)

**Time: 90 minutes · Total: 100 marks**

*Instructions: Answer ALL questions. Write your answers in Dart where code is asked for. Assume Flutter 3.x with Material 3.*

### Part A — Definitions and short answers (20 marks)

**A1.** Define Flutter and explain why Flutter uses Dart. *(4 marks)*

**A2.** Compare **native**, **web/hybrid** and **cross-platform** app development. For each approach give one advantage and one disadvantage, and state where Flutter fits. *(4 marks)*

**A3.** Distinguish between a **widget**, an **element** and a **render object**, and explain why Flutter separates them. *(4 marks)*

**A4.** Differentiate **Hot Reload** from **Hot Restart**. Give one change that requires Hot Restart and one that requires a full restart. *(4 marks)*

**A5.** What is `SafeArea`, why is it needed, and why does a widget test not show its effect? *(4 marks)*

### Part B — Understanding and prediction (25 marks)

**B1.** A stateful widget is mounted; then its parent rebuilds **twice** with new instances of the **same type and key**; then the widget is removed from the tree. *(5 marks)*

```text
createState → ________ → ________ → ________ → (rebuild 1) ________ → build
→ (rebuild 2) build → (removed) ________ → ________
```

(a) Fill in the seven blanks. *(3 marks)*
(b) How many times did `initState` run? How many times did `didUpdateWidget` run? How many times did `build` run? *(1 mark)*
(c) Which callback releases controllers created by this state? *(1 mark)*

**B2.** The counter app’s `FloatingActionButton` is tapped once. Explain, in the correct order, what happens from the tap until the new number is painted, and state which lifecycle method does **not** run again and why. *(5 marks)*

**B3.** Predict the output of this program. *(5 marks — 1 per printed line)*

```dart
void main() {
  print(7 / 2);
  print(7 ~/ 2);
  String? name;
  print(name?.length ?? 0);
  final list = [1, 2, 3];
  list.add(4);
  print(list.map((x) => x * 2).toList());
  print(list);
}
```

**B4.** Predict the output of this program. *(5 marks)*

```dart
class Person {
  final String name;
  const Person(this.name);
  String greet() => 'Hello, $name';
}

mixin Singer {
  String perform() => 'singing';
}

mixin Dancer {
  String perform() => 'dancing';
}

class Performer extends Person with Singer, Dancer {
  const Performer(super.name);
  @override
  String greet() => '${super.greet()} — ${perform()}!';
}

void main() {
  const p = Performer('Liya');
  print(p.greet());
  print(p is Person);
  print(identical(const Performer('Liya'), const Performer('Liya')));
  const people = <Person>[Person('Abebe'), Performer('Sara')];
  for (final person in people) {
    print(person.greet());
  }
}
```

**B5.** Predict the output of this program. *(5 marks)*

```dart
Future<void> main() async {
  print('A');
  Future(() => print('B'));
  Future.microtask(() => print('C'));
  final result = await Future.wait([
    Future.delayed(const Duration(milliseconds: 100), () => 'slow'),
    Future.delayed(const Duration(milliseconds: 10), () => 'fast'),
  ]);
  print(result);
  print('D');
}
```

### Part C — Find the error and fix it (20 marks)

For each snippet: **(i)** name the error or problem *(2 marks)* and **(ii)** give the fix *(2 marks)*.

**C1.**
```dart
class _MyState extends State<MyWidget> {
  @override
  Widget build(BuildContext context) {
    return TextField(controller: TextEditingController());
  }
}
```

**C2.**
```dart
Column(
  children: const [
    Text('Scores'),
    ListView(children: [Text('90'), Text('80')]),
  ],
)
```

**C3.**
```dart
Container(
  width: 120,
  height: 120,
  color: Colors.teal,
  decoration: BoxDecoration(
    borderRadius: BorderRadius.circular(16),
    color: Colors.teal,
  ),
)
```

**C4.**
```dart
Row(
  children: const [
    Icon(Icons.star),
    Text('A very long description that will not fit on one line next to the star icon'),
  ],
)
```

**C5.**
```dart
class _ProfileState extends State<Profile> {
  Color? _color;

  @override
  void initState() {
    super.initState();
    _color = Theme.of(context).colorScheme.primary;
  }
}
```

### Part D — Complete the code (20 marks)

**D1.** Complete the `StatefulWidget` skeleton. *(5 marks)*

```dart
class CounterPage extends StatefulWidget {
  const CounterPage({super.key});

  @override
  State<CounterPage> ________() => _CounterPageState();
}

class _CounterPageState extends State<CounterPage> {
  int _count = 0;
  late final TextEditingController _controller;

  @override
  void ________() {
    super.________();
    _controller = TextEditingController();
  }

  @override
  void ________() {
    _controller.________();
    super.dispose();
  }

  void _increment() {
    ________(() {
      _count++;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(child: Text('$_count')),
      floatingActionButton: FloatingActionButton(
        ________: _increment,
        child: const Icon(Icons.add),
      ),
    );
  }
}
```

**D2.** Complete the card’s decoration. *(5 marks)*

```dart
Container(
  padding: const EdgeInsets.________(16),
  decoration: ________(
    color: Colors.white,
    borderRadius: BorderRadius.________(12),
    boxShadow: const [
      BoxShadow(color: Colors.black26, ________: 8, offset: Offset(0, 3)),
    ],
  ),
  child: const Text('Profile'),
)
```

**D3.** Complete the page so content avoids the notch and the column stretches across the screen. *(5 marks)*

```dart
Scaffold(
  body: ________(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: ________(
        crossAxisAlignment: CrossAxisAlignment.________,
        children: [
          const Text('Welcome', style: TextStyle(fontSize: 24)),
          const SizedBox(________: 16),
          ElevatedButton(________: _continue, child: const Text('Continue')),
        ],
      ),
    ),
  ),
)
```

**D4.** Complete the responsive layout: side-by-side when the available width is at least 600, stacked otherwise. `avatar` and `info` are already defined widgets in scope. *(5 marks)*

```dart
________(
  builder: (context, ________) {
    if (constraints.________ >= 600) {
      return ________(
        children: [avatar, const SizedBox(width: 16), Expanded(child: info)],
      );
    }
    return Column(children: [avatar, const SizedBox(height: 12), info]);
  },
)
```

### Part E — Write tests (15 marks)

**E1.** Write **two** unit test cases (`test` with `expect`) for this function — one normal case and one edge/error case. *(7 marks)*

```dart
/// Returns the price after applying a percentage discount.
/// [percent] must be between 0 and 100; otherwise throws ArgumentError.
double applyDiscount(double price, int percent) {
  if (percent < 0 || percent > 100) throw ArgumentError('percent');
  return price * (100 - percent) / 100;
}
```

**E2.** Write **two** widget test cases (`testWidgets` with `expect`) for `LikeButton`. It initially shows the text `Like` and an `IconButton` with icon `Icons.favorite_border`. Each tap of that `IconButton` toggles the label between `Like` and `Liked`. *(8 marks)*

::: answer
**Paper 1 — answer key and marking scheme (100 marks)**

### Part A (20 marks)

**A1 (4).** Flutter is an open-source UI toolkit from Google for building natively compiled apps for mobile, web and desktop from a single Dart codebase *(1)*; it draws its own UI with its own rendering engine (Skia/Impeller) instead of calling platform widgets, so apps look and perform the same everywhere *(1)*. It uses Dart because Dart can be **AOT-compiled** to native code for fast release builds *(1)* and **JIT-compiled** during development for Hot Reload; Dart also has sound null safety and needs no JavaScript bridge since Flutter draws the UI itself *(1)*.

**A2 (4).** *(1 mark per approach for one advantage + one disadvantage; 1 for placing Flutter.)*
- **Native** (Swift/Kotlin separately): advantage — best performance, full access to every device feature, true platform look; disadvantage — two codebases, double cost, bugs must be fixed twice. *(1)*
- **Web/hybrid** (one web app in a browser or WebView): advantage — one codebase, cheap and quick to ship; disadvantage — feels non-native, slower, limited device access. *(1)*
- **Cross-platform** (one codebase compiled per platform): advantage — one codebase for every platform; disadvantage — bridge-based toolkits pay a performance cost and can differ per platform. *(1)*
- **Flutter** is cross-platform and goes further by drawing its own UI (own renderer) → identical look and near-native speed, but it does not automatically adopt each platform’s look. *(1)*

**A3 (4).** **Widget:** immutable description/configuration of part of the UI; cheap, created again on every rebuild *(1)*. **Element:** long-lived object that mounts a widget in the tree, tracks its position and owns its `State` (for stateful widgets); `BuildContext` *is* an element *(1)*. **Render object:** performs layout (measure/position), painting and hit-testing; the only object that knows real sizes and coordinates *(1)*. **Why separate:** rebuilding cheap widget descriptions is fast, while the expensive elements and render objects (and their state) are reused when the type and key match; state survives rebuilds and only what changed is repainted *(1)*.

**A4 (4).** **Hot Reload** injects the changed Dart code into the running JIT VM, re-runs `build()` for the app, and **keeps all State**; it takes about a second *(1)*. **Hot Restart** restarts the Dart app from `main()`, rebuilding everything and **losing all State** *(1)*. Hot Restart is needed for changes that run before `build()` — e.g. `initState()`, a State field’s initial value, `main()`, top-level constants *(1)*. A full restart/rebuild is needed for changes to `pubspec.yaml` dependencies, new assets, plugins or native platform code *(1)*.

**A5 (4).** `SafeArea` wraps its child in padding equal to the parts of the screen hidden by system UI — status bar, notch, home indicator — read from `MediaQuery` padding, so content is not drawn underneath them *(2)*. It is needed because Flutter paints edge-to-edge behind the system UI; an `AppBar` handles the top for you, but body content at the top/bottom should be wrapped in `SafeArea` *(1)*. In widget tests the simulated media insets are zero, so `SafeArea` adds no padding and its effect is invisible *(1)*.

### Part B (25 marks)

**B1 (5).**
(a) `initState` → `didChangeDependencies` → `build` → (`didUpdateWidget` → `build`) ×2 → `deactivate` → `dispose` *(3 marks: 1 for each phase’s blank group)*
(b) `initState` ran **1** time; `didUpdateWidget` ran **2** times; `build` ran **3** times (initial + two rebuilds) *(1)*.
(c) `dispose()` releases controllers (e.g. `_controller.dispose()` before `super.dispose()`) *(1)*.

**B2 (5).**
1. The tap is recognised and the button’s `onPressed` callback `_increment` runs. *(1)*
2. `_increment` calls `setState`, and the closure changes `_count` (`_count++`). *(1)*
3. `setState` marks this State’s **element dirty** and schedules a rebuild for the next frame — it does not rebuild immediately and does not recreate the State. *(1)*
4. On the next frame Flutter calls `build(context)` on the same `_CounterPageState`. `build` returns new widget objects (`Scaffold`, `Center`, `Text('1')`, …). *(1)*
5. Flutter compares each new widget with the old one at the same position; they have the same `runtimeType` and key, so it updates the existing elements and render objects. The `Text` render object re-lays out and repaints with the new string, and the new number appears. *(1)*
Also acceptable as the “does not run” point: **`initState` does not run again** (and `createState` does not), because the element and `State` are reused, not recreated. *(Included in the 5 marks — award the 5th mark for stating that the State is preserved.)*

**B3 (5).** One mark per line:
```text
3.5
3
0
[2, 4, 6, 8]
[1, 2, 3, 4]
```
Reasons (for feedback): `/` always gives a `double`; `~/` gives a truncated `int`; `name` is `null`, `name?.length` is `null`, `?? 0` gives `0`; `map` transforms to a new list; the original list already contains `4` from `add`.

**B4 (5).**
```text
Hello, Liya — dancing!
true
true
Hello, Abebe
Hello, Sara — dancing!
```
Marking: line 1 *(1)*; line 2 *(1)*; line 3 `true` because the `const` constructor canonicalises identical constants to one object *(1)*; lines 4–5 *(2, 1 each)* — `Performer` inherits `Person.greet`? Note: `Performer` overrides `greet()`, and `perform()` resolves to **Dancer** (the last mixin in `with Singer, Dancer` wins), and `super.greet()` calls `Person.greet`. `Person('Abebe')` prints the base version; `Performer('Sara')` prints the overridden version via polymorphism.

**B5 (5).**
```text
A
C
B
[slow, fast]
D
```
Marking: first line `A` *(1)*; `C` before `B` because microtasks run before event-queue callbacks *(1)*; `B` next — `Future(() => …)` is a zero-delay timer event that fires before the 100 ms waits finish *(1)*; `[slow, fast]` — `Future.wait` keeps the input order even though `fast` finished first *(1)*; `D` last, after the await resumes *(1)*.

### Part C (20 marks) — 2 marks diagnosis, 2 marks fix each

**C1 (4).** The `TextEditingController` is **created inside `build()`** *(1)*, so a new controller is made on every rebuild, is never disposed (memory leak), and the field loses its text/cursor state whenever the parent rebuilds *(1)*. **Fix:** hold it as a `State` field, create it as a field initialiser or in `initState()`, pass `_controller` to the `TextField` *(1)*, and call `_controller.dispose(); super.dispose();` in `dispose()` *(1)*.
```dart
class _MyState extends State<MyWidget> {
  final _controller = TextEditingController();
  @override
  void dispose() { _controller.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) => TextField(controller: _controller);
}
```

**C2 (4).** First error: **`Vertical viewport was given unbounded height.`** *(2)*. The `Column` gives its children unbounded height along its main axis, while the `ListView` expands to fill the height it is given — infinite is impossible *(1)*. **Fix:** wrap the `ListView` in `Expanded(...)` (or give it a finite height with `SizedBox(height: 300, child: ListView(...))`) *(1)*.

**C3 (4).** Error: **`Cannot provide both a color and a decoration.`** *(2)*. `color` is shorthand for `decoration: BoxDecoration(color: color)`, so specifying both is contradictory *(1)*. **Fix:** remove the outer `color: Colors.teal` and keep the colour inside the `BoxDecoration` (the decoration already sets it) *(1)*.

**C4 (4).** Error: **`A RenderFlex overflowed by N pixels on the right.`** *(2)*. A `Row` gives non-flex children unbounded width, so the `Text` is laid out on a single line wider than the screen and is painted with overflow stripes *(1)*. **Fix:** wrap the `Text` in `Expanded` (usually with `maxLines: 2, overflow: TextOverflow.ellipsis`) so it receives the remaining width and wraps or clips *(1)*.

**C5 (4).** `Theme.of(context)` is an **inherited-widget lookup** performed in `initState()`, before the element’s inherited dependencies are resolved *(2)* (it either throws or does not register the dependency, so the colour will not update on theme changes). **Fix:** move the lookup into `didChangeDependencies()` (after `super.didChangeDependencies()`), or read the colour in `build()` *(2)*.

### Part D (20 marks) — 1 mark per blank; 5 marks per question

**D1 (5).** `createState` *(1)*; `initState` and `super.initState()` *(1, both)*; `dispose` and `_controller.dispose()` *(1, both)*; `setState` *(1)*; `onPressed` *(1)*.

**D2 (5).** `all` *(1)*; `BoxDecoration` *(1)*; `circular` *(1)*; `blurRadius` *(1)*; 1 mark for the whole snippet being valid (decoration has a colour, radius and shadow; padding is outside the child and inside the decoration).

**D3 (5).** `SafeArea` *(1)*; `Column` *(1)*; `stretch` *(1)*; `height` *(1)*; `onPressed` *(1)*.

**D4 (5).** `LayoutBuilder` *(1)*; `constraints` *(1)*; `maxWidth` *(1)*; `Row` *(1)*; 1 mark for the correct logic — `>= 600` uses the side-by-side layout, otherwise stacked, and `info` is wrapped in `Expanded` inside the Row so it cannot overflow.

### Part E (15 marks)

**E1 (7).** Model answer:
```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('applyDiscount', () {
    test('applies the percentage to a normal price', () {
      expect(applyDiscount(200.0, 10), closeTo(180.0, 0.001));
      expect(applyDiscount(100.0, 25), closeTo(75.0, 0.001));
    });

    test('handles boundary percentages and rejects invalid ones', () {
      expect(applyDiscount(200.0, 0), 200.0);
      expect(applyDiscount(200.0, 100), 0.0);
      expect(() => applyDiscount(200.0, -5), throwsArgumentError);
      expect(() => applyDiscount(200.0, 150), throwsArgumentError);
    });
  });
}
```
Marking: correct import + a `main()` *(1)*; two `test(...)` with descriptions *(1)*; happy-path test calls the function and expects the correct discounted value (use `closeTo` for doubles or compare carefully) *(2)*; second test covers a genuinely different case — 0%, 100%, and/or `throwsArgumentError` inside a closure *(2)*; clean structure (group, arrange/act/expect) and no test that merely repeats the first *(1)*.

**E2 (8).** Model answer:
```dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('starts as Like and toggles to Liked when tapped', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: Scaffold(body: LikeButton())));

    expect(find.text('Like'), findsOneWidget);
    expect(find.text('Liked'), findsNothing);

    await tester.tap(find.byIcon(Icons.favorite_border));
    await tester.pump();

    expect(find.text('Liked'), findsOneWidget);
    expect(find.text('Like'), findsNothing);
  });

  testWidgets('toggles back to Like on a second tap', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: Scaffold(body: LikeButton())));

    await tester.tap(find.byIcon(Icons.favorite_border));
    await tester.pump();
    await tester.tap(find.byIcon(Icons.favorite_border));
    await tester.pump();

    expect(find.text('Like'), findsOneWidget);
    expect(find.text('Liked'), findsNothing);
  });
}
```
Marking: correct imports (`material.dart`, `flutter_test.dart`) *(1)*; `pumpWidget` with the widget under test inside `MaterialApp` *(1)*; two `testWidgets` blocks with descriptions *(1)*; first test asserts the initial state (`Like` present, `Liked` absent) *(1)*; first test taps, pumps, and asserts `Liked` *(2)*; second test exercises a different behaviour (second tap / toggle back) with correct assertions *(1)*; uses reliable finders (`find.byIcon`, `find.text`) and includes `await tester.pump()` after every tap *(1)*.
*(If the second test instead checks that the initial state has no `Liked` text and that an `IconButton` exists, award the “different behaviour” mark only if it contains at least one meaningful assertion beyond repeating the first test.)*
:::
