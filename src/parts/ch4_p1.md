---
title: "Chapter 4 — Using Common Widgets"
subtitle: "SafeArea, Container, Text, RichText, Row, Column, buttons, FloatingActionButton, assets and orientation — plus the layout rules that explain every overflow error you will ever meet."
kicker: "Book 4 · Chapter 4"
covermeta: |
  **Exam topics:** basic widgets · SafeArea · Container · Text · RichText · Column · Row · Buttons · FloatingActionButton · AssetBundle · checking orientation<br>
  **Paper parts:** B (predict the screen, layout), C (layout errors — very common), D (complete the widget)
coverbox: |
  This is the last chapter in the exam coverage, and the one where Part B and Part C questions are most concrete: given this widget tree, what appears, what overflows, or what is wrong? Learn the constraint rules first; every answer follows from them.
boxhead: "What you will be able to do"
---

# Chapter 4 — Using Common Widgets

Chapter 1 gave you the tree. Chapter 3 gave you the language. This chapter gives you the widgets you will actually write in the exam — and the **layout model** that lets you predict what they do before running them.

## 1. What the exam asks from this chapter

| Topic | Typical question | Part |
|---|---|---|
| Basic widgets | What does this widget do? Which widget for X? | A, D |
| SafeArea | Why does content hide under the notch/status bar? | A, B |
| Container | What happens with `color` + `decoration`? Size of an empty Container? | B, C |
| Text | Output/screen; styling; overflow and wrapping | B, D |
| RichText | Difference from `Text`; predict styled output | A, B |
| Column / Row | Alignment, main/cross axis, overflow, Expanded/Flexible | **B, C** |
| Buttons | Disabled vs enabled (`onPressed: null`) | B, C |
| FloatingActionButton | Where it goes, `heroTag`, placement with BottomAppBar | B, C |
| AssetBundle | How assets are declared and loaded; why loading fails | A, C |
| Checking orientation | `MediaQuery.orientation`, `OrientationBuilder`, `LayoutBuilder` | A, B, D |

## 2. How to read any Flutter widget constructor

Every widget call is the same shape:

```dart
Container(                       // the widget (a constructor call)
  width: 200,                    // a named parameter
  height: 100,
  color: Colors.teal,
  child: const Text('Hello'),    // most widgets take ONE child
)
```

Three facts to keep in mind:

1. **Widgets are immutable descriptions.** Writing `Container(...)` does not create a box on screen; it creates a description of one. `build()` returns descriptions.
2. **Arguments are named** (Chapter 3 §7.1). Order does not matter in the call; the names do.
3. **Most widgets take exactly one `child`.** Layout widgets that take many children use `children: [...]` — `Column`, `Row`, `Stack`, `ListView`, `Wrap`, `BottomNavigationBar.items`.

| Widget family | Takes | Examples |
|---|---|---|
| Single-child presentational | `child:` | `Container`, `Padding`, `Center`, `SafeArea`, `SizedBox`, `Align` |
| Single-child layout | `child:` | `Expanded`, `Flexible`, `Positioned`, `SingleChildScrollView` |
| Multi-child | `children:` | `Column`, `Row`, `Stack`, `ListView`, `Wrap` |
| Skeleton / role widgets | named slots (`appBar:`, `body:`, `floatingActionButton:`, `drawer:`) | `Scaffold` |
| App-level | `home:`, `routes:`, `theme:` | `MaterialApp` |

::: exam
A Part D “complete the widget” task is almost always about the **named parameters**: `mainAxisAlignment`, `crossAxisAlignment`, `padding`, `decoration`, `onPressed`, `fit`, `maxLines`, `overflow`. Learn the exact spelling of those (case-sensitive: `crossAxisAlignment`, not `crossAxisAlignment`).
:::

## 3. Layout: the rules that explain every error

Before the widgets, the model. Flutter layout is one repeated conversation between every parent and child:

1. **The parent passes constraints DOWN** — a `BoxConstraints(minWidth, maxWidth, minHeight, maxHeight)` saying what sizes the child may be.
2. **The child picks a size inside those constraints** (and lays out its own children the same way).
3. **The parent tells the child where to sit** — and the parent then reports its own size to *its* parent.

```text
   PARENT                                    CHILD
   "you may be between          ───────►     "I will be 120 × 40"
    80 and 360 wide,                          (within the limits)
    and 0 to 600 tall"         ◄───────
   "I place you at x=40, y=0"
```

That is the whole of Flutter layout: **C**onstraints down, **S**izes up, **P**arents set **p**osition.

### 3.1 The three constraint shapes

| Name | What it looks like | Typical source | What the child does |
|---|---|---|---|
| **Tight** | min == max (e.g. `width: 100..100`) | `Scaffold` body, `SizedBox(width: 100)`, `Expanded` | has **no choice** — must be exactly that size |
| **Loose** | min = 0, max = finite | `Center`, `Align`, `Container` without size | may be **anything up to** the max |
| **Unbounded** | max = infinity | inside a `Row`/`Column` main axis, inside a scroll view | must **decide its own size**; cannot “fill” infinity |

Most layout errors are one of two sentences:

- *“I was told to fill infinite space”* → **unbounded** error (`Vertical viewport was given unbounded height`, `RenderFlex children have non-zero flex but incoming height constraints are unbounded`, `RenderConstrainedBox object was given an infinite size`).
- *“I needed more room than the max I was given”* → **overflow** (`A RenderFlex overflowed by N pixels on the right/bottom`).

### 3.2 A worked example

```dart
Scaffold(
  body: Center(                 // gives the child LOOSE constraints (0..screen)
    child: Container(           // no width/height, no alignment, has child
      color: Colors.teal,
      child: const Text('Hi'), // Text asks for its natural size
    ),
  ),
)
```

1. `Scaffold` gives `Center` **tight** screen-size constraints.
2. `Center` gives `Container` **loose** constraints (0..width, 0..height).
3. `Container` has a child and no size/alignment → it **shrinks to the child**.
4. `Text('Hi')` reports its natural size, say 14 × 16.
5. `Container` reports 14 × 16 (plus any padding). `Center` places it in the middle.

Now remove the child: `Container(color: Colors.teal)` with no child and no size. Step 3 changes: with nothing inside, `Container` **expands to the largest size allowed** → fills the screen. Same widget, completely different size, because of constraints.

::: keyidea
A `Container` with **no child and no width/height** fills its parent. A `Container` **with a child** wraps that child. A `Container` with `alignment` set **fills the parent and positions the child**. This single rule explains most “why is my box the whole screen?” questions.
:::

### 3.3 How `Row` and `Column` distribute space

A `Row` lays children horizontally (main axis = horizontal, cross axis = vertical); a `Column` does the same vertically.

| Step | `Row` / `Column` behaviour |
|---|---|
| 1. Main axis | Children are laid out one after another. Non-flex children are given **unbounded** main-axis constraints (they take their natural size). |
| 2. Flex children (`Expanded`, `Flexible`) | Space left over after the non-flex children is divided among them by `flex` (default 1). `Expanded` gets it **tight**; `Flexible` gets it **loose**. |
| 3. Cross axis | Children receive the parent's cross-axis constraints (tight if the parent's are tight unless `crossAxisAlignment` says otherwise). |
| 4. Own size | Main axis: as large as allowed if `mainAxisSize.max` (default) or as small as the children if `.min`. Cross axis: the larger child (unless stretched). |
| 5. Positioning | Remaining main-axis space is given to `mainAxisAlignment`; each child's cross-axis position comes from `crossAxisAlignment`. |

```dart
Row(
  mainAxisAlignment: MainAxisAlignment.spaceBetween, // horizontal distribution
  crossAxisAlignment: CrossAxisAlignment.center,     // vertical alignment
  children: const [
    Icon(Icons.home),
    Text('Home'),
    Icon(Icons.star),
  ],
)
```

`mainAxisAlignment` only has an effect when there is **free space** on the main axis. That is why it seems to “do nothing” inside a `Column` whose height is unbounded or inside a `Row` that is completely full.

### 3.4 `Expanded` vs `Flexible`

```dart
Row(
  children: [
    Expanded(flex: 1, child: Container(color: Colors.red, height: 50)),
    Expanded(flex: 2, child: Container(color: Colors.blue, height: 50)),
  ],
)
// The red box gets 1/3 of the width, the blue box 2/3.
```

| Widget | Fit | Child size | Use when |
|---|---|---|---|
| `Expanded(flex: n)` | **tight** | forced to fill its share | you want the child to take all remaining space |
| `Flexible(flex: n)` | **loose** | up to its share, may be smaller | you want a child to wrap text or shrink if it needs to |

`Spacer()` is shorthand for `Expanded(child: SizedBox.shrink())` — it eats space to push its siblings to the edges.

::: trap
`Expanded` and `Flexible` must be **direct children of `Row`, `Column` or `Flex`**. Putting an `Expanded` inside a `Container` inside a `Column` throws *“Incorrect use of ParentDataWidget”*.
:::

## 4. Basic widgets, one by one

### 4.1 `Text`

```dart
Text(
  'Hello, Flutter!',              // the string (required)
  style: const TextStyle(
    fontSize: 22,
    fontWeight: FontWeight.bold,
    color: Colors.blue,
    fontStyle: FontStyle.italic,
    letterSpacing: 1.5,
    decoration: TextDecoration.underline,
  ),
  textAlign: TextAlign.center,    // start | center | end | justify
  maxLines: 2,                    // limit lines
  overflow: TextOverflow.ellipsis,// cut with "..." instead of the yellow stripe
  softWrap: true,                 // wrap to next line (default true)
)
```

- **Where does the default look come from?** `Text` merges its `style` with the nearest **`DefaultTextStyle`** (provided by `MaterialApp`, `Scaffold`, `AppBar`, etc.). That is why a `Text` without any `style` still has the theme's font size and colour. If you set a `style`, it overrides only the properties you mention.
- **Alignment only works when the `Text` has more width than its text.** A `Text` inside a `Center` takes the whole width? No — `Text` reports its natural width unless constrained; in a `Column` with `crossAxisAlignment: stretch` it stretches and then `textAlign` is visible.
- **Overflow:** by default, text that does not fit is clipped and Flutter paints yellow-and-black stripes in debug. Fix by giving it room (`Expanded`) or telling it how to clip (`maxLines` + `overflow`).

```dart
// Inside a Row, long text needs Expanded or it overflows the row
Row(
  children: [
    const CircleAvatar(child: Text('A')),
    const SizedBox(width: 8),
    Expanded(
      child: Text(
        'A very long description that should wrap onto several lines instead of overflowing',
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
      ),
    ),
  ],
)
```

::: trap
`textOverflow` is **not** a parameter of `Text`; it is `overflow:`. And `fontWeight` takes `FontWeight.bold` (or `FontWeight.w600`), not a number.
:::

### 4.2 `RichText` and `TextSpan`

`RichText` paints text made of several differently styled pieces. A **`TextSpan`** is a piece of text with a style and optional child spans; children **inherit** their parent's style and merged changes.

```dart
RichText(
  text: TextSpan(
    text: 'Your order: ',
    style: const TextStyle(fontSize: 18, color: Colors.black),
    children: [
      TextSpan(text: '2 x Coffee', style: const TextStyle(fontWeight: FontWeight.bold)),
      TextSpan(text: '  =  ', style: const TextStyle(color: Colors.grey)),
      TextSpan(
        text: '\$6.00',
        style: const TextStyle(color: Colors.green, fontWeight: FontWeight.bold),
      ),
    ],
  ),
)
```

`Text.rich` is the convenient version:

```dart
Text.rich(
  TextSpan(
    text: 'Hello ',
    children: [
      TextSpan(text: 'bold', style: TextStyle(fontWeight: FontWeight.bold)),
      TextSpan(text: ' and '),
      TextSpan(text: 'red', style: TextStyle(color: Colors.red)),
    ],
  ),
)
```

| | `Text('...')` | `Text.rich(TextSpan)` | `RichText(text: TextSpan)` |
|---|---|---|---|
| Single style | yes | — | — |
| Multiple styles | — | yes | yes |
| Inherits `DefaultTextStyle`? | **yes** | **yes** | **no** — you must provide style/direction |
| Handles tap on a span | — | yes (`TapGestureRecognizer`) | yes |
| When to use | 95 % of the time | mixed style, one text flow | low-level, custom painting contexts |

::: trap
A `RichText` without an explicit `style` on its root `TextSpan` does **not** pick up the theme's text style — its text may render white-on-white or with the platform default. Use `Text.rich` when you want theme inheritance, or give the root span a full `TextStyle`.
:::

Clickable span:

```dart
Text.rich(
  TextSpan(
    text: 'By continuing you agree to ',
    children: [
      TextSpan(
        text: 'the Terms',
        style: const TextStyle(color: Colors.blue, decoration: TextDecoration.underline),
        recognizer: TapGestureRecognizer()..onTap = () {
          // open terms
        },
      ),
    ],
  ),
)
```

### 4.3 `Container`

The all-in-one box: size, background, border, radius, shadow, padding, margin, alignment.

```dart
Container(
  width: 220,
  height: 120,
  margin: const EdgeInsets.only(bottom: 12),   // space OUTSIDE
  padding: const EdgeInsets.all(16),            // space INSIDE
  alignment: Alignment.center,
  decoration: BoxDecoration(
    color: Colors.white,
    borderRadius: BorderRadius.circular(12),
    border: Border.all(color: Colors.grey.shade300),
    boxShadow: const [
      BoxShadow(color: Colors.black26, blurRadius: 6, offset: Offset(0, 3)),
    ],
    gradient: const LinearGradient(colors: [Colors.white, Colors.teal]),
  ),
  child: const Text('Profile card'),
)
```

| Property | Effect |
|---|---|
| `width`, `height` | ask for that size (clamped by parent constraints) |
| `padding` | inside: pushes the child away from the border |
| `margin` | outside: empty space around the box |
| `alignment` | positions the child; **setting it makes the Container expand to fill available space** |
| `color` | shortcut for `decoration: BoxDecoration(color: color)` |
| `decoration` | `BoxDecoration`: colour, gradient, border, radius, shadow, background image |
| `constraints` | `BoxConstraints` to limit size instead of fixed width/height |
| `clipBehavior` | clip the child to the decoration's shape |
| `transform` | `Matrix4` rotation/scale/perspective |

::: trap
**`color` and `decoration` are mutually exclusive.** This crashes with:
`Cannot provide both a color and a decoration. ... To use both a color and other decoration properties, set the color in the BoxDecoration instead.`
Fix:
```dart
Container(
  decoration: BoxDecoration(
    color: Colors.teal,
    borderRadius: BorderRadius.circular(8),
  ),
)
```
:::

`BoxDecoration` essentials:

```dart
decoration: BoxDecoration(
  color: Colors.amber,
  borderRadius: BorderRadius.circular(16),          // rounded corners
  border: Border.all(color: Colors.black, width: 2),
  gradient: LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Colors.orange, Colors.red],
  ),
  boxShadow: const [
    BoxShadow(color: Colors.black38, blurRadius: 8, spreadRadius: 1, offset: Offset(2, 4)),
  ],
  shape: BoxShape.circle,      // circle (with color) — cannot be combined with borderRadius
)
```

### 4.4 `Padding`, `Center`, `Align`, `SizedBox`, `Divider`, `Icon`, `Spacer`

```dart
Padding(
  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8), // or .all(16), .only(left: 8)
  child: const Text('Padded'),
)

Center(child: const Text('Middle of available space'))

Align(
  alignment: Alignment.bottomRight,
  child: const Text('bottom right'),
)

const SizedBox(height: 20)                 // empty space; also SizedBox(width: 20)
const SizedBox(height: 20, child: Text('fixed-height box')),

const Divider(thickness: 1.5, color: Colors.grey, indent: 16, endIndent: 16),
const Icon(Icons.star, size: 32, color: Colors.amber),
const Spacer(),                            // Expanded(child: SizedBox()) inside Row/Column
```

- **`Center`** is `Align(alignment: Alignment.center)`.
- **`SizedBox`** without a child is the idiomatic spacer; with a child it forces that child's width/height.
- **`Divider`** needs a bounded width (inside a `Column` cross axis it gets the column's width — fine).
- **`EdgeInsets`** is how Flutter spells padding/margin: `.all(v)`, `.symmetric(horizontal:, vertical:)`, `.only(left:, top:, right:, bottom:)`, `.fromLTRB(l, t, r, b)`.

### 4.5 `Expanded` and `Flexible` in practice

```dart
Column(
  children: [
    const Text('Header'),
    const SizedBox(height: 8),
    Expanded(                 // takes ALL remaining height
      child: ListView(children: const [Text('A'), Text('B')]),
    ),
    const Text('Footer'),     // stays pinned at the bottom
  ],
)
```

`Expanded` is the standard fix for *“Vertical viewport was given unbounded height”* and *“RenderFlex overflowed”*. Later in this chapter you will meet both errors again.

## 5. `SafeArea`

A phone screen has a **status bar / notch** at the top, a **home indicator** at the bottom, and sometimes rounded corners or cutouts on the sides. Flutter's UI draws edge-to-edge, so without help your content can appear **under** the clock or behind the notch.

`SafeArea` inserts padding equal to the parts of the screen that are obscured, then lays out its child inside the remaining area.

```dart
Scaffold(
  body: SafeArea(
    child: Container(
      color: Colors.teal.shade50,
      child: const Center(child: Text('Nothing hides under the notch')),
    ),
  ),
)
```

- **Where do the numbers come from?** `MediaQuery.of(context).padding` — the insets reported by the OS (top for the status bar, bottom for the home indicator, left/right in landscape on notched phones).
- `Scaffold` + `AppBar` already handles the top inset for the app bar; you still wrap bodies that extend behind system UI (especially when `extendBodyBehindAppBar: true`, or full-screen images at the top of the body).
- In widget tests the insets are zero, so `SafeArea` adds nothing — this is why “it worked in the test / it worked on my phone” confusion happens.

```dart
SafeArea(
  minimum: const EdgeInsets.all(16),     // at least this much even with zero insets
  top: true, bottom: true, left: true, right: true,  // choose sides
  maintainBottomViewPadding: false,
  child: ...,
)
```

::: def
**SafeArea** is a widget that wraps its child in padding equal to the system intrusions (status bar, notch, home indicator) reported by `MediaQuery`, so content is not hidden behind them. It is needed because Flutter paints behind the system UI; `Scaffold`'s `AppBar` handles the top for you, while body content should be wrapped. In tests the insets are zero, so it has no visible effect.
:::

::: trap
Putting a coloured `Container` **outside** `SafeArea` makes the colour extend under the status bar (sometimes wanted), while text **inside** stays visible. Putting `SafeArea` inside the `Container` leaves the colour edge-to-edge and pads the content. Decide which one you want — exam questions show both.
:::
