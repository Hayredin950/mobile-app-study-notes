---
title: "Chapter 1 — Introducing Flutter"
subtitle: "Why cross-platform exists, what Flutter actually is, how its three trees work, and the exact lifecycle order you will be asked to reproduce."
kicker: "Book 1 · Chapter 1"
covermeta: |
  **Exam topics:** defining Flutter · widgets and elements · widget lifecycle events · StatelessWidget and StatefulWidget lifecycle · the widget tree<br>
  **Paper parts:** A (definitions), B (rebuilds), C (keys), D (lifecycle skeleton)
coverbox: |
  By the end of this book you can explain Flutter's architecture in three sentences, draw the widget/element/render tree from memory, and list every lifecycle callback in order — with the reason each one exists.
boxhead: "What you will be able to do"
---

# Chapter 1 — Introducing Flutter

::: def
**Flutter** is an open-source UI toolkit from Google that builds apps for mobile, web and desktop from a single Dart codebase. It compiles that code to native machine code and draws every pixel itself with its own rendering engine, instead of calling the operating system's widgets. That is why the same app looks and behaves the same on every platform.
:::

That is the answer to “Define Flutter” in Part A. The rest of this chapter explains every phrase in it, so that you can rebuild the definition yourself instead of memorising it.

## 1. What the exam asks from this chapter

| Topic in the coverage list | What they can ask | Where it is here |
|---|---|---|
| Introducing / defining Flutter | Part A: define Flutter; compare native, web and cross-platform | §2–§3 |
| Widgets and elements | Part A: widget vs element vs render object; Part B: what happens on rebuild | §6–§7 |
| Understanding widget lifecycle events | Part D: put lifecycle calls in order; Part C: wrong call in the wrong place | §8 |
| StatelessWidget and StatefulWidget lifecycle | Part B: trace prints; Part A: why `State` is separate from `StatefulWidget` | §8 |
| Understanding the widget tree | Part B: which subtree rebuilds; Part C: missing/duplicate key | §7, §9 |

## 2. The problem Flutter was invented to solve

Before Flutter, if you wanted an app on iPhone **and** Android you had three options. You will be asked to compare them, so learn the trade-off, not just the names.

### Option 1 — Native

You write two separate apps: Swift/Objective-C with UIKit or SwiftUI for iOS, Kotlin/Java with the Android SDK for Android.

- **Good:** the fastest possible performance, full access to every device feature, and the UI feels exactly like the platform.
- **Bad:** two codebases, two teams, two test suites. A bug fixed on iOS must be fixed again on Android. The two apps drift apart over time.

### Option 2 — Web / hybrid

You write one web app (HTML + CSS + JavaScript) and either run it in a browser or wrap it in a thin native shell — a **WebView** — so it can be installed like an app. Cordova and Ionic work this way.

- **Good:** one codebase, web developers can build it, instant updates.
- **Bad:** the app is really a browser page. Scrolling, gestures and animations feel “not quite native”, heavy UI stutters, and access to the camera, Bluetooth or sensors is limited and inconsistent.

### Option 3 — Cross-platform toolkit

One codebase, compiled for each platform. This is the family Flutter belongs to. There are two sub-styles:

| Sub-style | Example | How the UI is drawn | Consequence |
|---|---|---|---|
| **Bridge-based** | React Native | JavaScript logic calls real native components through a bridge | Near-native look, but the bridge costs performance and the UI still differs per platform |
| **Compiled + own renderer** | **Flutter** | Dart is compiled to native code; Flutter paints every pixel with Skia/Impeller | Identical UI everywhere and native speed, but the app does not automatically inherit platform look |

::: keyidea
Flutter's radical decision is that it **ignores the platform's widgets completely**. A Flutter button is not a `UIButton` on iOS and an `android.widget.Button` on Android — it is pixels painted by Flutter's own engine. This is why “if it looks right on one platform, it looks right on all of them”.
:::

::: def
**Comparing the three approaches (model Part A answer).** Native apps are written separately per platform: best performance and deepest device access, but double the cost. Web/hybrid apps run one web codebase inside a browser or WebView: cheapest to build, but slower and less native-feeling. Cross-platform toolkits keep one codebase and compile it per platform; Flutter goes further by drawing its own UI, so performance and appearance are identical everywhere.
:::

::: memory
**N**ative = **N**ice but **N**ot **N**egotiable (two codebases).<br>
**W**eb = **W**rapped browser. **C**ross-platform = **C**ompiled once, **C**onsistent everywhere.
:::

## 3. What Flutter is, precisely

| Fact | Detail |
|---|---|
| Made by | Google, open source (BSD licence) |
| Announced | 2017; version 1.0 in **December 2018** |
| Language | **Dart** (also from Google) |
| Platforms | iOS, Android, web, Windows, macOS, Linux |
| Rendering | its own engine — historically **Skia**, now **Impeller** on mobile |
| Compilation | **AOT** for release, **JIT** for debug (this powers hot reload) |
| Package repository | **pub.dev** |
| Used by | Google, Alibaba, BMW, eBay, and many startups |

The two halves of the name matter:

- **Flutter (the framework)** — the Dart libraries you write against: `material.dart`, `widgets.dart`, `cupertino.dart`.
- **Flutter (the engine)** — the C++ program that turns your widget descriptions into pixels.

### Why Dart?

Dart was chosen because it can do two things that most languages cannot do at the same time:

1. **AOT compile** to fast native machine code for release (no interpreter, no JavaScript bridge).
2. **JIT compile** during development, which is what makes **hot reload** possible — new code is injected into the running Dart VM in under two seconds while the app keeps its state.

Dart is also object-oriented with C-style syntax (familiar from Java/C#/JS), has sound null safety, `async`/`await`, and an isolate-based concurrency model that keeps heavy work off the UI thread.

::: exam
A common Part A question is “why does Flutter use Dart?”. The two-word answer is **AOT + JIT**: AOT gives release performance, JIT gives hot reload. Add “and there is no bridge, because the UI is drawn by Flutter itself”.
:::

## 4. How Flutter runs your app: the three layers

Flutter is built as a stack. You only ever touch the top layer, but exam questions love the middle one.

```text
┌─────────────────────────────────────────────────────────────┐
│  FLUTTER FRAMEWORK            (Dart)                        │
│  material · cupertino · widgets · rendering · animation      │
│  gestures · foundation                                       │
├─────────────────────────────────────────────────────────────┤
│  FLUTTER ENGINE               (C++)                         │
│  Skia / Impeller rasterizer · text layout (HarfBuzz, ICU)    │
│  Dart runtime · animation ticker · 60/120 fps loop           │
├─────────────────────────────────────────────────────────────┤
│  PLATFORM EMBEDDER            (Java/Kotlin, Swift/ObjC, C++)│
│  creates the rendering surface · delivers input · lifecycle  │
└─────────────────────────────────────────────────────────────┘
                     ▲                        │
                     │   PLATFORM CHANNELS    ▼
              camera · GPS · Bluetooth · filesystem
```

**Platform embedder.** The thin native layer that plugs Flutter into the operating system. It creates the drawing surface (OpenGL/Vulkan/Metal), forwards touch and keyboard events, and manages the app lifecycle. Written in Kotlin/Java on Android, Swift/Objective-C on iOS, C++ on desktop.

**Engine.** The C++ core. It rasterises graphics, lays out text, runs the Dart VM, and drives the frame loop. It is platform-agnostic — it does not know or care which OS it is on, which is exactly why the output is identical everywhere.

**Framework.** The Dart code you write against. It turns your widgets into render objects, handles gestures, animations and theming.

**Platform channels.** The escape hatch. When you need the camera or a fingerprint sensor, Dart sends an asynchronous message over a `MethodChannel` (request → response) or `EventChannel` (a stream of events) to native code. This is how Flutter gives native access without giving up one codebase.

::: why
Why does the layering matter? Because it explains Flutter's two headline claims. **Consistency:** the framework and engine are identical on every platform, so only the thin embedder changes. **Performance:** your Dart code is compiled ahead of time to machine code and painted by a C++ engine — there is no JavaScript bridge and no interpreter in the release build.
:::

## 5. Everything is a widget — and the UI is declarative

### 5.1 Everything is a widget

In Flutter, a button is a widget, a colour is not (it is a value), but **padding is a widget**, **centering is a widget**, **a gesture detector is a widget**, and **a whole screen is a widget**. There is no separate “markup language” and no visual designer file: your UI *is* Dart code.

That uniformity is what makes composition work. You build a complex screen the way you build a sentence: small pieces nested inside bigger pieces.

```dart
// A screen is just widgets nested inside widgets.
Scaffold(
  appBar: AppBar(title: const Text('Hello')),
  body: const Center(
    child: Padding(
      padding: EdgeInsets.all(16),
      child: Text('Hello, Flutter!'),
    ),
  ),
);
```

`Center` is a widget. `Padding` is a widget. Even the `Text` is a widget. Each one does exactly one job.

### 5.2 Declarative, not imperative

| Imperative (old style) | Declarative (Flutter) |
|---|---|
| “Find the label, set its text to 5.” | “Given `count == 5`, the label says 5.” |
| You mutate the UI by hand | You rebuild the description; Flutter diffs it |
| Easy to get out of sync | UI is always a function of state |

In Flutter you never write `label.setText('5')`. You write `Text('$count')` inside `build()`, and when `count` changes you call `setState`, which schedules a rebuild. Flutter then compares the new description with the old one and updates only what changed.

::: keyidea
**UI = f(state).** Everything else in this course — `setState`, Provider, `notifyListeners`, `FutureBuilder` — is a different way of saying “the state changed, please run `f` again”.
:::

::: trap
Because `build()` is called again and again, it must be **pure**: no network calls, no `setState`, no changing global variables, no creating controllers. If you do work in `build`, it happens on every frame and your app will misbehave in ways that look random.
:::

## 6. Widget, Element and RenderObject

This is the single most examined idea in Chapter 1. Learn it as three sentences, then as a diagram, then as code.

::: def
A **widget** is an immutable configuration object that describes part of the UI — what to draw, not where or how big. An **element** is the long-lived object that mounts a widget into the tree, remembers its position and (for stateful widgets) owns its `State`; `BuildContext` is literally an element. A **render object** performs layout, painting and hit-testing, so it is the only one of the three that knows actual sizes and positions.
:::

### 6.1 Why three objects instead of one?

Imagine rebuilding the whole UI on every keystroke. If widgets did layout and painting themselves, every rebuild would destroy and recreate everything — slow, and all state would be lost. So Flutter splits the job:

| Object | Lifetime | Cost | Job |
|---|---|---|---|
| **Widget** | recreated constantly (every rebuild) | tiny — a few fields | describe the UI |
| **Element** | lives as long as the widget stays in the tree | medium — tree links, state | hold state, manage lifecycle, decide whether to update or recreate |
| **RenderObject** | lives as long as the element | heavy — layout, paint | measure, place, paint, hit-test |

A rebuild creates new **widgets** (cheap), but Flutter **reuses the elements and render objects** whenever the new widget has the same type and key. That is the whole performance story.

```text
   build() returns           Flutter inflates            Engine paints
 ┌───────────────┐        ┌──────────────────┐        ┌────────────────┐
 │ Widget tree   │───────►│ Element tree     │───────►│ Render tree    │
 │ (immutable,   │        │ (mutable, state, │        │ (layout, paint,│
 │  disposable)  │        │  BuildContext)   │        │  hit-testing)  │
 └───────────────┘        └──────────────────┘        └────────────────┘
        ▲                        │
        │  setState() marks the element dirty
        └────────────────────────┘   next frame: build() runs again
```

### 6.2 The same UI, seen three ways

```dart
// 1. WIDGET — a description. Immutable. Thrown away on every rebuild.
class CounterText extends StatelessWidget {
  final int count;
  const CounterText({super.key, required this.count});

  @override
  Widget build(BuildContext context) => Text('$count');
}
```

- `CounterText(count: 1)` and `CounterText(count: 2)` are **two different objects**. The first is garbage after the rebuild.
- The **element** created for `CounterText` survives. On rebuild Flutter calls `element.update(newWidget)`, which just swaps the widget reference.
- The **render object** (here a `RenderParagraph`) survives too; it re-lays-out only because the text changed.

### 6.3 What `BuildContext` really is

Every `build(BuildContext context)` receives the **element** of the widget being built. That is why `context` can:

- look up an ancestor (`Theme.of(context)`, `MediaQuery.of(context)`, `context.watch<T>()`),
- find the nearest `Scaffold` or `Navigator`,
- tell you whether the widget is still `mounted`.

It is **not** a global handle to the app. It is a pointer to one node in the element tree, and it is only valid while that node is mounted. This single fact explains the most common runtime errors in Flutter (`Scaffold.of()` failing, “provider not found”, “used after dispose”).

::: trap
Using `context` after an `await` is dangerous, because the widget may have been removed while you were waiting. Always check `if (!mounted) return;` before touching `context` after an asynchronous gap.
:::

## 7. The widget tree, and why keys exist

### 7.1 The tree

Your `build()` returns a tree. A real app's tree is deep:

```text
MaterialApp
└── Scaffold
    ├── AppBar
    │   └── Text('Counter')
    ├── Center
    │   └── Column
    │       ├── Text('0')
    │       └── ElevatedButton
    │           └── Text('Add')
    └── FloatingActionButton
```

Flutter walks this tree top-down each frame. A widget can only be as big as its parent allows, and it can only know about its own subtree — never its siblings, never its ancestors (except through `context` lookups).

### 7.2 How Flutter decides “update or recreate”

When a parent rebuilds, Flutter compares the **new** child widget with the **old** child widget:

```text
same runtimeType  AND  same key   →  keep the element, update its widget, keep state
otherwise                         →  destroy the element (and its state), inflate a new one
```

That is the whole algorithm. Everything about keys follows from it.

### 7.3 The classic bug keys fix

```dart
// Two stateful tiles, each with its own TextEditingController.
Column(
  children: [
    for (final name in names) NameField(name: name),
  ],
)
```

If `names` is `['A', 'B']` and you reorder it to `['B', 'A']`, Flutter sees two `NameField` widgets of the same type with no keys. It **updates** the first element with the second widget instead of moving it. Result: the text typed in “A” appears in “B”. Nothing crashed — the UI just lies.

Fix: give each child an identity.

```dart
NameField(key: ValueKey(name), name: name)
```

Now Flutter matches element-to-widget by key, moves the elements, and the state follows the right item.

| Key type | Use it when |
|---|---|
| `ValueKey(value)` | the natural identity is a value (id, name, index) |
| `ObjectKey(object)` | identity is an object instance |
| `UniqueKey()` | you want a *new* state every build (rare, and usually a smell) |
| `GlobalKey()` | you must reach a widget's state or position from outside (`FormState`, `ScaffoldState`) |

::: trap
A `GlobalKey` must be **unique in the entire tree**. Creating one inside `build()` (e.g. `key: GlobalKey()`) gives you a different key every rebuild, so the element is recreated and state is lost; using the same `GlobalKey` in two places throws *“Duplicate GlobalKey detected in widget tree”*.
:::

::: exam
Part C often shows a `Form` whose key is created inside `build()`. The fix is to make it a `final` field of the `State`: `final _formKey = GlobalKey<FormState>();`. Same for `TextEditingController` and `AnimationController` — they belong to the state, not to the build method.
:::

## 8. Lifecycle: what happens from birth to death

### 8.1 StatelessWidget — the short life

A stateless widget has exactly two moments:

1. **Constructor** — receives its `final` fields.
2. **`build(context)`** — returns the description. Called again whenever the parent rebuilds or an inherited dependency changes.

There is no `dispose`, because there is nothing to dispose. It holds no mutable state and no resources.

```dart
class Greeting extends StatelessWidget {
  final String name;
  const Greeting({super.key, required this.name});

  @override
  Widget build(BuildContext context) => Text('Hello, $name');
}
```

::: why
Why must the fields be `final`? Because a widget is immutable. If you need something that changes, that is *state*, and state belongs in a `StatefulWidget`'s `State` object — which is exactly why the two classes are separate.
:::

### 8.2 StatefulWidget — the full life

A `StatefulWidget` is split into two classes on purpose:

- the **widget** — immutable configuration, recreated constantly;
- the **State** — mutable, long-lived, survives rebuilds.

```dart
class Counter extends StatefulWidget {
  const Counter({super.key});
  @override
  State<Counter> createState() => _CounterState();
}

class _CounterState extends State<Counter> {
  int count = 0;               // <- the state lives HERE, not in the widget

  @override
  void initState() { super.initState(); }        // once
  @override
  void dispose() { super.dispose(); }            // once, at the end

  @override
  Widget build(BuildContext context) {
    return Text('$count');
  }
}
```

### 8.3 The order, verified

This is real output from running the widget below in a Flutter test (create → rebuild with a new instance → remove):

```text
--- first mount
1 createState
2 initState
3 didChangeDependencies
4 build

--- parent rebuilds, same type and key
5 didUpdateWidget
6 build

--- widget removed from the tree
7 deactivate
8 dispose
```

::: keyidea
**Mount order:** `createState → initState → didChangeDependencies → build`.<br>
**Rebuild order:** `didUpdateWidget → build` (or just `build`).<br>
**Unmount order:** `deactivate → dispose`.<br>
`initState` and `dispose` each run **exactly once**; `build` runs many times.
:::

### 8.4 What each callback is for

| Callback | When it runs | What you put there | What you must **not** do |
|---|---|---|---|
| `createState()` | once, when the element is first created | return a new `State` object | anything expensive |
| `initState()` | once, after the state is attached, before the first build | initialise controllers, start one-off work, read widget fields | `context` lookups of inherited widgets, `await`, `setState` |
| `didChangeDependencies()` | right after `initState`, and again whenever an inherited dependency (Theme, MediaQuery, Provider) changes | react to inherited data; safe place for `context` reads | heavy work on every call |
| `build()` | every time the element is dirty | return widgets; compute cheap values | side effects, `setState`, creating controllers |
| `didUpdateWidget(old)` | parent rebuilt with a new widget of the same type/key | compare `old` vs `widget`, restart animations if a field changed | `setState` (a rebuild is already happening) |
| `deactivate()` | element removed from the tree, may be re-inserted | rare; cleanup that must happen even if re-inserted | `context` work |
| `dispose()` | element permanently removed | dispose controllers, cancel timers/subscriptions | `setState`, `context`, `await` |
| `reassemble()` | debug hot reload only | nothing normally | rely on it in production |

### 8.5 Why `initState` cannot use `context` for inherited widgets

At `initState` time the element is mounted but its **dependencies are not resolved yet** — Flutter has not walked up the tree to find the `Theme`, `MediaQuery` or `Provider` this widget depends on. If you call `Theme.of(context)` there, you either get an error or you register a dependency that will not update.

Use `didChangeDependencies` instead — it runs immediately after `initState`, and again whenever those dependencies change:

```dart
@override
void didChangeDependencies() {
  super.didChangeDependencies();
  final theme = Theme.of(context);      // safe here
  _color = theme.colorScheme.primary;
}
```

::: exam
A favourite Part C item: a `TextEditingController` created in `build()`, or `Provider.of(context)` inside `initState`. Both are “right idea, wrong place”. Say **where** it belongs, not just that it is wrong: controller → `State` field + `dispose`; provider lookup → `didChangeDependencies` (or `context.read` in a callback).
:::

### 8.6 `setState` — the rules

```dart
setState(() {
  count++;            // 1. change the state
});                   // 2. Flutter marks this element dirty and schedules a rebuild
```

Four rules that are examined constantly:

1. **Never call `setState` inside `build`.** `build` is already the result of a rebuild; marking dirty during it throws “setState() or markNeedsBuild() called during build”.
2. **Never call `setState` after `dispose`.** The element is gone. Guard async callbacks with `if (!mounted) return;`.
3. **`setState` is synchronous.** Do not `await` inside the closure; change the value, then call it.
4. **Only wrap the mutation**, not the whole method — and never do async work inside the closure.

```dart
Future<void> load() async {
  final data = await api.fetch();     // asynchronous gap
  if (!mounted) return;               // the screen may be gone
  setState(() => _items = data);
}
```

### 8.7 Dispose: the resources you must release

Anything that allocates memory outside the widget must be released, or you leak it:

```dart
late final TextEditingController _controller;
late final AnimationController _animation;
late final ScrollController _scroll;
StreamSubscription<int>? _sub;
Timer? _timer;

@override
void initState() {
  super.initState();
  _controller = TextEditingController();
  _animation = AnimationController(vsync: this, duration: const Duration(seconds: 1));
  _scroll = ScrollController();
}

@override
void dispose() {
  _controller.dispose();
  _animation.dispose();
  _scroll.dispose();
  _sub?.cancel();
  _timer?.cancel();
  super.dispose();                    // always last
}
```

::: trap
Forgetting `dispose()` does not crash immediately, so beginners think it is optional. It is not: the controller keeps listeners alive, the animation keeps ticking, and the widget's memory is never freed. In an exam, “dispose the controller” is usually one of the marks in a lifecycle question.
:::

### 8.8 Hot reload vs the lifecycle

Hot reload does **not** create a new `State`. It calls `reassemble()` and then `build()`. That is why:

- your counter value survives a hot reload (same element, same state);
- changes to `initState` do **not** take effect (it is not called again) — you need a **hot restart**;
- a new `State` field initialised with a value only gets that value on restart.

## 9. The widget tree in motion: the counter app, annotated

You will meet this app in Chapter 2. Read it now as a tree exercise, not as Dart.

```dart
import 'package:flutter/material.dart';

void main() => runApp(const MyApp());

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(
      home: CounterPage(),
    );
  }
}

class CounterPage extends StatefulWidget {
  const CounterPage({super.key});
  @override
  State<CounterPage> createState() => _CounterPageState();
}

class _CounterPageState extends State<CounterPage> {
  int _count = 0;

  void _increment() {
    setState(() {
      _count = _count + 1;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Counter')),
      body: Center(
        child: Text('$_count', style: const TextStyle(fontSize: 48)),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: _increment,
        child: const Icon(Icons.add),
      ),
    );
  }
}
```

What happens when you tap the button:

1. The gesture recogniser calls `_increment`.
2. `setState` runs the closure (`_count` becomes 1) and marks `_CounterPageState`'s element dirty.
3. On the next frame, Flutter calls `_CounterPageState.build()` again.
4. `build` returns a **new** `Scaffold`, a **new** `Center`, a **new** `Text('1')`, and so on.
5. Flutter walks down, sees `Scaffold` where a `Scaffold` was, `Center` where a `Center` was, `Text` where a `Text` was — same types, same keys → it updates the existing elements and render objects.
6. Only the `Text`'s render object actually needs to re-lay-out and repaint, because its string changed.
7. The screen shows 1.

::: trace
**Question:** how many times does `_CounterPageState.initState()` run if the user taps the button 10 times?

**Answer:** once. `setState` never recreates the state. Only `build` runs again (11 times in total: 1 initial + 10 taps).
:::

## 10. Errors and traps from this chapter

| Symptom | Cause | Fix |
|---|---|---|
| State resets when you tap something | widget is being recreated with a different type or key, or the `State` is created in `build` | keep state in `State`, keep keys stable |
| `setState() called after dispose()` | async callback finished after the screen closed | `if (!mounted) return;` |
| `setState() or markNeedsBuild() called during build` | calling `setState` from inside `build` | move it to a callback or `addPostFrameCallback` |
| Text typed into a list row appears in the wrong row | list reordered without keys | `ValueKey(item.id)` |
| `Duplicate GlobalKey detected` | same `GlobalKey` used twice | one key per widget; create it once in `State` |
| `LateInitializationError` | `late` field read before assignment | assign in `initState` |
| Infinite rebuild loop / app freezes | `setState` in `build`, or a listener that calls `setState` on every notification | break the cycle; compare before notifying |
| `dependOnInheritedWidgetOfExactType` error in `initState` | inherited lookup too early | move to `didChangeDependencies` |

## 11. Recap

::: recap
- Flutter = one Dart codebase + native compilation + its own renderer.
- Three approaches: native (two codebases, best feel), web/hybrid (one codebase, worst feel), cross-platform (one codebase, compiled; Flutter also owns the pixels).
- Architecture layers: **embedder** (OS glue) → **engine** (C++: Skia/Impeller, Dart VM, frame loop) → **framework** (Dart widgets) + **platform channels** for native APIs.
- **Widget** = immutable description; **element** = long-lived node holding state, and `BuildContext` *is* the element; **render object** = layout/paint/hit-test.
- Rebuild rule: same `runtimeType` + same `key` → update in place; otherwise recreate (and lose state).
- Lifecycle: `createState → initState → didChangeDependencies → build`; rebuilds add `didUpdateWidget`; removal is `deactivate → dispose`.
- `setState` marks dirty; never in `build`, never after `dispose`, guard async with `mounted`.
- Hot reload re-runs `build` and keeps state; it does not re-run `initState`.
:::

## 12. Self-test

**A. Definitions (answer in 2–3 sentences).**

1. Define Flutter.
2. Compare native, web and cross-platform development.
3. What is the difference between a widget and an element?
4. What does a render object do that a widget does not?
5. Why does Flutter need three trees instead of one?

**B. Predict / explain.**

6. A `StatefulWidget`'s `build` runs 5 times. How many times did `initState` run? How many `State` objects exist?
7. You change a `Text`'s colour inside `initState` by editing the code and press hot reload. Does the colour change? Why?
8. A `Column` shows three `NameField` widgets (stateful, no keys). You reverse the list. What does the user see, and why?

**C. Find the error.**

9.
```dart
class _MyState extends State<MyWidget> {
  final controller = TextEditingController();
  @override
  Widget build(BuildContext context) {
    return TextField(controller: controller);
  }
}
```
10.
```dart
@override
void initState() {
  super.initState();
  final theme = Theme.of(context);
  _color = theme.colorScheme.primary;
}
```

::: answer
1. Flutter is an open-source UI toolkit from Google that builds mobile, web and desktop apps from one Dart codebase. It compiles to native machine code and draws every pixel with its own engine, so apps are fast and look identical on every platform.
2. Native means a separate codebase per platform: best performance and device access, highest cost. Web/hybrid runs one web codebase in a browser or WebView: cheapest, but slower and less native. Cross-platform keeps one codebase and compiles it per platform; Flutter also renders its own UI, so performance and appearance match everywhere.
3. A widget is an immutable description of part of the UI, recreated on every rebuild. An element is the long-lived node that mounts that widget, holds its state and position, and is what `BuildContext` refers to.
4. Layout (measuring and positioning), painting, and hit-testing. It is the only object that knows real sizes and coordinates.
5. For performance and correctness: rebuilding cheap descriptions is fast, while the expensive element and render trees are reused. It also lets state survive rebuilds and lets Flutter update only the parts that changed.
6. `initState` ran **once**; there is **one** `State` object. Only `build` repeats.
7. **No.** Hot reload re-runs `build` and `reassemble`, not `initState`. You need a hot restart (or a full rebuild of that state) for the change to appear.
8. The text stays in the same screen positions while the data swaps: the first field shows the second name's text. Without keys Flutter matches children by type and position, so it updates the existing elements instead of moving them.
9. The controller is never disposed. Add `dispose()` with `controller.dispose();` and call `super.dispose()` last.
10. `context`-based inherited lookups are not safe in `initState` because dependencies are not resolved yet. Move the lookup to `didChangeDependencies`.
:::

Next: **Book 2 — Creating a Hello World App**, where this tree becomes a real project on disk.
