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
