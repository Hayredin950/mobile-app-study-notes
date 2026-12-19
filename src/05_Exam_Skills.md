---
title: "Exam Skills — State, Provider, Navigation, Forms, Keys & Testing"
subtitle: "Everything the sample mid exam tests beyond Chapter 4: ephemeral vs app state, context.watch and context.read, routes, validators, keys, tests — and how to debug when they fail."
kicker: "Book 5 · Exam Skills Bridge"
covermeta: |
  **Covers the sample mid-exam's extra topics:** ephemeral and app state · watch and read · a route · a provider used wrongly · a key · a notifier method · a form validator · two test cases (unit or widget)<br>
  **Plus a compact bridge to Chapters 5–7:** gestures, JSON, FutureBuilder, persistence<br>
  **Paper parts:** A (state, watch/read), C (route, provider, key), D (notifier, validator, widget), E (tests)
coverbox: |
  The sample paper you were given names these topics directly in Parts A, C and D, and Part E is entirely testing. This book teaches each one with its skeleton, its traps, and worked before/after fixes. If your actual exam stops strictly at Chapter 4, this book is still your insurance policy.
boxhead: "Why this book exists"
---

# Exam Skills — State, Provider, Navigation, Forms, Keys & Testing

The course outline's Chapters 1–4 teach you the widgets. The **sample mid exam** also asks about **state, Provider's `watch`/`read`, routes, form validation, keys and tests**. This book fills that gap in the exact shape the paper asks for: definitions for Part A, error-spotting for Part C, blanks for Part D, and write-two-tests for Part E.

## 1. What the exam asks from this book

| Paper item | Topic | Where |
|---|---|---|
| Part A | ephemeral state vs app state | §2 |
| Part A | `watch` vs `read` | §3.4 |
| Part B | rebuilds — which widget rebuilds and when | §2.4, §3.4, §5 |
| Part C | a provider used wrongly | §3.7 |
| Part C | a route | §4.6 |
| Part C | a key | §5.3 |
| Part D | a notifier method | §3.6 |
| Part D | a form validator | §6.3 |
| Part D | a widget | Book 4 §13, §10 |
| Part E | two test cases for a function (unit or widget) | §7 |

## 2. State: ephemeral vs app state

### 2.1 The two kinds

::: def
**Ephemeral state** (also called local or UI state) is state that belongs to a single widget and that nothing else needs: the text in a text field, whether a checkbox is ticked, the selected tab, an animation's progress. It is stored in the `State` object of a `StatefulWidget` and changed with `setState`.

**App state** is state that is shared across many widgets or screens and must outlive any one of them: the signed-in user, the shopping cart, the list of orders, the theme setting. It is stored outside the widget tree (in a `ChangeNotifier` exposed by Provider, or Riverpod/Bloc) so that every screen reads the same source of truth.
:::

| | **Ephemeral state** | **App state** |
|---|---|---|
| Who needs it | one widget (maybe its small subtree) | many widgets / many screens |
| Lifetime | as long as that widget is on screen | the whole app session |
| Where it lives | `_MyWidgetState` field | a `ChangeNotifier` / store above the widgets |
| How it changes | `setState(() { ... })` | call a method on the notifier → `notifyListeners()` |
| How others read it | passed down as constructor parameters | `context.watch<T>()` / `context.read<T>()` |
| Examples | form input, checkbox, `_index` of `BottomNavigationBar`, `isExpanded`, `_isLoading` for one button, text controller, scroll position | logged-in user, cart items, favourites, order history, settings/theme, data from the server |
| Testing | widget test | unit test the notifier + widget test the UI |

::: keyidea
**The decision rule:** does any widget *outside* the one that changes it need the value, or must the value survive leaving the screen? If **yes → app state**. If **no → ephemeral state, keep it in `setState`.**
:::

### 2.2 Ephemeral state in code

```dart
class CounterPage extends StatefulWidget {
  const CounterPage({super.key});
  @override
  State<CounterPage> createState() => _CounterPageState();
}

class _CounterPageState extends State<CounterPage> {
  int _count = 0;                    // ephemeral: only this screen cares

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(child: Text('$_count')),
      floatingActionButton: FloatingActionButton(
        onPressed: () => setState(() => _count++),
        child: const Icon(Icons.add),
      ),
    );
  }
}
```

The `BottomNavigationBar` example from your `navi` lab is also pure ephemeral state — `_currentIndex` belongs to `Mainscreen` alone:

```dart
class _MainscreenState extends State<Mainscreen> {
  int _currentIndex = 0;
  final List<Widget> pages = const [Homepage(), Searchpage(), Profilepage()];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: pages[_currentIndex],
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _currentIndex,
        onTap: (index) => setState(() => _currentIndex = index),
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.home), label: 'Home'),
          BottomNavigationBarItem(icon: Icon(Icons.search), label: 'Search'),
          BottomNavigationBarItem(icon: Icon(Icons.person), label: 'Profile'),
        ],
      ),
    );
  }
}
```

### 2.3 App state in code

```dart
// App state: a cart that many screens need and that must survive navigation.
class Cart extends ChangeNotifier {
  final List<String> _items = [];

  List<String> get items => List.unmodifiable(_items);
  int get count => _items.length;

  void add(String item) {
    _items.add(item);
    notifyListeners();             // tell every listener: rebuild / re-read
  }

  void remove(String item) {
    _items.remove(item);
    notifyListeners();
  }
}
```

This notifier is placed **above** the screens (next section). Any screen can watch `count`, any button can read `add`.

### 2.4 “Lifting state up”

When two siblings need the same value, it cannot live in either of them. Move it to their **closest common ancestor** and pass it down as parameters / callbacks:

```dart
// Two quantity buttons and a total must agree: the Counter parent owns the state.
class CartLine extends StatefulWidget {
  const CartLine({super.key});
  @override
  State<CartLine> createState() => _CartLineState();
}

class _CartLineState extends State<CartLine> {
  int qty = 0;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            IconButton(
              onPressed: () => setState(() => qty--),   // shared state changed here
              icon: const Icon(Icons.remove),
            ),
            Text('$qty'),
            IconButton(
              onPressed: () => setState(() => qty++),   // and here
              icon: const Icon(Icons.add),
            ),
          ],
        ),
        Text('Total: ${qty * 3.5} ETB'),                 // reads the same state
      ],
    );
  }
}
```

When lifting further stops being practical (deep tree, many screens), that is the signal to switch to **app state** with Provider or Riverpod.

**Rebuild rule for Part B:** calling `setState` in `_CartLineState` rebuilds **only `CartLine`** (its element's subtree), not the whole app. Its parent, siblings and the rest of the tree are untouched. That is why keeping ephemeral state local is a performance win.

::: def
**`watch` vs `read`.** `context.watch<T>()` looks up a provider **and subscribes** the current widget to it: the widget rebuilds whenever `T` calls `notifyListeners()`. `context.read<T>()` looks up the same provider **without subscribing**: it returns the current value once and never triggers a rebuild, so it is the right choice inside event handlers such as `onPressed` or `initState`.
:::

## 3. Provider in depth

Provider is a thin dependency-injection + state-notification toolkit built on `InheritedWidget`. You will write it in the exam; you may be asked why it is preferred.

### 3.1 What Provider gives you

| Problem without Provider | Provider's answer |
|---|---|
| Passing data through 5 constructors (prop drilling) | any widget calls `context.watch<Cart>()` |
| Knowing when to rebuild | `ChangeNotifier.notifyListeners()` → only watchers rebuild |
| Testing logic | the `ChangeNotifier` is a plain Dart class → unit test |
| Accessing the same instance across routes | provider sits above `MaterialApp`/`Navigator` |

### 3.2 Setup — four lines

```dart
import 'package:provider/provider.dart';

void main() {
  runApp(
    ChangeNotifierProvider(
      create: (_) => Cart(),           // created once; disposed by Provider
      child: const MyApp(),
    ),
  );
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});
  @override
  Widget build(BuildContext context) =>
      const MaterialApp(home: CartPage());
}
```

Several providers:

```dart
MultiProvider(
  providers: [
    ChangeNotifierProvider(create: (_) => Cart()),
    ChangeNotifierProvider(create: (_) => Auth()),
    Provider(create: (_) => ApiClient()),          // non-notifier dependency
  ],
  child: const MyApp(),
)
```

::: trap
**Where** the provider sits matters. It must be an **ancestor of every widget that uses it**. If you wrap the `home:` (`MaterialApp(home: ChangeNotifierProvider(...))`), the provider is above the page but **below** the `Navigator`, so new routes pushed on top will not find it → *“Could not find the correct Provider”*. Always wrap the whole `MaterialApp`: `ChangeNotifierProvider(child: MaterialApp(...))`. If a provider is created inside `build()`, it is recreated on every rebuild and its state resets.
:::

### 3.3 Consuming it — three styles

```dart
// 1. watch / read extension methods (most common)
class CartBadge extends StatelessWidget {
  const CartBadge({super.key});

  @override
  Widget build(BuildContext context) {
    final count = context.watch<Cart>().count;       // rebuilds when Cart notifies
    return Text('$count');
  }
}

// 2. Consumer (rebuilds only its builder, not the entire build method)
Consumer<Cart>(
  builder: (context, cart, child) {
    return Row(
      children: [
        child!,                           // pre-built once, never rebuilt
        Text('Total items: ${cart.count}'),
      ],
    );
  },
  child: const Icon(Icons.shopping_cart), // optional child passed to builder
)

// 3. Selector (rebuilds only when the selected value changes)
Selector<Cart, int>(
  selector: (context, cart) => cart.count,
  builder: (context, count, child) => Text('$count'),
)

// 4. The original form
final cart = Provider.of<Cart>(context);                  // listen: true (like watch)
final cart2 = Provider.of<Cart>(context, listen: false);  // like read
```

### 3.4 `watch` vs `read` — the rules

| | `context.watch<T>()` | `context.read<T>()` |
|---|---|---|
| Subscribes to changes? | **yes** | no |
| Triggers rebuild when notifier fires? | **yes** | no |
| Allowed where | **only inside `build()`** (or `didChangeDependencies`) | anywhere: `onPressed`, `initState`, `didChangeDependencies`, async callbacks |
| Use for | **displaying** state | **changing** state / calling methods |
| Error if misused | assertion: “Tried to use context.watch outside the build method” | none, but using it to display causes stale UI |

```dart
class CartPage extends StatelessWidget {
  const CartPage({super.key});

  @override
  Widget build(BuildContext context) {
    final count = context.watch<Cart>().count;   // READ for display: rebuilds
    return Scaffold(
      appBar: AppBar(title: Text('Cart ($count)')),
      body: const Center(child: Text('Your items')),
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          context.read<Cart>().add('Coffee');     // READ for action: no rebuild
        },
        child: const Icon(Icons.add),
      ),
    );
  }
}
```

::: why
Why is `watch` wrong inside `onPressed`? Because subscribing means “rebuild this widget when the data changes” — and a button callback is not part of building the widget, so there is nothing to rebuild. Provider asserts if you try. Why is `read` wrong for displaying? Because it never subscribes, so the text shows a snapshot and never updates when the data changes.
:::

::: memory
**watch = watch the screen change (in `build`). read = read it to act (in callbacks).**
:::

### 3.5 Rebuilds — what exactly happens on `notifyListeners()`

```dart
class CountPage extends StatelessWidget { ... }   // watches CountModel

// When notifyListeners() is called:
// 1. Every widget that called context.watch<CountModel>() in its build is marked dirty.
// 2. On the next frame, only those widgets' build methods run again.
// 3. Widgets that used read, or that do not touch CountModel, do not rebuild.
```

Verified behaviour: in a widget whose `build` printed “WatchView build” and a sibling button using `context.read`, tapping the button printed only `WatchView build` once — the button's widget did not rebuild.

::: exam
A Part B question may show a widget with `context.watch` in one child and `context.read` in another, then tap a button that calls `notifyListeners()`. The answer is: **the watcher rebuilds; the reader does not**; any text displayed via `read` stays stale.
:::

### 3.6 The notifier method (Part D skeleton)

This is the “complete the notifier method” item. The pattern never changes:

```dart
class TaskList extends ChangeNotifier {
  final List<String> _tasks = [];
  List<String> get tasks => List.unmodifiable(_tasks);

  // --- the pattern: change state, then notify ---
  void addTask(String title) {
    if (title.trim().isEmpty) return;       // optional validation
    _tasks.add(title.trim());               // 1. mutate the state
    notifyListeners();                      // 2. tell listeners to rebuild
  }

  void removeTask(int index) {
    if (index < 0 || index >= _tasks.length) return;
    _tasks.removeAt(index);
    notifyListeners();
  }

  void toggleTask(int index) {
    _tasks[index] = '[x] ${_tasks[index]}';
    notifyListeners();
  }
}
```

Fill-in-the-blank form:

```dart
class CounterModel extends ChangeNotifier {
  int _count = 0;
  int get count => _count;

  void increment() {
    _count________;
    ________();
  }

  void reset() {
    _count = 0;
    notifyListeners();
  }
}
```

Answer: `_count++` (or `_count = _count + 1`) and `notifyListeners`.

Rules that earn marks:

- Mutate the private field **first**, notify **second**. (Notifying before changing means listeners read the old value.)
- Call `notifyListeners()` in **every** method that changes what the UI displays. Forgetting it is the #1 “state changes but UI doesn't update” bug.
- Do **not** call `notifyListeners()` from the constructor, from `build()`, or after `dispose()`. ChangeNotifier throws *“A ChangeNotifier was used after being disposed”* if you notify after dispose.
- Do not expose the mutable list directly (`List<String> get tasks => _tasks;` lets callers mutate without notifying). Return `List.unmodifiable(_tasks)`.

### 3.7 Provider errors — and why they happen

| Error | Cause | Fix |
|---|---|---|
| `Error: Could not find the correct Provider<Cart> above this Consumer<Cart> Widget` (or above `WatchView`) | the provider is not an ancestor of this widget: missing, below the `MaterialApp`, in a different route, or created in a sibling branch | wrap the whole `MaterialApp` with the provider; ensure the same type `Cart` |
| Assertion: `context.watch<Cart>() called outside build` | `watch` used in a callback or `initState` | use `context.read<Cart>()` there |
| UI does not update when data changes | `read` used to display, or `notifyListeners()` not called | `watch` for display; notify in the notifier |
| UI resets when parent rebuilds | provider created inside `build()` | create it above, or in `create:` of a stable provider |
| `A ChangeNotifier was used after being disposed` | an async callback called `notifyListeners` after the provider was removed, or you called `dispose` yourself on a provider-owned notifier | don't dispose provider-owned notifiers; guard async work |
| `Provider<Cart>` vs `ChangeNotifierProvider<Cart>` confusion | using `Provider<Cart>` with a `ChangeNotifier` value is not the same thing | `Provider` exposes a value without listening; use `ChangeNotifierProvider` for notifiers |
| `Error: Could not find the correct Provider<Cart>` only on a pushed route | provider wrapped `home:` instead of `MaterialApp` | move the provider above `MaterialApp` |

::: trap
Wrapping the wrong thing is the most common student error:

```dart
// WRONG: provider below the Navigator — pushed routes cannot see it
MaterialApp(
  home: ChangeNotifierProvider(create: (_) => Cart(), child: const HomePage()),
)

// RIGHT: provider above MaterialApp — every route can see it
ChangeNotifierProvider(
  create: (_) => Cart(),
  child: MaterialApp(home: const HomePage()),
)
```
:::

## 4. Navigation

### 4.1 How `Navigator` works

`MaterialApp` creates a **`Navigator`** that owns a **stack of routes** (screens). Pushing puts a screen on top; popping removes it. The phone's back gesture/button pops automatically.

```text
        ┌──────────────┐
        │  DetailsPage │  ← top of stack (visible)
        ├──────────────┤
        │   HomePage   │
        └──────────────┘
        push() ↓   ↑ pop()
```

### 4.2 Anonymous routes — `MaterialPageRoute`

```dart
class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Home')),
      body: Center(
        child: ElevatedButton(
          onPressed: () {
            Navigator.push(
              context,
              MaterialPageRoute(builder: (context) => const DetailsPage()),
            );
          },
          child: const Text('Open details'),
        ),
      ),
    );
  }
}

class DetailsPage extends StatelessWidget {
  const DetailsPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Details')),
      body: Center(
        child: ElevatedButton(
          onPressed: () => Navigator.pop(context),    // go back
          child: const Text('Back'),
        ),
      ),
    );
  }
}
```

### 4.3 Returning a result — `await Navigator.push`

```dart
// Caller
onPressed: () async {
  final result = await Navigator.push<String>(
    context,
    MaterialPageRoute(builder: (_) => const PickColorPage()),
  );
  if (result != null) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('You picked $result')));
  }
},

// Picker page
Navigator.pop(context, 'Red');        // returns 'Red' to the caller
```

### 4.4 Named routes

Instead of building the page at each call site, register it once in `MaterialApp` and navigate by name.

```dart
class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      initialRoute: '/',
      routes: {
        '/': (context) => const HomePage(),
        '/about': (context) => const AboutPage(),
        '/profile': (context) => const ProfilePage(),
      },
    );
  }
}
```

```dart
Navigator.pushNamed(context, '/about');
Navigator.pushReplacementNamed(context, '/profile');   // replace current screen
Navigator.popAndPushNamed(context, '/profile');
```

This is exactly the pattern in your `navi` lab: `initialRoute: '/'`, `routes: { '/': ..., '/about': ... }`, `Navigator.pushNamed(context, '/about')`, and `Navigator.pop(context)` to return.

### 4.5 Route arguments

```dart
// Send
Navigator.pushNamed(context, '/about', arguments: 'John Doe');

// Receive in AboutPage.build
final args = ModalRoute.of(context)!.settings.arguments as String?;
Text('Hello, ${args ?? 'guest'}');
```

For typed, safer arguments use `onGenerateRoute`:

```dart
MaterialApp(
  onGenerateRoute: (settings) {
    if (settings.name == '/about') {
      final id = settings.arguments as int;
      return MaterialPageRoute(builder: (_) => AboutPage(id: id));
    }
    return null;   // falls through to routes / error
  },
  routes: { '/': (context) => const HomePage() },
)
```

Or pass arguments directly through the constructor of a page pushed with `MaterialPageRoute` — the simplest and type-safe way: `MaterialPageRoute(builder: (_) => AboutPage(title: 'About'))`.

### 4.6 Route errors (Part C)

| Problem | Cause | Fix |
|---|---|---|
| `Could not find a generator for route RouteSettings("/about", null)` | `Navigator.pushNamed(context, '/about')` but `'/about'` is not in `routes` / `onGenerateRoute` | register it in `MaterialApp.routes` (spelling exact) or use `MaterialPageRoute` |
| `Navigator operation requested with a context that does not include a Navigator` | calling `Navigator.push` with a `context` that is **above** `MaterialApp` (e.g. `runApp`-level or builder of MaterialApp) | use the context of a widget **inside** `home:`; for dialogs/`Scaffold.of` use a `Builder` |
| Nothing happens on back press | page was not pushed (e.g. `pushReplacement` removed home) or `pop` called on root route | check route stack; `pop()` on the last route does nothing |
| `type 'Null' is not a subtype of type 'String'` in a route | `arguments` is null or the wrong type | cast safely (`as String?`), pass a typed object |
| `setState() called after dispose()` after popping quickly | the page was awaiting something and the user left | `if (!mounted) return;` after `await` before `setState`/`context` |

::: exam
A typical Part C: the `routes` map has `'/about': (context) => const AboutPage()` and the button calls `Navigator.pushNamed(context, '/About')` (capital A). Name the error: *no route generator for `/About`*, because route names are case-sensitive. Or: the `routes` map is missing `'/about'` entirely.
:::

### 4.7 Navigation patterns: bottom bar, drawer, tabs, BottomAppBar

**Bottom navigation bar** — see §2.2 (ephemeral `_currentIndex` + `setState`; each page is in `body`). If a page has its own `Scaffold` with an `AppBar`, the outer `Scaffold` can still host the bottom bar.

**Drawer** — slides in from the left; `AppBar` automatically shows a hamburger icon when `Scaffold.drawer` is set.

```dart
Scaffold(
  appBar: AppBar(title: const Text('Drawer Demo')),
  drawer: Drawer(
    child: ListView(
      padding: EdgeInsets.zero,
      children: [
        const DrawerHeader(
          decoration: BoxDecoration(color: Colors.blue),
          child: Text('Menu', style: TextStyle(color: Colors.white, fontSize: 24)),
        ),
        ListTile(
          leading: const Icon(Icons.home),
          title: const Text('Home'),
          onTap: () {
            Navigator.pop(context);          // closes the drawer
            Navigator.pushNamed(context, '/');
          },
        ),
        ListTile(
          leading: const Icon(Icons.person),
          title: const Text('Profile'),
          onTap: () => Navigator.pop(context),
        ),
      ],
    ),
  ),
  body: ...,
)
```

To open a drawer from a button inside the body:

```dart
Builder(
  builder: (context) => ElevatedButton(
    onPressed: () => Scaffold.of(context).openDrawer(),   // context BELOW Scaffold
    child: const Text('Open menu'),
  ),
)
```

::: trap
`Scaffold.of(context)` fails with *“Scaffold.of() called with a context that does not contain a Scaffold”* if `context` is the `Scaffold`'s own `build` context (above it). Wrap the button in a `Builder` (or use a separate widget) so `context` is below the `Scaffold`. Alternatively, give the `Scaffold` a `GlobalKey<ScaffoldState>` and call `_scaffoldKey.currentState!.openDrawer()`.
:::

**Tabs** — `DefaultTabController` is the short way:

```dart
DefaultTabController(
  length: 3,
  child: Scaffold(
    appBar: AppBar(
      title: const Text('Tabs'),
      bottom: const TabBar(
        tabs: [Tab(text: 'One'), Tab(text: 'Two'), Tab(text: 'Three')],
      ),
    ),
    body: const TabBarView(
      children: [Center(child: Text('Page 1')), Center(child: Text('Page 2')), Center(child: Text('Page 3'))],
    ),
  ),
)
```

Manual controller (needed if you must know the index):

```dart
class _TabsState extends State<TabsPage> with SingleTickerProviderStateMixin {
  late final TabController _tabController = TabController(length: 3, vsync: this);

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(bottom: TabBar(controller: _tabController, tabs: const [Tab(text: 'A'), Tab(text: 'B'), Tab(text: 'C')])),
    body: TabBarView(controller: _tabController, children: const [Text('A'), Text('B'), Text('C')]),
  );
}
```

**BottomAppBar + docked FAB** — see Book 4 §9.1 (the pattern from the `commonw` lab). `BottomAppBar(shape: CircularNotchedRectangle())` + `floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked`.

## 5. Keys

Book 1 §7 introduced keys; this is the exam checklist.

### 5.1 What a key does

A key is an **identity tag** on a widget. When Flutter compares the new child widget with the old one it checks, in order:

```text
1. runtimeType the same?   no → destroy old element, create new (state lost)
2. key the same?           no → destroy old element, create new (state lost)
3. both same               → KEEP the element and its State, just update the widget
```

Without a key, children of a list are matched **by position**. When the order changes, the data moves but the elements (with their state: text typed, scroll position, animations, focus) stay at the same positions → state appears attached to the wrong item.

### 5.2 The key types

| Key | Identity based on | Use when |
|---|---|---|
| `ValueKey(value)` | a value (`==`) — id, name, index | list items with an id; reorderable lists |
| `ObjectKey(object)` | an object's identity | identity is an object instance |
| `UniqueKey()` | always different | you deliberately want a **new** state every time the widget is rebuilt (e.g. reset a form/widget) |
| `GlobalKey<T>()` | unique across the whole app; gives access to the element's `State` | `GlobalKey<FormState>` to validate a form; `GlobalKey<ScaffoldState>` to open a drawer; moving a widget between parents |
| `LabeledGlobalKey` | debug-named global key | debugging |

### 5.3 The classic Part C: missing key in a reorderable list

```dart
// BUG: reorder names -> the text controllers stay in position, so the typed text
// appears under the wrong name (or disappears) when the list is reordered.
Column(
  children: [
    for (final name in names) NameField(name: name),
  ],
)

// FIX: give each row a stable identity.
Column(
  children: [
    for (final name in names) NameField(key: ValueKey(name), name: name),
  ],
)
```

Or in a `ListView.builder`:

```dart
ListView.builder(
  itemCount: items.length,
  itemBuilder: (context, index) {
    final item = items[index];
    return ListTile(
      key: ValueKey(item.id),          // stable id, NOT the index
      title: Text(item.title),
    );
  },
)
```

::: trap
- **Don't use the index as key when the list reorders.** `ValueKey(index)` tells Flutter “position 0 is always identity 0”, which is exactly what you were trying to avoid. Use `ValueKey(item.id)`.
- **Don't create `GlobalKey()` or `UniqueKey()` inside `build()`** for a widget whose state you want to keep. A new key every build → the element is always recreated → state is lost every frame.
- **A `GlobalKey` cannot appear twice in the tree**: *“Duplicate GlobalKey detected in widget tree”*. Create it once as a `final` field of the `State`.
- Keys must be unique **among siblings** (not necessarily globally, except `GlobalKey`).
:::

### 5.4 The `GlobalKey<FormState>` pattern (memorise)

```dart
class _LoginFormState extends State<LoginForm> {
  final _formKey = GlobalKey<FormState>();   // created once, in the State

  void _submit() {
    if (_formKey.currentState!.validate()) {
      _formKey.currentState!.save();
      // ... use the values
    }
  }

  @override
  Widget build(BuildContext context) => Form(key: _formKey, child: ...);
}
```

::: def
A **key** is an identifier that tells Flutter which element a widget corresponds to when the children of a widget are rebuilt or reordered. Without a key, children are matched by position, so stateful children can keep the wrong state after the list changes; with a matching `ValueKey`, the element and its state move with the item. A `GlobalKey` is unique app-wide and can be used to reach another widget's `State` from outside, as with `GlobalKey<FormState>`.
:::
## 6. Forms and validation

### 6.1 The pieces

| Widget / class | Role |
|---|---|
| `Form` | groups fields; owns validation and saving through its `FormState` |
| `GlobalKey<FormState>` | lets you reach that `FormState` from your button |
| `TextFormField` | a `TextField` with `validator` and `onSaved` |
| `InputDecoration` | `labelText`, `hintText`, icons, borders, error text |
| `validator` | `String? Function(String?)` — returns `null` if valid, an error message if not |
| `onSaved` | `void Function(String?)` — called by `FormState.save()` |
| `autovalidateMode` | when validation runs automatically |

### 6.2 A complete, working form

```dart
class OrderForm extends StatefulWidget {
  const OrderForm({super.key});
  @override
  State<OrderForm> createState() => _OrderFormState();
}

class _OrderFormState extends State<OrderForm> {
  final _formKey = GlobalKey<FormState>();
  String? _item;
  int? _quantity;

  String? _validateItem(String? value) {
    if (value == null || value.trim().isEmpty) {
      return 'Item required';
    }
    return null;
  }

  String? _validateQuantity(String? value) {
    if (value == null || value.isEmpty) return 'Quantity required';
    final n = int.tryParse(value);
    if (n == null) return 'Enter a number';
    if (n <= 0) return 'At least order one item';
    return null;
  }

  void _submitOrder() {
    if (_formKey.currentState!.validate()) {     // runs every validator
      _formKey.currentState!.save();             // calls every onSaved
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Your order: ${_quantity}x $_item')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Form Demo')),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _formKey,
            autovalidateMode: AutovalidateMode.onUserInteraction,
            child: Column(
              children: [
                TextFormField(
                  decoration: const InputDecoration(
                    labelText: 'Item',
                    hintText: 'Coffee',
                  ),
                  validator: _validateItem,
                  onSaved: (value) => _item = value,
                ),
                TextFormField(
                  decoration: const InputDecoration(
                    labelText: 'Quantity',
                    hintText: '2',
                  ),
                  keyboardType: TextInputType.number,
                  validator: _validateQuantity,
                  onSaved: (value) => _quantity = int.tryParse(value ?? ''),
                ),
                const SizedBox(height: 20),
                ElevatedButton(
                  onPressed: _submitOrder,
                  child: const Text('Order'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
```

### 6.3 The validator pattern (Part D)

A validator **always returns `null` when the value is valid** and a **non-empty `String`** (the message shown under the field) when it is invalid.

```dart
String? _validateItemRequired(String? value) {
  return (value == null || value.trim().isEmpty) ? 'Item required' : null;
}
```

Four rules:

1. **Signature** must be `String? Function(String?)`. `TextFormField.validator` passes a nullable string (it can be `null` in some states).
2. **`null` means OK.** Returning `'OK'` or `''` is an error message (an empty message shows a red border with no text). Always `return null;`.
3. **Trim before checking.** `'   '` is not empty for `isEmpty` unless you trim.
4. **Check in order:** null/empty → format (`tryParse`) → range/business rule.

A grab-bag of validators you should be able to write from memory:

```dart
// required
String? requiredField(String? v) =>
    (v == null || v.trim().isEmpty) ? 'This field is required' : null;

// email (simple but accepted on exams)
String? email(String? v) {
  if (v == null || v.isEmpty) return 'Email required';
  final ok = RegExp(r'^[\w\.-]+@[\w\.-]+\.\w+$').hasMatch(v);
  return ok ? null : 'Enter a valid email';
}

// password minimum length
String? password(String? v) {
  if (v == null || v.length < 8) return 'At least 8 characters';
  return null;
}

// number and range
String? quantity(String? v) {
  if (v == null || v.isEmpty) return 'Quantity required';
  final n = int.tryParse(v);
  if (n == null) return 'Must be a number';
  if (n < 1 || n > 99) return 'Between 1 and 99';
  return null;
}

// confirm password
String? confirm(String? v, String original) =>
    v != original ? 'Passwords do not match' : null;

// phone
String? phone(String? v) {
  if (v == null || v.isEmpty) return 'Phone required';
  if (!RegExp(r'^\+?\d{9,13}$').hasMatch(v)) return 'Invalid phone number';
  return null;
}
```

### 6.4 Validation triggers, controllers and reset

| `AutovalidateMode` | Behaviour |
|---|---|
| `disabled` (default) | only runs when `_formKey.currentState!.validate()` is called |
| `always` | validates after every change and immediately on first build (errors show before the user types — often harsh) |
| `onUserInteraction` | validates a field after the user edits it, then re-validates as they type |
| `onUnfocus` | validates when the field loses focus |

```dart
// Read and set values directly with a controller
class _NameState extends State<NameForm> {
  final _nameController = TextEditingController();

  @override
  void dispose() {
    _nameController.dispose();          // always dispose controllers
    super.dispose();
  }

  // TextFormField(controller: _nameController, ...)
  // _nameController.text       -> current value
  // _nameController.clear()    -> reset
}

// Reset the whole form (fields go back to their initialValue)
_formKey.currentState!.reset();
```

Other `TextFormField` options worth knowing: `obscureText: true` (passwords), `keyboardType: TextInputType.emailAddress / number / phone / multiline`, `maxLines: 5`, `enabled: false`, `initialValue: 'Coffee'`, `onChanged: (v) {...}`, `onFieldSubmitted: (v) {...}`, `focusNode`.

::: trap
- `_formKey.currentState!` is nullable because the form might not be built yet. In a button callback it is safe; in `initState` it is null. If you get **“Null check operator used on a null value”** on `currentState!`, you are calling it too early or the `Form` is not actually attached to that key.
- `validate()` does **not** call `onSaved`. If your submit handler only calls `validate()` and then reads the variables set by `onSaved`, they will still be `null` — call `save()` too (or use a controller and read `controller.text`).
- A `TextEditingController` created inside `build()` is recreated every rebuild and leaks. Create it as a field of the `State` and dispose it.
- `TextFormField` gets its validation from its enclosing `Form`; without the `Form(key: _formKey)` ancestor, `validate()`/`save()` are never triggered.
:::

::: exam
Part D asks you to complete a validator, e.g.:

```dart
String? _validateItemCount(String value) {
  int? _valueAsInt = value.isEmpty ? 0 : ______________;
  return _valueAsInt == 0 ? 'At least order one item' : ______;
}
```
Answer: `int.tryParse(value)` and `null`. Note why the lab uses `tryParse`: if the user types `abc`, `tryParse` returns `null`, `null == 0` is `false`, so the lab's version would accept `abc` (a subtle bug you can mention); a stricter version checks `_valueAsInt == null || _valueAsInt == 0`.
:::

## 7. Testing — Part E and real life

### 7.1 The three levels

| Level | What it tests | Tool | Speed |
|---|---|---|---|
| **Unit test** | one function/class in isolation (no UI) | `test()` | milliseconds |
| **Widget test** | a widget tree: renders, taps, text entry, rebuilds | `testWidgets()` + `WidgetTester` | fast (simulated) |
| **Integration test** | the whole app on a real device/emulator | `integration_test` | slow |

Part E asks for **two test cases for a given function** — “unit or widget test with `expect`”. For a pure function (like `add`, `validateEmail`, `calculateTotal`), the answer is a **unit test**. For a function that returns or drives a widget, a widget test.

### 7.2 Anatomy of a unit test

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/src/cart_model.dart';

void main() {
  group('CartModel', () {
    late CartModel cart;

    setUp(() {                     // runs before every test
      cart = CartModel();
    });

    tearDown(() {                  // runs after every test
      cart.dispose();
    });

    test('starts empty', () {
      expect(cart.count, 0);
    });

    test('addItem increases the count', () {
      cart.addItem('Coffee');
      expect(cart.count, 1);
      expect(cart.items, contains('Coffee'));
    });
  });
}
```

- `test('description', () { ... })` — one behaviour per test.
- `expect(actual, matcher)` — throws a `TestFailure` if they do not match.
- `group('name', () { ... })` — organises related tests and shares `setUp`/`tearDown`.
- File name **must end in `_test.dart`** and live in `test/`.
- Run with `flutter test` (all) or `flutter test test/cart_test.dart` (one file).

### 7.3 Matchers you should know

| Matcher | Passes when |
|---|---|
| `equals(x)` / just `x` | `actual == x` (deep for collections) |
| `isTrue`, `isFalse`, `isNull`, `isNotNull` | obvious |
| `isA<Type>()` | `actual is Type` |
| `greaterThan(x)`, `lessThan(x)`, `greaterThanOrEqualTo(x)` | numeric comparison |
| `closeTo(3.14, 0.01)` | doubles within tolerance |
| `contains(x)` | string/list/map contains |
| `hasLength(n)` | length equals n |
| `isEmpty`, `isNotEmpty` | collections/strings |
| `isPositive`, `isNegative`, `isZero` | numbers |
| `throwsA(isA<FormatException>())` | the function throws |
| `returnsNormally` | no throw (use with `expect(() => f(), returnsNormally)`) |
| `predicate<T>((v) => ...)` | custom condition |

For functions that throw, the expectation takes a **closure**:

```dart
test('int.parse throws on invalid input', () {
  expect(() => int.parse('abc'), throwsFormatException);
  expect(() => current ~/ 0, throwsA(isA<IntegerDivisionByZeroException>()));
});
```

### 7.4 Anatomy of a widget test

```dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/main.dart';

void main() {
  testWidgets('counter starts at 0 and increments on tap', (tester) async {
    // 1. Build the widget under test in a widget tree
    await tester.pumpWidget(const MaterialApp(home: CounterPage()));

    // 2. Assert the initial UI
    expect(find.text('0'), findsOneWidget);

    // 3. Interact like a user
    await tester.tap(find.byIcon(Icons.add));
    await tester.pump();                            // rebuild one frame

    // 4. Assert the new UI
    expect(find.text('1'), findsOneWidget);
    expect(find.text('0'), findsNothing);
  });
}
```

**Finders** — how to locate a widget:

| Finder | Finds |
|---|---|
| `find.text('Hello')` | any `Text`/`RichText` containing exactly that string |
| `find.byType(ElevatedButton)` | widgets of that runtime type |
| `find.byIcon(Icons.add)` | an `Icon` with that icon data |
| `find.byKey(const ValueKey('add-btn'))` | a widget with that key (most robust) |
| `find.widgetWithText(ElevatedButton, 'Save')` | a button that contains that text |
| `find.descendant(of:, matching:)` | nested inside another finder |
| `find.byWidgetPredicate((w) => ...)` | custom condition |

**Common matchers:** `findsOneWidget`, `findsNothing`, `findsWidgets` (≥ 1), `findsNWidgets(n)`, `findsAtLeastNWidgets(n)`.

**Actions:**

```dart
await tester.tap(find.text('Save'));
await tester.longPress(find.byIcon(Icons.delete));
await tester.enterText(find.byType(TextFormField).first, 'Coffee');
await tester.drag(find.byType(ListView), const Offset(0, -300));
await tester.ensureVisible(find.text('Item 20'));
```

**Pumping — the part that confuses beginners:**

| Call | What it does |
|---|---|
| `await tester.pump()` | processes one frame (rebuilds dirty widgets) |
| `await tester.pump(const Duration(seconds: 1))` | advances fake time by 1 s, then a frame — needed for `Future.delayed`, timers, animations |
| `await tester.pumpAndSettle()` | pumps repeatedly until no more frames are scheduled (animation finished, `setState` from futures done) |
| `await tester.runAsync(() async { ... })` | runs real asynchronous work (real timers, I/O, HTTP) outside fake time |

::: trap
`testWidgets` runs inside a **fake async zone**: `Future.delayed(Duration(seconds: 1))` in your code does not complete by itself. Call `await tester.pump(const Duration(seconds: 1))` to move time forward. `pumpAndSettle()` **times out** if an animation never ends — e.g. an indeterminate `CircularProgressIndicator` spinning forever. In that case use `pump()` instead.
:::

**Reading widget properties and geometry:**

```dart
final text = tester.widget<Text>(find.text('Total'));
expect(text.style?.fontSize, 24);

final size = tester.getSize(find.byType(ElevatedButton));
expect(size.height, greaterThanOrEqualTo(48));

final topLeft = tester.getTopLeft(find.byKey(const ValueKey('card')));
expect(topLeft, const Offset(16, 16));
```

**Testing a form:**

```dart
testWidgets('empty order form shows validation errors', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: OrderForm()));

  await tester.tap(find.text('Order'));
  await tester.pump();

  expect(find.text('Item required'), findsOneWidget);
  expect(find.text('Quantity required'), findsOneWidget);
});

testWidgets('valid order shows confirmation', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: OrderForm()));

  await tester.enterText(find.byType(TextFormField).at(0), 'Coffee');
  await tester.enterText(find.byType(TextFormField).at(1), '2');
  await tester.tap(find.text('Order'));
  await tester.pump();

  expect(find.textContaining('Coffee'), findsWidgets);
  expect(find.text('Item required'), findsNothing);
});
```

**Testing with Provider:** wrap `pumpWidget` yourself and pass a `ChangeNotifierProvider.value` or a `create:` so you control the instance.

```dart
testWidgets('cart badge updates when item added', (tester) async {
  final cart = Cart();
  await tester.pumpWidget(
    ChangeNotifierProvider<Cart>.value(
      value: cart,
      child: const MaterialApp(home: CartPage()),
    ),
  );

  expect(find.text('0'), findsOneWidget);
  await tester.tap(find.byIcon(Icons.add));
  await tester.pump();
  expect(find.text('1'), findsOneWidget);
  addTearDown(cart.dispose);
});
```

**Testing a `ChangeNotifier` method (the Part D “notifier method”):**

```dart
test('addItem notifies listeners', () {
  final cart = Cart();
  int notifications = 0;
  cart.addListener(() => notifications++);

  cart.addItem('Coffee');

  expect(notifications, 1);
  expect(cart.count, 1);
});
```

**Testing asynchronous code:**

```dart
testWidgets('shows data after the future completes', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: DataPage()));

  expect(find.byType(CircularProgressIndicator), findsOneWidget);

  await tester.pump(const Duration(seconds: 1));   // advance fake time past Future.delayed

  expect(find.text('Loaded data'), findsOneWidget);
  expect(find.byType(CircularProgressIndicator), findsNothing);
});
```

### 7.5 Why tests fail — the usual suspects

| Failure message | Meaning | Fix |
|---|---|---|
| `Expected: exactly one matching candidate ... Actual: Found 0 widgets` | the finder found nothing: text differs (case, whitespace), widget not built yet, or wrong finder | `pump()` after the action; check the exact text; print the widget tree with `debugDumpApp()` |
| `Expected: exactly one matching candidate ... Actual: Found 2 widgets` | finder matched more than one (e.g. the label appears in a button and a snackbar) | use `.first`, `findsNWidgets(2)`, or a more specific finder/key |
| `pumpAndSettle timed out` | an endless animation/progress indicator or a loop of frames | use `pump()` with a duration, or stop the animation |
| `A Timer is still pending even after the widget tree was disposed` | code started a timer and never cancelled it | cancel timers in `dispose()`; or complete them with `pump(duration)` |
| `setState() called after dispose()` | async callback finished after the widget was removed | `if (!mounted) return;` |
| test passes alone, fails in the group | leaked global/static state or listeners from an earlier test | reset state in `setUp`/`tearDown`, dispose objects |
| `MissingPluginException` | a plugin (SharedPreferences, path_provider) called in a unit/widget test without a mock | use `SharedPreferences.setMockInitialValues({})`, or mock the channel |
| `The following assertion was thrown...` inside a widget test | the widget tree itself threw (layout, provider not found, null) | read the first assertion; it is the real bug, not the test |

### 7.6 What makes a good test answer (Part E)

Write two tests that cover **two different behaviours**:

1. **Happy path** — normal input → expected output.
2. **Edge / error case** — zero, empty, negative, boundary value, invalid input, or a thrown exception.

Use Arrange–Act–Assert. A complete answer for a function `double discount(double price, int percent)`:

```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('discount', () {
    test('applies the percentage to a normal price', () {
      // Arrange
      const price = 200.0;
      const percent = 10;
      // Act
      final result = discount(price, percent);
      // Assert
      expect(result, closeTo(180.0, 0.001));
    });

    test('returns the full price for 0 percent and throws on invalid percent', () {
      expect(discount(100.0, 0), 100.0);
      expect(() => discount(100.0, -5), throwsArgumentError);
      expect(() => discount(100.0, 150), throwsArgumentError);
    });
  });
}
```

::: exam
Marks in Part E are typically: correct test file/import (1), valid `test`/`expect` structure (1), meaningful test 1 with an assert (1), meaningful edge-case test 2 (1). You do **not** need to run the code; you need syntactically valid, logical tests. Always include at least one `expect` per test and make the second test **different** from the first.
:::

## 8. The debugging playbook

### 8.1 How to read a Flutter error

Every framework error has the same shape:

```text
════════ Exception caught by widgets library ════════════
The following assertion was thrown building Container (color: ...):
Cannot provide both a color and a decoration.                  ← 1. the message
'package:flutter/src/widgets/container.dart':                  ← 2. framework file (not yours)
Failed assertion: line 277 pos 10: 'color == null || decoration == null'
...
#2  new Container (package:flutter/src/widgets/container.dart:277:10)
#3  MyCard.build (package:my_app/src/my_card.dart:14:9)         ← 3. YOUR line: find it here
...
════════════════════════════════════════════════════════════
```

Read it in this order: **(a)** the message (first two lines), **(b)** the first stack frame that points to *your* file (`package:my_app/...`), **(c)** the widget being built. The framework frames are not your bug; they are where the check lives.

For layout errors the console also prints the whole widget tree with **“creator”** chains and the size constraints:

```text
The relevant error-causing widget was:
  Container Container:file:///.../my_card.dart:14:9
The overflowing RenderFlex has an orientation of Axis.horizontal.
The edge of the RenderFlex that is overflowing has been marked ...
constraints: BoxConstraints(w=360.0, h=600.0)
size: Size(360.0, 640.0)
```

`size` larger than `constraints` = overflow. `maxHeight: Infinity` = unbounded.

### 8.2 The six-step debugging routine

1. **Reproduce** the smallest possible case (one screen, one widget).
2. **Read the first error** (not the last; later errors are consequences).
3. **Locate your line** in the stack trace.
4. **State a hypothesis** (“the Row is giving the Text unbounded width”).
5. **Test the hypothesis** with the smallest change (wrap in `Expanded`; print the value; comment out half the tree).
6. **Fix and re-run everything** — not just the failing case.

### 8.3 Tools

| Tool | Use |
|---|---|
| `print()` / `debugPrint()` | quick value tracing (prefer `debugPrint` for long output; remove before submission) |
| `flutter analyze` | finds compile errors, null-safety problems, unused imports, lint issues before running |
| IDE breakpoints / `dart debug` | pause execution, inspect variables, step over/into |
| **Flutter DevTools — Widget Inspector** | select a widget on screen, see the widget tree, its render object, constraints and size |
| `debugDumpApp()`, `debugDumpRenderTree()` | print the widget/render tree from code |
| `debugPaintSizeEnabled = true` | draws layout boxes and padding on screen |
| Performance overlay (`flutter run --profile`) | see whether frames exceed 16 ms |
| Logs (`flutter logs`, VS Code Debug Console) | errors + prints from the device |

### 8.4 The runtime exception table

| Exception | Typical cause | Fix |
|---|---|---|
| `NoSuchMethodError` | calling a method that does not exist on `dynamic`, or calling `.length` on null in old code | correct the name; use typed variables |
| `TypeError` / `type 'Null' is not a subtype of type 'String'` | a `null` (often JSON or route argument) assigned to non-nullable | null-aware parsing, defaults, `as String?` |
| `RangeError (index)` | index ≥ length or negative | bounds check; use `length - 1` |
| `FormatException` | `int.parse` / `jsonDecode` on invalid input | `tryParse`, try/catch |
| `IntegerDivisionByZeroException` | `~/ 0` or `% 0` | guard the divisor |
| `LateInitializationError` | a `late` field read before assignment | initialise in `initState` / constructor |
| `StateError: Bad state: No element` | `.first`, `.single`, `.firstWhere` on an empty/unsuitable iterable | check `isEmpty`; use `firstWhere(..., orElse:)` |
| `ConcurrentModificationError` | adding/removing from a list while iterating it | iterate over a copy: `for (final x in [...list])` |
| `UnsupportedError` | `add` on a `const`/unmodifiable list, or a removed feature | remove `const`, return a modifiable copy |
| `StackOverflowError` | recursion without a base case | fix the base case |
| `setState() called after dispose()` | async completion after the screen closed | `if (!mounted) return;` |
| `A ChangeNotifier was used after being disposed` | `notifyListeners()` after dispose | cancel async work; check a disposed flag |
| `Multiple heroes that share the same tag` | two FABs/Heroes same tag | unique `heroTag` or `null` |

### 8.5 “It doesn't update” — the state debugging tree

```text
Data changed but screen did not?
├─ Is the value changed inside setState (or via a notifier that calls notifyListeners)?
│   └─ No  → the UI has no reason to rebuild. Fix: wrap the change.
├─ Does the widget that DISPLAYS the value use context.watch / Consumer?
│   └─ No  → it used read, or got the value once. Fix: watch for display.
├─ Is the provider ABOVE the widget that watches (and above MaterialApp for routes)?
│   └─ No  → "Could not find the correct Provider". Fix: move it up.
├─ Did the notifier method call notifyListeners()?
│   └─ No  → the object changed but nobody heard.
└─ Is the State object the same one (keys, provider created in build)?
    └─ No  → state is being recreated each frame. Fix: stable key / stable provider.
```

### 8.6 Async bug checklist

- [ ] Forgot `await` → you are handling a `Future` object instead of the value (`Instance of 'Future<...>'`).
- [ ] `await` inside `setState` closure — do the async work first, then `setState`.
- [ ] Touching `context` after `await` without `if (!mounted) return;` (lint: `use_build_context_synchronously`).
- [ ] `initState` marked `async` — it cannot be; start a separate `async` method and do not `await` in `initState`.
- [ ] Creating `TextEditingController` / `AnimationController` / `Timer` and not disposing/cancelling.
- [ ] `FutureBuilder` future created inside `build()` → refetches every rebuild.
- [ ] Not handling errors → unhandled exception, spinner forever.

## 9. Compact bridge: Chapters 5–7 essentials

Your stated exam stops at Chapter 4, but your lab and the sample paper touch these. Learn them at the level of “I know what it does and can write the basic form”.

### 9.1 Gestures (Chapter 6)

`GestureDetector` is an invisible widget that listens for gestures on its child:

```dart
GestureDetector(
  onTap: () => print('tap'),
  onDoubleTap: () => print('double tap'),
  onLongPress: () => print('long press'),
  onPanUpdate: (details) => print('moved by ${details.delta}'),
  onHorizontalDragUpdate: (details) => print('dx = ${details.delta.dx}'),
  onHorizontalDragEnd: (details) => print('stopped'),
  child: Container(width: 200, height: 200, color: Colors.teal),
)
```

- `details.delta` = movement since the last event; `details.localPosition` / `globalPosition` = where the pointer is.
- Dragging + `setState` → move a box (see the `DragDemo` in your `gesturedemo` lab: `_x = (_x + details.delta.dx).clamp(0.0, maxWidth - box).toDouble()`).
- **`InkWell`** gives a visible Material ripple on tap; it needs a `Material` ancestor (so inside a `Scaffold` it is fine) and clips properly only inside a `Material`. Use `InkWell` for tappable list items, `GestureDetector` for arbitrary gestures.
- **`Draggable<T>` + `DragTarget<T>`**: drag a widget onto a drop zone. `Draggable` has `data`, `feedback`, `child`; `DragTarget` has `onAcceptWithDetails`, `builder`.

### 9.2 JSON (Chapter 7)

```dart
import 'dart:convert';

final String raw = '{"id": 1, "name": "Coffee", "price": 3.5}';
final Map<String, dynamic> map = jsonDecode(raw);     // decode -> Map / List / num / String
print(map['name']);                                   // Coffee
final String back = jsonEncode(map);                  // encode -> String
```

- `jsonDecode` returns `dynamic`: a `Map<String, dynamic>`, a `List<dynamic>`, or primitives. Cast and null-check.
- Numbers: a JSON `1` decodes to `int`, `3.5` to `double`; `(map['price'] as num).toDouble()` is the safe way if it could be either.
- A model class with `fromJson` and `toJson`:

```dart
class Coffee {
  final int id;
  final String name;
  final double price;
  const Coffee({required this.id, required this.name, required this.price});

  factory Coffee.fromJson(Map<String, dynamic> json) => Coffee(
        id: json['id'] as int,
        name: json['name'] as String? ?? 'Unknown',
        price: (json['price'] as num?)?.toDouble() ?? 0.0,
      );

  Map<String, dynamic> toJson() => {'id': id, 'name': name, 'price': price};
}

// A list of objects from a JSON array
List<Coffee> coffees = (jsonDecode(rawList) as List)
    .map((e) => Coffee.fromJson(e as Map<String, dynamic>))
    .toList();
```

### 9.3 Dates (Chapter 7)

```dart
final now = DateTime.now();
final parsed = DateTime.parse('2026-12-19T08:30:00');     // ISO-8601
final d = DateTime(2026, 12, 19);
print(d.year); print(d.month); print(d.day);              // 2026 12 19
final diff = DateTime(2026, 12, 25).difference(DateTime(2026, 12, 19)); // Duration(days: 6)
print(diff.inDays);                                       // 6
print(d.toIso8601String());                               // 2026-12-19T00:00:00.000
```

- `DateTime` has no built-in formatter like `dd/MM/yyyy`; use `intl`'s `DateFormat('dd/MM/yyyy').format(date)` or `'${d.day}/${d.month}/${d.year}'`.
- **Sorting dates:** `DateTime` implements `Comparable`, so:
  ```dart
  dates.sort();                                   // oldest -> newest
  dates.sort((a, b) => b.compareTo(a));           // newest -> oldest
  dates.sort((a, b) => a.compareTo(b));           // explicit
  ```
  For a list of objects by date: `items.sort((a, b) => a.date.compareTo(b.date));`
- `DateTime.parse` throws `FormatException` on invalid strings — `DateTime.tryParse` returns `null`.

### 9.4 `FutureBuilder` (Chapter 7)

`FutureBuilder` is a widget that rebuilds as a `Future` goes from waiting to done.

```dart
class CoffeeList extends StatefulWidget {
  const CoffeeList({super.key});
  @override
  State<CoffeeList> createState() => _CoffeeListState();
}

class _CoffeeListState extends State<CoffeeList> {
  late final Future<List<Coffee>> _future;          // create the future ONCE

  @override
  void initState() {
    super.initState();
    _future = _loadCoffees();
  }

  Future<List<Coffee>> _loadCoffees() async {
    await Future.delayed(const Duration(seconds: 1));  // pretend network
    return const [Coffee(id: 1, name: 'Latte', price: 4.0)];
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<Coffee>>(
      future: _future,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return Center(child: Text('Error: ${snapshot.error}'));
        }
        final coffees = snapshot.data ?? [];
        return ListView.builder(
          itemCount: coffees.length,
          itemBuilder: (context, i) => ListTile(title: Text(coffees[i].name)),
        );
      },
    );
  }
}
```

| `snapshot` member | Meaning |
|---|---|
| `connectionState` | `none` (no future), `waiting` (running), `active` (stream with data, still open), `done` (finished) |
| `hasData` / `data` | completed successfully |
| `hasError` / `error` | completed with an error |
| `hasConnectionError` | connection-level error |

::: trap
Calling an API *inside `build()`* to create the future passed to `FutureBuilder` (e.g. `future: fetchData()`) starts a **new request on every rebuild** — every setState, every keyboard popup. Create the future in `initState` (or store it in a provider/model) and pass the stored future. This is a very common Part B/C question.
:::

### 9.5 Local persistence (Chapter 7) — the 10-second version

| Tool | What it stores | API |
|---|---|---|
| `shared_preferences` | tiny key-value pairs (settings, flags, strings, ints, bools) | `await SharedPreferences.getInstance()`, `getString`, `setString`, `getInt`, `setInt`, `remove` |
| JSON file (`path_provider` + `dart:io`) | a whole list of objects serialised with `jsonEncode` | `getApplicationDocumentsDirectory()`, `File(path).writeAsString(...)`, `readAsString()` |
| `sqflite` | relational tables | SQL |

```dart
final prefs = await SharedPreferences.getInstance();
await prefs.setString('username', 'Liya');
final name = prefs.getString('username') ?? 'Guest';
```

All of these are **asynchronous** (`await`), and all of them need mocking in widget tests.

## 10. Exam skeletons: the sample paper's C and D items

### 10.1 Part C — “a provider used wrongly”

```dart
// BUG 1: provider below MaterialApp's Navigator
MaterialApp(home: ChangeNotifierProvider(create: (_) => Cart(), child: const HomePage()))
// FIX
ChangeNotifierProvider(create: (_) => Cart(), child: MaterialApp(home: const HomePage()))

// BUG 2: watch inside onPressed
onPressed: () => context.watch<Cart>().add('Coffee')
// FIX
onPressed: () => context.read<Cart>().add('Coffee')

// BUG 3: read used to display, so the count never updates
final count = context.read<Cart>().count;
// FIX
final count = context.watch<Cart>().count;

// BUG 4: provider recreated on rebuild
@override
Widget build(BuildContext context) =>
    ChangeNotifierProvider(create: (_) => Cart(), child: const CartPage());
// FIX: move it to main()/above the widget that rebuilds

// BUG 5: forgetting notifyListeners
void add(String item) { _items.add(item); }
// FIX: add notifyListeners(); after the mutation
```

### 10.2 Part C — “a route”

```dart
// BUG 1: route not registered
MaterialApp(routes: {'/': (context) => const Home()})
Navigator.pushNamed(context, '/about');          // no '/about' in routes
// FIX: add '/about': (context) => const About()

// BUG 2: Navigator.of from a context above MaterialApp
// FIX: use the context inside a page (below MaterialApp), or a Builder

// BUG 3: expecting a result but not awaiting
Navigator.push(context, MaterialPageRoute(builder: (_) => const EditPage())); // result ignored
// FIX: final result = await Navigator.push<String>(...);

// BUG 4: argument read with wrong type
final id = ModalRoute.of(context)!.settings.arguments as int;  // was passed as String
// FIX: pass int, or parse: int.tryParse(args as String? ?? '')

// BUG 5: calling Navigator.pop on the root route — nothing happens
// FIX: only pop when there is something to pop (Navigator.canPop(context)), or use pushReplacement when the page should not stay
```

### 10.3 Part D — the three blanks

**(a) Notifier method**

```dart
class TodoList extends ChangeNotifier {
  final List<String> _todos = [];
  List<String> get todos => List.unmodifiable(_todos);

  void addTodo(String title) {
    if (title.trim().isEmpty) return;
    _todos.________(title.trim());
    ________();
  }
}
```
→ `add`, `notifyListeners`

**(b) Form validator**

```dart
String? _validateEmail(String? value) {
  if (value == null || value.________) return 'Email is required';
  final valid = RegExp(r'^[\w\.-]+@[\w\.-]+\.\w+$').hasMatch(value);
  return valid ? ________ : 'Enter a valid email';
}
```
→ `trim().isEmpty` (or `isEmpty`), `null`

**(c) Widget**

```dart
Scaffold(
  appBar: AppBar(title: const Text('Profile')),
  body: ________(                       // avoids the notch
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: ________(                  // vertical layout
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('Welcome', style: TextStyle(fontSize: 24)),
          const SizedBox(________: 16), // spacing
          ElevatedButton(
            ________: _save,            // tear-off
            child: const Text('Save'),
          ),
        ],
      ),
    ),
  ),
)
```
→ `SafeArea`, `Column`, `height`, `onPressed`

### 10.4 Part E — the reusable answer template

```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('myFunction', () {
    test('returns the expected result for a normal input', () {
      expect(myFunction(2, 3), 5);          // happy path
    });

    test('handles the edge case', () {
      expect(myFunction(0, 0), 0);          // edge case
      expect(() => myFunction(-1, 0), throwsArgumentError);  // error case (if applicable)
    });
  });
}
```

For a widget:

```dart
testWidgets('shows the greeting and responds to tap', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: GreetingPage()));
  expect(find.text('Hello'), findsOneWidget);
  await tester.tap(find.byType(ElevatedButton));
  await tester.pump();
  expect(find.text('Tapped'), findsOneWidget);
});
```

## 11. Recap

::: recap
- **Ephemeral state** = one widget, lives in `State`, `setState`. **App state** = shared/long-lived, lives in a `ChangeNotifier` above the widgets, changed through methods that call `notifyListeners()`.
- **Provider:** `ChangeNotifierProvider` above `MaterialApp`; `context.watch<T>()` in `build` (subscribes, rebuilds); `context.read<T>()` in callbacks (no subscribe); `Consumer` / `Selector` for partial rebuilds.
- **Provider errors:** not-found means the provider is not above the widget (or below `MaterialApp`); watch outside build asserts; missing `notifyListeners` means no update.
- **Navigation:** `Navigator` = stack of routes; `push(MaterialPageRoute(...))`, `pop(context[, result])`, `pushNamed` + `routes` map, `arguments` + `ModalRoute.of(context)!.settings.arguments`; `pushReplacement`; drawer + `Scaffold.of`; `DefaultTabController`/`TabBar`/`TabBarView`; bottom bar with ephemeral index.
- **Forms:** `Form(key: _formKey)` + `TextFormField(validator:, onSaved:)`; validator returns `null` or a message; `validate()` then `save()`; `autovalidateMode`; dispose controllers.
- **Keys:** identity for element matching; `ValueKey(item.id)` for reorderable lists; `GlobalKey<FormState>` for forms; never create in `build`; never duplicate.
- **Testing:** unit = `test` + `expect`; widget = `testWidgets` + `pumpWidget` + finders + `tap`/`enterText` + `pump`/`pumpAndSettle`; fake async needs `pump(duration)`; files end `_test.dart`; two tests = happy path + edge case.
- **Debugging:** read message → find your frame → hypothesise → minimal fix. Know the exception table. For “UI doesn't update” follow setState → watch → provider above → notify → stable state.
- **Bridge:** gestures (`GestureDetector`, `InkWell`), JSON (`jsonDecode`/`jsonEncode`, `fromJson`), dates (`DateTime`, `compareTo`, `sort`), `FutureBuilder` (create future once), persistence (`SharedPreferences`).
:::

## 12. Self-test

**Part A.**

1. Explain ephemeral state vs app state in two or three sentences.
2. Explain `context.watch` vs `context.read`.

**Part B — predict what rebuilds / what happens.**

3. A `CartPage` displays `context.watch<Cart>().count` and has a button whose `onPressed` calls `context.read<Cart>().add('x')`. You tap the button. Which widgets rebuild, and what does the count show?
4. Same code but the display line uses `context.read<Cart>().count`. What do you see after the tap?
5. A `List<NameField>` (stateful, owns a `TextEditingController`) is built with `for (final n in names) NameField(name: n)` and `names` is reversed. What is the visible bug and the one-line fix?

**Part C — find and fix.**

6. `MaterialApp(home: ChangeNotifierProvider(create: (_) => Cart(), child: HomePage()))` and a pushed `CartPage` calls `context.watch<Cart>()`. What error, and what is the fix?
7. `routes: {'/': (c) => Home(), '/about': (c) => About()}`; button calls `Navigator.pushNamed(context, '/About')`. What happens?
8. A `Form` has `TextFormField(validator: (v) => v.isEmpty ? 'Required' : 'OK')`. The user types “Coffee”. What does the field show when `validate()` runs?

**Part D — complete.**

9. Fill in the notifier method: `void remove(String item) { _items.________(item); ________(); }`
10. Write a validator `String? _validateQuantity(String? v)` that rejects empty, non-numeric, and “< 1”.

**Part E — write two tests.**

11. For `int countVowels(String s)`.
12. For a widget `GreetingPage` that shows “Hello” and a button that changes it to “Goodbye”.

::: answer
1. Ephemeral state belongs to a single widget and nothing else needs it — text field input, selected tab, animation — and it lives in the `State` object, changed with `setState`. App state is shared across widgets/screens or must outlive a screen — logged-in user, cart, order list — so it is kept outside the widget tree, typically in a `ChangeNotifier` provided with Provider, and changed through methods that call `notifyListeners()`. The rule: if another widget or another screen needs it, it is app state.
2. `context.watch<Cart>()` reads the provider **and subscribes** the widget, so it rebuilds whenever `Cart` calls `notifyListeners()` — used inside `build` for displaying state. `context.read<Cart>()` reads the instance **without subscribing** — used in callbacks such as `onPressed` and in `initState` to call methods, and never causes a rebuild.
3. Only widgets that called `context.watch<Cart>()` (the `CartPage` / its `Consumer`) rebuild. The count shows 1 (after `add` mutates and notifies).
4. Nothing changes: `read` did not subscribe, so the page does not rebuild and the old count stays on screen (the cart's internal count is 1, but the UI is stale).
5. The text typed in each field stays in the same screen position, so it now belongs to the wrong name (or appears under the new first name). Fix: give each field a stable key derived from the item, e.g. `NameField(key: ValueKey(n), name: n)`.
6. `Error: Could not find the correct Provider<Cart> above ...`: the provider is below `MaterialApp`'s `Navigator`, so pushed routes are not descendants of it. Wrap the whole `MaterialApp`: `ChangeNotifierProvider(create: (_) => Cart(), child: MaterialApp(home: HomePage()))`.
7. `Could not find a generator for route RouteSettings("/About", null)`: route names are case-sensitive and `'/About'` is not in `routes`. Change the call to `'/about'` (or add `'/About'`).
8. It shows the error **“OK”**, because any non-null string returned by a validator is treated as an error message. Fix: `v.isEmpty ? 'Required' : null`.
9. `remove`, `notifyListeners`.
10.
```dart
String? _validateQuantity(String? v) {
  if (v == null || v.trim().isEmpty) return 'Quantity is required';
  final n = int.tryParse(v);
  if (n == null) return 'Enter a valid number';
  if (n < 1) return 'Quantity must be at least 1';
  return null;
}
```
11.
```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('countVowels', () {
    test('counts vowels in a normal word', () {
      expect(countVowels('Flutter'), 2);       // u, e
      expect(countVowels('AEIOU'), 5);
    });

    test('returns 0 for an empty or consonant-only string', () {
      expect(countVowels(''), 0);
      expect(countVowels('rhythm'), 0);
    });
  });
}
```
12.
```dart
testWidgets('shows Hello and changes to Goodbye on tap', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: GreetingPage()));
  expect(find.text('Hello'), findsOneWidget);

  await tester.tap(find.byType(ElevatedButton));
  await tester.pump();

  expect(find.text('Goodbye'), findsOneWidget);
  expect(find.text('Hello'), findsNothing);
});
```
:::

Next: **Book 6 — Exercise Workbook** (drills per chapter with solutions), then **Book 7 — Mock Exams**.
