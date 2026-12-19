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
