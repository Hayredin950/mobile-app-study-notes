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
