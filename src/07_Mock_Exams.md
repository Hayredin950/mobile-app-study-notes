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
<div class="pagebreak"></div>

## Paper 2 — Sample Simulation (all sample-exam topics)

**Time: 90 minutes · Total: 100 marks**

*Instructions: Answer ALL questions. Write Dart where code is asked for. Assume Flutter 3.x, Material 3, and `provider` ^6.x. Unless stated otherwise, every class and widget shown is available in the same library.*

### Part A — Definitions and short answers (20 marks)

**A1.** Define **ephemeral state** and **application (app) state**. Give **two** examples of each, and state the decision rule that tells you which one a piece of data is. *(4 marks)*

**A2.** Compare `context.watch<T>()` and `context.read<T>()` under each heading: (a) does the call subscribe the widget to changes? (b) where may it legally be called? (c) when should you use it? (d) what goes wrong if you call `watch` inside `onPressed`? *(4 marks — 1 per heading)*

**A3.** Define **widget**, **element**, and **key**. Explain the job of a key when a parent rebuilds or reorders its child list. *(4 marks)*

**A4.** What is a **route**? Show two ways to open a second screen: one using `Navigator.push` with a `MaterialPageRoute`, and one using named routes (`routes` plus `Navigator.pushNamed`). Include the route table needed for the named approach. *(4 marks)*

**A5.** List **four** lifecycle callbacks of a `State` object (other than `createState`) and give one job for each. Which callback runs only once immediately after `createState`, and which callback must return a widget? *(4 marks)*

### Part B — Understanding and prediction (25 marks)

**B1.** Read the widget and the scenario, then answer (a)–(e). *(5 marks)*

```dart
class ScoreBoard extends StatefulWidget {
  const ScoreBoard({super.key, required this.startingScore});
  final int startingScore;

  @override
  State<ScoreBoard> createState() => _ScoreBoardState();
}

class _ScoreBoardState extends State<ScoreBoard> {
  late int _score;
  late final Timer _timer;

  @override
  void initState() {
    super.initState();
    _score = widget.startingScore;
    _timer = Timer.periodic(
      const Duration(seconds: 1),
      (_) => setState(() => _score++),
    );
  }

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Text('$_score');
}
```

Scenario: `ScoreBoard(startingScore: 10)` is mounted as the home screen. Its parent then rebuilds **twice**, passing `startingScore: 20` and then `startingScore: 30` (same runtime type, same key). Next, the developer saves a Dart code change while the app is running, which triggers **Hot Reload**. Finally, `ScoreBoard` is removed from the tree. Ignore timer ticks when counting builds.

(a) Name the callbacks that run during the initial mount, in order. *(1 mark)*
(b) On the first parent rebuild, which callback receives the old widget before `build` runs, and what score is displayed immediately after that rebuild? *(1 mark)*
(c) How many times does `build` run in total: mount, two parent rebuilds, and the Hot Reload? *(1 mark)*
(d) Does Hot Reload run `initState` again? Which callback should update `_score` when `startingScore` changes later? *(1 mark)*
(e) Which callback cancels `_timer`? *(1 mark)*

**B2.** The provider is installed **above** `MaterialApp`, and the home screen contains `Column(children: [Display(), Buttons()])`. *(5 marks)*

```dart
class CounterModel extends ChangeNotifier {
  int value = 0;
  void increment() {
    value++;
    notifyListeners();
  }
}

class Display extends StatelessWidget {
  const Display({super.key});
  @override
  Widget build(BuildContext context) {
    final value = context.watch<CounterModel>().value;
    return Text('Value: $value');
  }
}

class Buttons extends StatelessWidget {
  const Buttons({super.key});
  @override
  Widget build(BuildContext context) {
    return ElevatedButton(
      onPressed: () => context.read<CounterModel>().increment(),
      child: const Text('Add'),
    );
  }
}
```

The **Add** button is tapped once. Answer:

(a) Which widget’s `build` method runs again, and why does the other one not? *(1 mark)*
(b) What text does `Display` show after the rebuild? *(1 mark)*
(c) Why does the button still work even though `Buttons` never rebuilds after the tap? *(1 mark)*
(d) What error occurs if the callback is changed to `context.watch<CounterModel>().increment()`? *(1 mark)*
(e) What error occurs if the provider is removed from above `MaterialApp`? *(1 mark)*

**B3.** Predict the output of this program. *(5 marks — up to 1 mark per correct line; the program prints six lines)*

```dart
void main() {
  int? a = null;
  a ??= 4;
  print(a ?? 9);

  final names = <String>['Liya', 'Sara'];
  names.add('Abebe');
  print(names.map((n) => n.length).toList());
  print(names.where((n) => n.startsWith('S')).toList());

  print([1, 2, 3].fold<int>(0, (s, x) => s + x * x));

  const fixed = [1, 2];
  print(fixed.length);

  final counts = <String, int>{};
  counts['a'] = (counts['a'] ?? 0) + 1;
  counts['a'] = (counts['a'] ?? 0) + 1;
  print(counts);
}
```

**B4.** Predict the output of this program. *(5 marks — 1 mark per line)*

```dart
enum Level { junior, mid, senior }

class Developer {
  final String name;
  Level level;
  static int created = 0;

  Developer(this.name, this.level) {
    created++;
  }

  @override
  String toString() => '$name (${level.name})';
}

class Senior extends Developer {
  Senior(String name) : super(name, Level.senior);

  @override
  String toString() => 'Senior ${super.toString()}';
}

void main() {
  final devs = [
    Developer('A', Level.junior),
    Senior('B'),
    Developer('C', Level.mid),
  ];
  print(Developer.created);
  print(devs);
  print(devs.map((d) => d is Senior).toList());
  print(Level.values[2]);
  print(Level.senior.index);
}
```

**B5.** Predict the output of this program. *(5 marks — 1 mark per line)*

```dart
Future<String> load(String label, int ms) async {
  await Future.delayed(Duration(milliseconds: ms));
  if (label == 'bad') throw const FormatException('bad data');
  return label;
}

Future<void> main() async {
  print('start');
  final f = load('user', 30);
  print('after call');
  print(await f);
  try {
    await load('bad', 10);
  } catch (e) {
    print('caught $e');
  }
  final results = await Future.wait([load('slow', 80), load('fast', 10)]);
  print(results);
}
```

### Part C — Find the error and fix it (20 marks)

For each snippet: **(i)** name the error or problem *(2 marks)* and **(ii)** give the fix *(2 marks)*.

**C1.** A button on `HomePage` runs `Navigator.push(context, MaterialPageRoute(builder: (_) => const CartPage()))`. `CartPage` calls `context.watch<Cart>()`.

```dart
// main.dart
runApp(
  MaterialApp(
    home: ChangeNotifierProvider(
      create: (_) => Cart(),
      child: const HomePage(),
    ),
  ),
);
```

**C2.** The provider is correctly placed above `MaterialApp`. Tapping the button below produces an error.

```dart
class _ActionsState extends State<Actions> {
  @override
  Widget build(BuildContext context) {
    return ElevatedButton(
      onPressed: () {
        final cart = context.watch<Cart>();
        cart.add();
        print('Items: ${cart.count}');
      },
      child: const Text('Add to cart'),
    );
  }
}
```

**C3.** Tapping the button produces a runtime error.

```dart
MaterialApp(
  routes: {
    '/': (context) => const HomePage(),
    '/about': (context) => const AboutPage(),
  },
)

// Inside HomePage:
ElevatedButton(
  onPressed: () => Navigator.pushNamed(context, '/About'),
  child: const Text('About'),
)
```

**C4.** The form never reports valid input, even when the field contains `liya@example.com`.

```dart
class _SignupState extends State<Signup> {
  final _formKey = GlobalKey<FormState>();

  @override
  Widget build(BuildContext context) {
    return Form(
      key: _formKey,
      child: Column(
        children: [
          TextFormField(
            validator: (value) {
              if (value == null || value.isEmpty) return 'Required';
              return 'OK';
            },
          ),
          ElevatedButton(
            onPressed: () {
              _formKey.currentState!.validate();
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }
}
```

**C5.** The screen crashes as soon as the list is built.

```dart
class _TasksState extends State<Tasks> {
  final _tasks = ['Buy milk', 'Pay rent', 'Call mum'];

  @override
  Widget build(BuildContext context) {
    return ReorderableListView(
      onReorder: (oldIndex, newIndex) {
        setState(() {
          if (newIndex > oldIndex) newIndex -= 1;
          final task = _tasks.removeAt(oldIndex);
          _tasks.insert(newIndex, task);
        });
      },
      children: [
        for (final task in _tasks) ListTile(title: Text(task)),
      ],
    );
  }
}
```

### Part D — Complete the code (20 marks)

Fill every blank. Each question is worth 5 marks (1 mark per blank unless stated).

**D1.** Complete the `ShoppingList` notifier. The public getter must expose a read-only view, and every change must notify listeners. *(5 marks)*

```dart
class ShoppingList extends ChangeNotifier {
  final List<String> _items = [];

  List<String> get items => ________(_items);

  void add(String item) {
    _items.________(item);
    ________();
  }

  void removeAt(int index) {
    _items.________(index);
    ________();
  }
}
```

**D2.** Complete the email validator and its `TextFormField`. Empty or whitespace-only input is `'Email is required'`; input that does not match the pattern is `'Enter a valid email'`; valid input must pass. *(5 marks)*

```dart
String? validateEmail(String? value) {
  final email = (value ?? '').________;
  if (email.________) {
    return 'Email is required';
  }
  final pattern = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');
  if (!pattern.________(email)) {
    return 'Enter a valid email';
  }
  return ________;
}

// Inside the Form:
TextFormField(
  validator: validateEmail,
  keyboardType: TextInputType.________,
)
```

**D3.** Complete the task screen. `tasks` is a `List<Task>`; each `Task` has a unique `id` and a `title`. The list must scroll inside the column, respect the notch, and keep each row’s identity if the list is reordered. *(5 marks)*

```dart
Scaffold(
  body: ________(
    child: Column(
      children: [
        const Padding(
          padding: EdgeInsets.all(16),
          child: Text('Tasks', style: TextStyle(fontSize: 24)),
        ),
        ________(
          child: ListView.builder(
            ________: tasks.length,
            itemBuilder: (context, index) {
              final task = tasks[________];
              return ListTile(
                ________: ValueKey(task.id),
                title: Text(task.title),
              );
            },
          ),
        ),
      ],
    ),
  ),
)
```

**D4.** Complete the provider wiring, form state and provider access. `Cart` is a `ChangeNotifier` with an `int get count` and `void add(String item)`. The provider must be reachable from every route, the form key must survive rebuilds, the count must update on screen, and the button must validate before adding. *(5 marks)*

```dart
void main() {
  runApp(
    ________<Cart>(
      create: (_) => Cart(),
      child: const MaterialApp(home: CartPage()),
    ),
  );
}

class _CartPageState extends State<CartPage> {
  final _formKey = GlobalKey<________>();
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final count = context.________<Cart>().count;
    return Scaffold(
      body: Form(
        key: _formKey,
        child: Column(
          children: [
            Text('Items: $count'),
            TextFormField(
              controller: _controller,
              validator: (value) => (value == null || value.trim().isEmpty)
                  ? 'Enter an item'
                  : null,
            ),
            ElevatedButton(
              onPressed: () {
                if (_formKey.currentState!.________()) {
                  context.________<Cart>().add(_controller.text.trim());
                  _controller.clear();
                }
              },
              child: const Text('Add'),
            ),
          ],
        ),
      ),
    );
  }
}
```

### Part E — Write tests (15 marks)

**E1.** Write **two** unit tests (`test` with `expect`) for `resultFor`: one normal/boundary happy-path test and one error-path test. *(7 marks)*

```dart
/// Returns 'Pass' when [score] is 50 or more, otherwise 'Fail'.
/// Throws an ArgumentError when [score] is outside 0..100.
String resultFor(int score) {
  if (score < 0 || score > 100) throw ArgumentError.value(score, 'score');
  return score >= 50 ? 'Pass' : 'Fail';
}
```

**E2.** `NoteCard` is a `StatefulWidget` with `const NoteCard({super.key, required this.title})` and a `String title` field. It renders a `Card` containing a `ListTile` whose `title` is `Text(title)`, whose `subtitle` starts as `Text('Pending')`, and whose `trailing` widget is a `Checkbox` with value `false`. Tapping the checkbox changes the subtitle to `Done` and the checkbox value to `true`; tapping again changes both back.

Write **two** `testWidgets` tests: the first for the initial state and first tap; the second for a genuinely different behaviour. *(8 marks)*

::: answer
**Paper 2 — answer key and marking scheme (100 marks)**

### Part A (20 marks)

**A1 (4).** **Ephemeral state** is state that belongs to one widget (or one small subtree), is short-lived, and is not needed by other parts of the app *(1)*. **App state** is state that is shared across widgets/screens or must outlive a single screen *(1)*. Valid examples — ephemeral: current text in a `TextField`, selected tab, checkbox tick, animation progress; app: shopping cart, signed-in user, favourites, saved notes, theme mode *(1 for two valid examples of each)*. **Decision rule:** if only this widget cares about the value and the value can be discarded when the widget is disposed, it is ephemeral (keep it in `State`); if another screen/widget needs it, it must persist across navigation, or several widgets must stay in sync, lift it to a common ancestor — and once it is needed widely, expose it as app state with a `ChangeNotifier`/Provider *(1)*.

**A2 (4).** *(1 mark each)*
- **(a) Subscription:** `watch<T>()` subscribes the calling widget to the nearest `Provider<T>`; `notifyListeners()` marks it dirty so its `build` runs again. `read<T>()` fetches the value without subscribing.
- **(b) Where legal:** `watch` only during `build` (it registers a build-time dependency). `read` anywhere the element is mounted and it is safe to use `context` — event handlers, `initState` after `super.initState()`, callbacks; not in a constructor.
- **(c) When to use:** use `watch` to **display** changing data; use `read` to **act** (call methods / send events) or to fetch a value once.
- **(d) `watch` in `onPressed`:** Provider asserts **“Tried to listen to a value exposed with provider, from outside of the widget tree.”** in debug mode, because an event handler is not part of a build; use `read` there.

**A3 (4).**
- **Widget:** an immutable description/configuration of part of the UI; cheap and re-created on every rebuild *(1)*.
- **Element:** the long-lived object that mounts a widget at a position in the tree, holds a reference to the widget and (for stateful widgets) owns its `State`; `BuildContext` is an element *(1)*.
- **Key:** an identifier attached to a widget that is unique among its siblings and stable across rebuilds; it tells Flutter which widget corresponds to which element/state *(1)*.
- **Job during rebuild/reorder:** Flutter matches children by runtime type and key; a keyed widget is matched to the old element with the **same key**, so state (and render objects) follow the item to its new position instead of staying at the old position *(1)*.

**A4 (4).**
- **Route definition:** a route is one screen/page (or more generally a widget displayed by a `Navigator`); pushed onto a stack so the user can go back *(1)*.
- **Direct push** *(1)*:
```dart
Navigator.push(
  context,
  MaterialPageRoute(builder: (context) => const DetailsPage()),
);
```
- **Named route** — register the name and builder in `MaterialApp.routes` *(1)*, then push the name *(1)*:
```dart
MaterialApp(
  routes: {
    '/': (context) => const HomePage(),
    '/details': (context) => const DetailsPage(),
  },
)

Navigator.pushNamed(context, '/details');
```
*(Accept equivalent valid code for each navigation method.)*

**A5 (4).** Any four callbacks, each with its job *(1 mark each)*:
- `initState()` — runs once immediately after `createState`; initialise controllers, timers, listeners, and fields that depend on `widget`. It runs **only once** after `createState`.
- `didChangeDependencies()` — runs after `initState` and again when an inherited widget this State depends on changes (e.g. `Theme`, `MediaQuery`, a Provider); useful for `Theme.of(context)` or resources that need cleanup/reload.
- `didUpdateWidget(oldWidget)` — runs when the parent rebuilds with a new widget of the same runtime type and key; compare `oldWidget` with `widget` and update state if a widget property changed. The framework calls `build` afterwards.
- `build(context)` — describes the UI from current state and returns a `Widget` tree; it runs often and is the callback that must **return a widget**.
- `dispose()` — runs once when the element is removed permanently; cancel timers/subscriptions and dispose controllers *before* `super.dispose()`.

### Part B (25 marks)

**B1 (5).**
(a) `createState → initState → didChangeDependencies → build` *(1; must have initState before build)*.
(b) `didUpdateWidget(oldWidget)` runs, then `build`; the score stays **10** because `initState` does not run again and nothing copies the new `startingScore` into `_score` *(1)*.
(c) **4** builds: initial mount + two parent rebuilds + one Hot Reload rebuild *(1; ignore timer ticks)*.
(d) **No**, Hot Reload re-runs `build` but keeps the existing `State`, so `initState` does not run again. Override `didUpdateWidget`, check `if (oldWidget.startingScore != widget.startingScore)`, and update `_score`; the framework calls `build` immediately afterwards *(1)*.
(e) `dispose()` cancels `_timer` before `super.dispose()` *(1)*.

**B2 (5).**
(a) Only `Display` rebuilds. Its `build` called `context.watch<CounterModel>()`, which registered it as a dependent of the provider; `notifyListeners()` marks dependents dirty. `Buttons` used `read`, so it never subscribed *(1)*.
(b) `Value: 1` *(1)*.
(c) `context.read<CounterModel>()` returns the existing notifier at tap time without subscribing; the callback mutates `value` and calls `notifyListeners()`. Event handlers do not need a rebuild to run; only the displayed widget needs rebuilding *(1)*.
(d) Provider asserts **“Tried to listen to a value exposed with provider, from outside of the widget tree.”** — `watch` tries to register a build dependency from an event callback. Use `read` for actions and `watch` only in `build` *(1)*.
(e) Debug error: **`Error: Could not find the correct Provider<CounterModel> above this Display Widget`** *(accept “ProviderNotFoundException”)*, because no ancestor of `Display` provides `CounterModel` *(1)*.

**B3 (5).** 1 mark per correct line, maximum 5 from the six lines:
```text
4
[4, 4, 5]
[Sara]
14
2
{a: 2}
```
**Why:** `a ??= 4` assigns because `a` is null, then `a ?? 9` returns 4. Lengths: Liya = 4, Sara = 4, Abebe = 5. `where` keeps only `Sara`. `fold` computes 0 + 1² + 2² + 3² = 14. A `const` list cannot be modified but still has `.length` = 2. The first `counts['a']` read is null, so `(null ?? 0) + 1` stores 1; the second stores 2; printing the map shows `{a: 2}`.

**B4 (5).** 1 mark per line:
```text
3
[A (junior), Senior B (senior), C (mid)]
[false, true, false]
Level.senior
2
```
**Why:** `Developer.created` is `static`, so all three constructor runs share it: two `Developer` constructions plus `Senior`’s `super(...)` call make 3. Printing a list calls `toString()` on each element; `Senior.toString()` calls `super.toString()` and prefixes `Senior `. `d is Senior` is true only for the middle item. `Level.values[2]` is `Level.senior`, and an enum’s `toString()` prints `Level.<name>`. `Level.senior.index` is 2 because `junior` is 0, `mid` is 1, `senior` is 2.

**B5 (5).** 1 mark per line:
```text
start
after call
user
caught FormatException: bad data
[slow, fast]
```
**Why:** an `async` function runs synchronously up to its first `await`, so `load('user', 30)` returns a `Future` before any result exists; `after call` prints immediately. `await f` resumes with `user` after 30 ms. `throw const FormatException('bad data')` becomes a failed `Future`; `catch (e)` catches it and `$e` calls `toString()`, producing `FormatException: bad data`. `Future.wait` preserves the **order of the input list** even though `fast` (10 ms) completes before `slow` (80 ms), so the result is `[slow, fast]`.

### Part C (20 marks) — 2 marks diagnosis, 2 marks fix per question

**C1 (4).** The provider wraps only the `home` widget. The Navigator pushes `CartPage` as a new route **sibling** of `home` under `MaterialApp`, not as a descendant of the provider, so `CartPage`’s `context.watch<Cart>()` throws **`Error: Could not find the correct Provider<Cart> above this CartPage Widget`** *(2)*. **Fix:** move `ChangeNotifierProvider` above `MaterialApp` so it is an ancestor of the Navigator and every route *(2)*; use `MultiProvider` when there are several models.
```dart
runApp(
  ChangeNotifierProvider(
    create: (_) => Cart(),
    child: const MaterialApp(home: HomePage()),
  ),
);
```

**C2 (4).** `context.watch<Cart>()` is called inside `onPressed`, outside the build phase. Provider asserts **“Tried to listen to a value exposed with provider, from outside of the widget tree.”**; an event handler must not subscribe, because there is no build to repeat and the subscription is pointless *(2)*. **Fix:** use `read` for the action (and keep `watch` in `build` only for values you display) *(2)*:
```dart
onPressed: () {
  final cart = context.read<Cart>();
  cart.add();
  print('Items: ${cart.count}');
},
```

**C3 (4).** Route names are matched **exactly and case-sensitively**. The table registers `'/about'` but the button pushes `'/About'`, so no generator is found and Flutter throws **`Could not find a generator for route RouteSettings("/About", null) in the _WidgetsAppState.`** *(2)*. **Fix:** use the same string in both places, e.g. `Navigator.pushNamed(context, '/about')`, or register `'/About'` instead *(2)*. Be consistent everywhere you push that route.

**C4 (4).** A `validator` reports an error by returning a **non-null `String`**; returning `'OK'` makes even a valid email an error, so the field shows `OK` as its error message and `validate()` returns `false` *(2)*. **Fix:** return `null` when the input is valid (return the error string only when invalid) *(2)*:
```dart
validator: (value) {
  if (value == null || value.isEmpty) return 'Required';
  return null; // valid
},
```
If fields use `onSaved`, also call `_formKey.currentState!.save()` after `validate()` returns true; `validate()` alone does not save values.

**C5 (4).** Every child of a `ReorderableListView` must have a key. Without keys, the constructor assertion fails: **`All children of this widget must have a key.`** (assertion: `children.every((Widget w) => w.key != null)`), because Flutter cannot tell which element moved where *(2)*. **Fix:** give every row a unique, stable key, e.g. `key: ValueKey(task)` for strings (or `ValueKey(task.id)` / `ObjectKey(task)` for objects). Do **not** use the list index as the key, because after reordering the index belongs to a different item *(2)*:
```dart
children: [
  for (final task in _tasks)
    ListTile(key: ValueKey(task), title: Text(task)),
],
```

### Part D (20 marks) — 1 mark per blank

**D1 (5).** `List.unmodifiable` *(1; accept `UnmodifiableListView` if the import is available, written as `UnmodifiableListView(_items)`)*; `add` *(1)*; `notifyListeners()` *(1)*; `removeAt` *(1)*; `notifyListeners()` *(1)*. The getter returns an unmodifiable view/copy so callers cannot bypass the notifier; `notifyListeners()` runs **after** the mutation, causing all `watch`ers to rebuild and read the new list.

**D2 (5).** `trim()` *(1)*; `isEmpty` *(1)*; `hasMatch` *(1)*; `null` *(1)*; `emailAddress` *(1)*. Complete:
```dart
String? validateEmail(String? value) {
  final email = (value ?? '').trim();
  if (email.isEmpty) {
    return 'Email is required';
  }
  final pattern = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');
  if (!pattern.hasMatch(email)) {
    return 'Enter a valid email';
  }
  return null;
}
```
Returning `null` is what marks a valid field; `TextInputType.emailAddress` only changes the on-screen keyboard, so the validator must still check the format.

**D3 (5).** `SafeArea` *(1)*; `Expanded` *(1)*; `itemCount` *(1)*; `index` *(1)*; `key` *(1)*. `SafeArea` pads content away from the notch/status bar; `Expanded` gives the `ListView` a finite height inside the `Column` (without it, the list gets unbounded height and throws **`Vertical viewport was given unbounded height.`**); `key: ValueKey(task.id)` gives each row a stable unique identity across reorders — an index key would follow the position instead of the task.

**D4 (5).** `ChangeNotifierProvider` *(1)*; `FormState` *(1)*; `watch` *(1)*; `validate` *(1)*; `read` *(1)*. Why each: wrapping `MaterialApp` puts the provider above the Navigator, so every pushed route can read it; a `GlobalKey<FormState>` stored as a field survives rebuilds, whereas a key created inside `build` would replace the `FormState`; `watch` in `build` subscribes the page so the count text updates on `notifyListeners()`; `validate()` displays field errors and returns `true` only when every validator returns `null`; `read` fetches the notifier inside the callback without subscribing.

### Part E (15 marks)

**E1 (7).** Model answer:
```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('resultFor', () {
    test('returns Pass for 50 or above and Fail below 50', () {
      expect(resultFor(75), 'Pass');
      expect(resultFor(50), 'Pass');
      expect(resultFor(49), 'Fail');
      expect(resultFor(0), 'Fail');
    });

    test('throws ArgumentError for scores outside 0..100', () {
      expect(() => resultFor(-1), throwsArgumentError);
      expect(() => resultFor(101), throwsArgumentError);
    });
  });
}
```
**Marking (7):** correct import of `flutter_test` and a `main()` *(1)*; two `test(...)` cases with descriptions *(1)*; happy-path test calls `resultFor` and checks at least one Pass value and one Fail value with the right matcher *(2; bonus-credit for testing the boundary 50/49)*; second test is genuinely different — it checks the error path using `throwsArgumentError` with the call wrapped in a zero-argument closure `() => ...` *(2)*; clean arrange-act-assert structure and no test that merely duplicates the first *(1)*. A test that calls `resultFor(-1)` directly (without the closure) fails before `expect` can record anything and earns no error-path marks.

**E2 (8).** Model answer:
```dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('starts Pending and toggles to Done on first tap', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: Scaffold(body: NoteCard(title: 'Milk'))),
    );

    expect(find.text('Milk'), findsOneWidget);
    expect(find.text('Pending'), findsOneWidget);
    expect(find.text('Done'), findsNothing);

    await tester.tap(find.byType(Checkbox));
    await tester.pump();

    expect(find.text('Done'), findsOneWidget);
    expect(find.text('Pending'), findsNothing);
  });

  testWidgets('toggles back to Pending on a second tap', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: Scaffold(body: NoteCard(title: 'Milk'))),
    );

    await tester.tap(find.byType(Checkbox));
    await tester.pump();
    await tester.tap(find.byType(Checkbox));
    await tester.pump();

    expect(find.text('Pending'), findsOneWidget);
    expect(find.text('Done'), findsNothing);
  });
}
```
**Marking (8):** imports (`material.dart` and `flutter_test.dart`) and a `main()` *(1)*; two `testWidgets` blocks with descriptions and `tester` *(1)*; each test wraps the widget under test in a `MaterialApp`/`Scaffold` and pumps it *(1)*; first test checks initial `Pending` (and title) before interacting *(1)*; first test taps the `Checkbox`, pumps, and checks `Done` appears and `Pending` is gone *(1)*; second test is genuinely different: it performs two taps with a `pump()` between and asserts the state returns to `Pending` (or otherwise exercises a distinct behaviour with meaningful assertions) *(2)*; reliable finders (`find.byType(Checkbox)`, `find.text`) and a `pump()` after each tap *(1)*. Alternative valid second tests earn full marks only if they assert something beyond restating test 1 — for example checking the `Checkbox`’s `value` becomes `true` after the first tap and `false` after the second. Tests that use `pumpAndSettle` instead of `pump` are acceptable here (there are no infinite animations).
:::
<div class="pagebreak"></div>

## Paper 3 — Integration Challenge (all topics, harder)

**Time: 90 minutes · Total: 100 marks**

*Instructions: Answer ALL questions. Code must be valid Dart/Flutter. This paper mixes Chapters 1–4 with every sample-exam topic; read each scenario before answering. Assume Flutter 3.x, Material 3, and `provider` ^6.x.*

### Part A — Definitions and deeper explanations (20 marks)

**A1.** Describe the three trees Flutter uses — widget tree, element tree and render tree — and explain why rebuilding widgets is cheap compared with rebuilding the entire UI. *(4 marks)*

**A2.** Explain why `build()` must be **pure**. Give two concrete consequences of calling `setState()`, `notifyListeners()` or an HTTP request inside `build()`. *(4 marks)*

**A3.** State Flutter’s layout protocol in one sentence. Then use it to explain (a) why a `Row` reports **`A RenderFlex overflowed by N pixels on the right.`** and (b) why a `ListView` placed directly inside a `Column` reports **`Vertical viewport was given unbounded height.`** Include one fix for each. *(4 marks)*

**A4.** Distinguish **Hot Reload**, **Hot Restart** and a **full restart/build**. For each change below, choose the minimum one that works and justify it: (i) changing a button’s colour; (ii) changing the initial value of a `State` field or the body of `initState`; (iii) adding a package with native plugin code to `pubspec.yaml`. *(4 marks)*

**A5.** `SearchField` and `ResultsList` are sibling widgets and both need the current search query. The query currently lives in `_SearchFieldState`. *(4 marks)*

(a) Is the query ephemeral or app state in this scenario? Justify. *(1 mark)*
(b) Describe how to **lift the state up** so both widgets stay in sync, naming the widget that should own the query and how each child receives it. *(1 mark)*
(c) Why is one source of truth better than each widget keeping its own copy? *(1 mark)*
(d) Give **two** signs that it is time to move the query (or another shared value) into a `ChangeNotifier` exposed with Provider. *(1 mark)*

### Part B — Understanding and prediction (25 marks)

**B1.** Read the code. The user ticks **A**, then presses **Move C first**, so `_labels` becomes `['C', 'A', 'B']`. *(5 marks)*

```dart
class TaskTile extends StatefulWidget {
  const TaskTile({super.key, required this.label});
  final String label;

  @override
  State<TaskTile> createState() => _TaskTileState();
}

class _TaskTileState extends State<TaskTile> {
  bool _checked = false;

  @override
  Widget build(BuildContext context) {
    return CheckboxListTile(
      value: _checked,
      title: Text(widget.label),
      onChanged: (value) => setState(() => _checked = value ?? false),
    );
  }
}

class _BoardState extends State<Board> {
  List<String> _labels = ['A', 'B', 'C'];

  void _moveLastToFront() {
    setState(() {
      _labels = [_labels.last, ..._labels.sublist(0, _labels.length - 1)];
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        ElevatedButton(
          onPressed: _moveLastToFront,
          child: const Text('Move C first'),
        ),
        for (final label in _labels) TaskTile(label: label),
      ],
    );
  }
}
```

(a) Why does Flutter need keys when a list’s order can change? *(1 mark)*
(b) With the code exactly as shown (no keys), which row shows as checked after the reorder, and why? *(1 mark)*
(c) If the loop is changed to `TaskTile(key: ValueKey(label), label: label)`, which row shows as checked after the reorder? *(1 mark)*
(d) Why is `ValueKey(index)` a bad choice of key here? *(1 mark)*
(e) What runtime error occurs if two siblings in the same list receive the same key? *(1 mark)*

**B2.** Predict the output of this program. *(5 marks — ½ mark per line)*

```dart
void main() {
  int a = 6, b = 10;
  print(a & b);
  print(a | b);
  print(a ^ b);
  print(~a);
  print(a << 2);
  print(20 >> 2);
  print(2 + 3 * 4);
  bool ok = false;
  print(ok && (1 ~/ 0 == 1));
  int? n;
  print(n ?? 1 + 2 * 3);
  final list = [3, 1, 2]..sort();
  print(list);
}
```

**B3.** Predict the output of this program. *(5 marks — 1 mark per line)*

```dart
abstract class Shape {
  String get name;
  double area();
  String describe() => '$name: ${area().toStringAsFixed(1)}';
}

class Circle extends Shape {
  final double r;
  Circle(this.r);
  @override
  String get name => 'Circle';
  @override
  double area() => 3.14159 * r * r;
}

class Square extends Shape {
  final double s;
  Square(this.s);
  @override
  String get name => 'Square';
  @override
  double area() => s * s;
}

mixin Scaled on Shape {
  double get factor;
  @override
  double area() => super.area() * factor;
}

class BigSquare extends Square with Scaled {
  BigSquare(super.s);
  @override
  double get factor => 4;
  @override
  String get name => 'Big${super.name}';
}

void main() {
  final shapes = <Shape>[Circle(1), Square(3), BigSquare(3)];
  for (final s in shapes) {
    print(s.describe());
  }
  print(shapes[2] is Square);
  print(shapes.whereType<Scaled>().length);
}
```

**B4.** Predict the output of this program. *(5 marks — 1 mark per line)*

```dart
Future<int> fetch(int id, int ms) async {
  await Future.delayed(Duration(milliseconds: ms));
  if (id == 2) throw const FormatException('bad id');
  return id * 10;
}

Future<void> main() async {
  print('A');
  final f = Future.wait([fetch(1, 60), fetch(3, 10)]);
  print('before: $f');
  try {
    print(await Future.wait([fetch(2, 10)]));
  } catch (e) {
    print('caught $e');
  }
  print(await f);
  print('B');
}
```

**B5.** Read the app, then answer (a)–(e). *(5 marks)*

```dart
class Cart extends ChangeNotifier {
  int count = 0;
  void add() {
    count++;
    notifyListeners();
  }
}

void main() {
  runApp(
    ChangeNotifierProvider(
      create: (_) => Cart(),
      child: MaterialApp(
        routes: {
          '/': (_) => const HomePage(),
          '/cart': (_) => const CartPage(),
        },
      ),
    ),
  );
}

class HomePage extends StatelessWidget {
  const HomePage({super.key});
  @override
  Widget build(BuildContext context) {
    final count = context.watch<Cart>().count;
    return Scaffold(
      appBar: AppBar(title: Text('Home ($count)')),
      body: Center(
        child: ElevatedButton(
          onPressed: () {
            context.read<Cart>().add();
            Navigator.pushNamed(context, '/cart');
          },
          child: const Text('Add & open'),
        ),
      ),
    );
  }
}

class CartPage extends StatelessWidget {
  const CartPage({super.key});
  @override
  Widget build(BuildContext context) {
    final count = context.watch<Cart>().count;
    return Scaffold(
      appBar: AppBar(title: const Text('Cart')),
      body: Column(
        children: [
          Text('Items: $count'),
          ElevatedButton(
            onPressed: () => context.read<Cart>().add(),
            child: const Text('Add one'),
          ),
        ],
      ),
    );
  }
}
```

Starting from the home screen, the user taps **Add & open** once, then taps **Add one** once on the Cart page.

(a) What does the Cart page show immediately after it opens? *(1 mark)*
(b) What does the Cart page show after **Add one** is tapped? *(1 mark)*
(c) When **Add one** is tapped, which widgets’ `build` methods run on the next frame, and why? One of them is off-screen. *(1 mark)*
(d) The user presses Back. What title does the home page’s `AppBar` show, and why? *(1 mark)*
(e) Why does `CartPage` not throw `ProviderNotFoundException` even though it is a separate route? *(1 mark)*

### Part C — Find the error and fix it (20 marks)

For each snippet: **(i)** name the error or problem *(2 marks)* and **(ii)** give the fix *(2 marks)*. C4 contains **two** bugs: name both *(2 marks total)* and fix both *(2 marks total)*.

**C1.** `fetchName()` returns `Future<String>`. The user can leave this screen while the request is still pending.

```dart
class _ProfileState extends State<Profile> {
  String _name = '';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final data = await fetchName();
    setState(() {
      _name = data;
    });
  }

  @override
  Widget build(BuildContext context) => Text(_name);
}
```

**C2.** The screen crashes when it is first built.

```dart
SingleChildScrollView(
  child: Column(
    children: const [
      Expanded(child: Text('Header')),
      Text(
        'Body content that makes the page taller than the screen. '
        'Body content that makes the page taller than the screen. '
        'Body content that makes the page taller than the screen.',
      ),
    ],
  ),
)
```

**C3.** `CartPage` calls `context.watch<Cart>()` in its `build` and crashes as soon as it is opened from `HomePage`.

```dart
MaterialApp(
  routes: {
    '/': (_) => ChangeNotifierProvider(
      create: (_) => Cart(),
      child: const HomePage(),
    ),
    '/cart': (_) => const CartPage(),
  },
)
```

**C4.** This form has two bugs: valid input is rejected, and validation results vanish whenever the page’s parent rebuilds.

```dart
class _FeedbackPageState extends State<FeedbackPage> {
  @override
  Widget build(BuildContext context) {
    final formKey = GlobalKey<FormState>();
    return Form(
      key: formKey,
      child: Column(
        children: [
          TextFormField(
            validator: (value) {
              if (value == null || value.trim().isEmpty) return 'Required';
              return 'OK';
            },
          ),
          ElevatedButton(
            onPressed: () {
              if (formKey.currentState!.validate()) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Saved')),
                );
              }
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }
}
```

**C5.** The app does not compile.

```dart
class _CounterState extends State<Counter> {
  int _count = 0;

  void _add() {
    setState(() {
      _count++;
    });
  }

  @override
  Widget build(BuildContext context) {
    return ElevatedButton(
      onPressed: _add(),
      child: Text('$_count'),
    );
  }
}
```

### Part D — Complete the code (20 marks)

Fill every blank. Each question is worth 5 marks (1 mark per blank).

**D1.** Complete the `Favourites` notifier. It stores unique favourite IDs, exposes a read-only `Set`, reports membership, and toggles an ID on or off. *(5 marks)*

```dart
class Favourites extends ChangeNotifier {
  final ________<String> _ids = {};

  Set<String> get ids => Set.________(_ids);

  bool isFavourite(String id) => _ids.________(id);

  void toggleFavourite(String id) {
    if (isFavourite(id)) {
      _ids.________(id);
    } else {
      _ids.add(id);
    }
    ________();
  }
}
```

**D2.** Complete the quantity validator and its usage. The value is required and must be a whole number from 1 to 99 inclusive. *(5 marks)*

```dart
String? validateQuantity(String? value) {
  if (value == null || value.________.isEmpty) {
    return 'Quantity is required';
  }
  final n = int.________(value.trim());
  if (n == null || n < 1 || n ________ 99) {
    return 'Enter a number from 1 to 99';
  }
  return ________;
}

// Inside the Form:
TextFormField(
  validator: ________,
  keyboardType: TextInputType.number,
)
```

**D3.** Complete the reorderable task list. `tasks` is a `List<Task>`; each `Task` has a unique `id` and a `title`, and `_reorder` is already defined. The list must fill the remaining height under the heading, avoid the notch, and keep each task’s state attached to the task when rows move. *(5 marks)*

```dart
Scaffold(
  body: ________(
    child: Column(
      children: [
        const Padding(
          padding: EdgeInsets.all(16),
          child: Text('Reorder tasks', style: TextStyle(fontSize: 24)),
        ),
        ________(
          child: ReorderableListView.builder(
            ________: tasks.length,
            onReorder: _reorder,
            itemBuilder: (context, index) {
              final task = tasks[index];
              return ListTile(
                ________: ________,
                title: Text(task.title),
              );
            },
          ),
        ),
      ],
    ),
  ),
)
```

**D4.** Complete the named-route registration and navigation. The `/detail` route receives a `note.id` (an `int`) and must show `DetailPage(id: id)`. *(5 marks)*

```dart
MaterialApp(
  routes: {
    '/': (_) => const HomePage(),
    ________: (context) {
      final id = ModalRoute.of(context)!.________.arguments ________ int;
      return DetailPage(id: id);
    },
  },
)

// Inside HomePage:
ElevatedButton(
  onPressed: () {
    Navigator.________(context, '/detail', ________: note.id);
  },
  child: const Text('Open'),
)
```

### Part E — Write tests (15 marks)

**E1.** Assume `String fizzBuzz(int n)` is implemented exactly as specified below. Write **two** unit tests (`group`/`test` with `expect`): one covering the three multiples, and one covering plain numbers plus the edge case `0`. *(7 marks)*

```dart
/// Returns:
///  'FizzBuzz' when n is divisible by both 3 and 5,
///  'Fizz'     when n is divisible by 3,
///  'Buzz'     when n is divisible by 5,
///  otherwise  the number as a decimal string (e.g. 7 -> '7').
String fizzBuzz(int n);
```

**E2.** `LightSwitch` is a `StatefulWidget` with `const LightSwitch({super.key})`. It renders a `Column` containing a `Text` that starts as `'Off'` and a `Switch` whose `value` starts as `false`. Tapping the `Switch` changes the text to `'On'` and the switch value to `true`; tapping it again changes both back.

Write **two** `testWidgets` tests. The first must check the initial state, tap the switch, and check the changed state including the switch’s `value`. The second must exercise a genuinely different interaction. *(8 marks)*

::: answer
**Paper 3 — answer key and marking scheme (100 marks)**

### Part A (20 marks)

**A1 (4).**
- **Widget tree:** immutable configuration objects returned by `build()`; cheap descriptions of what the UI should look like at this moment *(1)*.
- **Element tree:** long-lived mutable objects that mount widgets in the tree, manage lifecycle (`initState`, `didUpdateWidget`, `dispose`), own `State` for stateful widgets, track inherited-widget dependencies, and know their parent/children *(1)*.
- **Render tree:** render objects that perform layout (constraints in, sizes out), painting and hit-testing; they hold actual sizes/positions *(1)*.
- **Why cheap:** a rebuild creates new widget objects and diffs each new widget against the old widget at the same element (`runtimeType` + key). When they match, the element and its State and render object are reused; Flutter only updates their configuration, then lays out and repaints the render objects that actually changed. It does not rebuild the render tree from scratch *(1)*.

**A2 (4).**
- **Purity:** `build` must depend only on its inputs (the widget’s fields, the State’s fields, inherited widgets) and must produce the UI without changing anything outside the build *(1)*.
- **Why:** Flutter may call `build` many times and for many reasons — initial mount, parent rebuild, `setState`, a watched notifier firing, theme/MediaQuery change, orientation change, Hot Reload — so side effects repeat unpredictably and the UI stops being a pure function of state *(1)*.
- **Any two consequences, 1 mark each (2 marks):**
  - calling `setState()` during `build` throws **`setState() or markNeedsBuild() called during build.`** (or causes an endless rebuild loop if it were allowed);
  - calling `notifyListeners()` during `build` marks watchers dirty while the tree is being built, triggering the same “called during build” error;
  - an HTTP request in `build` is sent again on every rebuild, duplicating network calls and possibly calling `setState` out of order;
  - creating a controller in `build` leaks memory and loses its state on every rebuild.
- *(The fourth mark is for the two consequences; solve by initialising resources in `initState` (or as fields), triggering requests from event handlers / `initState`, and cleaning up in `dispose`.)*

**A3 (4).**
- **Protocol:** **Constraints go down. Sizes go up. Parent sets position.** The parent passes `BoxConstraints` (minimum/maximum width and height) to the child; the child picks a size inside those constraints and reports it up; the parent then positions the child without asking it *(1)*.
- **(a) Row overflow:** the `Row` receives a finite maximum width from its parent. It lays out non-flex children (`Icon`, `Text`) with **unbounded width** along the main axis, so a long `Text` may be wider than the Row itself. The Row’s own width is clamped to the incoming max width, so its children paint outside its bounds and debug mode draws the overflow stripe with **`A RenderFlex overflowed by N pixels on the right.`** *(1 for the cause)*.
- **(b) Unbounded height:** the `Column` receives a finite height but gives non-flex children **unbounded height** (`maxHeight = infinity`) so they can be any size. A `ListView` is a viewport that wants to fill the available main-axis extent, which is infinite — it cannot choose a finite height, so Flutter throws **`Vertical viewport was given unbounded height.`** *(1 for the cause)*.
- **Fixes (1 mark for both):** for the `Row`, wrap the `Text` in `Expanded` or `Flexible` so it receives a bounded width and wraps/ellipsizes. For the `Column`, wrap the `ListView` in `Expanded` so it receives the finite remaining height, or give it a finite height with `SizedBox(height: …)`; `shrinkWrap: true` also lets a short list size to its content, at extra cost.

*(Total: 1 protocol + 1 Row cause + 1 unbounded-height cause + 1 fixes = 4 marks.)*

**A4 (4).**
- **Hot Reload** injects changed Dart source into the running JIT VM, recompiles the changed libraries, and rebuilds the widget tree while **keeping State**; fast, about a second *(0.5)*.
- **Hot Restart** stops and restarts the Dart app from `main()`, creating fresh State; native code is not rebuilt *(0.5)*.
- A **full restart/build** stops the app, runs `flutter pub get`/rebuilds native code and reinstalls/relaunches *(0.5)*.
- (i) Button colour: **Hot Reload** — it is a UI/build change, and state is preserved; fastest *(0.5)*.
- (ii) Initial State field value / `initState`: **Hot Restart** — Hot Reload keeps the existing State object, so field initialisers and `initState` do not run again; a Hot Restart recreates State from scratch *(1)*.
- (iii) New package with native plugin code: **full restart/build** (`flutter pub get`, stop the app, run/build again) — Hot Reload cannot pick up new packages, and Hot Restart only restarts the Dart isolate without recompiling/registering native plugins *(1)*.

**A5 (4).**
- **(a)** It is **app state** (at least shared screen state): two sibling widgets need the same value, so it cannot live privately inside `_SearchFieldState`; the fact that the search text is thrown away when the page closes does not make it private to one widget, and once it must survive navigation it is definitely app state *(1)*.
- **(b)** Lift `_query` into the lowest common ancestor — a `SearchPage` `StatefulWidget` that builds both children. `SearchPage` passes `_query` to `ResultsList(query: _query)` and an `onQueryChanged` callback to `SearchField(onChanged: (q) => setState(() => _query = q))`. When the callback fires, the parent calls `setState` and rebuilds both children with the new value *(1)*.
- **(c)** With one source of truth, both widgets always show the same query; there is no way for the field and results to drift apart, and no callback chain is needed to copy changes between two copies *(1)*.
- **(d)** Any two valid signs *(1)*: the value is needed by distant widgets or routes so passing it through many intermediate constructors (“prop drilling”) becomes painful; the value must survive navigation and be shared across screens; many widgets need it and rebuilding a large parent subtree on every keystroke is wasteful (Provider rebuilds only watchers); or you want a testable, scoped replacement for global variables. Under Provider, the shared value lives in a `ChangeNotifier` above the widgets (often above `MaterialApp`), display widgets call `watch`, and callbacks call `read` methods.

### Part B (25 marks)

**B1 (5).** Verified behaviour:
- **Without keys:** after the reorder, **C** is checked (`[C=true, A=false, B=false]`). The list of widgets is unkeyed, so Flutter matches children by position and runtime type. The old element at position 0 — which owns `_TaskTileState` with `_checked = true` — is reused for the new `TaskTile(label: 'C')` at position 0. The checked state stays at the position, so it appears to jump from A to C *(1)*.
- **With `ValueKey(label)`:** **A** stays checked (`[C=false, A=true, B=false]`). The element whose key is `ValueKey('A')` is matched to the new A item at position 1, carrying its checked state with it *(1)*.

(a) Keys give Flutter a stable identity for each child across rebuilds/reorders; with matching keys, elements (and their State/render objects) move with the item instead of being reused by position *(1)*.
(b) **C** shows checked (state at position 0 carried over to the new widget at position 0) *(1)*.
(c) **A** stays checked (its keyed element moves to position 1 with it) *(1)*.
(d) An index is a **position**, not an item identity: after the reorder, index 0 still refers to the element at position 0, so `ValueKey(0)` would let the old A element be reused for C — the exact same bug as no key; inserting/removing shifts indices and attaches state to the wrong rows *(1)*.
(e) **`Duplicate keys found.`** — keys must be unique among siblings; Flutter throws at runtime in debug when two siblings share a key *(1)*.

**B2 (5).** ½ mark per correct line:
```text
2
14
12
-7
24
5
14
false
7
[1, 2, 3]
```
**Why:** 6 = `0110`, 10 = `1010`: AND = `0010` (2), OR = `1110` (14), XOR = `1100` (12). Bitwise NOT `~6` gives `-7` (two’s complement). `6 << 2` = 24; `20 >> 2` = 5. Multiplication happens before addition: `2 + (3 * 4)` = 14. `&&` short-circuits: because `ok` is `false`, the right side (`1 ~/ 0`, which would throw) is **not evaluated**, so the result is `false`. `??` has lower precedence than `+` and `*`, so it evaluates `n ?? (1 + 2 * 3)` = 7 when `n` is null. Cascade `..sort()` sorts the list in place and evaluates to the list itself, so `[1, 2, 3]` prints.

**B3 (5).** 1 mark per line:
```text
Circle: 3.1
Square: 9.0
BigSquare: 36.0
true
1
```
**Why:** `Circle(1).area()` = 3.14159 → `toStringAsFixed(1)` = `3.1`; name is `Circle`. `Square(3)` = 9.0 → `9.0`. `BigSquare(3)` uses `Scaled.area()`, which calls `super.area()` (from `Square`: 9.0) times `factor` (overridden in `BigSquare` to 4) = 36.0; its name is `Big` + `Square` = `BigSquare`. `shapes[2]` is a `BigSquare`, which extends `Square` → `true`. `whereType<Scaled>()` keeps only objects that have `Scaled` in their type hierarchy: only `BigSquare` mixes it in → length 1.

**B4 (5).** 1 mark per line:
```text
A
before: Instance of 'Future<List<int>>'
caught FormatException: bad id
[10, 30]
B
```
**Why:** `fetch` runs synchronously only until its first `await`, so the three futures are started but none has a value yet. `Future.wait(...)` returns a `Future`; interpolating it without `await` calls `Future.toString()`, giving `Instance of 'Future<List<int>>'`. `fetch(2, 10)` throws after 10 ms; `Future.wait` completes with that error, `await` rethrows it, and `catch (e)` prints `caught FormatException: bad id` (`$e` uses `toString()`). Meanwhile `f` completes after the longer `fetch(1, 60)`; `Future.wait` returns results in **input order**, so even though `fetch(3, 10)` finished earlier, the result is `[10, 30]`. `B` prints last, after `await f` resumes.

**B5 (5).** Verified behaviour: home shows `Home (0)`; after **Add & open**, Cart page shows `Items: 1`; after **Add one**, it shows `Items: 2`; after Back, home shows `Home (2)`.
(a) **`Items: 1`** *(1)*.
(b) **`Items: 2`** *(1)*.
(c) **Both `CartPage` and `HomePage` rebuild.** Both widgets called `context.watch<Cart>()` in their `build`, so both are registered as dependents of the provider. `CartPage`’s `context.read<Cart>().add()` increments `count` and calls `notifyListeners()`; Provider marks **every** dependent dirty. On the next frame Flutter rebuilds both: `CartPage` is visible and paints `Items: 2`, while `HomePage` is still mounted under the pushed route and rebuilds off-screen to `Home (2)` *(1)*.
(d) **`Home (2)`** — `HomePage` watched `Cart`, was notified when the count changed, and reads the updated `count` when it builds; when the Cart route is popped, the home page is revealed already showing 2 *(1)*.
(e) The `ChangeNotifierProvider` wraps `MaterialApp`, so it is **above the Navigator**. Every route in the `routes` table is built by that Navigator, so it is a descendant of the provider, no matter which route is on top *(1)*.

### Part C (20 marks) — 2 marks diagnosis, 2 marks fix per bug

**C1 (4).** `_load()` may finish **after** the user navigates away and the State is disposed; then `setState()` runs on an unmounted State and throws **`setState() called after dispose(): _ProfileState#… (lifecycle state: defunct, not mounted).`** in debug mode (and the async work is wasted) *(2)*. **Fix:** check `if (!mounted) return;` immediately after the `await` and before `setState()` (or before using `context`):
```dart
Future<void> _load() async {
  final data = await fetchName();
  if (!mounted) return;
  setState(() {
    _name = data;
  });
}
```
If you use `context` after an `await` (for `Navigator`, `ScaffoldMessenger`, `context.read`), guard with `if (!context.mounted) return;` or capture the needed object before awaiting *(2)*.

**C2 (4).** A `SingleChildScrollView` gives its child **unbounded height** so the content can be as tall as it needs. A `Column` with an `Expanded` child tries to give that flex child a share of the remaining height, but the remaining height is infinite. The assertion is **`RenderFlex children have non-zero flex but incoming height constraints are unbounded.`** (the same problem occurs with `Expanded` in a `Row` inside a horizontal scroll view) *(2)*. **Fix:** remove `Expanded` and let children take their natural size inside the scroll view; if a child genuinely needs a fixed height, wrap it in `SizedBox(height: …)` (a finite height). If you must fill the viewport while scrolling, use `LayoutBuilder` + `ConstrainedBox(minHeight: constraints.maxHeight)` + `IntrinsicHeight`, or a `CustomScrollView` with `SliverFillRemaining` *(2)*.

**C3 (4).** The `ChangeNotifierProvider` is created **inside the `'/'` route builder**, so it is only an ancestor of `HomePage`. The `'/cart'` route is built as a **sibling** route by the Navigator and is not below that provider; `CartPage`’s `context.watch<Cart>()` throws **`Error: Could not find the correct Provider<Cart> above this CartPage Widget`**. Even if each route created its own provider, the two routes would get different `Cart` instances and would not share state *(2)*. **Fix:** wrap `MaterialApp` itself with the provider (or `MultiProvider`) so it sits above the Navigator and every route is its descendant:
```dart
runApp(
  ChangeNotifierProvider(
    create: (_) => Cart(),
    child: MaterialApp(
      routes: {
        '/': (_) => const HomePage(),
        '/cart': (_) => const CartPage(),
      },
    ),
  ),
);
```

**C4 (4) — two bugs.**
1. **Key created in `build`:** `final formKey = GlobalKey<FormState>();` creates a brand-new `GlobalKey` every time `_FeedbackPageState.build` runs. Because the `Form`’s key changes, Flutter cannot reuse the old `Form` element/`FormState`; it disposes and recreates the form, discarding validation errors and any state stored under it, and any saved reference to the old key becomes detached. **Fix:** make it a State field: `final _formKey = GlobalKey<FormState>();` declared outside `build`, and use `key: _formKey` *(1 diagnosis + 1 fix)*.
2. **Validator returns `'OK'` for valid input:** any non-null return value from `validator` is an **error message**. A valid value therefore displays `'OK'` as an error and makes `validate()` return `false`, so the snack bar never appears. **Fix:** `return null;` when the value is valid; return an error string only on failure *(1 diagnosis + 1 fix)*.
```dart
class _FeedbackPageState extends State<FeedbackPage> {
  final _formKey = GlobalKey<FormState>();

  @override
  Widget build(BuildContext context) {
    return Form(
      key: _formKey,
      child: Column(
        children: [
          TextFormField(
            validator: (value) {
              if (value == null || value.trim().isEmpty) return 'Required';
              return null; // valid
            },
          ),
          // ...
        ],
      ),
    );
  }
}
```

**C5 (4).** `onPressed: _add()` **calls** `_add` while `build` is running instead of passing a function to run on tap. Since `_add()` has type `void`, the analyzer/compiler rejects it: **`This expression has a type of 'void' so its value can't be used.`** Conceptually, it is also wrong because `_add` calls `setState` during build, which would trigger **`setState() or markNeedsBuild() called during build.`** if it were reachable *(2)*. **Fix:** pass the function reference (tear-off) with no parentheses, or wrap the call in an anonymous closure so it runs only when the button is pressed *(2)*:
```dart
onPressed: _add,              // tear-off: called on tap
// or
onPressed: () => _add(),      // closure: called on tap
```

### Part D (20 marks) — 1 mark per blank

**D1 (5).** `Set` *(1)*; `unmodifiable` *(1)*; `contains` *(1)*; `remove` *(1)*; `notifyListeners()` *(1)*. The backing `Set` ensures an ID can never appear twice; `Set.unmodifiable(_ids)` returns a read-only copy so outside code cannot bypass `toggleFavourite`; `remove` deletes an existing ID (use `_ids.add(id)` only in the `else` branch, which is already supplied); `notifyListeners()` fires **after** the change so watchers rebuild with the new set. (`UnmodifiableSetView(_ids)` from `dart:collection` is an acceptable alternative to `Set.unmodifiable` if written as the whole getter expression.)

**D2 (5).** `trim()` *(1)*; `tryParse` *(1)*; `>` *(1)*; `null` *(1)*; `validateQuantity` *(1)*. Complete:
```dart
String? validateQuantity(String? value) {
  if (value == null || value.trim().isEmpty) {
    return 'Quantity is required';
  }
  final n = int.tryParse(value.trim());
  if (n == null || n < 1 || n > 99) {
    return 'Enter a number from 1 to 99';
  }
  return null;
}

TextFormField(
  validator: validateQuantity,
  keyboardType: TextInputType.number,
)
```
`int.tryParse` returns `null` instead of throwing when the text is not a whole number; the bounds check rejects `0`, negatives and values above 99; `return null` marks the field valid. Passing the function name without parentheses is a tear-off with type `String? Function(String?)`, which is exactly what `validator` expects.

**D3 (5).** `SafeArea` *(1)*; `Expanded` *(1)*; `itemCount` *(1)*; `key` *(1)*; `ValueKey(task.id)` *(1)*. Why: `SafeArea` pads the page away from system insets (notch/status bar); `Expanded` gives the `ReorderableListView` the finite remaining height of the `Column` — without it the list gets unbounded height and crashes; `itemCount` tells the lazy builder how many rows exist; `key: ValueKey(task.id)` is unique and stable per task, which `ReorderableListView` requires and which lets each row’s state and position follow its task when reordered. A `ValueKey(task.title)` works only if titles are guaranteed unique; `Key`/`ValueKey(index)` is wrong because the index changes when rows move.

**D4 (5).** `'/detail'` *(1)*; `settings` *(1)*; `as` *(1)*; `pushNamed` *(1)*; `arguments` *(1)*. Why: `routes` maps exact route names to builders; `ModalRoute.of(context)` returns the current `Route`, whose `settings.arguments` holds the `Object?` passed to the route builder; `.arguments as int` casts it to `int` (if it is not an `int`, this throws a runtime `TypeError`); `Navigator.pushNamed(context, '/detail', arguments: note.id)` pushes the named route with the value. A safer production form is `final id = ModalRoute.of(context)?.settings.arguments as int? ?? 0;` or a typed route class.

### Part E (15 marks)

**E1 (7).** Model answer:
```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('fizzBuzz', () {
    test('returns Fizz, Buzz or FizzBuzz for multiples', () {
      expect(fizzBuzz(3), 'Fizz');
      expect(fizzBuzz(5), 'Buzz');
      expect(fizzBuzz(15), 'FizzBuzz');
    });

    test('returns the number as text otherwise, and treats 0 as a multiple of both', () {
      expect(fizzBuzz(1), '1');
      expect(fizzBuzz(7), '7');
      expect(fizzBuzz(0), 'FizzBuzz');
    });
  });
}
```
**Marking (7):** correct import of `flutter_test` and a `main()` *(1)*; two `test(...)` blocks with descriptions *(1)*; first test checks all three multiple categories — 3 → `Fizz`, 5 → `Buzz`, 15 → `FizzBuzz` — with correct matchers *(2)*; second test checks at least two plain numbers return strings (`'1'`, `'7'`) and checks the edge case `0` → `'FizzBuzz'` (because 0 is divisible by both 3 and 5) *(2)*; clean `group`/arrange-act-assert structure and no duplicated test *(1)*.

**E2 (8).** Model answer:
```dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('starts Off and toggles On when tapped', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: Scaffold(body: LightSwitch())),
    );

    expect(find.text('Off'), findsOneWidget);
    expect(find.text('On'), findsNothing);
    expect(tester.widget<Switch>(find.byType(Switch)).value, isFalse);

    await tester.tap(find.byType(Switch));
    await tester.pump();

    expect(find.text('On'), findsOneWidget);
    expect(find.text('Off'), findsNothing);
    expect(tester.widget<Switch>(find.byType(Switch)).value, isTrue);
  });

  testWidgets('toggles back Off on a second tap', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: Scaffold(body: LightSwitch())),
    );

    await tester.tap(find.byType(Switch));
    await tester.pump();
    await tester.tap(find.byType(Switch));
    await tester.pump();

    expect(find.text('Off'), findsOneWidget);
    expect(find.text('On'), findsNothing);
    expect(tester.widget<Switch>(find.byType(Switch)).value, isFalse);
  });
}
```
**Marking (8):** imports (`material.dart`, `flutter_test.dart`) and `main()` *(1)*; two `testWidgets` blocks with descriptions and `tester` *(1)*; each test wraps `LightSwitch` in a `MaterialApp`/`Scaffold` and calls `pumpWidget` *(1)*; first test checks the initial `'Off'` text (and absence of `'On'`) and that the `Switch.value` is `false` *(1)*; first test taps the `Switch`, calls `pump()`, and checks `'On'` appears and the `Switch.value` is `true` *(2)*; second test performs a genuinely different interaction — taps twice with a `pump()` after each tap — and checks the state returns to `'Off'` with `Switch.value == false` *(1)*; reliable finders (`find.byType(Switch)`, `find.text`) and a `pump()` after every tap *(1)*. Alternative valid second tests earn the interaction mark only if they assert distinct behaviour — e.g. tapping once, verifying `'On'`/`true`, and tapping again to verify `'Off'`/`false` in a single test.
:::

<div class="pagebreak"></div>

## After the papers — score tracker and final checklist

### Score tracker

| Paper | Date sat | A /20 | B /25 | C /20 | D /20 | E /15 | Total /100 | My next action |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Paper 1 — Foundations |  |  |  |  |  |  |  |  |
| Paper 2 — Sample Simulation |  |  |  |  |  |  |  |  |
| Paper 3 — Integration Challenge |  |  |  |  |  |  |  |  |
| Retake: ________________ |  |  |  |  |  |  |  |  |

**How to use the tracker:** mark each paper strictly from the scheme, circle the part with the lowest percentage, and write one concrete action (for example, “re-do Paper 2 B2 and C2, then Workbook Drill 5 questions on Provider”). A score only helps if it changes what you study next.

### Where to go for each lost mark

| If you lost marks in… | Re-read | Redo |
|---|---|---|
| Trees, elements, render objects, lifecycle, Hot Reload | Book 2 (Hello World Project) and Book 5 (Exam Skills) | Paper 1 B1–B2, Paper 2 B1, Paper 3 A1–A2, A4; Workbook Drill 2 and Drill 5 |
| Ephemeral vs app state, lifting state up, Provider, `watch`/`read`, notifiers | Book 5 (Exam Skills) | Paper 2 A1–A2, B2, C1–C2, D1, D4; Paper 3 A5, B5, C3, D1; Workbook Drill 5 |
| Routes, named routes, arguments | Book 5 (Exam Skills) | Paper 2 A4, C1, C3; Paper 3 B5, D4; Workbook Drill 5 |
| Forms, validators, `GlobalKey<FormState>`, `validate()`/`save()` | Book 5 (Exam Skills) and Book 4 (Common Widgets) | Paper 2 C4, D2, D4; Paper 3 C4, D2; Workbook Drill 5 |
| Keys and dynamic lists | Book 4 (Common Widgets) and Book 5 (Exam Skills) | Paper 2 C5, D3; Paper 3 B1, D3; Workbook Drill 4 and Drill 5 |
| Dart values, operators, collections, null safety, classes, mixins, enums, async order | Book 3 (Dart Basics) and Book 5 (Exam Skills) | Paper 1 B3–B5; Paper 2 B3–B5; Paper 3 B2–B4; Workbook Drill 3 |
| Layout errors, overflow, unbounded height, `SafeArea`, `Expanded` | Book 4 (Common Widgets) | Paper 1 C2–C4; Paper 3 A3, C2; Workbook Drill 4 |
| Unit tests and widget tests | Book 5 (Exam Skills) and Book 6 (Workbook, Drill 6) | Every Part E in this book, then Workbook Drill 6 |

### Final checklist before you close the notes

::: checklist
Tick each line only when you can do it **without looking at the notes**:

- [ ] Define Flutter, widget, element, render object, key, route, ephemeral state, app state, and `watch`/`read` in two or three sentences each.
- [ ] Write the mount, rebuild and unmount lifecycle orders from memory and say what runs once, what repeats, and where controllers are disposed.
- [ ] Read a StatefulWidget plus Provider snippet and state exactly which widgets rebuild after a tap, and why the others do not.
- [ ] Classify an edit as Hot Reload, Hot Restart or full restart, and give a one-sentence reason.
- [ ] Explain “constraints go down, sizes up, parent sets position” using overflow and unbounded height as examples.
- [ ] Name the first error for each common layout trap (Column + Expanded, ListView in Column, Row overflow, container colour + decoration, SafeArea, missing keys, duplicate keys).
- [ ] Write a `ChangeNotifier` with a private list, an unmodifiable getter, mutating methods and `notifyListeners()` after each mutation.
- [ ] Place `ChangeNotifierProvider` in the right place, connect a display with `watch`, and connect a button with `read`.
- [ ] Write a validator that returns `null` when valid and a non-null string when invalid, and wire it into a `Form` with a `GlobalKey<FormState>` field.
- [ ] Register a named route, push it with `arguments`, and read the argument with `ModalRoute.of(context)!.settings.arguments as int`.
- [ ] Choose a stable key (`ValueKey(task.id)`) for a reorderable list, and explain why an index key fails.
- [ ] Predict Dart output for arithmetic, bitwise operators, null-aware operators, cascade, collections, enum index, mixins, and async/microtask ordering.
- [ ] Write two unit tests and two widget tests from memory, using `group`/`test`/`testWidgets`, `pumpWidget`, `pump`, `tap`, `find.text`, `find.byType`, `throwsArgumentError` and the correct matchers.
- [ ] Score **70 or more** on at least two papers under 90-minute exam conditions, with every missed question written into an error notebook.
:::

### Rebuilding these PDFs

::: note
**For the maintainer.** The notes are generated from Markdown, not typed in a word processor. From `/home/hayredin/Documents/MobileApp/study-notes`:

```bash
python3 build.py          # rebuild every book in src/*.md into output/*.pdf
python3 build.py 07_      # rebuild only Book 7 (Mock Exams)
```

Book 7 is authored in three part files so no single file becomes unwieldy:

```bash
cat src/parts/ch7_p1.md src/parts/ch7_p2.md src/parts/ch7_p3.md > src/07_Mock_Exams.md
python3 build.py 07_
```

The build needs `pandoc` (with the HTML template `template.html` and `style.css`), `weasyprint`, and Python’s `fitz` (PyMuPDF) for the page count. Every Dart output, Flutter error message, widget test and model test in these papers was checked by running Dart or Flutter tests before being written down. If you change a code snippet or its claimed output, run it again and update both the question and the marking scheme.
:::
