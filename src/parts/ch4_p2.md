## 6. `Column` and `Row` in detail

### 6.1 The two axes

- A **`Row`** arranges children left-to-right. Its **main axis is horizontal**; its **cross axis is vertical**.
- A **`Column`** arranges children top-to-bottom. Its **main axis is vertical**; its **cross axis is horizontal**.
- `mainAxisAlignment` works along the **main** axis; `crossAxisAlignment` works along the **cross** axis. They swap meaning between Row and Column.

```dart
Column(
  mainAxisAlignment: MainAxisAlignment.center,      // vertical: where the group sits
  crossAxisAlignment: CrossAxisAlignment.start,      // horizontal: each child's left/right alignment
  mainAxisSize: MainAxisSize.max,                   // fill the height (default) or .min to shrink
  children: [
    const Text('Title'),
    const SizedBox(height: 8),
    const Text('Subtitle'),
  ],
)
```

### 6.2 `mainAxisAlignment` (free space on the main axis)

| Value | `Row` (horizontal) | `Column` (vertical) |
|---|---|---|
| `start` (default) | packed left | packed top |
| `end` | packed right | packed bottom |
| `center` | centred as a group | centred as a group |
| `spaceBetween` | first at start, last at end, equal gaps between | same |
| `spaceAround` | equal space around each child | same |
| `spaceEvenly` | equal space between and before/after children | same |

```dart
Row(
  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
  children: const [
    ElevatedButton(onPressed: null, child: Text('Register')),
    ElevatedButton(onPressed: null, child: Text('Cancel')),
  ],
)
// Two buttons with equal gaps before, between and after them.
```

```text
start         [A][B][C]           center        [  A B C  ]
end                  [A][B][C]    spaceBetween  [A---B---C]
spaceAround   [ A  B  C ]         spaceEvenly   [ A  B  C ]
```

::: trap
`mainAxisAlignment` does nothing when there is no free space (children already fill the line, or the parent gave unbounded space). In a `Column` inside a `SingleChildScrollView`, the column is unbounded and shrinks to its children, so `mainAxisAlignment: center` has no visible effect.
:::

### 6.3 `crossAxisAlignment`

| Value | Meaning |
|---|---|
| `start` | align children to the left (Column) / top (Row) |
| `center` (default for Column/Row? default is `center` for Column, `center` for Row — but `start` feels natural) | centre on the cross axis |
| `end` | align to the right (Column) / bottom (Row) |
| `stretch` | force every child to fill the cross axis (needs bounded cross axis!) |
| `baseline` | align text baselines (Row) |

```dart
Column(
  crossAxisAlignment: CrossAxisAlignment.stretch,   // every child becomes full width
  children: [
    ElevatedButton(onPressed: () {}, child: const Text('Full-width button')),
    const SizedBox(height: 8),
    ElevatedButton(onPressed: () {}, child: const Text('Another')),
  ],
)
```

::: trap
`crossAxisAlignment: CrossAxisAlignment.stretch` inside an **unbounded** cross axis throws (you cannot stretch to infinity). And `Expanded` children ignore `crossAxisAlignment` on the main axis but obey it on the cross axis.

The default for `crossAxisAlignment` is `CrossAxisAlignment.center`. Text inside a `Row` looks vertically centred because of that; use `start` if you want the icon aligned to the top of a multi-line text.
:::

### 6.4 Where all the layout errors come from

**(a) The Row/Column is over-full → overflow**

```dart
Row(
  children: const [
    Icon(Icons.info),
    Text('This sentence is far too long to fit on one line next to the icon and it will overflow'),
  ],
)
```

```text
A RenderFlex overflowed by 283 pixels on the right.
```

The `Row` gives the `Text` **unbounded width**, so the `Text` takes its full single-line width, which is wider than the screen. Fixes, from best:

```dart
Row(
  children: const [
    Icon(Icons.info),
    Expanded(                       // 1. give the text the remaining width
      child: Text(
        'This sentence wraps nicely inside the remaining space instead of overflowing',
        maxLines: 2,                // 2. and let it clip with dots if still too long
        overflow: TextOverflow.ellipsis,
      ),
    ),
  ],
)
```

or `Flexible` (allows shrinking), or `SizedBox(width: 200)` if you really want a fixed width.

**(b) A vertically-scrolling widget inside a Column → unbounded height**

```dart
Column(
  children: [
    const Text('Header'),
    ListView(children: const [Text('A'), Text('B')]),   // wants infinite height
  ],
)
```

```text
Vertical viewport was given unbounded height.
```

A `Column` gives its children **unbounded height** along its main axis, and a `ListView` expands to fill whatever height it is given — infinite is impossible. Fix: make the ListView take a **finite** share:

```dart
Column(
  children: [
    const Text('Header'),
    Expanded(child: ListView(children: const [Text('A'), Text('B')])),  // finite = remaining height
  ],
)
```

or `SizedBox(height: 300, child: ListView(...))`. The same applies to `SingleChildScrollView`, `GridView`, `PageView`, `TabBarView` and any `Expanded`/`Spacer` inside a scroll view.

**(c) `Expanded` inside a scroll view**

```dart
SingleChildScrollView(
  child: Column(
    children: const [Expanded(child: Text('x'))],
  ),
)
```

```text
RenderFlex children have non-zero flex but incoming height constraints are unbounded.
```

Fix: remove `Expanded` (a scroll view already sizes to its content) or replace the whole thing with a `ListView`.

**(d) Forcing an infinite size**

`SizedBox(height: double.infinity)`, `Container(height: double.infinity)` or `width: double.infinity` inside a `Column`/`Row` that is unbounded on that axis:

```text
RenderConstrainedBox object was given an infinite size during layout.
```

`double.infinity` is only legal where the parent has a finite maximum on that axis (e.g. `width: double.infinity` inside a `Column` is fine because the Column's width is bounded; `height: double.infinity` inside a Column is not).

::: memory
**Unbounded error = “I was asked to fill infinite space.”** Find the widget that expands (ListView, Expanded, double.infinity) and give its parent a finite limit (`Expanded`, `SizedBox`). **Overflow = “my children are bigger than me.”** Wrap the eager child in `Expanded`/`Flexible`, or scroll.
:::

### 6.5 `Column` / `Row` and `mainAxisSize`

```dart
Column(
  mainAxisSize: MainAxisSize.min,   // shrink-wrap to the children's height
  children: const [Text('One'), Text('Two')],
)
```

The default is `MainAxisSize.max` — a `Column` fills the full height it is offered, which is why its `mainAxisAlignment` works. `MainAxisSize.min` is used when a Column is inside another Row/Column and should only take what it needs.

## 7. `Stack`, `Positioned`, and scrolling

### 7.1 `Stack`

A `Stack` paints its children **on top of each other**, in list order (last child is on top). Its size is the size of its largest non-positioned child (or the constraints if all children are positioned and it is bounded).

```dart
Stack(
  alignment: Alignment.center,
  children: [
    Container(width: 200, height: 200, color: Colors.teal.shade100),
    const Icon(Icons.star, size: 80, color: Colors.amber),   // on top, centred
    Positioned(
      right: 8,
      top: 8,
      child: Container(
        padding: const EdgeInsets.all(4),
        color: Colors.red,
        child: const Text('NEW', style: TextStyle(color: Colors.white)),
      ),
    ),
  ],
)
```

- `Positioned(left:, top:, right:, bottom:, width:, height:, child:)` places a child relative to the Stack's edges. It must be a **direct child** of the Stack.
- `Positioned.fill(child:)` stretches to all edges.

### 7.2 `SingleChildScrollView` and `ListView`

```dart
// Content that is known and small
SingleChildScrollView(
  padding: const EdgeInsets.all(16),
  child: Column(children: const [Text('A'), Text('B'), Text('C')]),
)

// A dynamic list — builds only visible items (lazy)
ListView.builder(
  itemCount: 100,
  itemBuilder: (context, index) => ListTile(title: Text('Item $index')),
)

// A small fixed list that we want to size itself inside a Column
Column(
  children: [
    const Text('Options'),
    Expanded(
      child: ListView(
        children: const [
          ListTile(leading: Icon(Icons.home), title: Text('Home')),
          ListTile(leading: Icon(Icons.search), title: Text('Search')),
        ],
      ),
    ),
  ],
)
```

::: trap
Putting `shrinkWrap: true` and `physics: const NeverScrollableScrollPhysics()` on a `ListView` inside a `Column` “fixes” the unbounded error but builds **every** item at once and breaks lazy loading — it is a performance trap, not the right fix. Use `Expanded` instead.
:::

## 8. Buttons

### 8.1 The button family

```dart
ElevatedButton(                  // filled, raised — the main action
  onPressed: () { print('tapped'); },
  child: const Text('Register'),
)

TextButton(                      // no background — secondary action
  onPressed: () {},
  child: const Text('Skip'),
)

OutlinedButton(                  // bordered, transparent
  onPressed: () {},
  child: const Text('Cancel'),
)

FilledButton(                    // Material 3 filled button
  onPressed: () {},
  child: const Text('Save'),
)

IconButton(                      // just an icon
  onPressed: () {},
  icon: const Icon(Icons.delete),
  tooltip: 'Delete',
)

ElevatedButton.icon(             // icon + label
  onPressed: () {},
  icon: const Icon(Icons.add),
  label: const Text('Add item'),
)

ElevatedButton(
  onPressed: null,               // DISABLED
  child: const Text('Cannot press'),
)
```

### 8.2 Enabled vs disabled — `onPressed: null`

This is the single most examined button fact.

| Code | Appearance | Tappable? | Why |
|---|---|---|---|
| `onPressed: () {}` | normal (coloured) | **yes** (does nothing) | a non-null callback exists |
| `onPressed: null` | greyed out | **no** | Material buttons are disabled when the callback is null |
| `onPressed: _handler` | normal | yes | tear-off of a method |
| `onPressed: _handler()` | compiles only if `_handler` returns a `void Function()` | calls now | **wrong** — calls at build time |

```dart
ElevatedButton(
  onPressed: isLoading ? null : _submit,     // classic "disable while loading"
  child: Text(isLoading ? 'Please wait...' : 'Submit'),
)
```

::: exam
A Part B question: “What does the screen show?” If one button has `onPressed: null`, say **it is greyed out/disabled and cannot be tapped**. If the callback is `() {}`, it is enabled but does nothing. Those two are different marks.
:::

### 8.3 Styling

```dart
ElevatedButton(
  onPressed: _submit,
  style: ElevatedButton.styleFrom(
    backgroundColor: Colors.teal,          // background colour (older: primary)
    foregroundColor: Colors.white,         // text/icon colour
    minimumSize: const Size(double.infinity, 48),   // full width, 48 high
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
    elevation: 0,
    padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
  ),
  child: const Text('Full-width button'),
)
```

## 9. `FloatingActionButton` and `BottomAppBar`

A `FloatingActionButton` (FAB) is the round button for the screen's primary action. In a `Scaffold` it is not part of `body`: you pass it to the `floatingActionButton:` slot, and `Scaffold` positions it.

```dart
Scaffold(
  appBar: AppBar(title: const Text('Counter')),
  body: const Center(child: Text('Body')),
  floatingActionButton: FloatingActionButton(
    onPressed: () {},
    tooltip: 'Add',                    // long-press tooltip
    backgroundColor: Colors.lightGreen,
    foregroundColor: Colors.white,
    shape: const CircleBorder(),       // default is a rounded rectangle in M3
    mini: false,                       // true = smaller FAB
    heroTag: 'add-fab',                // needed if more than one FAB is on screen
    child: const Icon(Icons.add),      // or a Text/any widget
  ),
  floatingActionButtonLocation: FloatingActionButtonLocation.endFloat, // default: bottom right
)
```

### 9.1 Locations and docking

`Scaffold`'s default is `FloatingActionButtonLocation.endFloat` — bottom-right, above the bottom bar. Common alternatives:

| Location | Where it sits |
|---|---|
| `endFloat` (default) | bottom-right, floating above the body |
| `centerFloat` | bottom-centre |
| `centerDocked` | bottom-centre, **docked into** a notched `BottomAppBar` |
| `startFloat` / `startDocked` | bottom-left variants |
| `endTop` | near the top-right (rare) |

A docked FAB with a notched bottom bar (this is the pattern in your `commonw` lab):

```dart
Scaffold(
  floatingActionButton: FloatingActionButton(
    onPressed: () {},
    child: const Icon(Icons.add),
  ),
  floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked,
  bottomNavigationBar: BottomAppBar(
    shape: const CircularNotchedRectangle(),   // the notch around the FAB
    notchMargin: 8.0,
    color: Colors.lightGreen.shade100,
    child: Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        IconButton(onPressed: () {}, icon: const Icon(Icons.menu)),
        Padding(padding: const EdgeInsets.only(right: 16), child: IconButton(onPressed: () {}, icon: const Icon(Icons.search))),
      ],
    ),
  ),
)
```

### 9.2 The FAB traps

- **Two FABs, same default `heroTag`** → during a route transition Flutter throws *“There are multiple heroes that share the same tag within a subtree”*. Fix: give each a distinct `heroTag: 'fab-1'`, `'fab-2'`, or `heroTag: null` to opt out of hero animation.
- **Only one FAB per Scaffold.** You cannot pass a list; if you need two, put the second inside `body` (e.g. in a `Stack`) with its own tag.
- **A FAB is not a `BottomNavigationBar` item** — don't add it to `items:`.

::: memory
**FAB = a Scaffold slot, not a body child.** If you put it in the body it scrolls away; if you put it in `floatingActionButton:` it floats above the body and animates into new routes.
:::

## 10. Images and assets (`AssetBundle`)

### 10.1 The asset pipeline in three steps

1. **Put the file in the project**, e.g. `assets/images/coffee.png`.
2. **Declare it in `pubspec.yaml`** under `flutter: assets:`:
   ```yaml
   flutter:
     uses-material-design: true
     assets:
       - assets/images/coffee.png
       - assets/images/logo.png
   ```
   or a whole directory:
   ```yaml
     assets:
       - assets/images/          # all files directly in this folder (not sub-folders)
   ```
3. **Use it** with `Image.asset('assets/images/coffee.png')` or `AssetImage`.

```dart
Image.asset(
  'assets/images/coffee.png',
  width: 120,
  height: 120,
  fit: BoxFit.cover,             // how to scale/crop inside the box
  alignment: Alignment.center,
  errorBuilder: (context, error, stackTrace) => const Icon(Icons.broken_image),
)

Image.network(
  'https://example.com/pic.jpg',
  loadingBuilder: (context, child, progress) =>
      progress == null ? child : const CircularProgressIndicator(),
)
```

### 10.2 `BoxFit` — the seven ways to fit an image

| `BoxFit` | Behaviour |
|---|---|
| `fill` (default) | stretch to fill the box, **distorts** aspect ratio |
| `cover` | scale to cover the box, crop the overflow (keeps proportions) — usual for thumbnails |
| `contain` | scale to fit entirely inside the box (keeps proportions, may leave gaps) |
| `fitWidth` | match the width, overflow clipped vertically |
| `fitHeight` | match the height, overflow clipped horizontally |
| `none` | don't scale; crop to the box |
| `scaleDown` | like `contain` but never enlarges (good for small icons) |

### 10.3 `AssetBundle`: what actually loads the file

Every asset is packaged into a **bundle** at build time. `AssetBundle` is the class that reads from it.

| API | What it gives you |
|---|---|
| `rootBundle` | global `AssetBundle` for the app's assets; usable anywhere (no `BuildContext`) |
| `DefaultAssetBundle.of(context)` | the bundle provided by the widget tree; the recommended one inside widgets because tests and nested apps can override it |
| `AssetBundle.loadString(key)` | the file's text as a `Future<String>` |
| `AssetBundle.load(key)` | raw `ByteData` (bytes) |
| `AssetImage(path)` | an image provider that loads from the bundle when painted |

```dart
import 'dart:convert';
import 'package:flutter/services.dart';        // rootBundle

Future<void> loadJson() async {
  final String raw = await rootBundle.loadString('assets/data.json');
  final Map<String, dynamic> data = jsonDecode(raw);
  print(data.keys);
}
```

```dart
// Inside a widget: pass context so the right bundle (and tests) work
class DataLoader extends StatelessWidget {
  const DataLoader({super.key});

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<String>(
      future: DefaultAssetBundle.of(context).loadString('assets/data.json'),
      builder: (context, snapshot) =>
          snapshot.hasData ? Text(snapshot.data!) : const CircularProgressIndicator(),
    );
  }
}
```

### 10.4 Resolution variants and why assets fail

- If you name the folder `assets/images/`, you can add `assets/images/2.0x/logo.png` and `3.0x/logo.png`; Flutter picks the right one for the screen's pixel density. In code you still write `assets/images/logo.png`.
- **Why `Unable to load asset` happens:** (1) the path is wrong, case-sensitive; (2) the file is not listed in `pubspec.yaml` (or the indentation is wrong); (3) the app was only hot-reloaded after adding the asset — assets are bundled at build time, so **restart** (or `flutter run` again); (4) you wrote `assets/images/logo.png` in code but declared only the folder with a typo.
- In widget tests, `Image.asset` may fail to find files unless the test bundle is set up; many tests use `find.byType(Image)` instead of loading real images.

::: trap
`Image.asset` needs a `String` path that **exactly** matches the `pubspec.yaml` entry. `assets/img/coffee_bean.png` ≠ `assets/img/Coffee_Bean.png`. Adding the folder `assets/img/` to pubspec picks up files directly inside it, but does **not** recurse into `assets/img/icons/`.
:::

::: def
**AssetBundle** is Flutter's interface for loading bundled resources (images, fonts, JSON, text) that were declared in `pubspec.yaml`. `rootBundle` is the app-wide bundle; `DefaultAssetBundle.of(context)` is the bundle available in the widget tree and is preferred inside widgets because it can be replaced in tests. Assets are read asynchronously, so loading returns `Future<String>` or `Future<ByteData>`.
:::

## 11. Checking orientation and building responsive layouts

Phones turn. Tablets fold. A layout that is good in portrait is often bad in landscape. Flutter gives you three tools; know which to use when.

### 11.1 `MediaQuery` — ask the window

```dart
@override
Widget build(BuildContext context) {
  final media = MediaQuery.of(context);
  final isPortrait = media.orientation == Orientation.portrait;
  final width = media.size.width;
  final height = media.size.height;
  final padding = media.padding;          // SafeArea uses this

  return isPortrait
      ? _buildPortrait()
      : _buildLandscape();
}
```

`MediaQuery.of(context)` rebuilds the widget whenever *any* media value changes (size, padding, brightness, text scale...). When you only need one value, use the specific accessor, which only subscribes to that value:

```dart
final isPortrait = MediaQuery.orientationOf(context) == Orientation.portrait;
final width = MediaQuery.sizeOf(context).width;
```

`Orientation` is `portrait` when height ≥ width, `landscape` otherwise.

### 11.2 `OrientationBuilder` — ask the parent box

```dart
OrientationBuilder(
  builder: (context, orientation) {
    return orientation == Orientation.portrait
        ? const Column(children: [Text('Top'), Text('Bottom')])
        : const Row(children: [Text('Left'), Text('Right')]);
  },
)
```

`OrientationBuilder` gives its child the parent's constraints and reports the orientation of **that box**, not the whole device. It rebuilds when its own box's orientation changes (for example a panel resized by a `Draggable`, or a split-screen window).

| | `MediaQuery.orientationOf(context)` | `OrientationBuilder` |
|---|---|---|
| Measures | the app window / device | the constraints given to this widget |
| Rebuilds when | device/window rotates | its available box changes shape |
| Good for | hiding the app bar in landscape, full-screen layouts | reusable widgets inside panels, split views |

### 11.3 `LayoutBuilder` — ask the actual width (the best responsive tool)

```dart
LayoutBuilder(
  builder: (context, constraints) {
    if (constraints.maxWidth < 600) {
      return const Column(children: [Text('Narrow: stacked')]);   // phone
    }
    return const Row(children: [Text('Wide: side by side')]);     // tablet/desktop
  },
)
```

Breakpoints by **width** are how real apps decide layout (600, 840, 1200 dp are Material's suggested breakpoints). `LayoutBuilder` is more precise than `OrientationBuilder` for this because a landscape phone is wide but short, and a split-screen tablet can be narrow.

### 11.4 A complete responsive example

```dart
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final isWide = constraints.maxWidth >= 600;
            final avatar = const CircleAvatar(radius: 40, child: Icon(Icons.person, size: 40));
            final info = Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: const [
                Text('Liya Tesfaye', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                Text('Flutter student'),
              ],
            );

            return Padding(
              padding: const EdgeInsets.all(16),
              child: isWide
                  ? Row(children: [avatar, const SizedBox(width: 16), Expanded(child: info)])
                  : Column(children: [avatar, const SizedBox(height: 12), info]),
            );
          },
        ),
      ),
    );
  }
}
```

::: exam
“How do you check orientation in Flutter?” → **`MediaQuery.of(context).orientation`** (or `MediaQuery.orientationOf(context)`) returns `Orientation.portrait` or `Orientation.landscape`. For a widget that responds to its own available space, use **`OrientationBuilder`** or **`LayoutBuilder`**. If the question asks for the *best* responsive approach, say `LayoutBuilder` with width breakpoints.
:::

::: trap
`MediaQuery.of(context)` in `build()` is fine, but calling it in `initState()` throws (dependencies not ready — Book 1 §8.5). Use `didChangeDependencies` or `MediaQuery.sizeOf` — wait, `sizeOf` is also a dependency lookup, so still not in `initState`. Call it in `build`.
:::

## 12. The widget error catalogue (Part C)

| Error message | Cause | Fix |
|---|---|---|
| `A RenderFlex overflowed by N pixels on the right/bottom` | Row/Column children exceed available space | wrap flexible child in `Expanded`/`Flexible`; add `maxLines`+`overflow`; scroll |
| `Vertical viewport was given unbounded height` | `ListView`/`GridView`/`SingleChildScrollView` inside a `Column` (unbounded height) | wrap in `Expanded` or `SizedBox(height:)` |
| `RenderFlex children have non-zero flex but incoming height constraints are unbounded` | `Expanded`/`Flexible`/`Spacer` inside a `Column` in a scroll view | remove the `Expanded` or constrain the height |
| `RenderConstrainedBox object was given an infinite size during layout` | `SizedBox(height: double.infinity)` in an unbounded axis | use a finite number or `Expanded` |
| `Cannot provide both a color and a decoration` | `Container(color:, decoration:)` | put colour inside `BoxDecoration` |
| `Incorrect use of ParentDataWidget` | `Expanded`/`Flexible`/`Positioned` not a direct child of `Row`/`Column`/`Stack` | make it direct, or use `Align`/`SizedBox` instead |
| `No Directionality widget found` / `RichText widgets require a Directionality widget ancestor` | text rendered outside `MaterialApp`/`WidgetsApp` | wrap in `MaterialApp` |
| `Unable to load asset: ...` | asset not declared, wrong path, or no restart | fix `pubspec.yaml`, restart |
| `There are multiple heroes that share the same tag` | two FABs (or Heroes) with the same `heroTag` on one route | unique `heroTag`, or `heroTag: null` |
| `BoxConstraints forces an infinite width` | e.g. `Row`/`Expanded` inside a horizontal scroll view with no finite width | give a finite width or remove the flex |
| `A RenderFlex ... unbounded` with `CrossAxisAlignment.stretch` | stretch in an unbounded cross axis | give the cross axis a bounded size |
| `RenderBox was not laid out` | a consequence of one of the above errors — not the root cause | fix the **first** error in the log |

::: exam
When several errors are printed, the **first** one is the cause; the rest (`RenderBox was not laid out`, `Null check operator used on a null value` during paint) are consequences. Part C answers should name the first error and the minimal fix.
:::

## 13. Part D skeletons — complete the widget

Cover the right-hand side, then check.

**(a) A bordered card with rounded corners and a shadow**

```dart
Container(
  padding: const EdgeInsets.all(16),
  decoration: BoxDecoration(
    color: Colors.white,
    borderRadius: BorderRadius.circular(12),
    border: Border.all(color: Colors.grey.shade300),
    boxShadow: const [
      BoxShadow(color: Colors.black26, blurRadius: 6, offset: Offset(0, 3)),
    ],
  ),
  child: const Text('Card title'),
)
```

**(b) A row: icon, flexible text, trailing button**

```dart
Row(
  children: [
    const Icon(Icons.coffee),
    const SizedBox(width: 12),
    const Expanded(
      child: Text(
        'Freshly roasted coffee beans delivered every week',
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
      ),
    ),
    TextButton(onPressed: () {}, child: const Text('View')),
  ],
)
```

**(c) A full-screen column that never goes under the notch**

```dart
Scaffold(
  body: SafeArea(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('Welcome', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
          const SizedBox(height: 24),
          ElevatedButton(onPressed: () {}, child: const Text('Sign in')),
          const SizedBox(height: 12),
          OutlinedButton(onPressed: null, child: const Text('Continue (disabled)')),
        ],
      ),
    ),
  ),
)
```

**(d) Mixed-style text on one line**

```dart
RichText(
  text: TextSpan(
    text: 'Total: ',
    style: const TextStyle(fontSize: 16, color: Colors.black87),
    children: const [
      TextSpan(text: '150 ETB ', style: TextStyle(fontWeight: FontWeight.bold)),
      TextSpan(text: '(incl. VAT)', style: TextStyle(color: Colors.grey)),
    ],
  ),
)
```

**(e) One screen, two layouts**

```dart
OrientationBuilder(
  builder: (context, orientation) {
    return orientation == Orientation.portrait
        ? const Column(children: [Expanded(child: Text('Portrait top')), Expanded(child: Text('Portrait bottom'))])
        : const Row(children: [Expanded(child: Text('Landscape left')), Expanded(child: Text('Landscape right'))]);
  },
)
```

## 14. Recap

::: recap
- **Constraints:** parent sets `BoxConstraints`; child picks a size inside them; parent positions the child. Tight / loose / unbounded.
- **Row/Column:** main axis = direction of layout; non-flex children are unbounded on it; `Expanded` (tight) / `Flexible` (loose) split the remaining space by `flex`; `mainAxisAlignment`, `crossAxisAlignment`, `mainAxisSize`; `Spacer` = empty `Expanded`.
- **Overflow** = children bigger than the parent → wrap in `Expanded`/`Flexible`, clip text, or scroll. **Unbounded** = asked to fill infinite space → give a finite parent (`Expanded`, `SizedBox`).
- **Container:** padding inside, margin outside, `decoration` for anything visual; never `color` + `decoration`; no child + no size fills the parent; `alignment` makes it fill.
- **Text:** style, `textAlign`, `maxLines`, `overflow`; inherits `DefaultTextStyle`. **RichText:** `TextSpan` tree; does not inherit theme style; `Text.rich` does.
- **SafeArea:** pads by `MediaQuery.padding` so content avoids notch/status bar/home indicator.
- **Buttons:** `onPressed: null` → disabled; `() {}` → enabled, no-op; `ElevatedButton`, `TextButton`, `OutlinedButton`, `FilledButton`, `IconButton`.
- **FAB:** passed to `Scaffold.floatingActionButton`; `floatingActionButtonLocation`; `heroTag` must be unique if more than one; `centerDocked` + `BottomAppBar(shape: CircularNotchedRectangle())`.
- **Assets:** file → list in `pubspec.yaml` → `Image.asset` / `AssetImage`; `AssetBundle` loads (`rootBundle`, `DefaultAssetBundle.of(context)`); missing entry/path/restart = `Unable to load asset`.
- **Orientation:** `MediaQuery.orientationOf`, `OrientationBuilder` (local box), `LayoutBuilder` (best for responsive breakpoints).
:::

## 15. Self-test

**Part A.**

1. What is `SafeArea` for and when do you use it?
2. What is `RichText` and how is it different from `Text`?
3. What is an `AssetBundle`?

**Part B — predict the screen or the error.**

4.
```dart
Container(color: Colors.red)
```
placed directly as `Scaffold.body` — how big is the red area?

5.
```dart
Container(color: Colors.red, child: const Text('Hi'))
```
as `Scaffold.body` — how big is the red area?

6.
```dart
Column(
  children: [
    const Text('Title'),
    ListView(children: const [Text('a'), Text('b')]),
  ],
)
```
What happens? Give two different fixes.

7.
```dart
Row(
  children: const [
    Icon(Icons.star),
    Text('Welcome to the Mobile Application Development course'),
  ],
)
```
What do you see? Give the fix.

8.
```dart
ElevatedButton(onPressed: null, child: const Text('Save'))
```
Is the button tappable? Why?

9.
```dart
Column(
  mainAxisAlignment: MainAxisAlignment.spaceBetween,
  children: const [Text('A'), Text('B')],
)
```
inside `Scaffold.body` (full height) — where are A and B?

10. A `Row` has `children: [Expanded(flex: 1, ...), Expanded(flex: 3, ...)]` in a 400 px-wide screen. How wide is each?

**Part C — find the error and fix it.**

11.
```dart
Container(
  width: 100,
  height: 100,
  color: Colors.white,
  decoration: BoxDecoration(
    borderRadius: BorderRadius.circular(12),
    color: Colors.blue,
  ),
)
```

12.
```dart
Column(
  children: [
    const Text('Notes'),
    Expanded(
      child: SingleChildScrollView(child: Column(children: const [Text('one')])),
    ),
  ],
)
```
inside a `SingleChildScrollView` on the outside — name the error and the fix.

13.
```dart
RichText(
  text: TextSpan(
    text: 'Hello ',
    children: [TextSpan(text: 'world', style: TextStyle(color: Colors.blue))],
  ),
)
```
inside a `MaterialApp` with a dark background. What is wrong with the first span’s style?

**Part D — complete the code.**

14. Fill the blanks: a `Row` where the middle text takes all remaining space and clips with `...` after 1 line.
```dart
Row(children: [
  const Icon(Icons.info),
  ________(child: Text('Long text here', maxLines: 1, ________: TextOverflow.ellipsis)),
])
```
15. Fill the blanks: a `Container` with rounded corners and a shadow, no colour conflict.
```dart
Container(
  padding: const EdgeInsets.all(12),
  decoration: ________(
    color: Colors.white,
    borderRadius: ________.circular(16),
    boxShadow: const [BoxShadow(color: Colors.black26, blurRadius: 8, ________: Offset(0, 4))],
  ),
  child: const Text('Card'),
)
```

::: answer
1. `SafeArea` wraps content in padding equal to the system intrusions (`MediaQuery.padding`) — status bar, notch, home indicator — so the content is not hidden behind them. Use it around the body content of screens that draw to the screen edges; `Scaffold` with an `AppBar` already handles the top.
2. `RichText` renders text built from `TextSpan`s, each with its own style, so one paragraph can mix colours, weights and sizes. Unlike `Text`, it is low-level and does **not** inherit `DefaultTextStyle`, so the root span needs its own style (`Text.rich` fixes that).
3. `AssetBundle` is the interface Flutter uses to load bundled assets (images, JSON, fonts) declared in `pubspec.yaml`. `rootBundle` is the global bundle; `DefaultAssetBundle.of(context)` is the bundle from the widget tree that you should use inside widgets.
4. The whole body: with no child and no width/height, the Container expands to the maximum allowed size.
5. Only the area of the text (plus nothing else): with a child and no size/alignment, the Container shrinks to fit the child.
6. Error: `Vertical viewport was given unbounded height` — the Column gives the ListView infinite height. Fixes: wrap the ListView in `Expanded`, or in `SizedBox(height: 300)`.
7. A yellow-and-black overflow stripe: `A RenderFlex overflowed by N pixels on the right`. The Row gives the Text unbounded width so it draws on one long line. Fix: wrap the `Text` in `Expanded` (optionally with `maxLines`/`overflow`).
8. No. A null `onPressed` makes Material buttons disabled (greyed out).
9. `A` at the very top, `B` at the very bottom, with the free space between them (`spaceBetween`).
10. The 400 px is split 1:4 and 3:4 → the first gets **100 px** and the second **300 px**.
11. `color` and `decoration` cannot both be set. Remove `color: Colors.white` and keep the colour inside `Decoration` (it is already there as `Colors.blue`).
12. `RenderFlex children have non-zero flex but incoming height constraints are unbounded` (the outer scroll view makes the outer Column unbounded, so `Expanded` has no finite height). Fix: drop the outer `SingleChildScrollView` (the inner one already scrolls), or remove the `Expanded` and use a `SizedBox(height:)`.
13. The root `TextSpan` has no `style`. `RichText` does not merge `DefaultTextStyle`, so the first span uses the default text style and may be invisible on a dark background. Fix: give the root `TextSpan` a `TextStyle(color: ..., fontSize: ...)` or use `Text.rich`.
14. `Expanded`, `overflow`.
15. `BoxDecoration`, `BorderRadius`, `offset`.
:::

Next: **Book 5 — Exam Skills**, where the widgets meet state, routes, forms, keys and tests — the tools behind Parts C, D and E of your sample paper.
