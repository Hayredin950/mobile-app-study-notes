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
