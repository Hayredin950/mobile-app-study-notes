---
title: "Exercise Workbook — Drills & Worked Answers"
subtitle: "Over 150 exam-style exercises chapter by chapter: predict the output, spot the error, complete the code — then mark yourself with the worked answers."
kicker: "Book 6 · Workbook"
covermeta: |
  **Use with:** Books 1–5 (Chapters 1–4 + Exam Skills)<br>
  **Formats drilled:** Part A definitions · Part B predict/explain · Part C find-the-error · Part D complete the code · Part E write two tests<br>
  **Inside:** timed diagnostic · 6 drill sets · rapid-fire round · progress log
coverbox: |
  Reading notes feels like learning; answering questions proves it. Work through each set closed-book, mark yourself honestly, and write every mistake into the error notebook on the last page. If you can do these drills, the exam is a set of questions you have already answered.
boxhead: "How to use this workbook"
---

# Exercise Workbook

## 0. How to use this workbook

1. **Do a set closed-book** — notes closed, timer on. If you are stuck for more than 30 seconds, write a guess and move on.
2. **Mark with the answer key** immediately after. Give yourself **1 mark for the answer and 1 mark for the reason**.
3. **Log every mistake** in the error notebook (§9): the question, what you wrote, what was right, and the *one rule* behind it.
4. **Redo the marked questions two days later.** Only the ones you got wrong — spaced repetition beats re-reading.
5. For code-writing tasks, **type the code and run it** (`dart run` for Dart, `flutter run`/`flutter test` for widgets). You remember what your fingers have typed.

| Drill set | Covers | Questions | Suggested time | Target score |
|---|---|---|---|---|
| Diagnostic (§1) | mixed, all chapters | 15 | 20 min | 10/15 |
| Drill 1 (§2) | Flutter foundations, widgets, elements, lifecycle | 31 | 45 min | 26/31 |
| Drill 2 (§3) | project setup, pubspec, Hot Reload vs Restart | 24 | 30 min | 20/24 |
| Drill 3 (§4) | Dart — predict, debug, write | 74 | 90 min | 60/74 |
| Drill 4 (§5) | common widgets and layout debugging | 38 | 60 min | 30/38 |
| Drill 5 (§6) | state, Provider, routes, forms, keys | 34 | 45 min | 27/34 |
| Drill 6 (§7) | Part E — writing tests | 12 | 40 min | 9/12 |
| Rapid-fire (§8) | one-line recall, everything | 30 | 15 min | 25/30 |

::: note
The mark totals are a guide, not a scoreboard. A wrong answer you understand and log is worth more than a lucky guess you skip.
:::

## 1. Diagnostic mini-test (20 minutes, closed-book)

Answer on paper. Then mark with the key and use the “if you missed” column to decide which drill to do first.

1. Define Flutter in one or two sentences.
2. What is the difference between a widget and an element?
3. Name the lifecycle callbacks in order for mounting, then for removal.
4. What happens to the State of a widget when its parent rebuilds with a widget of the same type and same key?
5. Hot reload or hot restart: you edited the initial value of a state field.
6. What command downloads packages after you edit `pubspec.yaml`?
7. Predict: `print(7 / 2); print(7 ~/ 2);`
8. Predict: `int? n; print(n ?? 3);`
9. Find the compile error: `String? s; print(s.length);`
10. Which error: a `ListView` directly inside a `Column`?
11. Which error: `Container(color: Colors.red, decoration: BoxDecoration(...))`?
12. What is `context.watch<T>()` for, and where must it be called?
13. `routes: {'/': ..., '/about': ...}` and the button calls `Navigator.pushNamed(context, '/About')`. What happens?
14. A validator returns `'OK'` for valid input. What does the user see?
15. Write one `test` with one `expect` for `int double(int n) => n * 2;`.

::: answer
**Diagnostic key**

| # | Answer | If you missed → |
|---|---|---|
| 1 | Open-source UI toolkit from Google; one Dart codebase compiled to native code for mobile, web and desktop; draws its own UI with its own engine, so it looks and performs the same everywhere. | Drill 1 Set A |
| 2 | A widget is an immutable description of part of the UI, recreated on rebuild. An element is the long-lived node that mounts the widget, owns its `State` and position, and is what `BuildContext` points to. | Drill 1 Set A |
| 3 | Mount: `createState → initState → didChangeDependencies → build`. Removal: `deactivate → dispose`. | Drill 1 Set D |
| 4 | The existing element and its `State` are kept and updated with the new widget (`didUpdateWidget → build`). State survives. | Drill 1 Set B/C |
| 5 | Hot **restart** (`R`) — the initialiser already ran when the State was created; reload keeps that State. | Drill 2 Set A |
| 6 | `flutter pub get` | Drill 2 Set D |
| 7 | `3.5` then `3` (`/` always double; `~/` truncating integer division). | Drill 3 Q1–3 |
| 8 | `3` (`??` uses the right side when the left is null). | Drill 3 Q19 |
| 9 | `s` is nullable; `length` cannot be accessed unconditionally. Use `s?.length` or a null check. | Drill 3 Set B |
| 10 | `Vertical viewport was given unbounded height.` Fix: wrap the ListView in `Expanded` or a `SizedBox(height:)`. | Drill 4 Set A |
| 11 | `Cannot provide both a color and a decoration.` Put the colour inside the `BoxDecoration`. | Drill 4 Set A |
| 12 | It reads a provider **and subscribes** this widget, so it rebuilds when the notifier calls `notifyListeners()`. Only inside `build()`. | Drill 5 Set B |
| 13 | `Could not find a generator for route RouteSettings("/About", null)` — route names are case-sensitive. Change it to `'/about'`. | Drill 5 Set C |
| 14 | The field shows the error message **“OK”**, because any non-null string a validator returns is displayed as an error. Return `null` when valid. | Drill 5 Set D |
| 15 | e.g. `test('doubles a number', () { expect(double(4), 8); });` — valid `test`, one `expect`, correct expected value. | Drill 6 |
:::

## 2. Drill 1 — Flutter foundations (Chapter 1)

### Set A — Definitions (5 × 2 marks)

Write a one- or two-sentence definition for: **(a)** Flutter, **(b)** widget, **(c)** element, **(d)** render object, **(e)** `BuildContext`.

### Set B — True or false? Correct every false statement (10 × 1 mark)

1. A widget's fields can be changed after it is constructed.
2. On rebuild Flutter creates new widget objects but usually reuses the same elements.
3. Two sibling widgets of the same type with different keys still reuse the same element.
4. `setState` may be called inside `build()` as long as the value really changes.
5. A `StatefulWidget` and its `State` are two separate classes, and the `State` survives rebuilds.
6. `initState()` is the right place to call `Theme.of(context)`.
7. Hot reload re-runs `initState()` on existing `State` objects.
8. A render object performs layout, painting and hit-testing; a widget does not.
9. Using `UniqueKey()` on a stateful widget each build is a good way to protect its state.
10. When `deactivate()` runs, the state is always disposed immediately afterwards.

### Set C — Predict and explain (5 × 2 marks)

1. `build()` of a stateful page has run 8 times. How many times did `initState()` run? How many `State` objects exist for it?
2. A `StatefulWidget` page is shown, then replaced by another page (removed from the tree), then shown again. How many `State` objects were created in total?
3. You edit the code inside `initState()` to change an initial label, save, and Hot Reload runs. Does the label change? Why?
4. A `Column` shows three stateful `NameField` widgets, created in a loop with no keys. Each holds a `TextEditingController`. The list of names is reversed. What does the user see?
5. A parent rebuilds; its child is the same stateful widget type with the same key. List the child's callbacks that run, in order (excluding any that do not run).

### Set D — Lifecycle tracing (4 marks)

1. Fill in the order for this sequence: **first mount → parent rebuilds with a new instance of the same type/key → widget removed**. Use these names: `createState`, `initState`, `didChangeDependencies`, `build`, `didUpdateWidget`, `deactivate`, `dispose`.
2. A counter widget's `build` prints `build`, `initState` prints `init`, `dispose` prints `dispose`. It is mounted, tapped three times (each tap calls `setState`), then removed. Write the exact printed output.

### Set E — Find the error and fix it (6 × 2 marks)

```dart
// 1.
class _MyState extends State<MyWidget> {
  final controller = TextEditingController();
  @override
  Widget build(BuildContext context) => TextField(controller: controller);
}
```

```dart
// 2.
@override
void initState() {
  super.initState();
  _color = Theme.of(context).colorScheme.primary;
}
```

```dart
// 3.
Future<void> load() async {
  final data = await api.fetch();
  setState(() => _data = data);
}
```

```dart
// 4.
ElevatedButton(
  onPressed: _increment(),
  child: const Text('Add'),
)
```

```dart
// 5.
@override
Widget build(BuildContext context) {
  final formKey = GlobalKey<FormState>();
  return Form(key: formKey, child: ...);
}
```

```dart
// 6.
void _increment() {
  setState(() {
    _count++;
  });
}

@override
Widget build(BuildContext context) {
  _increment();
  return Text('$_count');
}
```

::: answer
**Drill 1 — answers**

**Set A (5 × 2).**
**(a) Flutter** — Google's open-source UI toolkit that builds natively compiled apps for mobile, web and desktop from one Dart codebase, drawing every pixel with its own rendering engine. *(1 for “single codebase/native”, 1 for “own UI/own engine”.)*
**(b) Widget** — an immutable description (configuration) of part of the UI; cheap and recreated whenever `build` runs. *(1 for immutable/description, 1 for recreated/rebuilt.)*
**(c) Element** — the long-lived object that mounts a widget into the tree, tracks its position and owns the `State` of stateful widgets; it is what `BuildContext` refers to. *(1 for mounts/links widget to tree, 1 for holds state / BuildContext.)*
**(d) Render object** — the object that measures and lays out, paints and hit-tests part of the screen; the only one that knows actual sizes and positions. *(1 layout/paint, 1 hit-testing/real geometry.)*
**(e) `BuildContext`** — the handle to the element of the widget currently being built; used to look up ancestors (theme, media query, providers, navigator) while that element is mounted. *(1 element/handle, 1 ancestor lookups.)*

**Set B (10 × 1).**
1. **False.** Widgets are immutable; changing data belongs in the `State` object.
2. **True.**
3. **False.** Different keys → Flutter destroys the old element (and its state) and creates a new one.
4. **False.** Never call `setState` during `build` — it throws “setState() or markNeedsBuild() called during build”.
5. **True.**
6. **False.** Inherited dependencies are not resolved yet in `initState`; use `didChangeDependencies()` (or read inherited data in `build`).
7. **False.** Hot reload keeps the `State` and only re-runs `build`; `initState` runs once per State object.
8. **True.**
9. **False.** A new `UniqueKey()` every build makes the element be recreated (state lost) every rebuild.
10. **False.** `deactivate()` only means the element was removed from the tree for now; it can be re-inserted (e.g. moved by a `GlobalKey`). `dispose()` is the final one.

**Set C (5 × 2).**
1. `initState` ran **once**; there is **one** State object. Only `build` repeats. *(1 + 1)*
2. **Two.** Removing it disposes the first State; showing it again creates a brand-new State (unless the same `GlobalKey` kept it alive in the tree). *(2)*
3. **No.** Hot reload calls `reassemble()` and re-runs `build()`, but the existing `State` is kept, so `initState` does not run again. You need Hot Restart (`R`). *(1 no + 1 why)*
4. The typed text stays at the **same screen positions**, so after the reversal it appears under the wrong name / belongs to the wrong field — the data moved but the elements (with their controllers and text) did not. Fix: give each field `key: ValueKey(name)`. *(1 symptom + 1 why/fix)*
5. `didUpdateWidget(oldWidget)` then `build(context)`. (`createState`, `initState` and `didChangeDependencies` do not run on a simple rebuild.) *(2)*

**Set D (4).**
1. `createState → initState → didChangeDependencies → build → didUpdateWidget → build → deactivate → dispose` *(1 per correct phase; 4).*
2. `init`, `build`, `build`, `build`, `build`, `dispose` — one initial build + one build per tap (3) = 4 builds; `init` once; `dispose` once on removal. *(4)*

**Set E (6 × 2 — 1 for diagnosis, 1 for fix).**
1. The controller is **never disposed**, so it leaks. Add `dispose()`: `@override void dispose() { controller.dispose(); super.dispose(); }`. (Creating it as a State field is right; holding it in `build` would be wrong because it would be recreated every rebuild.)
2. Inherited lookups like `Theme.of(context)` are **not safe in `initState`** — dependencies are not resolved. Move the line to `didChangeDependencies()` (call `super.didChangeDependencies()` first) or read it in `build`.
3. `setState` is called after an `await`: the widget may have been removed while waiting → “setState() called after dispose()”. Add `if (!mounted) return;` after the `await`, before `setState`.
4. `_increment()` **calls the function while building** and passes its `void` result to `onPressed`, which is an error (or triggers `setState` during build). Use the tear-off `onPressed: _increment` or `onPressed: () => _increment()`.
5. The `GlobalKey` is created **inside `build`**, so a new key is made on every rebuild — the form’s state is lost every rebuild. Make it a field: `final _formKey = GlobalKey<FormState>();` and use `key: _formKey`.
6. `_increment()` calls `setState` **during `build`** → “setState() or markNeedsBuild() called during build”. Call it only from a callback (e.g. a button’s `onPressed: _increment`), never from `build`.
:::

## 3. Drill 2 — Project, pubspec and Hot Reload (Chapter 2)

### Set A — Hot Reload, Hot Restart or Full Restart? (12 × 1 mark)

The app is running in debug mode. For each edit, say which is needed: **HR** (Hot Reload — save), **HRS** (Hot Restart — `R`), or **FULL** (stop and `flutter run` again / rebuild). One-line reason.

1. `Text('Hello')` → `Text('Hello, Flutter!')` in `build()`.
2. `fontSize: 14` → `fontSize: 20`.
3. `int _count = 0;` → `int _count = 10;` (a field of the State).
4. The line inside `initState()` that sets `_label = 'Loading...'` changed to `'Ready'`.
5. `main()` changed to wrap `MyApp` in a `ChangeNotifierProvider`.
6. `provider: ^6.1.2` is added to `dependencies:` in `pubspec.yaml`.
7. A new image is added to `assets/images/` and listed in `pubspec.yaml`.
8. The Android app label is changed in `android/app/src/main/AndroidManifest.xml`.
9. A bug in the body of `_increment()` (called by a button) is fixed.
10. A new top-level `const appName = 'Cafe';` is added and used in `build()`.
11. `debugShowCheckedModeBanner: true` → `false` in `MaterialApp`.
12. `home: const HomePage()` → `home: const AboutPage()`.

### Set B — Short answers (5 × 2 marks)

1. What are the rules for naming a Flutter project, and how do you create one from the terminal?
2. Four things `pubspec.yaml` declares.
3. What is the difference between `pubspec.yaml` and `pubspec.lock`? Which do you edit?
4. Why does a project have `android/`, `ios/`, `web/`, `linux/`, `macos/` and `windows/` folders when all your code is in Dart?
5. What is “feature-first” project structure, and give two reasons it is preferred for larger apps.

### Set C — Find and fix the problem (5 × 2 marks)

1.
```yaml
flutter:
uses-material-design: true
assets:
  - assets/images/logo.png
```
2. You add `assets/images/logo.png`, list it in `pubspec.yaml`, and press **Hot Reload**. The app still shows the grey error box / reports *Unable to load asset*.
3. You add `http: ^1.2.0` to `pubspec.yaml` and import `package:http/http.dart` — the IDE underlines the import: *Target of URI doesn't exist*.
4. `flutter create "My Coffee App"` fails with an error about the project name.
5. A minimal app:
```dart
void main() {
  runApp(const Scaffold(body: Text('Hi')));
}
```
The run fails with *No Directionality widget found*.

### Set D — Complete the manifest (4 marks)

Fill in the blanks so that (i) Material icons work, (ii) the image file `assets/images/logo.png` ships with the app, and (iii) the `provider` package version `^6.1.2` is included.

```yaml
name: coffee_app
environment:
  sdk: ^3.13.0
dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.8
  ____________: ^6.1.2
dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^6.0.0
flutter:
  uses-material-design: ______
  assets:
    - _________________________
```

Then write the terminal command that downloads the new dependency.

::: answer
**Drill 2 — answers**

**Set A (12 × 1).**

| # | Answer | Reason |
|---|---|---|
| 1 | **HR** | Read inside `build()`; `build` re-runs. |
| 2 | **HR** | A style value used in `build()`. |
| 3 | **HRS** | A State field's initialiser already ran when the State was created; reload keeps that State. |
| 4 | **HRS** | `initState` runs once per State object; reload does not call it again. |
| 5 | **HRS** | `main()` is not called again by reload. |
| 6 | **FULL** (after `flutter pub get`) | A new package must be fetched and wired into the build. |
| 7 | **FULL** | Assets are packaged at build time; the asset bundle must be rebuilt. |
| 8 | **FULL** | Native platform code/config is outside Dart; needs a native rebuild. |
| 9 | **HR** | New callback code is injected and used on the next tap; state kept. |
| 10 | **HRS** | Top-level `const`/`final` initialisers are already compiled in the VM. |
| 11 | **HR** | It is a parameter read in `build()`. |
| 12 | **HR** | `home:` is read in `build()` of the root widget. |

**Set B (5 × 2).**
1. The name must be a valid Dart package name: **lowercase letters, digits and underscores only** (snake_case), starting with a letter, no spaces/capitals. Create: `flutter create my_coffee_app` (then `cd my_coffee_app && flutter run`). *(1 rule + 1 command)*
2. Any four: package **name**, **description/version/publish_to**, required **SDK version** (`environment`), **dependencies** and **dev_dependencies**, and Flutter-specific configuration such as **assets**, fonts, `uses-material-design`. *(4 items, 2 marks)*
3. `pubspec.yaml` is **hand-written by you**: it states what you want (name, dependencies, assets). `pubspec.lock` is **generated by `flutter pub get`** and records the exact resolved versions; never edit it. Commit both. *(1 + 1)*
4. They are the **platform runners/embedder projects**: each holds the native glue (Swift, Kotlin, C++) that creates a window/surface and starts the Flutter engine, plus native configuration (icons, permissions, signing). You rarely edit them; they let one Dart codebase run on each OS. *(2)*
5. Code is grouped **by feature** (`features/auth/`, `features/cart/`) with each feature containing its own `presentation/`, `domain/`, `data/` folders (instead of global `models/`, `views/`, `services/`). Preferred because a change touches **one folder**, features can be **owned/tested/refactored independently** by teams, and the domain stays pure Dart (easy to unit-test). *(1 definition + 1 for two reasons)*

**Set C (5 × 2).**
1. **YAML indentation is wrong.** `uses-material-design` and `assets` must be indented under `flutter:`:
   ```yaml
   flutter:
     uses-material-design: true
     assets:
       - assets/images/logo.png
   ```
   (After editing: `flutter pub get`, then restart the app.)
2. **Hot Reload does not rebuild the asset bundle.** Stop the app and run `flutter run` again (full restart). Also double-check the path and spelling in both `pubspec.yaml` and `Image.asset(...)` (case-sensitive).
3. The package was added to the file but **never downloaded/resolved**. Run `flutter pub get` (or add it with `flutter pub add http`); then restart.
4. Names cannot contain spaces or capitals. Use `flutter create my_coffee_app`. (The folder/directory display name can be anything later; the Dart package name cannot.)
5. There is no `MaterialApp`/`WidgetsApp` ancestor, so there is no `Directionality` (text direction) or Material theme. Wrap it: `runApp(const MaterialApp(home: Scaffold(body: Text('Hi'))));`.

**Set D (4).** Blanks: `provider`, `true`, `assets/images/logo.png`; command: `flutter pub get` (or `flutter pub add provider` to add it in one step). *(1 per blank/changed line + 1 for command)*
:::

## 4. Drill 3 — Dart (Chapter 3)

### Set A — Predict the output (50 × 1 mark)

Assume each snippet has its imports/declarations needed to compile. Write the exact output; where several `print`s appear, write them in order on separate lines.

**Numbers and strings (Q1–Q10)**

```dart
// Q1                                   // Q2
print(9 / 2);                            print(-7 ~/ 2);
print(9 ~/ 2);                           print(-7 % 2);
print(9 % 2);                            print(7 % -2);
```
```dart
// Q3                                   // Q4
int x = 5;                               double d = 3.7;
x ~/= 2;                                 print(d.round());
print(x);                                print(d.toInt());
                                         print(d.ceil());
                                         print(d.floor());
```
```dart
// Q5                                   // Q6
print(int.parse('12') + 3);              int x = 2, y = 3;
print(int.tryParse('x'));                print('$x * $y = ${x * y}');
print(double.parse('2.5'));
```
```dart
// Q7                                   // Q8
print('hello'.substring(1, 4));          print('a-b-c'.split('-').join('+'));
print('hello'.toUpperCase());
print('  hi  '.trim().length);
```
```dart
// Q9                                   // Q10
print('5'.padLeft(3, '0'));              final s = 'abc';
print('abc'.contains('d'));              s.toUpperCase();
                                         print(s);
```

**Lists, maps, sets (Q11–Q20)**

```dart
// Q11                                  // Q12
final list = [4, 2, 3];                  print([1, 2, 3].fold<int>(10, (a, b) => a + b));
print(list.map((x) => x + 1).toList());
print(list.where((x) => x.isEven).toList());
```
```dart
// Q13                                  // Q14
print([1, 2, 3].reduce((a, b) => a * b)); var a = [1, 2];
                                         print([0, ...a, 3]);
```
```dart
// Q15                                  // Q16
var l = [1, 2, 3];                       var m = {'a': 1, 'b': 2};
l.insert(1, 9);                          m['a'] = (m['a'] ?? 0) + 5;
print(l);                                m.putIfAbsent('c', () => 3);
l.removeAt(0);                           print(m);
print(l);
```
```dart
// Q17                                  // Q18
var m = <String, int>{};                 var s = {1, 2, 2, 3};
print(m['x']);                           s.add(2);
print(m.length);                         print(s.length);
```
```dart
// Q19                                  // Q20
int? n;                                  int? n;
print(n ?? 5);                           n ??= 7;
                                         n ??= 9;
                                         print(n);
```

**Null safety and operators (Q21–Q29)**

```dart
// Q21                                  // Q22
String? s;                               int a = 5, b = 3;
print(s?.length);                        print(a & b);
print(s?.length ?? -1);                  print(a | b);
print(s == null ? 'empty' : 'not empty');print(a ^ b);
                                         print(~a);
                                         print(a << 2);
                                         print(a >> 1);
```
```dart
// Q23                                  // Q24
var nums = [5, 3, 8];                    for (var i = 0; i < 3; i++) {
nums.sort();                               if (i == 1) continue;
print(nums.first);                         print(i);
print(nums.last);                        }
print(nums.indexOf(5));
```
```dart
// Q25                                  // Q26
var i = 0;                               int x = 3;
do {                                     switch (x) {
  i++;                                     case 1: print('one'); break;
} while (i < 0);                           case 2: print('two'); break;
print(i);                                }
```
```dart
// Q27                                  // Q28
String size = switch (40) {              int f(int a, [int b = 2]) => a * b;
  <= 30 => 'small',                      int g({int x = 1, int y = 2}) => x * 10 + y;
  <= 60 => 'medium',                     print(f(3));
  _ => 'large',                          print(f(3, 4));
};                                       print(g(y: 5));
print(size);
```

```dart
// Q29
int Function() makeAdder(int base) {
  int count = 0;
  return () {
    count += base;
    return count;
  };
}
var c = makeAdder(2);
print(c());
print(c());
var d = makeAdder(5);
print(d());
```

**Classes, inheritance, mixins (Q30–Q35)**

```dart
// Q30                                  // Q31
class Temp {                             class A { String hi() => 'A'; }
  double _c = 0;                         class B extends A {
  double get f => _c * 9 / 5 + 32;         @override
  set c(double v) { _c = v; }              String hi() => 'B' + super.hi();
}                                        }
void main() {                            print(B().hi());
  var t = Temp()..c = 100;
  print(t.f);
}
```
```dart
// Q32                                  // Q33
mixin M1 { String hi() => 'M1'; }        class IdGen {
mixin M2 { String hi() => 'M2'; }          static int count = 0;
class C12 with M1, M2 {}                   int id = 0;
class C21 with M2, M1 {}                   IdGen() { count++; id = count; }
print(C12().hi());                       }
print(C21().hi());                       var a = IdGen(); var b = IdGen();
                                         print(a.id); print(b.id); print(IdGen.count);
```
```dart
// Q34                                  // Q35
class P {                                enum Color { red, green, blue }
  final int x;                           print(Color.green.index);
  const P(this.x);                       print(Color.values.length);
}                                        print(Color.blue.name);
print(identical(const P(1), const P(1)));
print(identical(P(1), P(1)));
```

**Asynchronous Dart (Q36–Q41)**

```dart
// Q36
void main() {
  print('a');
  Future(() => print('b'));
  Future.microtask(() => print('c'));
  print('d');
}
```
```dart
// Q37
Future<void> f() async {
  print('1');
  await null;
  print('2');
}
void main() {
  print('3');
  f();
  print('4');
}
```
```dart
// Q38                                  // Q39
Future<int> f() async => 5;              Future<String> later(int ms, String v) async {
void main() async {                        await Future.delayed(Duration(milliseconds: ms));
  print(f());                              return v;
  print(await f());                      }
}                                        void main() async {
                                           print(await Future.wait([later(60, 'slow'), later(10, 'fast')]));
                                         }
```
```dart
// Q40                                  // Q41
Future<void> boom() async {              void main() {
  throw const FormatException('bad');      dynamic x = 5;
}                                          x = 'hi';
void main() async {                        print(x);
  try {                                  }
    await boom();
  } on FormatException catch (e) {
    print('caught: $e');
  } finally {
    print('done');
  }
}
```

**More expressions (Q42–Q50)**

```dart
// Q42                                  // Q43
print('flutter'.length);                 Object o = 'flutter';
                                         if (o is String) print(o.length);
                                         print(o as String);
```
```dart
// Q44                                  // Q45
print(1 << 10);                          num n = 5;
print(1024 >> 5);                        n = 2.5;
print(10 & 12);                          print(n);
print(10 | 12);                          print(n is int);
print(10 ^ 12);                          print(n is double);
```
```dart
// Q46                                  // Q47
class U { String? n; }                   print(3.0.runtimeType);
var u = U()..n = 'A';                    print((3).runtimeType);
print(u.n);                              print(5 ~/ 2.0);
```
```dart
// Q48                                  // Q49
String? s = 'abc';                       print([1, 2] == [1, 2]);
s = null;
print(s ?? 'none');
print('${s?.toUpperCase() ?? 'x'}');
```
```dart
// Q50
print(1 / 0);
print(0 / 0);
```

### Set B — Find the error and fix it (12 × 2 marks)

For each snippet say whether it is a **compile-time** or **runtime** error, name the problem, and give the fix.

```dart
// 1.                                    // 2.
String? name;                            int? age;
print(name.length);                      print(age + 1);
```
```dart
// 3.                                    // 4.
final count = 0;                         class User {
count++;                                   final String name;
print(count);                              User({this.name});
                                         }
```
```dart
// 5.                                    // 6.
mixin A { A(); }                         class P {
                                           final int x;
                                           P(this.x);
                                         }
                                         void main() { const p = P(1); }
```
```dart
// 7.                                    // 8.
List<int> scores = List();               Future<void> main() {
                                           await Future.delayed(Duration(seconds: 1));
                                         }
```
```dart
// 9.                                    // 10.
print('5' + 5);                          void main() {
                                           for (final c in 'abc') { print(c); }
                                         }
```
```dart
// 11.                                   // 12.
class A { void hi() {} }                 void main() { print(add(1)); }
class B extends A {                      int add(int a, int b) => a + b;
  @override
  void hi(int x) {}
}
```

### Set C — Complete the function (6 × 2 marks)

Fill in each blank.

```dart
// 1. Return null when the string is null or empty, otherwise its trimmed value in UPPERCASE.
String? clean(String? input) {
  if (input == null || input.______.isEmpty) ______;
  return input.trim().toUpperCase();
}
```
```dart
// 2. Sum a list of ints using fold.
int sum(List<int> nums) => nums.fold<int>(______, (total, n) => ______);
```
```dart
// 3. Named parameters: makeCoffee() must print "latte with 1 shot(s)" by default,
//    and accept type: and shots:.
void makeCoffee({String type = '______', int shots = 1}) {
  print('______ with $shots shot(s)');
}
```
```dart
// 4. A class with a private field, a getter, a validating setter and toString.
class Score {
  int _points = 0;
  int get points => _points;
  set points(int value) {
    if (value >= 0 && value <= 100) ______ = value;
  }
  @override
  String toString() => 'Score($______)';
}
```
```dart
// 5. Divide safely with ~/ — return null instead of throwing when b is 0.
int? safeDivide(int a, int b) {
  if (______) return null;
  return a ______ b;
}
```
```dart
// 6. Fetch a message asynchronously, catching any error.
Future<String> fetchMessage() ______ {
  ______ {
    await Future.delayed(const Duration(milliseconds: 200));
    return 'Hello';
  } ______ (e) {
    return 'Error: $e';
  }
}
```

### Set D — Write the code (6 tasks, 4 marks each)

1. `String fizzBuzz(int n)` — return `'FizzBuzz'` if `n` is divisible by 3 and 5, `'Fizz'` if divisible by 3, `'Buzz'` if divisible by 5, otherwise `n.toString()`.
2. `int countVowels(String s)` — count the letters `a, e, i, o, u` (both cases).
3. `int? safeDivide(int a, int b)` — return `null` if `b == 0`, else `a ~/ b`. (You will test this in Drill 6.)
4. `class BankAccount` — private `double _balance`; constructor `BankAccount(this._balance)`; `deposit(double amount)` and `withdraw(double amount)` that only change the balance for positive amounts and (for withdraw) when enough money exists; getter `balance`.
5. Abstract `class Animal` with `String get name`, abstract `String sound()`, and `String describe() => '$name says ${sound()}'`; subclass `Dog` overriding `sound()` with `'Woof'`.
6. `Future<String> greet(String name) async` that waits 100 ms and returns `'Hello, $name'`; and a `main()` that awaits it, prints it, and prints `'done'` in a `finally` block.

::: answer
**Drill 3 — answers**

**Set A — output table (50 × 1).**

| Q | Output | Why / trap |
|---|---|---|
| 1 | `4.5` / `4` / `1` | `/` always double; `~/` truncating int division; `%` remainder. |
| 2 | `-3` / `1` / `1` | `~/` truncates toward zero; Dart `%` is always non-negative. |
| 3 | `2` | `x ~/= 2` is `x = x ~/ 2` = 5 ~/ 2. |
| 4 | `4` / `3` / `4` / `3` | `round` nearest, `toInt` chops (no rounding), `ceil` up, `floor` down. |
| 5 | `15` / `null` / `2.5` | `int.parse` throws on bad input; `int.tryParse` returns `null`. |
| 6 | `2 * 3 = 6` | Simple `$x` for a name; `${...}` for an expression. |
| 7 | `ell` / `HELLO` / `2` | `substring(1, 4)` — start inclusive, end exclusive; `trim()` removes both ends. |
| 8 | `a+b+c` | `split` → list, `join` → string. |
| 9 | `005` / `false` | `padLeft` pads to width 3; `contains` is case-sensitive. |
| 10 | `abc` | Strings are immutable — `toUpperCase()` returned a new string that was thrown away. |
| 11 | `[5, 3, 4]` / `[4, 2]` | `map` keeps length, transforms each; `where` keeps matching items only. |
| 12 | `16` | `fold` starts from the seed 10: 10+1+2+3. |
| 13 | `6` | `reduce` uses the first element as the starting value: 1×2×3. |
| 14 | `[0, 1, 2, 3]` | Spread `...` inserts the elements of `a`. |
| 15 | `[1, 9, 2, 3]` then `[9, 2, 3]` | `insert(1, 9)` at index 1; `removeAt(0)` removes the `1`. |
| 16 | `{a: 6, b: 2, c: 3}` | `m['a'] ?? 0` → 1, +5 = 6; `putIfAbsent` adds `c`. Map prints `{key: value}`. |
| 17 | `null` / `0` | Missing key returns `null` (no crash); empty map length 0. |
| 18 | `3` | Sets drop duplicates; adding `2` again changes nothing. |
| 19 | `5` | `n` is null → right side returned. |
| 20 | `7` | First `??=` assigns 7 (was null); second does nothing (already non-null). |
| 21 | `null` / `-1` / `empty` | `?.` short-circuits to `null`; `??` gives the default; ternary picks `'empty'`. |
| 22 | `1` / `7` / `6` / `-6` / `20` / `2` | `5=101`, `3=011`: AND `001`=1, OR `111`=7, XOR `110`=6; `~x = -x-1`; `5<<2 = 20`; `5>>1 = 2`. |
| 23 | `3` / `8` / `1` | `sort()` sorts in place ascending → `[3, 5, 8]`; `5` is at index 1. |
| 24 | `0` then `2` | `continue` skips printing `i == 1`. |
| 25 | `1` | `do-while` runs the body once BEFORE testing (1 < 0 is false). |
| 26 | *(prints nothing)* | `3` matches no case and there is no `default` → nothing runs. Using `break` is optional in Dart 3. |
| 27 | `medium` | Switch expression with relational patterns; `40 <= 60`, `_` is the default. |
| 28 | `6` / `12` / `15` | Optional positional `[b = 2]`; named `g(y: 5)` → `x` default 1 → 1×10+5. |
| 29 | `2` / `4` / `5` | Each `makeAdder` call creates a fresh closure with its own `count`; `c` accumulates 2, 4; `d` starts fresh at 5. |
| 30 | `212.0` | Cascade `..c = 100` sets the private field; getter computes °F. It is a `double` (`* 9 / 5`). |
| 31 | `BA` | `super.hi()` calls `A`’s version → `'B' + 'A'`. |
| 32 | `M2` then `M1` | Last mixin in the `with` list wins. |
| 33 | `1` / `2` / `2` | `static count` is shared; each new instance gets `id = count` after increment. |
| 34 | `true` / `false` | `const` canonicalises: both constants are the identical object. Non-const constructor calls create distinct objects. |
| 35 | `1` / `3` / `blue` | `.index` is 0-based; `.values` lists all; `.name` is the identifier. |
| 36 | `a` / `d` / `c` / `b` | Sync first (`a`, `d`), then microtasks (`c`), then event queue (`b` — `Future(cb)`). |
| 37 | `3` / `1` / `4` / `2` | `f()` runs synchronously until `await`; the rest is a microtask, so `4` prints before `2`. |
| 38 | `Instance of 'Future<int>'` then `5` | Without `await`, you print the Future object itself; `await` unwraps the value. |
| 39 | `[slow, fast]` | `Future.wait` preserves the input order, even though `fast` finishes first. |
| 40 | `caught: FormatException: bad` then `done` | A throw in an `async` function becomes a failed Future, caught at the `await`; `finally` always runs. |
| 41 | `hi` | `dynamic` accepts any value and is checked at runtime; no error. |
| 42 | `7` | `String.length`. |
| 43 | `7` then `flutter` | `is` promotes `o` to `String` inside the `if`; `as` casts it. |
| 44 | `1024` / `32` / `8` / `14` / `6` | `<<` = ×2; `>>` = ÷2; `10=1010`, `12=1100` → AND `1000`=8, OR `1110`=14, XOR `0110`=6. |
| 45 | `2.5` / `false` / `true` | `num` can hold int or double; reassigned to a double. |
| 46 | `A` | Cascade returns the `U` object, and assigns `n`. |
| 47 | `double` / `int` / `2` | `3.0` is a double literal; `~/` always returns an `int`, even with double operands. |
| 48 | `none` / `x` | After `s = null`, `??` gives `'none'` and `?.` gives `null`, so the outer `??` gives `'x'`. |
| 49 | `false` | Lists do not override `==`; two different list objects are never equal with `==`. |
| 50 | `Infinity` / `NaN` | Double division by zero yields infinities/NaN instead of throwing. |

**Set B (12 × 2 — 1 for kind/cause, 1 for fix).**
1. **Compile-time.** `name` is nullable, `.length` cannot be accessed unconditionally. Fix: `if (name != null) print(name.length);` or `print(name?.length);` or `print(name!.length)` only if certain.
2. **Compile-time.** `+` cannot be applied to `int?`. Fix: `print((age ?? 0) + 1);` or check `if (age != null)`.
3. **Compile-time.** `final` can be assigned only once. Fix: `var count = 0;` (or `int count = 0;`).
4. **Compile-time.** `name` is non-nullable `final` but the named parameter is optional and would default to `null`. Fix: `User({required this.name});` or make it `String? name`.
5. **Compile-time.** Mixins cannot declare constructors. Remove `A();` (initialise fields inline or via methods).
6. **Compile-time.** `const` requires a `const` constructor. Fix: `const P(this.x);` (all fields final, which they are) or drop `const` at the call: `final p = P(1);`.
7. **Compile-time.** The unnamed `List()` constructor was removed in modern Dart. Fix: `List<int> scores = [];` (or `List<int>.filled(n, 0)` for fixed length).
8. **Compile-time.** `await` is only allowed in an `async` function. Fix: `Future<void> main() async { ... }`.
9. **Compile-time.** `'5' + 5` mixes `String` and `int`; there is no implicit conversion. Fix: `print('5' + 5.toString());` or `print(int.parse('5') + 5);` → `10`.
10. **Compile-time.** A `String` is not an `Iterable`. Fix: `for (final c in 'abc'.split(''))` or `'abc'.runes`.
11. **Compile-time.** `B.hi(int)` does not match `A.hi()` — invalid override. Fix: keep the same signature `void hi()` (or add an optional parameter `void hi([int x = 0])`, which is still compatible).
12. **Compile-time.** `add` expects 2 positional arguments, 1 given. Fix: `print(add(1, 2));`.

**Set C (6 × 2).**
1. `trim()`, `return null`
2. `0`, `total + n`
3. `latte`, `$type`
4. `_points`, `_points`
5. `b == 0`, `~/`
6. `async`, `try`, `catch`

**Set D — model answers (4 marks each: correct signature 1, logic 2, compiles/edge cases 1).**

```dart
// 1.
String fizzBuzz(int n) {
  if (n % 3 == 0 && n % 5 == 0) return 'FizzBuzz';
  if (n % 3 == 0) return 'Fizz';
  if (n % 5 == 0) return 'Buzz';
  return n.toString();
}
```

```dart
// 2.
int countVowels(String s) {
  const vowels = 'aeiou';
  var count = 0;
  for (final ch in s.toLowerCase().split('')) {
    if (vowels.contains(ch)) count++;
  }
  return count;
}
```

```dart
// 3.
int? safeDivide(int a, int b) {
  if (b == 0) return null;
  return a ~/ b;
}
```

```dart
// 4.
class BankAccount {
  double _balance;
  BankAccount(this._balance);

  double get balance => _balance;

  void deposit(double amount) {
    if (amount > 0) _balance += amount;
  }

  bool withdraw(double amount) {
    if (amount <= 0 || amount > _balance) return false;
    _balance -= amount;
    return true;
  }
}
```

```dart
// 5.
abstract class Animal {
  String get name;
  String sound();
  String describe() => '$name says ${sound()}';
}

class Dog extends Animal {
  @override
  final String name;
  Dog(this.name);

  @override
  String sound() => 'Woof';
}

// Dog('Rex').describe() -> 'Rex says Woof'
```

```dart
// 6.
Future<String> greet(String name) async {
  await Future.delayed(const Duration(milliseconds: 100));
  return 'Hello, $name';
}

Future<void> main() async {
  try {
    print(await greet('Liya'));   // Hello, Liya  (after ~100 ms)
  } finally {
    print('done');
  }
}
```
:::
## 5. Drill 4 — Common widgets and layout (Chapter 4)

### Set A — Layout debugging: name the first error and fix it (10 × 3 marks)

For each snippet, give **(i)** the first error message, **(ii)** why it happens, **(iii)** the minimal fix. (All snippets are inside a normal `MaterialApp` + `Scaffold` unless stated.)

```dart
// 1.
Container(
  width: 100, height: 100,
  color: Colors.white,
  decoration: BoxDecoration(
    borderRadius: BorderRadius.circular(12),
    color: Colors.blue,
  ),
)
```
```dart
// 2.
Column(
  children: const [
    Text('Header'),
    ListView(children: [Text('A'), Text('B')]),
  ],
)
```
```dart
// 3.
SingleChildScrollView(
  child: Column(
    children: const [Expanded(child: Text('x'))],
  ),
)
```
```dart
// 4.
Row(
  children: const [
    Icon(Icons.info),
    Text('This sentence is far too long to fit on one line next to the icon and it will overflow'),
  ],
)
```
```dart
// 5.
void main() => runApp(const Center(child: Text('Hi')));
```
```dart
// 6.
Column(
  children: const [
    SizedBox(height: double.infinity, width: 50),
    Text('after'),
  ],
)
```
```dart
// 7.
Column(
  children: [
    Container(
      color: Colors.red,
      child: const Expanded(child: Text('x')),
    ),
  ],
)
```
```dart
// 8.
Row(
  children: [ListView(children: const [Text('a'), Text('b')])],
)
```
```dart
// 9.
Scaffold(
  floatingActionButton: FloatingActionButton(onPressed: () {}, child: const Icon(Icons.add)),
  body: Center(
    child: Column(mainAxisSize: MainAxisSize.min, children: [
      FloatingActionButton(onPressed: () {}, child: const Icon(Icons.star)),
      Builder(builder: (ctx) => ElevatedButton(
        onPressed: () => Navigator.push(ctx, MaterialPageRoute(builder: (_) => const Scaffold(body: Text('next')))),
        child: const Text('Go to next page'),
      )),
    ]),
  ),
)
// The user taps "Go to next page".
```
```dart
// 10.
final key = GlobalKey();
Row(children: [
  Column(children: [Container(key: key, width: 10, height: 10)]),
  Column(children: [Container(key: key, width: 10, height: 10)]),
])
```

### Set B — Predict the screen (10 × 1 mark)

1. `Scaffold(body: Container(color: Colors.red))` — how big is the red area?
2. `Scaffold(body: Container(color: Colors.red, child: const Text('Hi')))` — how big is the red area, and where?
3. `Scaffold(body: Container(width: 200, height: 100, color: Colors.teal))` — what and where?
4. `Scaffold(body: Container(alignment: Alignment.center, color: Colors.teal, child: const Text('Hi')))` — what and where?
5. `Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: const [Icon(Icons.home), Text('Home'), Icon(Icons.star)])` across a 360 px-wide screen — where is each child?
6. `Column(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: const [Text('A'), Text('B')])` as the body of a full-height screen — where are A and B?
7. `ElevatedButton(onPressed: null, child: const Text('Save'))` — enabled or disabled? What does the user see?
8. `ElevatedButton(onPressed: () {}, child: const Text('Save'))` — enabled or disabled? What happens on tap?
9. A `Row` inside a 400 px-wide box: `[Expanded(flex: 1, child: Container(color: Colors.red)), Expanded(flex: 3, child: Container(color: Colors.blue))]` — what are the sizes?
10. `Column(children: [const Text('Header'), Expanded(child: ListView(children: ...)), const Text('Footer')])` as the body — where are Header, the list and Footer, and why?

### Set C — Complete the widget (8 × 2 marks)

Fill in each blank (each `______` is one missing identifier or keyword).

```dart
// 1. A row: icon, then text taking the remaining width, clipped with "..." after one line.
Row(children: [
  const Icon(Icons.info),
  const SizedBox(width: 8),
  ______(child: const Text('A long description that will not fit', maxLines: 1, ______: TextOverflow.ellipsis)),
])
```
```dart
// 2. A white rounded card with a soft shadow.
Container(
  padding: const EdgeInsets.all(12),
  decoration: ______(
    color: Colors.white,
    borderRadius: ______.circular(16),
    boxShadow: const [BoxShadow(color: Colors.black26, blurRadius: 8, ______: Offset(0, 4))],
  ),
  child: const Text('Card'),
)
```
```dart
// 3. A page that avoids the notch, with a stretched column and two buttons.
Scaffold(
  body: ______(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: ______(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('Welcome'),
          const SizedBox(______: 16),
          ElevatedButton(______: _signIn, child: const Text('Sign in')),
          ElevatedButton(______: null, child: const Text('Continue')),
        ],
      ),
    ),
  ),
)
```
```dart
// 4. A FAB docked into a notched bottom bar.
Scaffold(
  floatingActionButton: FloatingActionButton(onPressed: () {}, child: const Icon(Icons.add)),
  floatingActionButtonLocation: FloatingActionButtonLocation.______,
  bottomNavigationBar: BottomAppBar(
    shape: const ______(),
    child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: const [Icon(Icons.menu), Icon(Icons.search)]),
  ),
)
```
```dart
// 5. One line mixing two styles.
RichText(
  text: TextSpan(
    text: 'Total: ',
    ______: const TextStyle(fontSize: 16, color: Colors.black),
    children: const [
      TextSpan(text: '150 ETB', style: TextStyle(______: FontWeight.bold)),
    ],
  ),
)
```
```dart
// 6. Choose the layout from the available width.
______(
  builder: (context, ______) {
    if (constraints.______ < 600) return const NarrowLayout();
    return const WideLayout();
  },
)
```
```dart
// 7. Ask the screen whether it is portrait.
final isPortrait = MediaQuery.______(context) == Orientation.portrait;
```
```dart
// 8. Show a bundled image filling a 120 × 120 box without distortion.
Image.______('assets/images/coffee.png', width: 120, height: 120, ______: BoxFit.cover)
```

### Set D — Write the widget (4 × 5 marks)

1. **Profile card.** A `Container` with padding and a light-grey rounded background. Inside: a `Row` with a `CircleAvatar` (icon `Icons.person`), a `SizedBox(width: 12)`, and an `Expanded` `Column` (crossAxis `start`) with the name in bold and a one-line role that clips with an ellipsis if long. It must not overflow.
2. **Responsive profile.** Using `LayoutBuilder` inside `SafeArea` + `Padding`: when the available width is under 600, show the avatar **above** the info (`Column`); otherwise show the avatar to the **left** of the info (`Row` with `Expanded` info). Use a breakpoint of 600.
3. **Notes list.** A `Scaffold` with an `AppBar` titled `Notes`, a `SafeArea`, a `Column` containing a heading `Text('All notes')`, a `SizedBox(height: 8)`, and an `Expanded` containing a `ListView.builder` of 20 tiles. Each tile uses `key: ValueKey('note-$index')` and shows `Note $index`. In one sentence, say why `Expanded` is required.
4. **Order footer.** A `Text.rich` line: `Total: ` in black 16 px, then `150 ETB` in bold, then ` (incl. VAT)` in grey. Below it, a full-width `Row` with two `Expanded` buttons separated by a `SizedBox(width: 12)`: `ElevatedButton` “Place order” enabled with `onPressed: _submit`, and `OutlinedButton` “Cancel” with `onPressed: null`.

### Set E — Trap or not? (8 × 1 mark)

Say **true** or **false** and correct the false ones.

1. `RichText` automatically inherits the app's `DefaultTextStyle`.
2. The parameter for clipping long text in `Text` is `textOverflow:`.
3. `BoxFit.cover` stretches the image to fill the box and may distort it.
4. A `Container` may have both `color:` and `decoration:` as long as the decoration sets no colour.
5. `Expanded` must be a direct child of `Row`, `Column` or `Flex`.
6. `SizedBox(height: double.infinity)` inside a `Column` body is the standard way to fill the remaining height.
7. `mainAxisAlignment` has no visible effect when the Row/Column has no free space on its main axis.
8. `onPressed: () {}` makes a Material button look disabled.

::: answer
**Drill 4 — answers**

**Set A (10 × 3 — 1 error message, 1 why, 1 fix).**

1. **`Cannot provide both a color and a decoration.`** `color` is shorthand for `decoration: BoxDecoration(color: color)`, so both cannot be given. Fix: remove `color: Colors.white` and keep `color: Colors.blue` inside the `BoxDecoration`.
2. **`Vertical viewport was given unbounded height.`** A `Column` lays out its children with unbounded height, and a `ListView` expands to fill the available height — infinite is impossible. Fix: `Expanded(child: ListView(...))` (or `SizedBox(height: 300, child: ListView(...))`).
3. **`RenderFlex children have non-zero flex but incoming height constraints are unbounded.`** A scroll view gives its child unbounded height, so the `Expanded` inside the `Column` has no finite space to divide. Fix: remove the `Expanded` (a scroll view already sizes to its content) — or remove the outer `SingleChildScrollView` and keep `Expanded`.
4. **`A RenderFlex overflowed by N pixels on the right.`** A `Row` gives non-flex children unbounded width, so the `Text` takes its full single-line width, which is wider than the screen. Fix: wrap the `Text` in `Expanded` (optionally with `maxLines: 2, overflow: TextOverflow.ellipsis`).
5. **`No Directionality widget found.`** There is no `MaterialApp`/`WidgetsApp` ancestor, so text has no direction, theme or Material localisations. Fix: `runApp(const MaterialApp(home: Center(child: Text('Hi'))));`.
6. **`RenderConstrainedBox object was given an infinite size during layout.`** The `Column` gives unbounded height, so a child asking for infinite height cannot be sized. Fix: use a finite `height` (e.g. `SizedBox(height: 300)`) or `Expanded` (which gets the finite remaining height of the screen).
7. **`Incorrect use of ParentDataWidget.`** `Expanded` must be placed **directly** inside a `Flex` (`Row`/`Column`); the coloured `Container` is in between. Fix: `Expanded(child: Container(color: Colors.red, child: const Text('x')))`.
8. **`Vertical viewport was given unbounded width.`** A `Row` gives non-flex children unbounded width, and a `ListView` wants to fill the width. Fix: `Expanded(child: ListView(...))` or `SizedBox(width: 200, child: ListView(...))`.
9. **`There are multiple heroes that share the same tag within a subtree.`** Each `FloatingActionButton` is wrapped in a `Hero` with the same default tag; during the route transition Flutter finds two heroes with that tag. Fix: give each a unique `heroTag` (e.g. `'fab-main'`, `'fab-star'`), or `heroTag: null` to opt out of the hero animation.
10. **`Duplicate GlobalKey detected in widget tree.`** A `GlobalKey` must be unique in the entire tree; the same key is used in two subtrees. Fix: use two distinct `GlobalKey`s (or plain `ValueKey`s if you do not need to reach the state). *(Note: two identical keys that are direct siblings give `Duplicate keys found.`)*

**Set B (10 × 1).**
1. The **whole body** — red fills the screen. With no child, no width/height and no alignment, a `Container` expands to the largest size its parent allows.
2. A **small red patch exactly the size of the text “Hi”** at the top-left of the body — with a child and no size/alignment, a `Container` shrinks to fit the child.
3. A teal rectangle **200 × 100**, at the top-left of the body (Scaffold does not centre the body).
4. Teal fills the **whole body**, with “Hi” centred — setting `alignment` makes the Container expand to the parent's bounds and position the child.
5. Home icon at the **far left**, “Home” in the **centre**, star at the **far right**, with equal free space between the three children (`spaceBetween` puts the free space between children only).
6. “A” at the **very top**, “B” at the **very bottom**, free space between them (`MainAxisSize.max` is the default, so the Column fills the screen height and `spaceBetween` can work).
7. **Disabled** — greyed out / faded and not tappable. Material buttons are disabled when `onPressed` is `null`.
8. **Enabled** — normal colour, tappable, but the tap does nothing because the callback body `{}` is empty.
9. Red is **100 px** wide and blue is **300 px** wide (total flex = 1 + 3 = 4; 400 × 1/4 and 400 × 3/4), side by side filling the width. (The question is about the widths; the colours have no child, so their height follows the Row’s cross-axis constraints.)
10. **Header pinned at the top**, **Footer pinned at the bottom**, and the `ListView` fills the space in between. `Expanded` gives the ListView the finite remaining height, so it can scroll; without it the Column would throw *Vertical viewport was given unbounded height*.

**Set C (8 × 2).**
1. `Expanded`, `overflow`
2. `BoxDecoration`, `BorderRadius`, `offset`
3. `SafeArea`, `Column`, `height`, `onPressed`, `onPressed`
4. `centerDocked`, `CircularNotchedRectangle`
5. `style`, `fontWeight`
6. `LayoutBuilder`, `constraints`, `maxWidth`
7. `orientationOf`
8. `asset`, `fit`

**Set D — model answers (5 marks each: structure 2, correct widgets/params 2, no overflow/clean code 1).**

```dart
// 1. Profile card
Container(
  padding: const EdgeInsets.all(16),
  decoration: BoxDecoration(
    color: Colors.grey.shade100,
    borderRadius: BorderRadius.circular(12),
  ),
  child: Row(
    children: [
      const CircleAvatar(child: Icon(Icons.person)),
      const SizedBox(width: 12),
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: const [
            Text('Liya Tesfaye', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
            Text(
              'Flutter student learning layout, state management and testing',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    ],
  ),
)
```

```dart
// 2. Responsive profile
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    const avatar = CircleAvatar(radius: 40, child: Icon(Icons.person, size: 40));
    const info = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text('Liya Tesfaye', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
        Text('Flutter student'),
      ],
    );

    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: LayoutBuilder(
            builder: (context, constraints) {
              final isWide = constraints.maxWidth >= 600;
              return isWide
                  ? const Row(children: [avatar, SizedBox(width: 16), Expanded(child: info)])
                  : const Column(children: [avatar, SizedBox(height: 12), info]);
            },
          ),
        ),
      ),
    );
  }
}
```

```dart
// 3. Notes list
class NotesPage extends StatelessWidget {
  const NotesPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Notes')),
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('All notes', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: ListView.builder(
                itemCount: 20,
                itemBuilder: (context, index) => ListTile(
                  key: ValueKey('note-$index'),
                  leading: const Icon(Icons.note),
                  title: Text('Note $index'),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
```
**Why `Expanded`:** a `Column` gives its children unbounded height, and a `ListView` expands to fill the height it is offered, so without `Expanded` (which passes the finite remaining height) Flutter throws *Vertical viewport was given unbounded height*.

```dart
// 4. Order footer
Column(
  mainAxisSize: MainAxisSize.min,
  crossAxisAlignment: CrossAxisAlignment.stretch,
  children: [
    Text.rich(
      TextSpan(
        text: 'Total: ',
        style: const TextStyle(fontSize: 16, color: Colors.black),
        children: const [
          TextSpan(text: '150 ETB', style: TextStyle(fontWeight: FontWeight.bold)),
          TextSpan(text: ' (incl. VAT)', style: TextStyle(color: Colors.grey)),
        ],
      ),
    ),
    const SizedBox(height: 12),
    Row(
      children: [
        Expanded(
          child: ElevatedButton(onPressed: _submit, child: const Text('Place order')),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: OutlinedButton(onPressed: null, child: const Text('Cancel')),
        ),
      ],
    ),
  ],
)
```
`Text.rich` is used rather than `RichText` so the text inherits the theme's `DefaultTextStyle`; the root span still sets its own base style. The Cancel button is disabled because its `onPressed` is `null`.

**Set E (8 × 1).**
1. **False.** `RichText` does **not** inherit `DefaultTextStyle`; its root `TextSpan` needs an explicit style. `Text.rich` is the variant that does inherit it.
2. **False.** The parameter is `overflow:` (`overflow: TextOverflow.ellipsis`), usually together with `maxLines`.
3. **False.** That is `BoxFit.fill`. `BoxFit.cover` scales while keeping the aspect ratio and crops the overflow.
4. **False.** Any `decoration` at all cannot be combined with `color:`; put the colour inside the `BoxDecoration`.
5. **True.**
6. **False.** It throws *RenderConstrainedBox object was given an infinite size during layout*. Use `Expanded(child: ...)` to fill the remaining space, or a finite height.
7. **True.** There is no leftover space to distribute.
8. **False.** Only a `null` callback disables a Material button; `() {}` is enabled and tappable, it just does nothing.
:::

## 6. Drill 5 — State, Provider, routes, forms, keys (Exam Skills)

### Set A — Ephemeral (E) or app state (A)? (12 × 1 mark)

1. The text currently typed in a search field.
2. The shopping cart of an online store.
3. Which tab is selected in the bottom navigation bar.
4. The logged-in user.
5. Whether a password field is hidden behind dots (eye icon toggled).
6. The list of favourite recipes, used on three screens.
7. Whether a submit button is currently showing a spinner.
8. The app's light/dark theme chosen in settings.
9. Whether one accordion section on one screen is expanded.
10. The scroll position of a list.
11. The total price computed from the cart and shown on three screens.
12. Which page is showing in a `PageView` on one screen.

### Set B — `watch` or `read`? (8 × 1 mark)

For each blank choose `watch` or `read` and add one reason.

```dart
// 1. Top of build(), to display the count:
final count = context.______<Cart>().count;

// 2. Inside a button callback:
onPressed: () => context.______<Cart>().add('Coffee'),

// 3. Inside initState(), to get the notifier for later use:
final cart = context.______<Cart>();

// 4. Inside build(), to show the user's name:
final name = context.______<Auth>().userName;

// 5. Inside a ListTile onTap that clears the cart:
context.______<Cart>().clear();

// 6. Inside didChangeDependencies(), to store a reference:
_cart = context.______<Cart>();

// 7. Inside build(), to get the list of items to turn into tiles:
final items = context.______<Cart>().items;

// 8. Inside an async method after an await, to call a method:
context.______<Cart>().remove(item);
```

### Set C — Predict what happens (6 × 2 marks)

1. Widget A displays `context.watch<Counter>().value`; widget B has a button `onPressed: () => context.read<Counter>().increment()`. The button is tapped. What rebuilds, and what does the screen show?
2. Same code, but A displays the value using `context.read<Counter>().value` inside `build`. What shows after the tap?
3. The button callback is changed to `onPressed: () => context.watch<Counter>().increment()`. What happens?
4. `ChangeNotifierProvider(create: (_) => Cart(), child: const HomePage())` is set as `home:` of `MaterialApp`. HomePage pushes `CartPage` (a new route) which calls `context.watch<Cart>()`. What happens?
5. `Cart.add()` does `_items.add(item);` but never calls `notifyListeners()`. A page displays the item count with `context.watch<Cart>()`. What does the user see after tapping “Add”?
6. A `Column` of three stateful `NameField`s (each owns a `TextEditingController`) is built with `for (final n in names) NameField(name: n)`. The user types names and then the list `names` is reversed. What does the user see?

### Set D — Find and fix (9 × 2 marks)

Each snippet has a bug that matters for the sample paper’s Part C. Name the problem and fix it.

```dart
// 1.
MaterialApp(
  home: ChangeNotifierProvider(create: (_) => Cart(), child: const HomePage()),
)
```
```dart
// 2.
ElevatedButton(
  onPressed: () => context.watch<Cart>().add('Coffee'),
  child: const Text('Add'),
)
```
```dart
// 3.
class CartBadge extends StatelessWidget {
  const CartBadge({super.key});
  @override
  Widget build(BuildContext context) {
    final count = context.read<Cart>().count;
    return Text('$count items');
  }
}
```
```dart
// 4.
class Cart extends ChangeNotifier {
  final List<String> _items = [];
  List<String> get items => _items;
  void add(String item) {
    _items.add(item);
  }
}
```
```dart
// 5.
MaterialApp(routes: {'/': (c) => const Home(), '/about': (c) => const About()})
// in a button callback:
Navigator.pushNamed(context, '/About');
```
```dart
// 6.
// caller:
Navigator.pushNamed(context, '/detail', arguments: 42);
// DetailPage.build:
final id = ModalRoute.of(context)!.settings.arguments as String;
```
```dart
// 7.
TextFormField(
  validator: (value) {
    if (value == null || value.trim().isEmpty) return 'Required';
    return 'OK';
  },
)
```
```dart
// 8.
@override
Widget build(BuildContext context) {
  final formKey = GlobalKey<FormState>();
  return Form(key: formKey, child: ...);
}
```
```dart
// 9.
void _submit() {
  if (_formKey.currentState!.validate()) {
    print('Order: $_item x $_quantity');   // set only inside onSaved callbacks
  }
}
```

### Set E — Complete the code (6 × 2 marks)

```dart
// 1. Notifier methods
class TodoList extends ChangeNotifier {
  final List<String> _todos = [];
  List<String> get todos => List.unmodifiable(_todos);

  void addTodo(String title) {
    if (title.______.isEmpty) return;
    _todos.______(title.trim());
    ______();
  }

  void removeTodo(int index) {
    if (index < 0 || index >= _todos.length) return;
    _todos.______(index);
    notifyListeners();
  }
}
```
```dart
// 2. Validator: required, numeric, between 1 and 99.
String? validateQuantity(String? value) {
  if (value == null || value.______.isEmpty) return 'Quantity required';
  final n = int.______(value);
  if (n == null) return 'Enter a number';
  if (n < 1 || n > 99) return 'Between 1 and 99';
  return ______;
}
```
```dart
// 3. Register routes, navigate with an argument, read it.
MaterialApp(
  initialRoute: '/',
  ______: {
    '/': (context) => const HomePage(),
    '/detail': (context) => const DetailPage(),
  },
)

// Home button:
onPressed: () => Navigator.______(context, '/detail', arguments: 42),

// DetailPage build:
final id = ModalRoute.of(context)!.settings.arguments ______ int;
```
```dart
// 4. Display with one style, act with the other.
class CartPage extends StatelessWidget {
  const CartPage({super.key});

  @override
  Widget build(BuildContext context) {
    final cart = context.______<Cart>();
    return Scaffold(
      body: Text('Items: ${cart.count}'),
      floatingActionButton: FloatingActionButton(
        onPressed: () => context.______<Cart>().add('Coffee'),
        child: const Icon(Icons.add),
      ),
    );
  }
}
```
```dart
// 5. Form field, validate, save.
final _formKey = GlobalKey<FormState>();
String? _name;

Form(
  key: ______,
  child: Column(children: [
    TextFormField(
      decoration: const InputDecoration(labelText: 'Name'),
      validator: (value) =>
          (value == null || value.trim().isEmpty) ? 'Name required' : ______,
      onSaved: (value) => _name = value,
    ),
    ElevatedButton(
      onPressed: () {
        if (_formKey.currentState!.______()) {
          _formKey.currentState!.______();
          print('Hello $_name');
        }
      },
      child: const Text('Save'),
    ),
  ]),
)
```
```dart
// 6. Widget-test skeleton.
testWidgets('shows welcome and responds to tap', (tester) async {
  await tester.______(const MaterialApp(home: WelcomePage()));
  expect(find.______('Welcome'), findsOneWidget);
  await tester.tap(find.byType(ElevatedButton));
  await tester.______();
  expect(find.text('Tapped'), findsOneWidget);
});
```

::: answer
**Drill 5 — answers**

**Set A (12 × 1).**
1. **E** — one field on one screen. 2. **A** — shared by many screens, must survive navigation. 3. **E** — local UI index; `setState`. 4. **A** — app-wide session. 5. **E** — local UI toggle. 6. **A** — shared data. 7. **E** — temporary UI state of one button. 8. **A** — app-wide setting. 9. **E** — one widget’s expanded flag. 10. **E** — a scroll offset is local UI state. 11. **A** — derived from the cart; it belongs wherever the cart is (compute it in the widget from watched app state). 12. **E** — local page index.
*Rule: if any widget outside this one, or any other screen, needs it (or it must outlive the screen) → app state; otherwise ephemeral.*

**Set B (8 × 1 — ½ for the word, ½ for the reason).**
1. **watch** — it is displayed, so the widget must rebuild when the count changes.
2. **read** — calling a method in a callback; subscribing there is pointless and asserts.
3. **read** — `initState` is not `build`; `watch` is forbidden outside build.
4. **watch** — displayed value.
5. **read** — an action callback.
6. **read** — storing a reference outside `build`.
7. **watch** — displayed list; one watch call subscribes the widget to changes of the notifier.
8. **read** — an action after an async gap; also remember `if (!mounted) return;` before using `context`.

**Set C (6 × 2).**
1. **Only A rebuilds** (and anything else that called `watch`/`Consumer` for `Counter`). B does not rebuild. The new value appears in A. *(1 rebuild claim + 1 screen result)*
2. **Nothing changes on screen.** `read` did not subscribe, so A never rebuilds; the counter object’s value did increase but the displayed `Text` keeps the old string until A rebuilds for some other reason (e.g. parent rebuild). *(2)*
3. Provider throws an **assertion error**: `watch` was used outside the build method (roughly “Tried to use context.watch outside the build method” in `provider.dart`). Fix: `read` in callbacks. *(2)*
4. **`Error: Could not find the correct Provider<Cart> above this CartPage Widget`** (Provider’s error text names the widget that tried to look it up). The provider is below the `Navigator`, so pushed routes are not its descendants. Fix: wrap the whole `MaterialApp`: `ChangeNotifierProvider(create: (_) => Cart(), child: MaterialApp(...))`. *(1 error + 1 fix)*
5. **The count on screen does not change** — the model was mutated silently so no listener was notified and no rebuild happened. (It updates only if something else later rebuilds the page.) Fix: call `notifyListeners()` after changing the list (and return `List.unmodifiable(_items)` from the getter). *(2)*
6. The typed text **stays in the same screen positions**, so after reversing it appears attached to the wrong name (the first field shows what was typed for the old first name, etc.). Without keys Flutter matches the children by type and position instead of moving elements. Fix: `NameField(key: ValueKey(n), name: n)`. *(1 symptom + 1 fix/why)*

**Set D (9 × 2 — 1 diagnosis, 1 fix).**
1. Provider is **below** the `Navigator`; pushed routes cannot find it. Wrap `MaterialApp`: `ChangeNotifierProvider(create: (_) => Cart(), child: MaterialApp(home: const HomePage()))`.
2. `watch` used inside a callback → assertion. Use `context.read<Cart>()`.
3. `read` used to display → no subscription, stale count. Use `context.watch<Cart>()` in `build`.
4. Missing `notifyListeners()` after the mutation (and the getter exposes the mutable list). Add `notifyListeners();` and return `List.unmodifiable(_items)`.
5. Route names are case-sensitive: `'/About'` is not registered, so *Could not find a generator for route …* is logged (in debug) / nothing happens. Use `'/about'` (or register `'/About'`).
6. The argument was passed as an `int` but cast `as String` → runtime `TypeError` (`type 'int' is not a subtype of type 'String' in type cast`). Fix: `final id = ModalRoute.of(context)!.settings.arguments as int;` or `int.tryParse('$args')` if it might be a string.
7. A validator must return `null` when valid; returning `'OK'` displays the error **“OK”** under a valid field. Change `return 'OK';` to `return null;`. (Fit the signature: `String? Function(String?)`, never `bool`.)
8. The `GlobalKey<FormState>` is recreated on every `build`, so the form state resets every rebuild. Make it a `final` field of the `State`: `final _formKey = GlobalKey<FormState>();`.
9. `validate()` only validates; it does not run `onSaved`. `_item` and `_quantity` stay `null`. Call `_formKey.currentState!.save();` after `validate()` returns true (before printing).

**Set E (6 × 2).**
1. `trim()`, `add`, `notifyListeners`, `removeAt`
2. `trim()`, `tryParse`, `null`
3. `routes`, `pushNamed`, `as`
4. `watch`, `read`
5. `_formKey`, `null`, `validate()`, `save()`
6. `pumpWidget`, `text`, `pump`
:::

## 7. Drill 6 — Part E: writing two tests (12 marks)

For each task, write **two test cases** (different behaviours — happy path + edge/error case) with at least one `expect` in each. Use `test` for pure functions/classes and `testWidgets` for widgets. Full answers follow.

1. `int add(int a, int b) => a + b;`
2. `int? safeDivide(int a, int b)` — returns `null` when `b == 0`, else `a ~/ b`.
3. `String fizzBuzz(int n)` from Drill 3 Set D.
4. `BankAccount` from Drill 3 Set D: `deposit`, `withdraw` (returns `bool`), `balance`.
5. Widget `GreetingPage`: shows `Hello` and an `ElevatedButton` labelled `Like`. Tapping it changes the text to `Liked!`.
6. Widget `LoginForm`: two `TextFormField`s (Email, Password) and an `ElevatedButton` labelled `Sign in`. Submitting empty fields shows `Email required` and `Password required`; submitting `liya@example.com` / `secret123` shows `Signed in`.

:::: answer
**Drill 6 — model answers (1 mark per test: valid structure ½, meaningful assertion ½).**

**1. `add`**
```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('add', () {
    test('returns the sum of two positive numbers', () {
      expect(add(2, 3), 5);
      expect(add(10, 20), 30);
    });

    test('handles zero and negative numbers', () {
      expect(add(0, 0), 0);
      expect(add(-4, 4), 0);
      expect(add(-5, -3), -8);
    });
  });
}
```

**2. `safeDivide`**
```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('safeDivide', () {
    test('returns the integer quotient for a non-zero divisor', () {
      expect(safeDivide(10, 2), 5);
      expect(safeDivide(7, 2), 3);       // truncating division
      expect(safeDivide(-9, 4), -2);
    });

    test('returns null when dividing by zero', () {
      expect(safeDivide(10, 0), isNull);
      expect(safeDivide(0, 0), isNull);
    });
  });
}
```

**3. `fizzBuzz`**
```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('fizzBuzz', () {
    test('returns Fizz, Buzz or FizzBuzz for multiples of 3 and 5', () {
      expect(fizzBuzz(3), 'Fizz');
      expect(fizzBuzz(5), 'Buzz');
      expect(fizzBuzz(15), 'FizzBuzz');
    });

    test('returns the number itself otherwise', () {
      expect(fizzBuzz(1), '1');
      expect(fizzBuzz(7), '7');
      expect(fizzBuzz(0), 'FizzBuzz');   // 0 is divisible by both
    });
  });
}
```

**4. `BankAccount`**
```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('BankAccount', () {
    test('deposit increases the balance and ignores non-positive amounts', () {
      final account = BankAccount(100);
      account.deposit(50);
      expect(account.balance, 150);
      account.deposit(-20);
      expect(account.balance, 150);
    });

    test('withdraw succeeds only when there is enough money', () {
      final account = BankAccount(100);
      expect(account.withdraw(40), isTrue);
      expect(account.balance, 60);
      expect(account.withdraw(100), isFalse);   // insufficient funds
      expect(account.balance, 60);              // balance unchanged
      expect(account.withdraw(-5), isFalse);    // invalid amount
    });
  });
}
```

**5. `GreetingPage` (widget test)**
```dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('shows Hello and changes the text to Liked! on tap', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: GreetingPage()));

    expect(find.text('Hello'), findsOneWidget);
    expect(find.text('Liked!'), findsNothing);

    await tester.tap(find.byType(ElevatedButton));
    await tester.pump();

    expect(find.text('Liked!'), findsOneWidget);
    expect(find.text('Hello'), findsNothing);
  });

  testWidgets('has a Like button that can be found by its text', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: GreetingPage()));

    expect(find.widgetWithText(ElevatedButton, 'Like'), findsOneWidget);
    await tester.tap(find.widgetWithText(ElevatedButton, 'Like'));
    await tester.pump();

    expect(find.text('Liked!'), findsOneWidget);
  });
}
```
*(Any two distinct behaviours are fine — e.g. initial state and post-tap state, or a second tap toggling back.)*

**6. `LoginForm` (widget test)**
```dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('shows validation errors when submitted empty', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: LoginForm()));

    await tester.tap(find.widgetWithText(ElevatedButton, 'Sign in'));
    await tester.pump();

    expect(find.text('Email required'), findsOneWidget);
    expect(find.text('Password required'), findsOneWidget);
    expect(find.text('Signed in'), findsNothing);
  });

  testWidgets('signs in with a valid email and password', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: LoginForm()));

    await tester.enterText(find.byType(TextFormField).at(0), 'liya@example.com');
    await tester.enterText(find.byType(TextFormField).at(1), 'secret123');
    await tester.tap(find.widgetWithText(ElevatedButton, 'Sign in'));
    await tester.pump();

    expect(find.text('Signed in'), findsOneWidget);
    expect(find.text('Email required'), findsNothing);
    expect(find.text('Password required'), findsNothing);
  });
}
```

::: exam
**Part E marking habits.** Import `package:flutter_test/flutter_test.dart` (and `material.dart` for widget tests). Every test needs a description, a body, and at least one `expect`. Make the second test **genuinely different** from the first (edge value, error path, or a second interaction). For `Future`/timer code inside a widget test, advance time with `await tester.pump(const Duration(seconds: 1));`. For a screen with a Provider, wrap your widget in `ChangeNotifierProvider.value(value: ..., child: MaterialApp(home: ...))` inside `pumpWidget`. Expect `find.text('x')` to match exactly one widget; if your app shows the same text twice, use `findsNWidgets(2)` or a more specific finder.
:::

::::
## 8. Rapid-fire round (30 × 1 mark, 15 minutes)

Answer in one line each.

1. What do AOT and JIT stand for, and which one enables Hot Reload?
2. Which Flutter rendering engine is used on mobile today (historically)?
3. Which object knows the actual size and position of a widget on screen?
4. `BuildContext` refers to which object in the tree?
5. Which lifecycle callback runs exactly once when a `State` is created, and which runs exactly once at the end?
6. Which callback runs when a parent passes a new widget of the same type and key?
7. Where must a `TextEditingController` be disposed?
8. What command creates a project named `coffee_app`?
9. Which file lists dependencies and assets?
10. Which command resolves packages after editing `pubspec.yaml`?
11. Which key type gives each item in a reorderable list a stable identity?
12. Which key type does a `Form` need for `validate()`?
13. What does `onPressed: null` do to a Material button?
14. Which widget protects content from the status bar/notch?
15. Which widget layers children on top of each other?
16. Which `BoxFit` value crops an image to cover its box without distortion?
17. Name the error: a `ListView` directly inside a `Column`.
18. Name the error: `Container` with both `color:` and `decoration:`.
19. What are the values of `7 / 2` and `7 ~/ 2`?
20. What does `a ?? b` return?
21. What does `x ??= v` do?
22. What does `receiver?.member` do when `receiver` is `null`?
23. What happens at runtime if `value!` is actually `null`?
24. What must a form validator return when the value is valid?
25. Which call runs all validators in a `Form`?
26. Where must `context.watch<T>()` be called?
27. Which runs first after synchronous code: microtasks or events?
28. In what order does `Future.wait` return results?
29. In a widget test, which call advances fake time for a `Future.delayed` or animation?
30. In one sentence, why does Flutter split widgets from elements?

::: answer
**Rapid-fire answers**

1. Ahead-Of-Time and Just-In-Time; **JIT** enables Hot Reload (AOT gives release speed).
2. **Impeller** (Skia historically).
3. The **render object**.
4. The **element** of the widget being built.
5. `initState` (the once-at-creation callback) and `dispose` (the once-at-the-end callback). *`createState` also runs once, just before `initState`.*
6. `didUpdateWidget(oldWidget)`.
7. In the `State`’s `dispose()` method, before `super.dispose()`.
8. `flutter create coffee_app`.
9. `pubspec.yaml`.
10. `flutter pub get`.
11. `ValueKey(item.id)` — a stable value derived from the item, not the index.
12. `GlobalKey<FormState>`.
13. Makes it **disabled** (greyed out, not tappable).
14. `SafeArea`.
15. `Stack`.
16. `BoxFit.cover`.
17. `Vertical viewport was given unbounded height.`
18. `Cannot provide both a color and a decoration.`
19. `3.5` and `3`.
20. `a` if `a` is not `null`, otherwise `b`.
21. Assigns `v` to `x` only if `x` is currently `null`.
22. The whole expression evaluates to `null` without calling the member.
23. It throws `Null check operator used on a null value`.
24. `null` (no error message).
25. `_formKey.currentState!.validate()`.
26. Inside `build()` (or `didChangeDependencies`), never in callbacks or `initState`.
27. **Microtasks** (e.g. `await` continuations, `Future.microtask`), then one event from the event queue.
28. In the **input order**, regardless of which future completes first.
29. `await tester.pump(const Duration(...))` (or `pumpAndSettle()` for finite animations).
30. So that cheap, disposable widget *descriptions* can be rebuilt constantly while the expensive element/render trees (which hold state and layout) are reused.
:::

## 9. Progress log and error notebook

### 9.1 Score log

| Date | Drill | Score | Time | Questions missed | Redo date |
|---|---|---|---|---|---|
|  | Diagnostic | /15 |  |  |  |
|  | Drill 1 | /31 |  |  |  |
|  | Drill 2 | /24 |  |  |  |
|  | Drill 3 | /74 |  |  |  |
|  | Drill 4 | /38 |  |  |  |
|  | Drill 5 | /34 |  |  |  |
|  | Drill 6 | /12 |  |  |  |
|  | Rapid-fire | /30 |  |  |  |
|  | Mock Exam 1 |  |  |  |  |
|  | Mock Exam 2 |  |  |  |  |
|  | Mock Exam 3 |  |  |  |  |

### 9.2 Error notebook (copy this table for every mistake)

| Question | What I wrote | The right answer | The ONE rule behind it | Fixed? (date) |
|---|---|---|---|---|
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |
|  |  |  |  |  |

::: checklist
Before you move on to the mock exams, you should be able to do these **without notes**:

- [ ] Define Flutter, widget, element, render object, `BuildContext`, ephemeral/app state, `watch`/`read`, a route, a key, `AssetBundle`.
- [ ] Write the mount, rebuild and unmount lifecycle orders and say what runs once and what repeats.
- [ ] Classify any edit as Hot Reload, Hot Restart or full restart, with the reason.
- [ ] Predict the output of simple Dart on numbers, strings, collections, null safety, classes, mixins and async ordering.
- [ ] Name the first error for the ten common layout mistakes and give the minimal fix.
- [ ] Write a notifier method, a validator, a form submit handler, a keyed list and a two-test `main()` from memory.
:::

Next: **Book 7 — Mock Exams & Answer Keys**, where you sit full papers under timed conditions in the exact sample format.
