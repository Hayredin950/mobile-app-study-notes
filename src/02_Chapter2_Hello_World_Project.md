---
title: "Chapter 2 — Creating a Hello World App"
subtitle: "Install once, create a project you understand file by file, run it, and master Hot Reload — the feature that changes how you write code."
kicker: "Book 2 · Chapter 2"
covermeta: |
  **Exam topics:** setting up the project · using Hot Reload<br>
  **Also from the class deck:** project structure, feature-first architecture, VS Code tools<br>
  **Paper parts:** A (hot reload vs restart), B (what updates), C (project config errors), D (project skeleton)
coverbox: |
  After this book you can create a project from an empty folder, explain what every generated file is for, and state exactly which code changes Hot Reload applies and which need a restart.
boxhead: "What you will be able to do"
---

# Chapter 2 — Creating a Hello World App

A Flutter app is not magic. It is a folder with a `pubspec.yaml` at the root, a `lib/` folder holding Dart code, one or more **platform folders** (`android/`, `ios/`, `web/`, …) generated for you, and a `test/` folder. This chapter sets that folder up and explains every piece of it.

## 1. What the exam asks from this chapter

| Topic | Likely question | Where |
|---|---|---|
| Setting up the project | Name the files/folders and what they do; what `pubspec.yaml` is for | §2–§5 |
| Using Hot Reload | Part A: hot reload vs hot restart; Part B: will the screen update after this change? | §6 |
| (Deck) project structure | Why `lib/src`? feature-first vs layer-first; the dependency rule | §7 |
| (Deck) VS Code | command palette, extensions, automation | §8 |

## 2. Setting up a project

### 2.1 The three tools you need

| Tool | What it is | Check it works |
|---|---|---|
| **Flutter SDK** | the framework + engine + `flutter` command | `flutter --version` |
| **Dart SDK** | bundled inside the Flutter SDK — you do not install it separately | `dart --version` |
| **An editor** | VS Code (with the Flutter extension) or Android Studio | — |

You also need either a **device/emulator** (Android Studio's Device Manager, Xcode's simulator) or a target that runs on your computer, such as **Chrome** or **Linux/Windows/macOS desktop**.

### 2.2 The commands, in order

```bash
flutter doctor          # 1. check the install; green ticks = ready
flutter doctor --android-licenses   # 2. accept Android SDK licences once
flutter devices         # 3. list connected devices/emulators
flutter create my_app   # 4. create a new project folder called my_app
cd my_app
flutter run             # 5. build, install and launch (debug mode)
```

::: note
The project name must be **lowercase with underscores** (`my_app`, not `My App`). This is not cosmetic: the name becomes a Dart package name, and Dart package names must be `lower_snake_case`.
:::

In VS Code you can avoid the terminal: **Ctrl+Shift+P → Flutter: New Project → Application**, pick a folder, type a name.

### 2.3 What `flutter create` generated

```text
my_app/
├── lib/                    <- YOUR DART CODE LIVES HERE
│   └── main.dart           <- the entry point
├── test/                   <- automated tests
│   └── widget_test.dart
├── pubspec.yaml            <- project manifest (name, dependencies, assets)
├── pubspec.lock            <- exact resolved versions (generated, do not edit)
├── analysis_options.yaml   <- lint rules that warn about bad code
├── android/  ios/  linux/  macos/  web/  windows/
│                           <- one folder per platform ("runners" + embedders)
├── README.md
├── .metadata               <- Flutter's record of this project's type
└── .gitignore
```

| Path | What it is | Do you edit it? |
|---|---|---|
| `lib/main.dart` | Dart source; entry point `main()` | **Yes — daily** |
| `pubspec.yaml` | name, version, SDK constraint, dependencies, assets | **Yes — when adding packages/assets** |
| `pubspec.lock` | the exact versions `flutter pub get` resolved | No — generated |
| `analysis_options.yaml` | which `flutter_lints` warnings are on | Rarely |
| `test/` | unit and widget tests | **Yes — you will write tests here** |
| `android/`, `ios/`, `web/`, … | native runner projects; Flutter puts the embedder here | Only for native config (permissions, icons, signing) |
| `.dart_tool/`, `build/` | generated caches and build output | Never |

::: why
Why are there six platform folders if you only wrote Dart? Because the Flutter engine must be *embedded* into each platform; each folder holds the tiny native “runner” that creates the window and starts the engine (Chapter 1 §4). Your Dart code is 99 % of the app; those folders are 1 % native glue.
:::

## 3. `pubspec.yaml`, the project manifest

This file answers four questions: *What is this package called? Which Dart SDK does it need? Which packages does it depend on? Which assets ship with it?*

```yaml
name: my_app                     # the package name (snake_case)
description: "A new Flutter project."
publish_to: 'none'               # not published to pub.dev
version: 1.0.0+1                 # 1.0.0 = version, +1 = build number

environment:
  sdk: ^3.13.0                   # allowed Dart SDK versions

dependencies:                    # needed by the app at runtime
  flutter:
    sdk: flutter                 # always present
  cupertino_icons: ^1.0.8        # iOS-style icons

dev_dependencies:                # needed only for development/tests
  flutter_test:
    sdk: flutter                 # the test framework
  flutter_lints: ^6.0.0          # lint rules

flutter:                         # Flutter-specific configuration
  uses-material-design: true     # required for Material icons AND MaterialApp
  assets:
    - assets/images/logo.png     # every asset you use MUST be listed
```

Three rules that cause most “my project is broken” moments:

1. **Indentation matters.** YAML uses spaces, never tabs. `assets:` must be indented under `flutter:`.
2. **Every asset must be listed** (the folder, or each file). After editing, run `flutter pub get`.
3. **Packages come from pub.dev**, are added by name, and the resolved versions are written to `pubspec.lock`. Commit `pubspec.yaml` and `pubspec.lock`; never hand-edit the lock.

```bash
flutter pub add provider        # adds the package to dependencies and resolves it
flutter pub get                 # re-resolves after editing pubspec.yaml by hand
flutter pub remove provider     # removes it
```

::: trap
Adding a package to `pubspec.yaml` and forgetting `flutter pub get` gives *“Target of URI doesn't exist: 'package:provider/...'”*. Adding an asset and forgetting to restart gives *“Unable to load asset”*. Both are configuration errors, not code errors — check `pubspec.yaml` first.
:::

## 4. The generated Hello World, line by line

```dart
import 'package:flutter/material.dart';     // the Material Design widget library

void main() {                                // entry point, where the app starts
  runApp(const MyApp());                     // hands the root widget to the engine
}

class MyApp extends StatelessWidget {        // the root of your widget tree
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(                      // supplies theme, navigation, Directionality
      title: 'Flutter Demo',
      theme: ThemeData(                      // colours, typography, shapes
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.deepPurple),
      ),
      home: const MyHomePage(title: 'Flutter Demo Home Page'),
    );
  }
}

class MyHomePage extends StatefulWidget {    // a screen that changes over time
  const MyHomePage({super.key, required this.title});
  final String title;                        // configuration passed in by the parent

  @override
  State<MyHomePage> createState() => _MyHomePageState();
}

class _MyHomePageState extends State<MyHomePage> {
  int _counter = 0;                          // STATE lives in the State object

  void _incrementCounter() {
    setState(() {                            // "state changed, rebuild me"
      _counter++;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(                         // the standard page skeleton
      appBar: AppBar(title: Text(widget.title)),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Text('You have pushed the button this many times:'),
            Text('$_counter', style: Theme.of(context).textTheme.headlineMedium),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: _incrementCounter,
        tooltip: 'Increment',
        child: const Icon(Icons.add),
      ),
    );
  }
}
```

### 4.1 What each widget is for

| Widget | Role | If you remove it |
|---|---|---|
| `runApp(...)` | inflates the root widget and attaches it to the engine | nothing appears |
| `MaterialApp` | owns the theme, the navigation stack and text direction; enables Material widgets | *“No Directionality widget found”* / no Material localisations |
| `Scaffold` | page skeleton: app bar, body, FAB, drawer, snack bars | you must lay everything out by hand |
| `AppBar` | the top bar with title and actions | body starts at the very top |
| `Center` | centres its child in the available space | child sits top-left |
| `Column` | stacks children vertically | — |
| `Text` | draws a styled run of text | — |
| `FloatingActionButton` | the round floating button, placed by `Scaffold` | — |

::: note
`home:` is the widget shown first. Instead of `home:` you can use `routes:` or `initialRoute:` (Book 5, navigation); `theme:` sets the app-wide theme; `debugShowCheckedModeBanner: false` removes the red DEBUG ribbon — you will see it in your lab code.
:::

### 4.2 Your own “Hello World” (write this today)

```dart
// lib/main.dart
import 'package:flutter/material.dart';

void main() => runApp(const HelloApp());

class HelloApp extends StatelessWidget {
  const HelloApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(
      debugShowCheckedModeBanner: false,
      home: HelloPage(),
    );
  }
}

class HelloPage extends StatelessWidget {
  const HelloPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Hello World')),
      body: const Center(
        child: Text(
          'Hello, Flutter!',
          style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold),
        ),
      ),
    );
  }
}
```

Notice the pattern: **one class builds the app shell (`MaterialApp`), another builds the screen (`Scaffold`)**. Every lab in this course follows that pattern — look at `lib/main.dart` + `lib/src/home.dart` in the provided projects.

## 5. Running in debug mode

`flutter run` starts the app in **debug mode**:

- Dart runs **JIT** (just-in-time), which is slower but lets the VM accept new code while running;
- assertions are on, and the DEBUG banner shows;
- **Hot Reload** is available;
- the observatory / DevTools is attached for debugging.

Release mode (`flutter run --release` or `flutter build …`) uses **AOT** compilation, turns off assertions and hot reload, and is what stores ship.

## 6. Hot Reload — the superpower

### 6.1 What it actually does

When you save a Dart file while the app is running, Flutter:

1. **injects** the changed compiled code into the running Dart VM (JIT);
2. calls `reassemble()` on every element;
3. rebuilds the widget tree from the root — i.e. every `build()` runs again with the new code;
4. **keeps every `State` object and its values**, so the counter still shows 42, the scroll position stays, the form keeps what you typed.

It is fast (under about 2 seconds) and state-preserving. That is why the loop *change → save → look* feels instant.

### 6.2 Hot Reload vs Hot Restart vs Full Restart

| | **Hot Reload** | **Hot Restart** | **Full Restart** |
|---|---|---|---|
| Key | `r` (or Ctrl+S / save) | `R` (Capital R) | stop app, `flutter run` again |
| Speed | ~1 s | a few seconds | slowest (rebuilds native) |
| Code injected | changed library only | whole Dart app recompiled | whole app recompiled, native rebuilt |
| `State` preserved? | **YES** | **No — app starts from scratch** | No |
| `initState` runs again? | **No** | Yes | Yes |
| `main()` runs again? | No | Yes | Yes |
| Solves | UI tweaks, text, colours, build logic | edits to `initState`, `main`, constants, globals | pubspec changes, native code, new plugins/assets |

::: def
**Hot reload** injects updated Dart code into the running VM and re-runs `build()` for you while preserving the state of the app — you see UI changes almost instantly without losing the current screen. **Hot restart** restarts the Dart part of the application from `main()`, resetting all state, which is needed when the change happens before `build` (for example in `initState`). A **full restart** rebuilds the native app and is required for changes to native code, plugins, or the `pubspec.yaml`.
:::

### 6.3 Changes Hot Reload **does** apply

Anything that is read during `build()`:

- changing a `Text` string, style, colour, padding, `fontSize`;
- adding, removing or reordering widgets in `build()`;
- changing values used in layout;
- fixing a bug in `onPressed` or any callback (the new function is used on the next tap);
- editing a getter or helper method called from `build()`.

### 6.4 Changes Hot Reload does **not** apply (need restart)

| Change | Why reload misses it | What to do |
|---|---|---|
| `void main()` body | `main` is not called again | Hot **restart** (`R`) |
| `initState()` / `didChangeDependencies()` edits | they run once per State; the State survives | Hot **restart** |
| `static` or global variable initialisers | already initialised in the VM | Hot **restart** |
| `const` values, `final` top-level fields, enums | compiled constants, baked in | Hot **restart** |
| A `State` field's initial value (`int count = 5;` → `6`) | initialiser ran when the State was created | Hot **restart** |
| New assets in `pubspec.yaml` | asset bundle is only rebuilt on a restart | stop + `flutter run` (or `R`) |
| New package in `pubspec.yaml` | needs `flutter pub get` + rebuild | `flutter pub get`, full restart |
| Native code (`android/`, `ios/`) | engine and runners are native | full restart / rebuild |
| Changes that need a new **generic type** or `typedef` | type system is fixed for the running VM | Hot **restart** |

::: trap
You edit `initState` to change a `TextEditingController`'s initial text, press save, and nothing happens. Beginners then “fix” the wrong code for ten minutes. The rule: **`build` → reload; anything before `build` → restart.**
:::

::: why
Why does Hot Reload preserve state at all — wouldn't a restart be simpler? Because state is what you are usually testing: you are on a screen, halfway through a form, with a list scrolled down, and you want to adjust padding. Losing that position every tweak would make the design loop painfully slow. Preserving state works because state lives in the **element/State** (Chapter 1 §6), not in the widget that `build()` recreates.
:::

### 6.5 Reload and the lifecycle in one picture

```text
   FLUTTER RUN (debug)
        │
        ▼
  main() → runApp() → root element → createState → initState
        │                                        │
        │                                   didChangeDependencies
        │                                        │
        │                                     build()
        │                                        ▲
   EDIT + SAVE ──► HOT RELOAD  ──► reassemble() ─┘   (State KEPT)
        │
        └───────► HOT RESTART ──► main() → … → createState → initState …  (State LOST)
```

## 7. Project structure: the professional standard

Chapter 2's class deck is really about **how to organise a growing Flutter app**. You will not be asked to write a folder tree in the exam, but you may be asked to explain *why* `lib/src` exists or *what* feature-first means.

### 7.1 Feature-first vs layer-first

| | **Layer-first** | **Feature-first** |
|---|---|---|
| Folders | `models/`, `views/`, `services/`, `widgets/` | `features/auth/`, `features/cart/`, `features/profile/` |
| All code for one feature lives… | spread across every folder | together in one folder |
| Good for | tiny apps / demos | medium and large apps |
| Refactoring | touches many folders | moves one folder |
| Team ownership | unclear | one team owns a feature |

**Feature-first wins for real apps.** Inside each feature you keep its own layers:

```text
lib/
├── main.dart                     # only: runApp + app widget
└── src/
    ├── app.dart                  # MaterialApp, theme, router
    ├── features/
    │   ├── auth/
    │   │   ├── presentation/     # screens, widgets, controllers/state
    │   │   ├── domain/           # entities, use cases (pure Dart)
    │   │   └── data/             # repositories, API clients, models
    │   └── cart/
    │       ├── presentation/
    │       ├── domain/
    │       └── data/
    └── shared/
        ├── widgets/              # buttons, cards, inputs used everywhere
        ├── theme.dart            # colours, text styles, spacing
        ├── constants.dart
        └── routing/app_router.dart
```

### 7.2 The rules that matter

- **Keep `main.dart` slim.** It should only call `runApp` with your root widget. Business logic, UI and setup belong in `src/`.
- **Put your code in `lib/src/`.** It removes clutter from the root and signals a structured codebase.
- **Barrel files:** an `index.dart` that `export`s the files of a folder, so others write one import instead of six.
  ```dart
  // lib/src/features/auth/index.dart
  export 'presentation/login_page.dart';
  export 'data/auth_repository.dart';
  ```
- **Shared code lives in `lib/src/shared/`**: reusable widgets, one `theme.dart`, constants and string keys.
- **One router file** owns all navigation (`app_router.dart`), not every button pushing routes by hand.
- **The dependency rule:** presentation may use domain; domain never knows about Flutter or the network; data implements domain's repositories. Dependencies point inward.

::: why
Why keep domain “pure Dart”? So it can be tested without a widget, an emulator or a network — which is exactly the kind of function Part E of the exam asks you to write two tests for. The less your logic depends on Flutter, the easier it is to test.
:::

### 7.3 State management and tooling (from the deck)

Modern Flutter teams pair the structure above with a **state-management library** — the deck highlights **Riverpod** (Book 5 covers the simpler `Provider` you will actually write in the exam):

| Riverpod advantage | Meaning in plain words |
|---|---|
| Declarative data binding | widgets rebuild by themselves when data changes — no chains of `setState` |
| Built-in caching & re-fetching | a provider computes the value once and caches it; async states are handled for you |
| Error handling by default | `AsyncValue` gives data / loading / error states without extra flags |
| `riverpod_lint` | static analysis warns you about provider misuse |

The deck's automation rule: if you generate code (for example with `build_runner`), **let a tool regenerate it** instead of editing generated files — set up `build_runner watch` and `riverpod_lint`, and add `riverpod_lint` to `analysis_options.yaml`. “Don't edit platform code” and “don't hand-edit generated files” are the same principle: generated code is an output, not a source.

## 8. VS Code superpowers

| Tool | What it does |
|---|---|
| **Command palette** — `Ctrl+Shift+P` | run `Flutter: New Project`, `Flutter: Hot Reload`, `Flutter: Hot Restart`, `Dart: Format Document`, `Flutter: Run Tests` without leaving the keyboard |
| **Flutter extension** | syntax highlighting, hot reload on save, widget inspector, autocomplete |
| **Dart fix / quick fix** (`Ctrl+.`) | offers “Wrap with Column/Widget”, “Convert to StatefulWidget”, “Import library” — use it instead of writing boilerplate by hand |
| **Snippets** | typing `stful` / `stless` expands to a StatefulWidget / StatelessWidget skeleton |
| **Flutter DevTools** | widget inspector (look at the real tree), performance overlay, memory, network, **debug console** for print output |
| **`flutter analyze`** | catches errors *before* you run — run it before every submission |
| **`flutter test`** | runs your Part E tests |

::: exam
A practical exam could ask: *“Name two things you can do with the command palette in VS Code while developing Flutter.”* — hot reload / hot restart / new project / open widget inspector / format. Or: *“Why use `flutter analyze`?”* — to find type and lint errors statically, before build time.
:::

## 9. Errors and traps from this chapter

| Symptom | Cause | Fix |
|---|---|---|
| `Target of URI doesn't exist: 'package:x/...'` | package not in `pubspec.yaml`, or no `flutter pub get` | add dependency / run `pub get` |
| `Error: Unable to load asset: "assets/..."` | path typo, not listed in `pubspec.yaml`, or indentation wrong | match the path exactly, list it under `flutter: assets:`, restart |
| `No Directionality widget found` | using `Text` or Material widgets with no `MaterialApp`/`WidgetsApp` ancestor | wrap the root in `MaterialApp` |
| `A RenderFlex overflowed…` after adding to the body | layout problem (Book 4), not project setup | see Book 4 |
| Hot reload seems to do nothing | change was in `initState`, `main`, a `const`, a global, or the initial value of a state field | hot **restart** (`R`) |
| New asset won't show | assets need a rebuild | stop the app and `flutter run` |
| `flutter: command not found` | SDK `bin` not on PATH | add it to PATH, restart terminal |
| `MissingPluginException` | native plugin called without a full restart/rebuild | rebuild the app |
| Android build fails with licences | licences not accepted | `flutter doctor --android-licenses` |
| Project name rejected | used capitals/spaces | lowercase `snake_case` |

## 10. Recap

::: recap
- **Install:** Flutter SDK + editor; `flutter doctor` → `flutter create my_app` → `flutter run`.
- **Project:** `lib/` code, `pubspec.yaml` manifest (name, SDK, dependencies, assets), `test/`, one folder per platform (native embedder glue), `analysis_options.yaml` lints.
- **Manifest rules:** YAML is indentation-sensitive; list every asset; `flutter pub get` after edits; `uses-material-design: true` for Material.
- **App shell:** `main()` → `runApp` → `MaterialApp` → `Scaffold` → body widgets.
- **Hot Reload** (`r`/save): recompiles changed Dart into the running VM and re-runs `build()`; **keeps state**; nothing before `build()` is re-run (no `main`, no `initState`).
- **Hot Restart** (`R`): restarts Dart from `main()`; state lost; for `initState`/`main`/const/global edits.
- **Full restart:** for pubspec, assets, plugins, native code.
- **Structure:** slim `main.dart`; code in `lib/src/`; feature-first for anything large; presentation → domain ← data, with domain pure Dart; shared widgets/theme/routing in `lib/src/shared/`; automate generated code.
:::

## 11. Self-test

1. **A.** Explain the difference between Hot Reload and Hot Restart in two or three sentences.
2. **B.** You are running the counter app with the value 7. You edit the text `'You have pushed the button'` → `'You pressed it'` and save. What does the screen show immediately after?
3. **B.** Same app, value 7. You edit `int _counter = 0;` to `int _counter = 100;` and save (Hot Reload). What is shown? What after a Hot Restart?
4. **B.** You add `provider: ^6.1.2` to `pubspec.yaml` and press save (Hot Reload). Will the app compile? What should you do?
5. **C.** A student puts `assets/img/logo.png` in the project and writes `Image.asset('assets/img/logo.png')`. The app throws *Unable to load asset*. Two things may be wrong — name them.
6. **C.** Find the problem:
   ```dart
   void main() {
     runApp(Scaffold(body: Text('Hi')));
   }
   ```
7. **D.** Complete the manifest so the asset `assets/images/logo.png` ships with the app.
   ```yaml
   flutter:
     uses-material-design: ____
     assets:
       - ______________________
   ```
8. **A.** What is feature-first structure and why is it preferred for larger apps?

::: answer
1. Hot Reload injects changed Dart code into the running VM and re-executes `build()`, so UI changes appear in under two seconds while the app's state is preserved. Hot Restart restarts the Dart application from `main()`, which resets all state and is required for changes that happen before `build()` such as `initState` or `main()`. Neither rebuilds native code — that needs a full restart.
2. It shows `You pressed it` together with the counter **still showing 7**, because reload re-ran `build` but kept the State.
3. After Hot Reload it still shows **7**, because the field initialiser is not re-run (the State object survived). After Hot Restart it shows **100**, because a brand new State is created.
4. No. Adding a dependency needs `flutter pub get` (to download and wire the package) followed by a full restart, not just a hot reload.
5. (a) The asset is not listed under `flutter: assets:` in `pubspec.yaml` (or indentation is wrong); (b) the path string does not match the folder exactly (case-sensitive), or the app was only hot-reloaded instead of restarted after adding the asset.
6. There is no `MaterialApp` (or `WidgetsApp`) above the `Scaffold`, so there is no `Directionality`, theme or Material localisations. Wrap it: `runApp(MaterialApp(home: Scaffold(...)))`.
7. `true` and `assets/images/logo.png`.
8. Code is grouped by feature (auth, cart, profile), with each feature holding its own presentation, domain and data files. It is preferred because a change to one feature touches one folder, making refactoring, testing and team ownership much easier than spreading a feature across global `models/`, `views/` and `services/` folders.
:::

Next: **Book 3 — Dart Basics**, the biggest book in the pack and the home of Part B's “predict the output” questions.
