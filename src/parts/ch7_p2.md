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
