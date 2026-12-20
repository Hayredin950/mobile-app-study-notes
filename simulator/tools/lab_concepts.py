"""Beginner concept guides for every course lab.

Each lab gets a step-by-step "Concepts in this lab" guide: a plain-language
introduction, a flow of how the code fits together, lessons (explanation,
where it appears in the lab, a highlighted example and a remember-tip), a
mini glossary and self-check questions. build_site.py renders this into
simulator/labs.html; labs.js handles opening/expanding and deep links.

Inline text supports `code` and **bold**; lesson examples are Dart code.
"""
from __future__ import annotations

import inspect


def lesson(id, title, what, inlab, example, see, tip, points=()):
    return {
        "id": id,
        "title": title,
        "what": what,
        "inlab": inlab,
        "points": list(points),
        "example": inspect.cleandoc(example),
        "see": see,
        "tip": tip,
    }


def guide(intro, flow, lessons, glossary, quiz):
    return {
        "intro": intro,
        "flow": list(flow),
        "lessons": list(lessons),
        "glossary": list(glossary),
        "quiz": list(quiz),
    }


# ==========================================================================
# 1. commonw — completed Common Widgets app
# ==========================================================================
COMMONW = guide(
    intro=(
        "This lab is a tour of Flutter's everyday building blocks. Read the lessons in order: "
        "first how the app starts, then how widgets describe a screen, then each widget family "
        "used in `Home` (layout, text, buttons, menus and images). Every example is small and "
        "runs on its own, so you can copy it into a fresh Flutter project and experiment."
    ),
    flow=[
        "`main()` calls `runApp(const MainApp())`.",
        "`MainApp` builds a `MaterialApp` whose `home:` is the `Home` screen.",
        "`Home.build()` returns a `Scaffold`: an `AppBar` at the top, a scrollable body in the middle, a floating action button and a bottom app bar at the bottom.",
        "Inside the body, a `Column` stacks a `Wrap`, a `Container`, `Divider`s, a `Row` of buttons, the custom `PopupMenuB` widget and an `Image.asset`.",
        "`PopupMenuB` builds menu entries from the `todo` list. Choosing one calls `ScaffoldMessenger.showSnackBar(...)` to show a short message at the bottom of the screen.",
    ],
    lessons=[
        lesson(
            "app-start",
            "How a Flutter app starts: main(), runApp() and MaterialApp",
            "Every Flutter app begins with a top-level `main()` function. `runApp(...)` hands a widget to the Flutter engine, and that widget stays on screen as the root of the widget tree. `MaterialApp` is the standard root for Material Design apps: it provides screen navigation, themes, text direction and a `ScaffoldMessenger` for snackbars. `const` creates a compile-time constant object, so Flutter can reuse it instead of rebuilding it. `debugShowCheckedModeBanner: false` removes the red DEBUG ribbon in the corner while you are developing.",
            "`lib/main.dart` and `lib/src/home.dart`. The lab's opening screen is what this root produces.",
            r'''
import 'package:flutter/material.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(
      debugShowCheckedModeBanner: false,
      home: Scaffold(body: Center(child: Text('Hello Flutter'))),
    );
  }
}
''',
            "A white screen (with no red debug ribbon) appears and shows the centered text “Hello Flutter”.",
            "`main()` is just the entry point; the UI is a tree of widgets returned from `build()`. `import 'package:flutter/material.dart';` brings in Material widgets such as `MaterialApp`, `Scaffold`, `Text` and `AppBar`.",
            points=[
                "`lib/src/demo.dart` also sits in this project's **View source** panel, but `main.dart` imports `src/home.dart` and never uses `demo.dart`: that file is the complete TaskMate to-do app shown in its own lab card, so study it with the **TaskMate** concepts guide.",
            ],
        ),
        lesson(
            "stateless-build",
            "StatelessWidget, build() and the widget tree",
            "A `StatelessWidget` is a widget that never changes its own data. You override `build(BuildContext context)` and return the widgets that should appear. `BuildContext` is the widget's position in the tree; Flutter uses it to find inherited data such as themes and screen size. A widget tree is simply widgets inside widgets: the root returns a `Scaffold`, whose `body` returns a `Column`, whose children are `Text`, `Container`, and so on. Every widget is an immutable description of part of the screen.",
            "`MainApp` and `Home` in this lab are both `StatelessWidget`s. `Home.build` returns the whole screen.",
            r'''
class Greeting extends StatelessWidget {
  const Greeting({super.key, required this.name});

  final String name;

  @override
  Widget build(BuildContext context) {
    return Text('Hello, $name!');
  }
}

// Used as: Greeting(name: 'Hanna')
''',
            "`Greeting(name: 'Hanna')` builds a `Text` showing “Hello, Hanna!”. The `name` field is `final`, so this widget cannot be mutated after creation — to show a different name, Flutter creates a new `Greeting` widget.",
            "When state changes elsewhere, Flutter rebuilds widgets with new data; it does not edit old widgets in place. Slow widgets are usually ones with expensive `build` methods or huge subtrees, not merely many small widget classes.",
            points=[
                "`super.key` forwards the optional `key` to the parent `StatelessWidget` class; keys help Flutter track widgets in lists.",
                "`const` before the constructor lets Dart create the widget at compile time when all arguments are constants.",
                "`build` can be called many times, so keep it fast and free of side effects such as network calls.",
            ],
        ),
        lesson(
            "scaffold-appbar",
            "Scaffold and AppBar: the page skeleton",
            "`Scaffold` is the screen's skeleton. It gives named slots to common pieces of a page: `appBar`, `body`, `floatingActionButton`, `bottomNavigationBar`, `drawer` and more. `AppBar` is the top bar. `title` is usually a `Text`; `leading` is the widget at the far left (often a menu button); `actions` is a list of widgets on the right; `backgroundColor` paints its background.",
            "`Home.build` returns a `Scaffold` with an `AppBar` (`leading`, `title`, `backgroundColor`, `actions`), `body`, `floatingActionButton` and `bottomNavigationBar`.",
            r'''
Scaffold(
  appBar: AppBar(
    leading: IconButton(
      icon: const Icon(Icons.menu),
      onPressed: () {},
    ),
    title: const Text('My Page'),
    backgroundColor: Colors.amber,
    actions: [
      IconButton(onPressed: () {}, icon: const Icon(Icons.more_vert)),
    ],
  ),
  body: const Center(child: Text('Page body')),
)
''',
            "A centered title, a menu icon on the left and a vertical-three-dots icon on the right appear on an amber bar. Pressing either icon does nothing because the callback body is empty.",
            "The `() {}` passed to `onPressed` is an empty function: it is a valid callback that simply performs no action. In this lab those buttons are deliberately inert so you can focus on the visual widgets.",
            points=[
                "`IconButton` needs an `icon` widget, usually `Icon(Icons.some_name)`, and an `onPressed` callback.",
                "`Icons` is a built-in font of Material icons; `Icons.menu`, `Icons.more_vert` and `Icons.bookmark_add_outlined` are just names in that font.",
                "A `Scaffold` only supplies a hamburger button for a `Drawer` automatically if that same `Scaffold` has a `drawer:` (see the Navigation lab for the nested-Scaffold nuance).",
            ],
        ),
        lesson(
            "safearea-scroll-padding",
            "SafeArea, SingleChildScrollView and Padding",
            "Modern phones have notches, rounded corners and status bars that can cover the top of your content. `SafeArea` adds padding so its child stays inside the visible, safe part of the screen. `SingleChildScrollView` makes a single child scrollable when it is taller than the screen — very useful on small phones or when the keyboard opens. `Padding` adds empty space around its child; `EdgeInsets.all(20)` adds 20 logical pixels on every side.",
            "`Home` wraps its `Column` in `Padding`, inside `SingleChildScrollView`, inside `SafeArea`, as the `Scaffold.body`.",
            r'''
SafeArea(
  child: SingleChildScrollView(
    child: Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          for (int i = 0; i < 12; i++)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text('Row number $i'),
            ),
        ],
      ),
    ),
  ),
)
''',
            "Twelve numbered rows appear with 20 pixels of space around the group; if they do not fit on screen you can scroll down to see the last ones. Content never slides under the notch or status bar.",
            "A `Column` is not scrollable by itself. Putting a tall `Column` directly in `Scaffold.body` causes a “RenderFlex overflowed” error; wrapping it in `SingleChildScrollView` (or using a `ListView`) gives it unbounded vertical room.",
            points=[
                "`EdgeInsets.all(20)` = all four sides; `EdgeInsets.symmetric(horizontal: 16, vertical: 8)` = left/right and top/bottom; `EdgeInsets.only(left: 12)` sets one side.",
                "`SafeArea` is usually needed around a full-screen body; `Scaffold`'s `AppBar` already handles the status bar when present.",
            ],
        ),
        lesson(
            "column-row-align",
            "Column, Row, alignment and spacing widgets",
            "`Column` stacks its children vertically; `Row` places its children horizontally. Both take a `mainAxisAlignment`, which controls distribution along their main direction (vertical for `Column`, horizontal for `Row`). `CrossAxisAlignment` controls the other direction. `SizedBox(height: 20, width: 25)` is a fixed-size empty box used as a spacer. `Divider` draws a horizontal line, and `Center` centers its child. In this lab the `Column` uses `MainAxisAlignment.center`, the button `Row` uses `spaceEvenly`, and `Divider` separates sections.",
            "The body `Column` has `mainAxisAlignment: MainAxisAlignment.center`; the Register/Cancel `Row` uses `MainAxisAlignment.spaceEvenly`; `SizedBox(height: 20)` and black `Divider`s separate pieces.",
            r'''
Column(
  mainAxisAlignment: MainAxisAlignment.center,
  children: [
    const Text('Choose an action'),
    const SizedBox(height: 20),
    Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: [
        ElevatedButton(onPressed: () {}, child: const Text('Register')),
        ElevatedButton(onPressed: () {}, child: const Text('Cancel')),
      ],
    ),
    const Divider(color: Colors.black, thickness: 1.3),
  ],
)
''',
            "The title sits 20 pixels above the row, and the two buttons are spread evenly across the full width of the row, with a line below them.",
            "`mainAxisAlignment` only has extra space to distribute if the parent gives the Row/Column more space than its children need. Inside a `SingleChildScrollView` a `Column` may shrink-wrap its children, so `MainAxisAlignment.center` has little visible effect vertically — it mostly affects horizontal alignment via `crossAxisAlignment` unless the Column is given a bounded height.",
            points=[
                "`Expanded` or `Flexible` inside a `Row`/`Column` takes leftover space; you will meet them properly in the TaskMate, Coffee and Drag labs.",
                "A `Row` does not wrap its children onto a new line. If the children are wider than the row, you get an overflow error — the next lesson shows `Wrap` as the fix.",
            ],
        ),
        lesson(
            "wrap-vs-row",
            "Wrap: a Row that flows onto new lines",
            "`Wrap` lays out children left-to-right, and when the next child does not fit, it moves that child onto a new line. `Row` never wraps — it forces all children onto one line and reports an overflow if they do not fit. For a label followed by a long subtitle, `Wrap` is safer than `Row`, especially on small screens or when the text changes. `crossAxisAlignment: WrapCrossAlignment.center` aligns items vertically within each run (line).",
            "The header at the top of the body is a `Wrap` containing the bold “Elective I:” and “Mobile Application Development” texts, so the second text can drop below the first on a narrow phone.",
            r'''
Wrap(
  crossAxisAlignment: WrapCrossAlignment.center,
  spacing: 4,
  runSpacing: 4,
  children: const [
    Text('Elective I:',
      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
    Text('Mobile Application Development'),
  ],
)
''',
            "On a wide screen both texts sit on one line. On a narrow screen the second text wraps cleanly underneath the label instead of producing a yellow-and-black overflow stripe.",
            "If you need children stretched or aligned in strict columns, use `Row` with `Expanded`/`Flexible`. If you just want badges, tags, chips or text pairs to flow naturally, use `Wrap`.",
            points=[
                "`spacing` is the gap between children in the same run; `runSpacing` is the gap between lines.",
                "The starter project used a `Row` here — open the Common Widgets starter lab to see the exact overflow it causes.",
            ],
        ),
        lesson(
            "container-text-style",
            "Container, BoxDecoration, Text and TextStyle",
            "`Container` combines sizing, padding, margins, alignment, colour and decoration around a child. Its `decoration: BoxDecoration(...)` can paint a background colour, border, borderRadius, gradient or shadow; do not set both `color` and `decoration.color` on the same `Container`, because `color` is just shorthand for a plain box decoration. `Text` displays a string and accepts a `TextStyle` for font size (`fontSize`), weight (`fontWeight: FontWeight.bold`) and colour.",
            "The grey box in the middle is `Container(height: 40, width: 200, decoration: BoxDecoration(color: Colors.grey), child: Text('Within container'))`; the bold “Elective I:” uses `TextStyle(fontWeight: FontWeight.bold, fontSize: 16)`.",
            r'''
Container(
  width: 200,
  height: 40,
  alignment: Alignment.center,
  decoration: BoxDecoration(
    color: Colors.grey.shade200,
    borderRadius: BorderRadius.circular(10),
    border: Border.all(color: Colors.grey),
  ),
  child: const Text(
    'Within container',
    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
  ),
),
''',
            "A light-grey rounded 200×40 box appears with its label centered. Adding `alignment: Alignment.center` centers the child; without it the text starts at the top-left.",
            "Sizes in Flutter are logical pixels, not physical pixels. A 200-pixel-wide box looks about the same physical size across phones with different screen densities.",
            points=[
                "`TextStyle` can be reused via `const` when all its values are compile-time constants.",
                "Width and height are requests: parent constraints still apply. A child wider than its parent is constrained or overflows depending on the layout widget.",
            ],
        ),
        lesson(
            "buttons-fab-bottombar",
            "Buttons, FloatingActionButton and BottomAppBar",
            "`ElevatedButton` is a tappable button with a raised Material look. It takes `onPressed` (a `VoidCallback`, i.e. `void Function()`) and a `child` widget such as `Text('Register')`. If `onPressed` is `null`, the button is disabled. `FloatingActionButton` (FAB) is the round action button floating above the body; `shape: CircleBorder()` makes it circular. `BottomAppBar` is a bar at the bottom of the Scaffold; `shape: CircularNotchedRectangle()` can cut a notch for a docked FAB. `Colors.lightGreen.shade500` and `shade100` pick lighter/darker tones from the same colour swatch.",
            "The Register/Cancel `ElevatedButton`s, the light-green `FloatingActionButton`, and the light-green `BottomAppBar` with play/pause/stop icons all appear in `Home.build`. The line `//floatingActionButtonLocation: FloatingActionButtonLocation.endDocked,` is commented out.",
            r'''
Scaffold(
  body: const Center(child: Text('Press the green button')),
  floatingActionButton: FloatingActionButton(
    shape: const CircleBorder(),
    backgroundColor: Colors.lightGreen.shade500,
    onPressed: () {},
    child: const Icon(Icons.add_outlined),
  ),
  floatingActionButtonLocation: FloatingActionButtonLocation.endDocked,
  bottomNavigationBar: BottomAppBar(
    shape: const CircularNotchedRectangle(),
    color: Colors.lightGreen.shade100,
    child: const SizedBox(height: 56),
  ),
)
''',
            "A circular green + button sits docked in the notch at the bottom-right of the bottom bar. Remove the commented `floatingActionButtonLocation` line from the real source and the FAB floats above the bar instead of sitting in the notch, because the default location is `endFloat`.",
            "`onPressed: () {}` is an enabled callback that does nothing. The lab's FAB and bottom icons are intentionally visual-only; in a real app you would replace the empty callbacks with actions.",
            points=[
                "The bottom bar uses `Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly)` for the play, pause, stop and voice icons; `SizedBox(width: 25)` and `Padding(padding: EdgeInsets.all(32))` are fixed spacers in that row.",
                "The commented `floatingActionButtonLocation` line is a teaching hint: `CircularNotchedRectangle` only makes sense with a docked FAB location. The preview shows the FAB over the bar without relying on that disabled line.",
            ],
        ),
        lesson(
            "data-class",
            "Data classes: ToDoMenuItem, final fields and const lists",
            "A plain Dart class can hold data for your UI. `ToDoMenuItem` has two `final` fields: `title` (a `String`) and `icon` (an `IconData`, the description of a Material icon, such as `Icons.fastfood`). Its `const` constructor uses `required` named parameters, so every instance must supply both values. The top-level `todo` list is `const`, meaning its contents are compile-time constants and cannot be changed at runtime.",
            "`ToDoMenuItem` and `const List<ToDoMenuItem> todo` sit at the bottom of `home.dart`; `PopupMenuB` reads `todo` to build its menu.",
            r'''
class ToDoMenuItem {
  final String title;
  final IconData icon;

  const ToDoMenuItem({required this.title, required this.icon});
}

const List<ToDoMenuItem> todo = [
  ToDoMenuItem(title: 'Food', icon: Icons.fastfood),
  ToDoMenuItem(title: 'Music', icon: Icons.audiotrack),
  ToDoMenuItem(title: 'Flight', icon: Icons.flight),
];
''',
            "`todo` holds three ready-made menu items. Trying `todo.add(...)` or `todo[0].title = 'Sport'` would be a compile error because both the list and its fields are constant/final.",
            "Use `final` for values that should never be reassigned after construction, and `const` for values known when the program is compiled. `required` makes a named parameter mandatory at the call site, catching missing arguments before the app runs.",
            points=[
                "`IconData` is data (a code point and font family), while `Icon` is the widget that paints it: `Icon(Icons.fastfood)`.",
                "A class used only to group data is often called a data class or model; later labs add behaviour to models such as `Task` and `Order`.",
            ],
        ),
        lesson(
            "popup-menu-snackbar",
            "PopupMenuButton<T>, map().toList() and SnackBar",
            "`PopupMenuButton<T>` shows a small menu when tapped. `T` is the type of value each menu entry carries; here it is `ToDoMenuItem`. `itemBuilder` returns the list of `PopupMenuItem<ToDoMenuItem>` widgets. Dart's `.map(...).toList()` transforms each item in `todo` into a menu entry and collects the results into a list. When the user chooses an entry, `onSelected(selectedItem)` runs with that `ToDoMenuItem`. `ScaffoldMessenger.of(context).showSnackBar(...)` then displays a temporary message bar at the bottom of the screen.",
            "`PopupMenuB` is the light-green panel with the list icon; tapping the icon opens the three-item menu, and choosing “Music” shows a SnackBar reading “Music”.",
            r'''
PopupMenuButton<ToDoMenuItem>(
  icon: const Icon(Icons.view_list),
  onSelected: (selectedItem) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(selectedItem.title)),
    );
  },
  itemBuilder: (context) => todo
      .map((item) => PopupMenuItem<ToDoMenuItem>(
            value: item,
            child: Row(
              children: [
                Icon(item.icon),
                const SizedBox(width: 8),
                Text(item.title),
              ],
            ),
          ))
      .toList(),
)
''',
            "Tap the list icon: a popup menu opens with Food, Music and Flight, each with its icon. Pick one and a SnackBar appears at the bottom with that item's title, then disappears after a few seconds.",
            "The generic `<ToDoMenuItem>` gives type safety: in `onSelected`, Dart already knows `selectedItem` is a `ToDoMenuItem`, so `selectedItem.title` is safe. `context` here is the `build` context passed to `PopupMenuB.build`; it is under `MaterialApp`, which provides the `ScaffoldMessenger`.",
            points=[
                "`PopupMenuItem` also takes `value:` — that is the object delivered to `onSelected`; its `child:` is what the user sees.",
                "`itemBuilder` receives its own `context` parameter that shadows the outer `context`; both are valid here because only the outer one is used in `onSelected`.",
                "Back in `Home`, `const PopupMenuB()` is used as a custom widget: it has a `const` constructor, so the whole menu panel can be a compile-time constant widget.",
            ],
        ),
        lesson(
            "assets-images",
            "Image.asset and pubspec.yaml assets",
            "`Image.asset('assets/images/photo1.png')` loads an image bundled with the app. The file must exist at that exact path and must be declared under `flutter: assets:` in `pubspec.yaml` — either the folder (`assets/images/`, which includes files directly inside it) or each file. `uses-material-design: true` pulls in the Material icon font and related resources. After changing `pubspec.yaml` or adding assets, stop and restart the app (hot reload alone may not pick up new assets).",
            "The bottom of the `Column` shows `Image.asset('assets/images/photo1.png', width: 1000, height: 1000)`. In the `pubspec.yaml`, the assets section lists the folder `assets/images/`. The starter lab points at a missing `assets/images/CS.jpg` to show the failure.",
            r'''
// pubspec.yaml
// flutter:
//   uses-material-design: true
//   assets:
//     - assets/images/

Image.asset(
  'assets/images/photo1.png',
  width: 320,
  height: 200,
  fit: BoxFit.cover,
)
''',
            "The class photo appears in the body. In the downloaded project, place `photo1.png` in `assets/images/`; if the file or the pubspec entry is missing, the app throws an “Unable to load asset” error instead of showing the picture.",
            "Asset paths are case-sensitive on most build targets and must match the folder layout exactly. Declaring a folder with a trailing slash includes files immediately inside it; subfolders need their own entries. Passing huge width/height values such as 1000 does not force the image to overflow a phone — parent constraints shrink it — but you should use realistic sizes and compress large images for app size and memory.",
            points=[
                "In this lab the web preview serves a resized copy (`assets/labs/photo1.jpg`), while the downloaded project keeps the asset path from the Dart source.",
                "If an asset fails to load in debug mode, check: (1) the file exists at that path, (2) `pubspec.yaml` declares it with correct indentation, (3) you did a full restart, not just hot reload.",
            ],
        ),
    ],
    glossary=[
        ("Flutter", "Google's UI toolkit for building apps from widgets in the Dart language."),
        ("Widget", "An immutable description of part of the UI; Flutter builds a tree of them from your Dart code."),
        ("BuildContext", "A widget's location in the widget tree; used to look up ancestors such as themes, MediaQuery and ScaffoldMessenger."),
        ("StatelessWidget", "A widget with no mutable state of its own; it rebuilds only when its parent rebuilds it with new data."),
        ("Scaffold", "The page skeleton with named slots such as appBar, body, floatingActionButton and bottomNavigationBar."),
        ("Layout axis", "Main axis = vertical for Column, horizontal for Row; cross axis is the other direction."),
        ("Wrap", "A layout widget that flows children onto new lines when the next child does not fit."),
        ("VoidCallback", "The Dart type void Function(): a function that takes no arguments and returns nothing; used for onPressed/onTap."),
        ("IconData", "Data describing a Material icon (for example Icons.home); Icon is the widget that displays it."),
        ("Asset", "A file such as an image or font bundled with the app and declared in pubspec.yaml."),
        ("SnackBar", "A short temporary message shown at the bottom of the screen by ScaffoldMessenger."),
        ("pubspec.yaml", "The project configuration file: name, dependencies, Flutter assets and Material design settings."),
    ],
    quiz=[
        ("What is the difference between `Row` and `Wrap` when children are too wide?", "`Row` keeps everything on one line and overflows; `Wrap` moves extra children onto new lines."),
        ("What does `void main() { runApp(const MainApp()); }` do?", "It is the program entry point; `runApp` attaches the `MainApp` widget tree to the screen."),
        ("Why does `PopupMenuButton<ToDoMenuItem>` let `onSelected` use `selectedItem.title` without a cast?", "The generic type `T` is `ToDoMenuItem`, so the callback is typed as receiving a `ToDoMenuItem`."),
        ("Where must an asset image be listed so `Image.asset` can find it?", "In `pubspec.yaml` under `flutter: assets:`, at the same path passed to `Image.asset`."),
        ("Why is `Colors.lightGreen.shade500` different from `Colors.lightGreen`?", "`Colors.lightGreen` is the base swatch; `.shade500` picks a specific tone (darker/lighter variants) from that Material color swatch."),
    ],
)


# ==========================================================================
# 2. commonwidget-starter — starter with layout, asset and model bugs
# ==========================================================================
COMMONWIDGET_STARTER = guide(
    intro=(
        "This is the same Common Widgets screen as the completed project, but the source has three "
        "typical beginner mistakes kept in place so you can see exactly what goes wrong. The first "
        "lessons map every widget, keyword and API the starter code uses, then each bug lesson "
        "explains why Flutter complains and shows the smallest fix. Compare with the completed "
        "**Common Widgets — completed app** lab as you go."
    ),
    flow=[
        "`main()` starts `MainApp`, which shows `Home` — the same structure as the completed lab.",
        "The first text pair uses a `Row` instead of a `Wrap`; on a narrow phone the texts do not fit, which triggers a RenderFlex overflow.",
        "The `Image.asset` points to `assets/images/CS.jpg`, but that file is not present in the project, so the image fails to load.",
        "`ToDoMenuItem` uses nullable `late final` fields (`String? title`, `Icon? icon`) and the menu code uses `!` to force them non-null. The list `todo` is also mutable instead of `const`.",
        "`import 'dart:io';` is unused, and the menu callback stores the title in a redundant `String d` before showing it.",
    ],
    lessons=[
        lesson(
            "starter-vs-done",
            "Reading the starter: what changed from the completed app",
            "A starter project is not a different app — it is the same app with a few edits that cause visible problems. Comparing two versions is one of the fastest ways to learn. In this starter: `Row` replaces `Wrap` in the header; the image filename changed to a missing `CS.jpg`; the menu model became nullable with `late final`; `todo` lost its `const`; `dart:io` was imported but never used; and the popup callback introduced an extra local variable.",
            "Compare `commonw/lib/src/home.dart` with `commonwidget-starter/lib/src/home.dart` using the **View source** panel in both labs.",
            r'''
// Quick comparison exercise: run this in your head, then test in the preview.
// Completed:  Wrap(children: [Text('Elective I:'), Text('Mobile Application Development')])
// Starter:    Row(children:  [Text('Elective I:'), Text('Mobile Application Development')])
//
// Completed:  const List<ToDoMenuItem> todo = [...]
// Starter:    List<ToDoMenuItem> todo = [...]
''',
            "The starter preview shows a red debug badge for the Row overflow and a broken image placeholder/message for the missing asset. The menu may still open, but the model is more fragile because its fields can be null.",
            "When something looks wrong in a lab, first ask: what is different from the working version? Then change one thing at a time and watch the preview or console. That is the same loop professional developers use when debugging.",
        ),
        lesson(
            "starter-widgets-tour",
            "Every widget in the starter screen, one by one",
            "The starter still renders a full Common Widgets screen, so almost every widget from the completed lab appears here. Use this lesson as a map of what each widget in `commonwidget-starter/lib/src/home.dart` does. Read one bullet group at a time and find the widget in **View source**; the completed lab's lessons give longer explanations of the same widgets.",
            "`commonwidget-starter/lib/main.dart`, `lib/src/home.dart` and `pubspec.yaml`; the preview shows the AppBar, body, FAB, bottom bar, popup menu and broken image built by this tree.",
            r'''
Scaffold(
  appBar: AppBar(
    leading: IconButton(icon: Icon(Icons.menu), onPressed: () {}),
    title: Text("Common Widget"),
    backgroundColor: Colors.amber,
    actions: [
      IconButton(onPressed: () {}, icon: Icon(Icons.more_vert)),
    ],
  ),
  body: SafeArea(
    child: SingleChildScrollView(
      child: Padding(
        padding: EdgeInsets.all(20.0),
        child: Column(children: [
          Row(children: [          // the bug: should be Wrap
            Text('Elective I:  '),
            Text('Mobile Application Development'),
          ]),
          SizedBox(height: 20),
          Container(
            height: 40, width: 200,
            decoration: BoxDecoration(color: Colors.grey),
            child: Text('Within container'),
          ),
          Divider(color: Colors.black, thickness: 1.3),
          ElevatedButton(onPressed: () {}, child: Text('Register')),
        ]),
      ),
    ),
  ),
  floatingActionButton: FloatingActionButton(
    shape: CircleBorder(), onPressed: () {},
    backgroundColor: Colors.lightGreen.shade500,
    child: Icon(Icons.add_outlined),
  ),
  bottomNavigationBar: BottomAppBar(
    shape: CircularNotchedRectangle(),
    color: Colors.lightGreen.shade100,
    child: Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [...]),
  ),
)
''',
            "Every piece except the header `Row` (which should be `Wrap`) renders as in the completed app: an amber AppBar with menu/more/bookmark icons, a scrollable column of text, grey box, divider, Register/Cancel buttons, popup menu trigger, broken image placeholder, green FAB and a light-green bottom bar with play, pause, stop and voice icons.",
            "If a widget name feels new, open the matching lesson in the completed **Common Widgets** lab — it is the same widget with a longer example and explanation.",
            points=[
                "**App start (Dart basics).** `import 'package:flutter/material.dart';` (plus `import 'src/home.dart';` and the unused `import 'dart:io';`) loads the libraries the file uses. `void main()` is the entry point; `runApp(const MainApp())` mounts the root widget. `class MainApp extends StatelessWidget` overrides `Widget build(BuildContext context)` and returns `const MaterialApp(debugShowCheckedModeBanner: false, home: Home())`. `MaterialApp` provides Material theming, navigation, text direction and a `ScaffoldMessenger`; `debugShowCheckedModeBanner: false` hides the red DEBUG ribbon. `const` creates a compile-time constant; `super.key` forwards the optional key parameter to the parent class.",
                "**Page skeleton.** `Home` is a `StatelessWidget` whose `build` returns `Scaffold(appBar: ..., body: ..., floatingActionButton: ..., bottomNavigationBar: ...)` — `Scaffold` is the page skeleton with named slots. `AppBar(title: Text(\"Common Widget\"), backgroundColor: Colors.amber)` shows the title in the top bar; `leading: IconButton(icon: Icon(Icons.menu), onPressed: () {})` adds a left menu icon and `actions: [...]` adds right icons (`Icons.more_vert`, `Icons.bookmark_add_outlined`). `IconButton` is a tappable icon; `Icon(Icons.name)` draws an icon from the Material icon font; `Icons` is the collection of icon names. `onPressed: () {}` is an empty callback — the button looks enabled, but tapping does nothing.",
                "**Scrollable padded body.** `body: SafeArea(child: SingleChildScrollView(child: Padding(padding: EdgeInsets.all(20.0), child: Column(...))))`. `SafeArea` keeps content away from notches and status bars; `SingleChildScrollView` lets a tall child scroll on small screens; `Padding` adds empty space around its child, and `EdgeInsets.all(20.0)` means 20 logical pixels on every side.",
                "**Vertical stack, spacers and dividers.** `Column(mainAxisAlignment: MainAxisAlignment.center, children: [...])` stacks children top-to-bottom; `mainAxisAlignment` distributes extra space along that vertical axis (`center` packs them in the middle when height allows). `children` is a Dart list of widgets. `SizedBox(height: 20)` is an empty 20-pixel-tall spacer. `Divider(color: Colors.black, thickness: 1.3)` draws a black 1.3-pixel horizontal line between sections.",
                "**Header Row (the bug) and TextStyle.** `Row(children: [Text('Elective I:  ', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)), Text('Mobile Application Development')])` places both `Text`s on one horizontal line; `TextStyle(fontWeight: FontWeight.bold, fontSize: 16)` makes the label bold at 16 logical pixels. `Row` lays children out horizontally and never wraps, unlike `Wrap`. For a `Row`, `mainAxisAlignment` works horizontally (the button row uses `MainAxisAlignment.spaceEvenly`) and `crossAxisAlignment` vertically.",
                "**Boxed text.** `Container(height: 40, width: 200, decoration: BoxDecoration(color: Colors.grey), child: Text('Within container'))`. `Container` combines size (`height`, `width`), padding/margin, alignment and a `decoration`. `BoxDecoration` paints backgrounds, borders, corner radius or shadows; use either `decoration:` or the shorthand `color:` on one Container, never both. This starter box has no `alignment`, so its text starts at the top-left; adding `alignment: Alignment.center` centers it.",
                "**Buttons, FAB and the bottom bar.** `ElevatedButton(onPressed: () {}, child: Text('Register'))` is a raised Material button; `onPressed: null` would make it disabled (Cancel is the same). `FloatingActionButton(shape: CircleBorder(), onPressed: () {}, child: Icon(Icons.add_outlined), backgroundColor: Colors.lightGreen.shade500)` is the floating action button, made round by `CircleBorder()`. `BottomAppBar(shape: CircularNotchedRectangle(), color: Colors.lightGreen.shade100, child: Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [...]))` is the bottom bar; `CircularNotchedRectangle()` cuts a notch for a docked FAB, and `Colors.lightGreen.shade500` / `.shade100` pick tones from Material's light-green swatch. Its `Row` holds `IconButton(onPressed: () {}, icon: Icon(Icons.play_arrow))` plus plain icons (`Icons.pause`, `Icons.stop`, `Icons.record_voice_over`), an empty `SizedBox(width: 25.0)` gap and a `Padding(padding: EdgeInsets.all(32.0))` spacer. The `floatingActionButtonLocation: FloatingActionButtonLocation.endDocked` line is commented out with `//`, so the default FAB location is used.",
                "**Popup menu.** `class PopUpMenuB extends StatelessWidget` returns `Container(height: 150, width: double.infinity, child: Center(child: PopupMenuButton<ToDoMenuItem>(icon: Icon(Icons.view_list), onSelected: ..., itemBuilder: ...)))`. `double.infinity` asks for the maximum allowed width; `Center` centers the trigger. `PopupMenuButton<T>` is a button that opens a menu of `PopupMenuItem<T>` entries; `itemBuilder` returns the list and `onSelected` runs with the chosen `T` (here a `ToDoMenuItem`). Inside, `todo.map((ToDoMenuItem t) { return PopupMenuItem<ToDoMenuItem>(value: t, child: Row(children: [Icon(t.icon!.icon), SizedBox(width: 15), Text(t.title!)])); }).toList()` turns each item in `todo` into a `PopupMenuItem` and collects the results into a `List` with `.toList()`. `value: t` is what `onSelected` receives; `Icon(t.icon!.icon)` draws the icon and `SizedBox(width: 15)` adds a gap.",
            ],
        ),
        lesson(
            "starter-dart-details",
            "Models, null safety, strings, assets and pubspec in the starter",
            "The rest of the starter's concepts are Dart-level: how the menu data class is declared, how nullable fields and `!` work, how strings interpolate values, how an asset is loaded, and which warnings the analyzer reports. Fixing these makes the app safer even before you fix the visible header and image bugs.",
            "`ToDoMenuItem`, `todo`, `PopUpMenuB.onSelected` and `Image.asset` in `commonwidget-starter/lib/src/home.dart`; `pubspec.yaml`; and the unused `import 'dart:io';` at the top of `home.dart`.",
            r'''
// Fragile starter model: nullable, optional, mutable list
class ToDoMenuItem {
  late final String? title;
  late final Icon? icon;
  ToDoMenuItem({this.title, this.icon});
}
List<ToDoMenuItem> todo = [
  ToDoMenuItem(title: 'Food', icon: Icon(Icons.fastfood_rounded)),
];

// Robust model: non-nullable, required, const list
class ToDoMenuItemFixed {
  final String title;
  final IconData icon;
  const ToDoMenuItemFixed({required this.title, required this.icon});
}
const List<ToDoMenuItemFixed> todoFixed = [
  ToDoMenuItemFixed(title: 'Food', icon: Icons.fastfood_rounded),
];
''',
            "With the fragile model, `ToDoMenuItem()` compiles with both fields null and `t.title!` throws “Null check operator used on a null value” when the menu builds. With the robust model every item must supply a non-null title and `IconData`, so the compiler prevents missing values before the app runs and no `!` is needed.",
            "Use non-nullable types and `required` for values that must always exist; use nullable types only for data that can truly be missing, and handle null with checks instead of `!`. Run `flutter analyze` after edits to catch warnings such as the unused `dart:io` import.",
            points=[
                "**`ToDoMenuItem`, `late final` and `?`.** In the starter, `late final String? title; late final Icon? icon;` are `late` (assigned before first read), `final` (assigned only once) and nullable (`?`). The constructor `ToDoMenuItem({this.title, this.icon});` makes both named parameters optional, so an item with null values is legal. `Icon` is a widget, while `IconData` (such as `Icons.fastfood_rounded`) is the icon description stored in the completed model; wrapping `IconData` in `Icon(...)` is how it is displayed.",
                "**Null-check operator (`!`).** `!` tells Dart “trust me, this is not null”. In `PopUpMenuB`, `valueSelected.title!`, `t.icon!.icon` and `t.title!` all force nullable values to non-null; if one is actually null the app throws at runtime. `String d = valueSelected.title!;` just copies the title into a local variable before `Text(\"$d\")`; calling `showSnackBar(SnackBar(content: Text(valueSelected.title!)))` or using a non-nullable model is simpler.",
                "**`required`, `const` and list mutability.** `const ToDoMenuItem({required this.title, required this.icon});` uses `required` so callers must pass both named arguments, and `const` so constant instances can be built at compile time. `const List<ToDoMenuItem> todo = [...]` guarantees the list and its constant items cannot be modified; the starter's `List<ToDoMenuItem> todo = [...]` is mutable (`todo.add(...)` would compile). `final` fields cannot be reassigned after construction.",
                "**String interpolation.** `SnackBar(content: Text(\"$d\"))` inserts the value of `d` into the string; `${expression}` inserts any expression such as `${selectedItem.title}` or `${2 + 3}`. In Dart source a literal dollar sign is written with a backslash before it inside the string. `ScaffoldMessenger.of(context).showSnackBar(...)` shows a temporary SnackBar at the bottom of the Scaffold; `ScaffoldMessenger` comes from `MaterialApp` above this widget, so the page's `build` context can find it.",
                "**Imports and analyzer warnings.** `import 'dart:io';` would give access to files, sockets and processes, but this UI never uses it, so `flutter analyze` reports “Unused import”. `package:flutter/material.dart` is the Material widget library; `src/home.dart` is the local file with `Home`. Delete unused imports to keep the analyzer clean.",
                "**Asset images and `pubspec.yaml`.** `Image.asset('assets/images/CS.jpg', height: 100, width: 100)` asks Flutter to bundle and display that exact path at 100×100 logical pixels. `pubspec.yaml` must list `assets: - assets/images/` under `flutter:` (it does, alongside `uses-material-design: true`, which brings in the Material icon font). Listing a folder only includes files that actually exist there: `CS.jpg` is missing, so loading fails with “Unable to load asset”. The completed project uses `photo1.png`; `fit: BoxFit.cover` or `fit: BoxFit.contain` can control cropping and scaling, and `alignment` positions the image within its box.",
            ],
        ),
        lesson(
            "row-overflow",
            "“RenderFlex overflowed”: why Row overflows and how to fix it",
            "A `Row` lays out all its children on one horizontal line. It first gives each child its natural width; if the total is larger than the available width, there is no room, and Flutter reports a `RenderFlex overflowed by N pixels on the right` error in debug mode. The familiar yellow-and-black striped bar is Flutter warning you that pixels are being drawn outside the allowed area. The exact number of pixels depends on screen width and text scaling, which is why it appears on a phone-sized preview and not on a wide desktop.",
            "The starter's first body child is `Row(children: [Text('Elective I:  ', style: ...), Text('Mobile Application Development')])`; the preview paints the overflow and shows the measured pixel amount.",
            r'''
// Buggy:
Row(
  children: const [
    Text('Elective I:  ', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
    Text('Mobile Application Development'),
  ],
)

// Fix 1: let the pair wrap onto two lines
Wrap(
  spacing: 4,
  runSpacing: 4,
  children: const [
    Text('Elective I:  ', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
    Text('Mobile Application Development'),
  ],
)

// Fix 2: keep one line but let the flexible child shrink/wrap
Row(
  children: const [
    Text('Elective I:  ', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
    Expanded(child: Text('Mobile Application Development')),
  ],
)
''',
            "With `Wrap`, the second text drops below the label when needed. With `Expanded`, the second text stays on the first line and wraps inside the remaining width. Both remove the overflow stripe; `Row` alone does not.",
            "Overflow is a layout warning, not usually a crash: the app may keep running with clipped/striped pixels, but it is still a bug. Test your layouts at narrow widths and with large accessibility text sizes.",
            points=[
                "`Expanded` forces its child to take the remaining space; `Flexible` lets it take at most the remaining space and shrink if needed.",
                "Other fixes: make the font smaller, shorten the text, or use `Wrap` when a flexible two-row layout is fine.",
                "A `Column` can overflow vertically the same way when its children are taller than the available height.",
            ],
        ),
        lesson(
            "missing-asset",
            "“Unable to load asset”: missing files and pubspec paths",
            "`Image.asset('assets/images/CS.jpg')` asks Flutter's asset bundle for that exact file. Declaring `assets/images/` in `pubspec.yaml` tells Flutter which folder to include — it does not create files. If `CS.jpg` is not inside `assets/images/` in the project, loading fails and the console shows `Unable to load asset: \"assets/images/CS.jpg\"`. This is a runtime error (the widget may show an error placeholder or throw during loading), separate from a layout overflow.",
            "The starter's `Image.asset('assets/images/CS.jpg', height: 100, width: 100)` points at a file that is not in the project; the preview reproduces the failure message below the phone.",
            r'''
// pubspec.yaml — this only says "include files that exist in assets/images/"
// flutter:
//   uses-material-design: true
//   assets:
//     - assets/images/

// lib/src/home.dart
Image.asset(
  'assets/images/CS.jpg', // must exist at this exact path and case
  height: 100,
  width: 100,
),
''',
            "If `assets/images/CS.jpg` exists (and you restart the app), the picture appears at 100×100. If not, the console reports “Unable to load asset” and the image fails. The completed `commonw` project points at `assets/images/photo1.png` instead.",
            "After adding an asset or editing `pubspec.yaml`, run `flutter pub get` if needed and do a full hot restart. Hot reload does not re-bundle new assets. Check spelling, folder depth, file extension and case.",
            points=[
                "Declaring a folder ends with a slash: `assets/images/`. Declaring individual files lists each path without a trailing slash.",
                "A missing asset is not fixed by changing only the pubspec entry: the actual file must be there.",
                "In this study site, the preview's image path is served from `assets/labs/...`; the Dart source keeps the project-relative path.",
            ],
        ),
        lesson(
            "null-safety-model",
            "Nullable fields, `late final`, and the `!` operator",
            "Dart's sound null safety separates nullable types (`String?`, `Icon?`) from non-nullable ones (`String`, `IconData`). A nullable variable may hold `null`; before using it as a non-null value you must check it, provide a default, or use `!`. The `!` operator is a promise: “I know this is not null” — if it is null at runtime, the app throws. In the starter, `late final String? title` and `late final Icon? icon` are declared nullable even though the constructor always fills them, so every read needs `!`: `t.icon!.icon` and `t.title!`. That adds noise and runtime risk for no benefit.",
            "`ToDoMenuItem` in the starter uses `late final String? title; late final Icon? icon; ToDoMenuItem({this.title, this.icon});` and `PopUpMenuB` uses `valueSelected.title!`, `t.icon!.icon` and `t.title!`.",
            r'''
// Fragile starter style:
class ToDoMenuItem {
  late final String? title;
  late final Icon? icon;
  ToDoMenuItem({this.title, this.icon}); // can be called with no arguments
}

// Robust style (same idea as the completed lab):
class ToDoMenuItem {
  final String title;
  final IconData icon;
  const ToDoMenuItem({required this.title, required this.icon});
}

// Reading a nullable safely without !:
final String label = item.title ?? 'Untitled';
if (item.icon != null) {
  Icon(item.icon);
}
''',
            "With the robust class, the compiler guarantees `title` and `icon` are never null, so no `!` is needed anywhere. With the starter class, `ToDoMenuItem()` is legal with null fields; later `t.title!` or `t.icon!.icon` throws a “Null check operator used on a null value” error when the menu opens.",
            "Prefer making fields non-nullable and `required` when a value is always needed. Use nullable types only when “missing” is a real, expected state, and handle it explicitly with `if`, `??`, or pattern matching instead of sprinkling `!`.",
            points=[
                "`late` means “I will assign this before reading it”; it does not mean nullable. `late final String title;` can be assigned once in the constructor, but `late final String? title` still allows null.",
                "`Icon` is a widget, while `IconData` is the icon description. Storing `IconData` in the model is lighter and cleaner; callers wrap it in `Icon(item.icon)`.",
                "In the starter, `ToDoMenuItem({this.title, this.icon})` makes both parameters optional; the model incorrectly allows an item with no title or icon.",
            ],
        ),
        lesson(
            "cleanup-debug",
            "Small cleanups: unused imports, mutable lists and extra variables",
            "Not every bug is visual. `import 'dart:io';` gives access to file/network/process APIs, but this UI never uses it, so Dart's analyzer warns “Unused import”. The `todo` list in the starter is a non-const `List<ToDoMenuItem>`, so it could be modified at runtime; declaring it `const` (with a const constructor and const items) guarantees it stays fixed. The callback `String d = valueSelected.title!; ... Text(\"$d\")` is not wrong, but the intermediate variable hides the simple `selectedItem.title` you saw in the completed lab.",
            "At the top of the starter file is `import 'dart:io';`; near the bottom `List<ToDoMenuItem> todo = [...]`; inside `onSelected` the extra `String d` is declared.",
            r'''
// Dart string interpolation: $name inserts a value inside a string
final title = 'Music';
print('Chosen: $title');            // Chosen: Music
print('Title length: ${title.length}'); // use ${...} for expressions

// $d works, but directly using the selected field is clearer:
onSelected: (selectedItem) {
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(content: Text(selectedItem.title)),
  );
},
''',
            "With cleanups, the starter behaves like the completed app (once the Row and asset bugs are also fixed) and the analyzer reports no unused-import warning. Shorter code is easier to read and less likely to hide a bug.",
            "Run `flutter analyze` regularly. Treat warnings as small bugs: unused imports and unnecessary `!` operators tend to multiply. Make a list of the three starter bugs (layout, asset, null-safety) and verify each fix in the preview before moving on.",
            points=[
                "Debugging checklist for this lab: (1) read the red error text, (2) find the matching widget/property in source, (3) reproduce at a narrow width, (4) fix one cause, (5) hot reload or restart and recheck.",
                "A `const` list needs a `const` constructor and const elements; if an element is not a compile-time constant, the compiler tells you exactly where.",
                "Use `flutter analyze` and the debug console together: the analyzer catches static issues, while runtime logs show asset and null-check failures.",
            ],
        ),
    ],
    glossary=[
        ("Starter project", "A partially completed project that intentionally keeps some bugs or unfinished parts for you to fix."),
        ("RenderFlex overflow", "A debug warning that a Row/Column's children exceed the available space; shown as a yellow-and-black stripe."),
        ("late", "A Dart keyword promising a field will be initialized before it is first read; combined with final it allows one later assignment."),
        ("Null safety", "Dart's type system that distinguishes nullable (String?) from non-nullable (String) types."),
        ("Null check operator (`!`)", "Forces a nullable value to be treated as non-null; throws at runtime if the value is actually null."),
        ("`required`", "Keyword making a named constructor parameter mandatory."),
        ("`IconData`", "The description of an icon glyph; wrap it in `Icon(...)` to display it."),
        ("Asset", "A bundled file declared in pubspec.yaml; missing or misspelled assets throw “Unable to load asset”."),
        ("`Expanded` / `Flexible`", "Widgets that let a child share the remaining space in a Row or Column; Expanded is strict (fill), Flexible allows shrinking."),
    ],
    quiz=[
        ("Why does the starter header overflow when the completed app's header does not?", "The starter uses `Row`, which never wraps; the completed app uses `Wrap`, which moves the second text to a new line."),
        ("What does `valueSelected.title!` do if `title` is null?", "It throws a runtime error: “Null check operator used on a null value”."),
        ("How do you fix “Unable to load asset: assets/images/CS.jpg”?", "Make sure the file exists at `assets/images/CS.jpg` (exact case) and is covered by a `assets/images/` entry in pubspec.yaml, then fully restart the app."),
        ("Why is `late final String? title` a poor choice when every item has a title?", "It allows null and delays checking until runtime; `final String title` with a `required` constructor parameter guarantees a value at compile time."),
        ("What tool reports an unused `dart:io` import before you even run the app?", "`flutter analyze` (the Dart analyzer) reports it as a warning."),
    ],
)


# ==========================================================================
# 3. taskmate — complete to-do app (424 lines)
# ==========================================================================
TASKMATE = guide(
    intro=(
        "TaskMate is the biggest lab in the course, and it is a complete small app: data model, "
        "light/dark themes, filters, a modal add-task sheet, swipe-to-delete with undo, statistics, "
        "settings and bottom navigation. Don't try to memorise all 424 lines at once. Read the flow "
        "below first to see the shape of the app, then study one lesson at a time and tap the "
        "matching control in the preview."
    ),
    flow=[
        "`main()` is a one-line arrow function that calls `runApp(const TaskApp())`; `TaskApp` is a `StatefulWidget` that owns the single `_isDark` flag and builds `MaterialApp` with light/dark themes and `title: 'TaskMate'`.",
        "`MaterialApp.home` is `HomeShell`, which receives `isDark` and an `onThemeChanged` callback from its parent.",
        "`HomeShell` owns the task list `_tasks`, the active tab `_tab`, and the filter `_filter`. It builds the current page from `pages[_tab]`.",
        "The Tasks page filters `_tasks` into `_visibleTasks`, shows filter chips and either an empty state or a `ListView.builder` of swipeable task cards. The floating + button opens a modal bottom sheet that adds a task.",
        "The Stats page computes totals/progress from the same `_tasks` list. The Settings page toggles dark mode by calling the parent's callback, which calls `setState` in `TaskApp` and rebuilds the whole app with the other theme.",
    ],
    lessons=[
        lesson(
            "data-model",
            "The Task model and in-memory lists",
            "An app's data usually lives in plain Dart classes. `Task` has three mutable fields: `title`, `category` and `done`. Its constructor requires `title` and `category`, and gives `done` a default of `false`. `kCategories` is a `const` list of allowed category names. Inside the state, `_tasks` is a `List<Task>` holding the current tasks. Because `Task` objects are mutable, the app can flip `task.done` directly and call `setState`.",
            "The top of `taskmate/lib/main.dart` defines `Task` and `kCategories`; `_HomeShellState` creates the starter list `_tasks` with four tasks.",
            r'''
class Task {
  String title;
  String category;
  bool done;

  Task({required this.title, required this.category, this.done = false});
}

const List<String> kCategories = ['Study', 'Work', 'Personal'];

final List<Task> tasks = [
  Task(title: 'Finish Flutter lab', category: 'Study'),
  Task(title: 'Read chapter 4 notes', category: 'Study', done: true),
];
''',
            "The first task starts incomplete and the second starts completed. Changing `tasks[0].done = true` changes that same object, while `const` prevents any accidental change to the category list.",
            "Store data where it is needed and keep a single source of truth. Here the task list lives in `_HomeShellState`, so both the Tasks and Stats pages can read the same objects and stay in sync.",
            points=[
                "`this.done = false` is a default value for an optional named parameter; callers may omit `done`.",
                "`final List<Task> _tasks` means the list reference cannot be replaced, but the list's contents (adding/removing tasks and changing task fields) still can change.",
            ],
        ),
        lesson(
            "state-lifting",
            "StatefulWidget, State, setState and lifting state up",
            "A `StatefulWidget` is split into two classes: the widget (immutable configuration) and its `State` object (mutable data that survives rebuilds). Calling `setState(() { ... })` changes fields inside the State and schedules a rebuild of that widget's `build` method. TaskMate 'lifts' the dark-mode flag up to `TaskApp` because the whole `MaterialApp` needs the theme. `HomeShell` receives `isDark` and `onThemeChanged` as constructor values; when the switch changes, `HomeShell` calls `widget.onThemeChanged(value)`, which runs the parent's `setState` and rebuilds `TaskApp`.",
            "`TaskApp` / `_TaskAppState` own `_isDark` and pass `isDark` and `onThemeChanged` into `HomeShell`. `_HomeShellState` reads them through `widget.isDark` and `widget.onThemeChanged`.",
            r'''
class Counter extends StatefulWidget {
  const Counter({super.key});
  @override
  State<Counter> createState() => _CounterState();
}

class _CounterState extends State<Counter> {
  int count = 0; // mutable state lives here

  void increment() {
    setState(() {
      count = count + 1;
    });
  }

  @override
  Widget build(BuildContext context) {
    return TextButton(onPressed: increment, child: Text('Count: $count'));
  }
}
''',
            "Each tap calls `increment`, which changes `count` inside `setState`. Flutter then calls `build` again and the label updates to “Count: 1”, “Count: 2”, and so on.",
            "`setState` does two jobs: it changes the field and tells Flutter the UI is now out of date. Change the field outside `setState` and the value changes but the screen may not update until some other rebuild happens. Never put long-running work inside the `setState` callback — change the state there and do async work outside.",
            points=[
                "Widgets are immutable: `HomeShell`'s `isDark` field cannot be edited by its State; the State asks the parent to rebuild it with a new value via `widget.onThemeChanged`.",
                "`widget` inside a State class refers to the current widget configuration (the `HomeShell` instance that created this State).",
                "`ValueChanged<bool>` is Dart's shorthand for `void Function(bool)`: a callback taking a bool and returning nothing.",
            ],
        ),
        lesson(
            "themes",
            "MaterialApp themes: theme, darkTheme and ThemeMode",
            "`MaterialApp` can hold two complete themes: `theme` (used in light mode) and `darkTheme` (used in dark mode). `themeMode` chooses which one is active: `ThemeMode.light` always uses `theme`, `ThemeMode.dark` always uses `darkTheme`, and `ThemeMode.system` follows the phone's setting. `ThemeData(colorSchemeSeed: Colors.teal, useMaterial3: true)` generates a Material 3 `ColorScheme` — a coherent set of roles such as `primary`, `surface`, `secondaryContainer`, `onSecondaryContainer` and `errorContainer` — from one seed colour. The dark variant adds `brightness: Brightness.dark` so the generated tones are dark and readable.",
            "`_TaskAppState.build` chooses `themeMode: _isDark ? ThemeMode.dark : ThemeMode.light`, defines `theme` and `darkTheme`, and rebuilds when the Settings switch changes `_isDark`.",
            r'''
MaterialApp(
  debugShowCheckedModeBanner: false,
  themeMode: isDark ? ThemeMode.dark : ThemeMode.light,
  theme: ThemeData(
    colorSchemeSeed: Colors.teal,
    useMaterial3: true,
  ),
  darkTheme: ThemeData(
    colorSchemeSeed: Colors.teal,
    brightness: Brightness.dark,
    useMaterial3: true,
  ),
  home: const HomePage(),
)
''',
            "When `isDark` is false the app uses the light teal scheme; when true every Material widget (AppBar, cards, NavigationBar, buttons, SnackBar) switches to the generated dark scheme without editing each widget.",
            "Read theme colours through `Theme.of(context).colorScheme` rather than hard-coding values. Then switching themes, or changing the seed colour, updates all widgets consistently. `const` widgets that depend on the theme still rebuild because they call `Theme.of(context)` inside a non-const `build`; the inherited theme change invalidates their element.",
            points=[
                "`_isDark ? ThemeMode.dark : ThemeMode.light` is a conditional (ternary) expression: `condition ? valueIfTrue : valueIfFalse`.",
                "`Theme.of(context)` looks up the nearest `Theme` inherited widget; `MaterialApp` inserts it above `home`.",
                "Set `useMaterial3: true` explicitly if you are following Material 3 tutorials, because defaults can vary between Flutter versions.",
            ],
        ),
        lesson(
            "filter-lists",
            "Filtering lists: where, toList, map and list updates",
            "The Tasks page shows only the tasks that match the selected filter. `_visibleTasks` is a getter that returns a new list: `_tasks.where((t) => !t.done).toList()` for Active, `_tasks.where((t) => t.done).toList()` for Done, and the original `_tasks` for All. The arrow `(t) => !t.done` is a short function returning true for tasks not done. `where` lazily selects matching items; `toList()` turns the result into a real list. Add/remove operations use `_tasks.insert(0, newTask)`, `_tasks.remove(task)`, `_tasks.removeWhere((t) => t.done)` and `_tasks.indexOf(task)`.",
            "`_visibleTasks` feeds `_buildTasksPage`; `_addTask` prepends new tasks; `_clearCompleted` removes done ones; `_tasks.indexOf(task)` is used later for undo.",
            r'''
final List<int> numbers = [1, 2, 3, 4, 5];
final evens = numbers.where((n) => n % 2 == 0).toList(); // [2, 4]
final labels = numbers.map((n) => 'Item $n').toList();  // ['Item 1', ...]

// Collection-if and collection-for inside a widget list:
Row(
  children: [
    if (showAll) const Text('All tasks'),
    for (final entry in ['All', 'Active', 'Done'].asMap().entries)
      Text('${entry.key}: ${entry.value}'),
  ],
)
''',
            "`evens` is `[2, 4]` and `labels` is a new list of strings; the original list is unchanged. In the app, choosing Active updates `_filter` inside `setState`, so `_visibleTasks` is recomputed on the next build and only active tasks render.",
            "Filters should be derived from the source list when building (as this getter does) instead of maintaining a second copy that can get out of sync. Note `where` returns a lazy iterable: call `.toList()` if you need list operations or to pass it to `ListView`.",
            points=[
                "`.asMap().entries` turns a list into index/value pairs (`entry.key` is the index, `entry.value` the string), which is handy for filter chips.",
                "Arrow syntax `(t) => !t.done` is a one-expression function; for multiple statements use braces `{ ... }`.",
                "`insert(0, task)` adds at the front in O(n) time; fine for small lists. For very large lists, consider a different data structure.",
            ],
        ),
        lesson(
            "snackbar-helper",
            "Cascade calls, optional named parameters and SnackBarAction",
            "`_showMessage` hides the current snackbar and shows a new one using Dart's cascade operator `..`: `ScaffoldMessenger.of(context)..hideCurrentSnackBar()..showSnackBar(...)` calls both methods on the same messenger without repeating the receiver. Its signature is `void _showMessage(String text, {SnackBarAction? action})`: the braces make `action` an optional named parameter, and `SnackBarAction?` means callers may omit it or pass null. A `SnackBarAction` has a `label` and an `onPressed` callback, shown as a button on the snackbar (used for UNDO).",
            "`_showMessage` sits in `_HomeShellState`; it is called when adding/clearing tasks and when a task is deleted, with an Undo `SnackBarAction` in the delete case.",
            r'''
void _showMessage(String message, {SnackBarAction? action}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(content: Text(message), action: action),
    );
}

void example() {
  _showMessage('Task saved');
  _showMessage('Completed tasks cleared');
  _showMessage('Thing deleted', action: SnackBarAction(
    label: 'UNDO',
    onPressed: () { /* restore here */ },
  ));
}
''',
            "The first snackbar is replaced by the second instead of queueing behind it; the third shows an UNDO button on the right. If `hideCurrentSnackBar` were omitted, new snackbars would queue and each stay for its full duration before the next appears.",
            "`ScaffoldMessenger.of(context)` uses the context from the State's `build` method. Because `MaterialApp` creates a messenger above the home page, this works even though the `Scaffold` is returned inside the same `build` call (unlike `Scaffold.of(context)`, which looks for a Scaffold ancestor).",
            points=[
                "A cascade `object..a()..b()` evaluates to the object, calls `a()` then `b()` on it, and is useful for configuring/acting on one object.",
                "Optional named parameters are a Dart alternative to overloading methods: `{SnackBarAction? action}` lets each call pass only what it needs.",
                "SnackBars from `showSnackBar` normally queue one after another; `hideCurrentSnackBar()` removes the visible one immediately and `removeCurrentSnackBar()` removes it without animation.",
            ],
        ),
        lesson(
            "add-sheet",
            "Modal bottom sheets, TextEditingController and StatefulBuilder",
            "`showModalBottomSheet` slides a panel up from the bottom over the app, blocking interaction with the page behind it. `isScrollControlled: true` allows the sheet to be as tall as needed; `showDragHandle: true` adds the little drag bar. The `builder` receives `sheetContext`, which belongs to the sheet's route. `TextEditingController` holds the text field's value; `MediaQuery.of(context).viewInsets.bottom` reports the keyboard height, so adding it to the sheet's bottom padding lifts the content above the keyboard. The sheet needs its own temporary state for the selected `category` chip: `StatefulBuilder` gives you a `setSheetState` callback that rebuilds just the sheet. `TextInputAction.done` changes the keyboard's enter key to “done”, and `onSubmitted` calls the same submit function as the button. `trim()` removes surrounding spaces; `isEmpty` checks for an empty name. `Navigator.pop(sheetContext)` closes the sheet after adding the task.",
            "`_showAddSheet` in `_HomeShellState` opens the sheet; the + button's `onPressed: _showAddSheet` triggers it. Pressing Enter on the keyboard or tapping “Add task” adds the task and closes the sheet.",
            r'''
final controller = TextEditingController();
String category = kCategories.first;

showModalBottomSheet(
  context: context,
  isScrollControlled: true,
  showDragHandle: true,
  builder: (sheetContext) {
    return StatefulBuilder(
      builder: (context, setSheetState) {
        return Padding(
          padding: EdgeInsets.fromLTRB(
            20, 0, 20,
            MediaQuery.of(context).viewInsets.bottom + 20,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: controller,
                autofocus: true,
                textInputAction: TextInputAction.done,
                onSubmitted: (_) { /* submit */ },
                decoration: const InputDecoration(
                  labelText: 'What needs to be done?',
                  border: OutlineInputBorder(),
                ),
              ),
              Wrap(
                spacing: 8,
                children: kCategories.map((c) => ChoiceChip(
                  label: Text(c),
                  selected: category == c,
                  onSelected: (_) => setSheetState(() => category = c),
                )).toList(),
              ),
            ],
          ),
        );
      },
    );
  },
);
''',
            "The sheet opens above the page with a drag handle. Tapping a ChoiceChip highlights only that category; typing and pressing the keyboard's done key or the Add button calls submit, adds the task to the list, and closes the sheet. The sheet stays above the keyboard because of `viewInsets.bottom`.",
            "Create the `TextEditingController` outside the builder (once per sheet) so it does not reset on every rebuild, and dispose it when the sheet closes if you keep it in a State class. `StatefulBuilder` is the quick way to add local state to a modal; for a larger form, make a dedicated `StatefulWidget` for the sheet.",
            points=[
                "`TextField` is the basic editable text widget; `onSubmitted` fires when the user presses the keyboard action key, not when they type each character.",
                "`Wrap(spacing: 8, ...)` lays the category chips out with 8 px gaps and moves chips to a new line when needed.",
                "`Navigator.pop(sheetContext)` closes the modal route. Calling `Navigator.pop(context)` with the page's context might pop the page instead, so using the sheet's context is clearer and safer.",
            ],
        ),
        lesson(
            "listview-tiles",
            "Bounded height, ListView.builder, Card and ListTile",
            "A `Column` containing a `ListView` needs bounded height or it will try to grow forever. Wrapping the list in `Expanded` inside a `Column` gives it the remaining vertical space. `ListView.builder` creates children lazily: `itemCount` says how many rows exist and `itemBuilder(context, index)` builds only the visible rows, which is efficient for long lists. `Card` gives Material elevation and rounded corners; `ListTile` is a standard row with `leading`, `title`, `subtitle`, `trailing` and `onTap` slots. `Checkbox(value: task.done, onChanged: (value) => setState(() => task.done = value ?? false))` toggles a boolean; `?? false` handles the nullable `value` by defaulting to false. `TextDecoration.lineThrough` draws a line through completed task titles.",
            "`_buildTasksPage` puts the `ListView.builder` inside `Expanded`. `_buildTaskTile` returns a `Dismissible` wrapping a `Card`/`ListTile`/`Checkbox`.",
            r'''
Expanded(
  child: tasks.isEmpty
      ? const Center(child: Text('Nothing here yet'))
      : ListView.builder(
          itemCount: tasks.length,
          itemBuilder: (context, index) {
            final task = tasks[index];
            return ListTile(
              leading: Checkbox(
                value: task.done,
                onChanged: (value) =>
                    setState(() => task.done = value ?? false),
              ),
              title: Text(
                task.title,
                style: TextStyle(
                  decoration:
                      task.done ? TextDecoration.lineThrough : null,
                ),
              ),
              onTap: () => setState(() => task.done = !task.done),
            );
          },
        ),
)
''',
            "The list fills the space between the filter chips and the bottom bar and scrolls independently. Tapping a checkbox or tapping the row flips `done`, immediately showing or removing the strikethrough. If no tasks match the filter, the empty-state message appears instead.",
            "Do not put a `ListView` directly inside a `Column` without `Expanded`, `SizedBox` height, or `shrinkWrap: true` — it has no height limit and throws a layout error. `ListView.builder` is preferred over building every child with `ListView(children: [...])` when the list may be long.",
            points=[
                "`value ?? false` means “use value if it is not null, otherwise false”. `Checkbox.onChanged` always passes `bool?`.",
                "`ListTile.onTap` and `Checkbox.onChanged` both toggle the same field; in the real app tapping the checkbox or the tile works.",
                "The `TextStyle` only changes the decoration; colour is set separately from `scheme.outline` for completed tasks.",
            ],
        ),
        lesson(
            "dismissible-undo",
            "Keys, Dismissible and undo",
            "`Dismissible` makes a list item swipeable. Its `key` must uniquely identify the item — here `ObjectKey(task)` uses the `Task` object's identity, so Flutter knows which row moved or was removed even when indexes shift. `direction: DismissDirection.endToStart` allows swiping only from the trailing edge toward the start (right-to-left in a left-to-right layout). `background` is the widget revealed underneath during the swipe — the red delete area. When the swipe completes, `onDismissed` runs. The code saves the task's current index, removes it in `setState`, then shows a snackbar with an UNDO action that inserts the same task back at that index.",
            "`_buildTaskTile` returns a `Dismissible` with `key: ObjectKey(task)`, `direction: DismissDirection.endToStart`, a delete `background`, and an `onDismissed` that calls `_tasks.indexOf(task)`, `_tasks.remove(task)` and `_showMessage(..., action: SnackBarAction(label: 'UNDO', ...))`.",
            r'''
Dismissible(
  key: ObjectKey(task),
  direction: DismissDirection.endToStart,
  background: Container(
    alignment: Alignment.centerRight,
    padding: const EdgeInsets.only(right: 24),
    color: Colors.red.shade100,
    child: const Icon(Icons.delete),
  ),
  onDismissed: (_) {
    final position = tasks.indexOf(task);
    setState(() => tasks.remove(task));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('"${task.title}" deleted'),
        action: SnackBarAction(
          label: 'UNDO',
          onPressed: () => setState(() => tasks.insert(position, task)),
        ),
      ),
    );
  },
  child: Card(child: ListTile(title: Text(task.title))),
)
''',
            "Swipe a row left: the delete background appears, then the row disappears and a snackbar offers UNDO. Press UNDO and the same task returns in its old position. Without a key, Flutter could not tell rows apart and would animate the wrong row or throw a “Dismissible widget must have a key” error.",
            "Keys are Flutter's way of preserving a widget's identity across rebuilds. `ObjectKey(object)` is based on the object's identity, while `ValueKey(value)` is based on a value that compares with `==`. Use a stable unique key for list items; never use the loop index if items can be inserted or removed.",
            points=[
                "Capture `position` before removing the task; after removal, `indexOf(task)` returns -1.",
                "`removeWhere((t) => t.done)` removes all completed tasks in one call; `_clearCompleted` uses it from the menu and settings.",
                "The `background` in TaskMate is a `Container` with `alignment: Alignment.centerRight`, an error-coloured box and a delete icon.",
            ],
        ),
        lesson(
            "stats-progress",
            "Derived statistics, progress bars and collection-for",
            "The Stats page proves that UI can be derived from state. `total = _tasks.length`, `done = _tasks.where((t) => t.done).length`, and `progress = total == 0 ? 0.0 : done / total`. The guard avoids dividing by zero when all tasks are deleted. `LinearProgressIndicator(value: progress)` paints a bar filled to that fraction (0.0–1.0); `ClipRRect(borderRadius: ...)` clips its corners. `(progress * 100).round()` turns the fraction into a whole percentage. Each `_statCard` returns an `Expanded` so the three cards share the row equally. `for (final c in kCategories) ListTile(...)` is collection-for: it inserts one `ListTile` per category into the list of widgets, using `_tasks.where((t) => t.category == c).length` for each count.",
            "`_buildStatsPage` and `_statCard` build this page; tap the Stats tab in the preview and add/complete tasks to watch the numbers, bar and category counts change.",
            r'''
final total = _tasks.length;
final done = _tasks.where((t) => t.done).length;
final progress = total == 0 ? 0.0 : done / total;

Column(
  children: [
    Row(
      children: [
        Expanded(child: _statCard('Total', '$total')),
        Expanded(child: _statCard('Done', '$done')),
        Expanded(child: _statCard('Left', '${total - done}')),
      ],
    ),
    ClipRRect(
      borderRadius: BorderRadius.circular(8),
      child: LinearProgressIndicator(value: progress, minHeight: 12),
    ),
    Text('${(progress * 100).round()}% completed'),
    for (final c in kCategories)
      ListTile(
        title: Text(c),
        trailing: Text('${_tasks.where((t) => t.category == c).length}'),
      ),
  ],
)
''',
            "With four tasks and one done, the cards show TOTAL 4, DONE 1, LEFT 3; the bar is 25% filled and the text says “25% completed”. Category rows show the matching counts. Complete or delete tasks and everything recalculates on the next rebuild.",
            "If data can be computed from existing state, compute it during `build` (or in a getter) instead of storing duplicate counters that can drift out of sync. Keep the source of truth in one place.",
            points=[
                "`Expanded` must be a direct child of `Row`/`Column`/`Flex`; `_statCard` returns `Expanded(child: Card(...))`, which works because it becomes a direct child of the stats `Row`.",
                "Collection-for `for (...) widget` inside a children list is Dart syntax, not a Flutter widget; it builds a list of widgets at runtime.",
                "`LinearProgressIndicator` without `value` (null) shows an indeterminate loading animation; a value between 0 and 1 shows determinate progress.",
            ],
        ),
        lesson(
            "nav-fab-settings",
            "NavigationBar, conditional FAB, settings and rebuilding pages",
            "`NavigationBar` is Material 3's bottom navigation bar. `selectedIndex` says which tab is active, `onDestinationSelected` receives the tapped index, and each `NavigationDestination` has `icon`, `selectedIcon` and `label`. In `_HomeShellState`, tapping a destination runs `setState(() => _tab = index)`, so `pages[_tab]` changes. The floating action button is conditional: `_tab == 0 ? FloatingActionButton.extended(...) : null` — on the Stats and Settings tabs there is no FAB. `FloatingActionButton.extended` shows an icon plus a label. On the Settings page, `SwitchListTile` displays the dark-mode switch; its `value` is `widget.isDark` and `onChanged` is `widget.onThemeChanged`, connecting it to the parent `TaskApp`. `ListTile` and `Divider` build the remaining settings rows.",
            "`_HomeShellState.build` at the end of `main.dart` wires the `Scaffold`, `AppBar`, conditional FAB and `NavigationBar`; `_buildSettingsPage` is the third page.",
            r'''
final pages = [
  _buildTasksPage(),
  _buildStatsPage(),
  _buildSettingsPage(),
];

Scaffold(
  appBar: AppBar(
    title: Text(const ['My Tasks', 'Statistics', 'Settings'][_tab]),
  ),
  body: SafeArea(child: pages[_tab]),
  floatingActionButton: _tab == 0
      ? FloatingActionButton.extended(
          onPressed: _showAddSheet,
          icon: const Icon(Icons.add),
          label: const Text('Add task'),
        )
      : null,
  bottomNavigationBar: NavigationBar(
    selectedIndex: _tab,
    onDestinationSelected: (index) => setState(() => _tab = index),
    destinations: const [
      NavigationDestination(
        icon: Icon(Icons.checklist_outlined),
        selectedIcon: Icon(Icons.checklist),
        label: 'Tasks',
      ),
      // ... Stats and Settings destinations
    ],
  ),
)
''',
            "Tapping Stats changes the title, body and selected icon, and hides the Add task button. Returning to Tasks shows the list with the tasks and filter preserved because `_tasks` and `_filter` live in the same State. Toggling Dark mode on Settings immediately flips the entire app to the dark theme.",
            "Because `build` recreates the page widget tree from `_tab`, each switch rebuilds the selected page from the state; the state itself (tasks, filter, tab) is preserved in the State object. If you need each tab to preserve its own scroll position or text fields, use `IndexedStack(index: _tab, children: pages)` instead of swapping one child.",
            points=[
                "`_tab == 0 ? ... : null` passes a null FAB to Scaffold, which simply shows no floating button.",
                "`const ['My Tasks', 'Statistics', 'Settings']` is a constant list; indexing it with `_tab` chooses the current title.",
                "Settings reads `widget.isDark` and calls `widget.onThemeChanged`; it never mutates the parent's `_isDark` directly, keeping one owner for the theme state.",
            ],
        ),
        lesson(
            "appbar-menu-fab-details",
            "runApp, AppBar actions, PopupMenuButton<String> and FilledButton",
            "`main()` is written as a one-line arrow function: `void main() => runApp(const TaskApp());` — the `=>` form returns the call to `runApp`, which mounts `TaskApp`. `TaskApp` is a `StatefulWidget` at the root; its `MaterialApp` sets `debugShowCheckedModeBanner: false`, `title: 'TaskMate'` (the app label used by the OS task switcher), both themes and `home: HomeShell(...)`. Inside `HomeShell`, `Scaffold.appBar` is an `AppBar(title: Text(titles[_tab]), actions: [...])`; `actions` is the list of widgets shown at the right end of the bar. On the Tasks tab only (`if (_tab == 0)` collection-if inside the list), that action is a `PopupMenuButton<String>`: tapping it opens a menu whose `itemBuilder` returns `[PopupMenuItem(value: 'clear', child: Text('Clear completed'))]`. Choosing the item calls `onSelected(value)` with `'clear'`, which runs `_clearCompleted()` and `_showMessage('Completed tasks cleared')`. In the add sheet, the Add button is a `FilledButton` stretched to full width by wrapping it in `SizedBox(width: double.infinity)`, inside a `Column` with `crossAxisAlignment: CrossAxisAlignment.start` so its children line up on the left. `_statCard` also takes an `IconData icon` parameter so the same card can display different `Icons`.",
            "`taskmate/lib/main.dart`: the `main()` line at the top, `MaterialApp`'s `title`, the `Scaffold.appBar` with its `actions` list and `PopupMenuButton<String>` near the end, the `FilledButton` inside `_showAddSheet`, and the `IconData` parameter of `_statCard`.",
            r'''
void main() => runApp(const TaskApp());

// Inside _HomeShellState.build:
appBar: AppBar(
  title: Text(titles[_tab]),
  actions: [
    if (_tab == 0)
      PopupMenuButton<String>(
        onSelected: (value) {
          if (value == 'clear') {
            _clearCompleted();
            _showMessage('Completed tasks cleared');
          }
        },
        itemBuilder: (context) => const [
          PopupMenuItem(value: 'clear', child: Text('Clear completed')),
        ],
      ),
  ],
),

// Inside _showAddSheet:
SizedBox(
  width: double.infinity,
  child: FilledButton(
    onPressed: submit,
    child: const Text('Add task'),
  ),
),

// Inside _buildStatsPage:
Widget _statCard(String label, String value, IconData icon) { ... }
''',
            "On the Tasks tab an AppBar menu button is visible; opening it shows “Clear completed”. Choosing it deletes every completed task and shows the snackbar “Completed tasks cleared”, and the Stats numbers update. Switch to Stats or Settings and the menu button disappears because of `if (_tab == 0)`. In the add sheet, the filled “Add task” button stretches across the full width and the title/field/chips are left-aligned.",
            "`PopupMenuButton<T>` is a menu button whose chosen value flows back through `onSelected`; the type `T` keeps the value type-safe (`String` here). `actions` is just a list of widgets — usually `IconButton`s or menu buttons — so any widget can go there.",
            points=[
                "**`runApp` and `MaterialApp` title.** `void main() => runApp(const TaskApp());` is shorthand for `void main() { runApp(const TaskApp()); }`. `runApp` hands the root widget to Flutter. `MaterialApp(title: 'TaskMate', ...)` sets the app label shown by the OS task switcher/recent apps, and `debugShowCheckedModeBanner: false` hides the debug ribbon.",
                "**`AppBar` and `actions`.** `AppBar(title: Text(titles[_tab]), actions: [...])` puts the current tab title on the left and the `actions` widgets on the right. Because `actions` is a Dart list, collection-if `if (_tab == 0)` includes the menu button only on the Tasks tab.",
                "**`PopupMenuButton<String>` and `PopupMenuItem`.** `PopupMenuButton<String>(onSelected: ..., itemBuilder: (context) => const [...])` opens a menu when tapped. Each `PopupMenuItem<T>` has a `value` and a `child`; tapping one closes the menu and calls `onSelected(value)`. Here `'clear'` triggers `_clearCompleted()` and a confirming snackbar. For several commands, use an `enum` or string constants and switch on the value.",
                "**`FilledButton` and `SizedBox(width: double.infinity)`.** `FilledButton(onPressed: submit, child: const Text('Add task'))` is a Material 3 button with a filled container and no elevation. `double.infinity` asks the parent for the maximum allowed width; wrapped in `SizedBox(width: double.infinity)`, the button spans the sheet. `onPressed: submit` runs the local `submit` function that trims the text, ignores empty input, calls `_addTask` and closes the sheet.",
                "**`CrossAxisAlignment` and `MainAxisSize`.** A `Column` aligns its children across its cross axis (horizontal for a vertical Column) with `crossAxisAlignment`: `CrossAxisAlignment.start` lines them up on the left, `center` (the default) centers them, `stretch` fills the width. `mainAxisSize: MainAxisSize.min` makes the Column as short as its children, which keeps the bottom sheet from taking the whole screen.",
                "**`IconData` and `Icons`.** `Widget _statCard(String label, String value, IconData icon)` accepts an icon description, so callers pass values such as `Icons.list_alt`, `Icons.check_circle_outline` or `Icons.pending_actions`; `Icon(icon)` inside draws it. `IconData` is the type of the constants in `Icons`; `Icon` is the widget that paints one.",
            ],
        ),
        lesson(
            "text-and-detail-styling",
            "TextTheme styles, inline TextStyle, BoxDecoration and contentPadding",
            "Material 3 gives each theme a `TextTheme` — named `TextStyle` slots such as `titleLarge` (dialog/section titles like “New task”), `titleMedium` (medium headings such as “Progress” and “By category”) and `headlineMedium` (big numbers in the stat cards). Read it with `Theme.of(context).textTheme.titleLarge`. For a one-off tweak, create a `TextStyle` directly: `TextStyle(fontSize: 18, color: color)` sets the text height in logical pixels and its colour. The theme's `ColorScheme` (generated from `colorSchemeSeed: Colors.teal`) provides semantic colour roles: `scheme.outline` for subtle text/icons (the empty-state icon/text and completed task titles), `scheme.errorContainer` for the swipe-to-delete background, and `scheme.onErrorContainer` for the delete icon on top of it. That background is a `Container` with `alignment: Alignment.centerRight`, `margin: const EdgeInsets.symmetric(vertical: 4)` and `decoration: BoxDecoration(color: scheme.errorContainer, borderRadius: BorderRadius.circular(12))`, giving a red panel with rounded corners. In the stats list, `ListTile(contentPadding: EdgeInsets.zero, ...)` removes the tile's default horizontal padding so each category row lines up with the page padding.",
            "`_buildEmptyState` (outline colour, `TextStyle(fontSize: 18, ...)`), the `Dismissible` background in `_buildTaskTile` (`BoxDecoration`, `BorderRadius.circular(12)`, `EdgeInsets.symmetric`, `onErrorContainer`), `_buildStatsPage` (`textTheme.titleMedium`, `contentPadding: EdgeInsets.zero`), `_statCard` (`headlineMedium`) and the sheet title (`titleLarge`) use these styles.",
            r'''
Text(
  'Nothing here yet',
  style: TextStyle(
    fontSize: 18,
    color: Theme.of(context).colorScheme.outline,
  ),
),

Text(
  'Progress',
  style: Theme.of(context).textTheme.titleMedium,
),

// Swipe-to-delete background:
Container(
  alignment: Alignment.centerRight,
  padding: const EdgeInsets.only(right: 24),
  margin: const EdgeInsets.symmetric(vertical: 4),
  decoration: BoxDecoration(
    color: scheme.errorContainer,
    borderRadius: BorderRadius.circular(12),
  ),
  child: Icon(Icons.delete, color: scheme.onErrorContainer),
),

// Stats category row:
ListTile(
  contentPadding: EdgeInsets.zero,
  leading: const Icon(Icons.label_outline),
  title: Text(c),
  trailing: Text('${_tasks.where((t) => t.category == c).length}'),
)
''',
            "The empty-state message is de-emphasised in the outline colour, stat numbers use the large headline style, the “Progress” and “By category” headings use the medium title style, and swiping a task reveals a rounded error-coloured panel with a delete icon at its right edge. The sheet title “New task” matches the large title style; the stats category rows sit flush with the page padding.",
            "Prefer theme roles (`Theme.of(context).colorScheme.errorContainer`, `textTheme.titleMedium`) over hard-coded colours and sizes so dark mode and seed-colour changes stay consistent. Use an inline `TextStyle(fontSize: ...)` only for genuine one-off adjustments, and remember a `TextStyle` passed to `Text` merges with the ambient `DefaultTextStyle` unless you replace properties; `copyWith` lets you tweak one property of an existing style.",
            points=[
                "**`TextTheme` styles.** `Theme.of(context).textTheme` returns the theme's `TextTheme`; `titleLarge`, `titleMedium` and `headlineMedium` are `TextStyle?` slots for different hierarchy levels. Using them keeps typography consistent across light/dark modes. `TextStyle?` is nullable, and `Text(style: null)` simply falls back to the default style.",
                "**`TextStyle(fontSize: 18, color: color)` and `TextDecoration`.** A `TextStyle` bundles `fontSize` (in logical pixels), `color`, `fontWeight`, `decoration` and more. Completed task titles use `decoration: task.done ? TextDecoration.lineThrough : null` and `color: task.done ? scheme.outline : null`, while incomplete titles keep the default colour.",
                "**`BoxDecoration`, `BorderRadius` and `EdgeInsets`.** `BoxDecoration(color: ..., borderRadius: BorderRadius.circular(12))` paints a rounded background behind the swiped tile (use `decoration` rather than `color` on one `Container`). `BorderRadius.circular(12)` rounds all four corners by 12 pixels. `EdgeInsets.symmetric(vertical: 4)` adds 4 pixels top and bottom (use `horizontal:` for left/right); `EdgeInsets.only(right: 24)` adds space on one side; `EdgeInsets.fromLTRB(left, top, right, bottom)` sets each side separately (used for the filter chip row, list padding and sheet padding). `alignment: Alignment.centerRight` places the delete icon at the right edge.",
                "**`ColorScheme` roles.** `Theme.of(context).colorScheme` exposes semantic colours: `outline` for hints/de-emphasised content, `errorContainer` and `onErrorContainer` for an error surface and content on it, plus `primary`, `surface`, etc. Because they come from the theme, they change automatically in dark mode.",
                "**`ListTile.contentPadding` and `Divider`.** `ListTile(contentPadding: EdgeInsets.zero, leading: ..., title: ..., trailing: ...)` removes the tile's built-in horizontal padding so it aligns with the surrounding `ListView` padding; `leading`, `title` and `trailing` place widgets at the start, middle and end of the row. A `const Divider()` separates the settings rows.",
                "**`Icons` names used across the app.** The source uses `Icons.task_alt`, `Icons.delete`, `Icons.list_alt`, `Icons.check_circle_outline`, `Icons.pending_actions`, `Icons.label_outline`, `Icons.dark_mode_outlined`, `Icons.cleaning_services_outlined`, `Icons.info_outline`, `Icons.add`, `Icons.checklist_outlined`/`Icons.checklist`, `Icons.bar_chart_outlined`/`Icons.bar_chart` and `Icons.settings_outlined`/`Icons.settings`. Each is a built-in `IconData` constant — no image assets are needed.",
            ],
        ),
    ],
    glossary=[
        ("StatefulWidget / State", "A widget whose mutable data lives in a separate State object that can trigger rebuilds with setState."),
        ("setState", "Tells Flutter that state inside a State object changed, scheduling that widget to rebuild."),
        ("Lifting state up", "Moving shared state to a common ancestor and passing values/callbacks down to child widgets."),
        ("ThemeData", "A bundle of design settings (colour scheme, typography, component themes) used by Material widgets."),
        ("ColorScheme", "Material 3's set of colour roles (primary, surface, onSurface, errorContainer, ...) generated from a seed colour."),
        ("ValueChanged<T>", "Dart typedef for void Function(T): a callback that reports a value to a parent widget."),
        ("ListView.builder", "A lazily built scrollable list that creates items only as they are needed via itemBuilder."),
        ("Dismissible", "A widget that lets a list item be swiped away; it requires a unique key and reports the dismissal in onDismissed."),
        ("ObjectKey / ValueKey", "Keys that preserve widget identity across rebuilds: ObjectKey compares by object identity, ValueKey by value equality."),
        ("Cascade (`..`)", "Dart syntax to call several methods on the same object without repeating the receiver."),
        ("showModalBottomSheet", "A function that shows a modal panel sliding up from the bottom of the screen."),
        ("TextEditingController", "An object that reads and controls the text in a TextField/TextFormField; dispose it when done."),
        ("LinearProgressIndicator", "A horizontal progress bar; pass value 0..1 for determinate progress or null for indeterminate."),
        ("NavigationBar", "Material 3's bottom navigation widget with destinations and selectedIndex/onDestinationSelected."),
        ("SnackBarAction", "The optional action button (such as UNDO) attached to a SnackBar."),
        ("PopupMenuButton / PopupMenuItem", "A button that opens a menu of PopupMenuItem<T> choices and reports the chosen item's value through onSelected."),
        ("FilledButton", "A Material 3 button with a filled background and no elevation; pass onPressed and a child widget."),
        ("BoxDecoration", "A Container decoration that paints a background colour/gradient, border, borderRadius and shadow."),
        ("CrossAxisAlignment", "How a Row or Column aligns children across its cross axis: start, center, end, stretch or baseline."),
        ("TextTheme", "The theme's named TextStyles (titleLarge, titleMedium, headlineMedium, bodyMedium, ...), read via Theme.of(context).textTheme."),
        ("IconData", "The type of built-in icon descriptions such as Icons.add; pass one to Icon(icon) to draw it."),
        ("EdgeInsets", "Describes empty space on each side: all(), symmetric(), only() and fromLTRB()."),
    ],
    quiz=[
        ("Why does `HomeShell` call `widget.onThemeChanged` instead of setting `_isDark` directly?", "`_isDark` belongs to `_TaskAppState`; `HomeShell` only receives its current value and a callback. Calling the callback lets the owner update its state and rebuild the MaterialApp with the new theme."),
        ("What happens if you omit `Expanded` around the task `ListView` inside the `Column`?", "The ListView has unbounded height in a Column and Flutter throws a layout error; Expanded gives it the remaining bounded height."),
        ("Why is `ObjectKey(task)` used on each `Dismissible` instead of the list index?", "ObjectKey identifies the specific Task object, so insertions, removals and reorders don't confuse Flutter about which row is which."),
        ("How does the UNDO button restore a deleted task to the right position?", "`position = _tasks.indexOf(task)` is captured before removal, and the SnackBarAction calls `_tasks.insert(position, task)` inside setState."),
        ("What is the difference between `theme` and `themeMode` on MaterialApp?", "`theme`/`darkTheme` define the two ThemeData objects; `themeMode` chooses which one is currently used (light, dark or system)."),
        ("What values does `_visibleTasks` return for All, Active and Done?", "All returns `_tasks`; Active returns tasks where `!t.done`; Done returns tasks where `t.done`."),
        ("What does the `if (_tab == 0)` inside the AppBar's `actions` list do?", "It is collection-if: the PopupMenuButton is included only on the Tasks tab, so the menu action disappears on Stats and Settings."),
        ("How does choosing “Clear completed” reach `_clearCompleted()`?", "`PopupMenuButton<String>` passes the selected item's value `'clear'` to `onSelected`, which calls `_clearCompleted()` and shows a confirmation snackbar."),
        ("Why use `theme.colorScheme.errorContainer` and `textTheme.titleMedium` instead of hard-coded colours and font sizes?", "Semantic theme roles adapt automatically to light/dark themes and stay consistent; hard-coded values would need changing in every widget whenever the theme changes."),
    ],
)


# ==========================================================================
# 4. formw — completed validated order form
# ==========================================================================
FORMW = guide(
    intro=(
        "This lab is a complete Flutter form: three text fields, validation rules, saving data into "
        "an `Order` object, and a confirmation snackbar only when every field is valid. Work through "
        "the lessons in order — the **app root and screen** first, then **Form and keys**, then "
        "**fields and validators**, then the **validation lifecycle** — and use the preview's Try "
        "it steps to see each state."
    ),
    flow=[
        "`main()` calls `runApp(const MainApp())`; `MainApp` builds `const MaterialApp(home: Home(), debugShowCheckedModeBanner: false)`, and `Home`'s `Scaffold` shows an amber `AppBar` over a scrollable, padded `Column`.",
        "`Home` is a `StatefulWidget`; its `_HomeState` creates a `GlobalKey<FormState>` and one `Order` object, and keeps them alive across rebuilds.",
        "The form is a `Form` widget with three `TextFormField`s (Item, Quantity, Email), each with a `validator` and an `onSaved` callback.",
        "Typing triggers validation because `autovalidateMode` is `onUserInteraction`; red error text appears under an invalid field.",
        "Pressing Submit calls `_submit()`: if `validate()` returns true, `save()` writes the trimmed text into `order` (parsing quantity to an int), then a SnackBar confirms the order. If validation fails, neither save nor snackbar happens.",
    ],
    lessons=[
        lesson(
            "screen-and-app",
            "The app root and screen around the form: main.dart, Scaffold, AppBar and layout",
            "Before the form logic, the lab sets up a standard Flutter app. `main()` calls `runApp(const MainApp())`, `MainApp` is a `StatelessWidget` that returns `const MaterialApp(home: Home(), debugShowCheckedModeBanner: false)`, and `Home` builds a `Scaffold`. The `Scaffold` has an `appBar: AppBar(title: const Text('Form Demo'), backgroundColor: Colors.amberAccent)` and a body wrapped in `SafeArea` → `SingleChildScrollView` → `Padding(padding: const EdgeInsets.all(20.0), child: Form(...))`. Inside the form's `Column`, the three fields are separated (and followed) by `const SizedBox(height: 16)` spacers, ending with an `ElevatedButton(onPressed: _submit, child: const Text('Submit'))`.",
            "`formw/lib/main.dart` (entry point and `MainApp`) and the `build` method of `_HomeState` in `formw/lib/src/home.dart` (Scaffold, AppBar, SafeArea, SingleChildScrollView, Padding, Column, SizedBox, ElevatedButton and the Email `prefixIcon`).",
            r'''
// lib/main.dart
void main() {
  runApp(const MainApp());
}

class MainApp extends StatelessWidget {
  const MainApp({super.key});
  @override
  Widget build(BuildContext context) {
    return const MaterialApp(
      home: Home(),
      debugShowCheckedModeBanner: false,
    );
  }
}

// Inside _HomeState.build:
return Scaffold(
  appBar: AppBar(
    title: const Text('Form Demo'),
    backgroundColor: Colors.amberAccent,
  ),
  body: SafeArea(
    child: SingleChildScrollView(
      child: Padding(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          children: [
            // three TextFormFields separated by const SizedBox(height: 16)
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _submit,
              child: const Text('Submit'),
            ),
          ],
        ),
      ),
    ),
  ),
);
''',
            "When the app starts, `MainApp` mounts the `MaterialApp` and shows `Home`: an amber AppBar titled “Form Demo”, then the three boxed fields and a Submit button, all inside a scrollable 20-pixel padded area. No red DEBUG ribbon appears because `debugShowCheckedModeBanner` is false.",
            "`MaterialApp` is the root that supplies themes, navigation and the `ScaffoldMessenger`; `Scaffold` is the page skeleton below it. Use `StatelessWidget` for widgets that only build from constructor values (like `MainApp`) and `StatefulWidget` only when you own mutable state (like `Home` with its keys and `Order`).",
            points=[
                "**`main()`, `runApp` and `StatelessWidget`.** `import 'package:flutter/material.dart';` and `import 'src/home.dart';` bring in the Material widgets and the local `Home` screen. `void main()` calls `runApp(const MainApp())`, handing the root widget to Flutter. `class MainApp extends StatelessWidget` overrides `Widget build(BuildContext context)` and returns a widget tree. `const` builds a compile-time constant; `super.key` forwards the optional key to `StatelessWidget`.",
                "**`MaterialApp` and `debugShowCheckedModeBanner`.** `const MaterialApp(home: Home(), debugShowCheckedModeBanner: false)` sets the first screen to `Home` and hides the red DEBUG banner. `MaterialApp` also installs a theme, text direction, a `Navigator` and a `ScaffoldMessenger` so widgets below can find them.",
                "**`Scaffold`, `AppBar` and `Colors`.** `Scaffold(appBar: AppBar(title: const Text('Form Demo'), backgroundColor: Colors.amberAccent), body: ...)` gives the page its standard slots: an `AppBar` at the top and a body below it. `AppBar` is the top bar; its `title` is a `Text` widget. `Colors.amberAccent` picks a colour from Material's palette; `Colors` holds many named colours and `shade` tones.",
                "**`SafeArea`, `SingleChildScrollView`, `Padding` and `EdgeInsets`.** `SafeArea` keeps content out of notches, status bars and rounded corners. `SingleChildScrollView` lets the body scroll when the keyboard opens and the fields no longer fit. `Padding(padding: const EdgeInsets.all(20.0), child: ...)` adds 20 logical pixels of empty space on every side; `EdgeInsets` describes the space on each side and `EdgeInsets.all` sets all four equally.",
                "**`Column`, `SizedBox` and `ElevatedButton`.** `Column(children: [...])` stacks the fields vertically. `const SizedBox(height: 16)` is an empty 16-pixel-tall spacer between widgets. `ElevatedButton(onPressed: _submit, child: const Text('Submit'))` is a raised Material button; passing the method `_submit` as `onPressed` works because it is a `void Function()` (no arguments). `onPressed: null` would disable the button.",
                "**`Icons`, `prefixIcon` and author comments.** Inside the Email `InputDecoration`, `prefixIcon: Icon(Icons.email_outlined)` puts an envelope icon inside the field on the left. `Icons` is Material's collection of built-in icon definitions; `Icon` draws one. The lines beginning with `//` at the top of both files (`//name`, `//id`, `//Telegram`) are comments with author credits — Dart ignores them when running the app.",
            ],
        ),
        lesson(
            "stateful-form-keys",
            "StatefulWidget, GlobalKey<FormState> and the Form widget",
            "A form needs two things that survive rebuilds: the current text/state of its fields, and a way to ask the whole form to validate or save. That is why `Home` is a `StatefulWidget`: `_HomeState` holds `final GlobalKey<FormState> _form = GlobalKey<FormState>();` and `final Order order = Order();`. The `GlobalKey` is a stable handle to the `FormState` object that `Form` creates. Passing `key: _form` to `Form` connects them, so `_form.currentState!` gives you the `FormState` whose `.validate()` and `.save()` methods walk all descendant `FormField`s. The `!` is safe here because the key is attached to the `Form` in `build` before any button can be pressed.",
            "`_HomeState` starts with `_form` and `order`; `build` returns `Form(key: _form, autovalidateMode: AutovalidateMode.onUserInteraction, child: ...)`; `_submit` uses `_form.currentState!.validate()` and `.save()`.",
            r'''
class SignupPage extends StatefulWidget {
  const SignupPage({super.key});
  @override
  State<SignupPage> createState() => _SignupPageState();
}

class _SignupPageState extends State<SignupPage> {
  final GlobalKey<FormState> _form = GlobalKey<FormState>();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Form(
        key: _form,
        child: Column(
          children: [
            TextFormField(
              decoration: const InputDecoration(labelText: 'Name'),
              validator: (value) =>
                  (value == null || value.trim().isEmpty)
                      ? 'Name required'
                      : null,
            ),
            ElevatedButton(
              onPressed: () {
                if (_form.currentState!.validate()) {
                  // every field is valid
                }
              },
              child: const Text('Send'),
            ),
          ],
        ),
      ),
    );
  }
}
''',
            "The page shows a Name field and a Send button. Press Send with an empty field: the field turns red and shows “Name required”. Type a name and press Send: validation passes and the `if` body runs.",
            "Use a `GlobalKey<FormState>` when a button outside the fields must trigger the whole form. Keep the key in a `State` field (not created inside `build`) so it stays the same across rebuilds; creating a new key each build would detach it from the form.",
            points=[
                "`Form` itself does not store the text values; each `TextFormField` manages its own value and registers with the nearest `Form`.",
                "`_form.currentState` is nullable because before the first build (or if the key is unused) there is no FormState; `!` tells Dart it is non-null here.",
                "A `State` object persists between builds, which is why `_form` and `order` are not recreated every time the UI refreshes.",
            ],
        ),
        lesson(
            "textformfield-decoration",
            "TextFormField, InputDecoration and keyboard hints",
            "`TextFormField` is a `TextField` plus form integration (validation, saving, resetting). Its `decoration: InputDecoration(...)` controls the label, placeholder hint, border and icons: `labelText` floats above the field when focused/filled, `hintText` is the grey example shown while empty, `floatingLabelBehavior: FloatingLabelBehavior.always` keeps the label visible at the top at all times, `border: OutlineInputBorder()` draws a full box around the field, and `prefixIcon` adds a widget such as an email icon on the left. `keyboardType` asks the operating system for a suitable keyboard — `TextInputType.number` for Quantity and `TextInputType.emailAddress` for Email — but it is only a convenience; validation still must check the text.",
            "The three `TextFormField`s in `_HomeState.build` use `InputDecoration` with `labelText` Item/Quantity/Email, `hintText` coffee/2/hayredin@gmail.com, `OutlineInputBorder`, and an `email_outlined` `prefixIcon` on Email. Quantity sets `keyboardType: TextInputType.number`, Email sets `keyboardType: TextInputType.emailAddress`.",
            r'''
TextFormField(
  keyboardType: TextInputType.number,
  decoration: const InputDecoration(
    labelText: 'Quantity',
    hintText: '2',
    floatingLabelBehavior: FloatingLabelBehavior.always,
    border: OutlineInputBorder(),
  ),
  validator: (value) { /* check value here */ return null; },
  onSaved: (value) { /* store value here */ },
)
''',
            "The field has a visible “Quantity” label at the top, a boxed outline and the grey hint “2” when empty. On a phone, tapping it opens the numeric keyboard. On desktop/web it just looks like a normal field, which is why `validator` must still reject letters.",
            "`keyboardType` does not enforce input on all platforms — desktop users can still type letters, and pasted text can be anything. Treat it as a UX hint and put the real rules in the validator.",
            points=[
                "Use `TextFormField` inside a `Form` when you need validation/saving; use `TextField` for a standalone input such as the TaskMate add-task sheet (which checks `trim().isEmpty` manually).",
                "`const InputDecoration(...)` is possible when all its arguments are compile-time constants; the Email decoration includes `prefixIcon: Icon(...)`, which can also be const.",
                "`onSaved` is called later by `FormState.save()`, not every time the user types.",
            ],
        ),
        lesson(
            "validators",
            "Validators: signatures, int.tryParse, trim and RegExp",
            "A `TextFormField.validator` has the signature `String? Function(String? value)`. Return `null` to mean “valid”; return a non-null error message string to reject the value, and the form shows that string under the field. In `formw`, the validators are separate methods: `validateItemRequired`, `validateItemCount` and `validateEmail`. Always check `value == null || value.trim().isEmpty` so spaces-only input is treated as empty. For Quantity, `int.tryParse(value)` converts text to an int, or returns `null` if the text is not a whole number; rejecting `null`, values below 1, and non-numbers covers every case. For Email, the `RegExp(r'^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$')` checks a simplified pattern: one or more non-space/non-@ characters, an `@`, a domain, a dot and at least two more non-space/non-@ characters. It is a basic classroom check, not a complete email standard.",
            "`validateItemRequired`, `validateItemCount` and `validateEmail` sit at the top of `_HomeState`; `_submit` calls `validate()` to run them all. Use the preset buttons below the phone to try empty, `abc`, `-3`, spaces and other inputs.",
            r'''
String? validateItemRequired(String? value) =>
    (value == null || value.trim().isEmpty) ? 'Item required' : null;

String? validateItemCount(String? value) {
  if (value == null || value.trim().isEmpty) return 'Quantity required';
  final number = int.tryParse(value);
  if (number == null) return 'Enter a whole number';
  if (number < 1) return 'Quantity must be greater than 0';
  return null;
}

String? validateEmail(String? value) {
  if (value == null || value.trim().isEmpty) return 'Email required';
  final emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$');
  if (!emailPattern.hasMatch(value.trim())) {
    return 'Enter a valid email (example: hayredin===@mail.com)';
  }
  return null;
}
''',
            "For Item: `'coffee'` passes, `''` and `'   '` fail with “Item required”. For Quantity: `'2'` passes, `'abc'` fails with “Enter a whole number”, `'0'` and `'-3'` fail with “Quantity must be greater than 0”. For Email: `'hayredin@gmail.com'` passes; `'nope'` fails. Notice the example inside the email error message (`hayredin===@mail.com`) is just text, and its `===` local part technically matches this simplified regex — the message is not part of the validation rule.",
            "Use `int.tryParse` instead of `int.parse` for user input. `int.parse('abc')` throws a `FormatException` and can crash the submit handler; `int.tryParse('abc')` returns `null`, which you can turn into a helpful error message. `trim()` before checking emptiness and matching prevents whitespace-only input from slipping through.",
            points=[
                "`RegExp` with a raw string `r'...'` avoids needing to double backslashes (for example `\\s` would otherwise be needed).",
                "Validators should be pure: given the same text, return the same error or null and do not modify app data. Saving belongs in `onSaved`.",
                "The order of checks matters for messages: emptiness first, then non-numeric, then range. A value like `'abc'` should not produce a “greater than 0” message.",
            ],
        ),
        lesson(
            "autovalidate",
            "AutovalidateMode: when validation errors appear",
            "`Form` and `TextFormField` accept `autovalidateMode`, which controls automatic validation as the user types. `AutovalidateMode.disabled` (the default) only validates when you call `validate()` (usually on submit). `AutovalidateMode.onUserInteraction` starts quiet, then validates a field after the user has interacted with it and re-validates as they type; this is the friendly middle ground used in `formw`. `AutovalidateMode.always` validates immediately on the first build — useful for demos or showing the starter's bugs, but bad first-run UX because empty fields greet the user with red errors before they have typed anything.",
            "`Form` in `formw` sets `autovalidateMode: AutovalidateMode.onUserInteraction`. The starter project uses `AutovalidateMode.always`, so its two fields show errors as soon as the screen appears.",
            r'''
Form(
  key: _form,
  autovalidateMode: AutovalidateMode.onUserInteraction,
  child: Column(
    children: [
      TextFormField(
        decoration: const InputDecoration(labelText: 'Item'),
        validator: validateItemRequired,
      ),
      TextFormField(
        decoration: const InputDecoration(labelText: 'Quantity'),
        validator: validateItemCount,
      ),
    ],
  ),
)
''',
            "When the page first opens, no error messages are visible. Type a space or clear a field you touched: the error appears and updates as you type. Press Submit without touching a field: `validate()` shows errors for every invalid field because it runs all validators.",
            "AutovalidateMode does not change the validators; it only controls when they run. `onUserInteraction` plus a `validate()` call on submit gives immediate feedback after interaction and still checks untouched fields at submit time.",
            points=[
                "After `validate()` has been called once, the form shows errors for all invalid fields; `onUserInteraction` continues updating them as the user edits.",
                "`AutovalidateMode.always` can also cause distracting errors while typing. Prefer `onUserInteraction` or disabled + validate on submit for real forms.",
                "The mode belongs on the `Form` (applies to descendant fields when they haven't set their own) or on an individual field to override it.",
            ],
        ),
        lesson(
            "save-and-model",
            "The Order model, onSaved and the validate → save → show order",
            "`Order` is a small data class with `late String item; late int quantity; late String email;` — `late` lets the fields be declared without an initial value while promising they are set before being read. The field callbacks run in a specific sequence. First `_form.currentState!.validate()` runs every validator and returns true only if all return null. Only inside that `if` does `_form.currentState!.save()` run: it calls each field's `onSaved`, storing `value!.trim()` into `item`/`email` and `int.parse(value!.trim())` into `quantity`. Because validation already proved the quantity is a valid whole number >= 1, `int.parse` here cannot throw for user input. Finally `ScaffoldMessenger.of(context).showSnackBar(...)` displays the saved values using Dart's `${...}` string interpolation.",
            "`_submit` in `_HomeState` runs those three steps; each `TextFormField` supplies `onSaved`; `class Order` sits at the bottom of `home.dart`.",
            r'''
class Order {
  late String item;
  late int quantity;
  late String email;
}

void _submit() {
  if (_form.currentState!.validate()) {
    _form.currentState!.save();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          'Ordered ${order.quantity} x ${order.item}, receipt to ${order.email}',
        ),
      ),
    );
  }
}

// The fields supply onSaved callbacks:
// onSaved: (value) => order.item = value!.trim(),
// onSaved: (value) => order.quantity = int.parse(value!.trim()),
// onSaved: (value) => order.email = value!.trim(),
''',
            "Fill Item `coffee`, Quantity `2`, Email `hayredin@gmail.com` and press Submit: `validate()` returns true, `save()` fills the `Order`, and the snackbar reads “Ordered 2 x coffee, receipt to hayredin@gmail.com”. With any invalid field, the snackbar does not appear and `save()` is skipped.",
            "`save()` itself does not validate. Call `validate()` first, and only save when it returns true — otherwise `onSaved` could run on invalid text (for example `int.parse('abc')` throwing). This ordering is the key pattern to remember from this lab.",
            points=[
                "`save()` calls `onSaved` for every registered field; if you call it directly without `validate()`, invalid values get saved.",
                "`value!` in `onSaved` assumes the field passes a non-null string; `TextFormField` normally supplies its current text (possibly empty). The validator's `trim().isEmpty` check has already ensured the trimmed text is meaningful before save runs.",
                "`late` fields throw a `LateInitializationError` if read before assignment — here `_submit` reads them only after `save()`.",
                "`${order.quantity}` inserts an expression inside a string; `$order` alone would call `toString()` on the whole object, which is not what we want here.",
            ],
        ),
        lesson(
            "debugging-forms",
            "Debugging forms: common mistakes and a checklist",
            "Most form bugs are ordering or input-edge-case bugs, not mysterious Flutter failures. Common ones: calling `save()` before `validate()`; parsing with `int.parse` on raw text without validating; checking `value.isEmpty` without `trim()`; validating `value.length` but forgetting negative numbers or zero; creating the `GlobalKey` inside `build`; or expecting `keyboardType` to enforce input. The completed `formw` avoids these with a state-held GlobalKey, `int.tryParse`, `trim()`, explicit null checks and the validate-then-save-then-show order.",
            "Test `formw` with presets and manual inputs; then open the Form Widgets starter lab to see how `_valueAsInt == 0` misses negative and non-numeric values, and how `value.isEmpty` misses spaces.",
            r'''
// A compact checklist you can apply to any form:
// 1. Is the Form key created once in State (not inside build)?
// 2. Does every field have a validator that returns null when valid?
// 3. Do validators trim before checking emptiness?
// 4. Do number validators use int.tryParse and check null and range?
// 5. Is save() only called after validate() returns true?
// 6. Does the UI show an error for every case and a success message only on success?
//
// Try these inputs: '', '   ', '0', '-3', 'abc', '2.5', ' coffee '
''',
            "With the checklist, each edge case has a predictable result: spaces fail as empty, `0` and `-3` fail the range check, `abc` and `2.5` fail the whole-number check, and `' coffee '` is saved trimmed as `coffee`.",
            "When a form misbehaves, reproduce the smallest input that shows it and trace: which validator ran, what did it return, was `validate()` true, did `save()` run, and what did the snackbar display? Adding temporary `debugPrint` calls or using breakpoints makes the order visible.",
            points=[
                "Touch every field before submitting in tests, and also submit untouched fields to check the initial error display.",
                "A validator that always returns null makes the field look valid even when empty; test failures deliberately.",
                "Keep the snackbar inside the valid branch so users never see a success message for invalid data.",
            ],
        ),
    ],
    glossary=[
        ("Form", "A container widget that groups FormFields and exposes validate(), save() and reset() through its FormState."),
        ("FormState", "The state object behind a Form; obtained with a GlobalKey<FormState> to validate/save all fields."),
        ("GlobalKey", "A key that stays unique across the whole app and gives access to a widget's State object."),
        ("TextFormField", "A TextField with form validation and saving support; must be inside a Form to participate."),
        ("InputDecoration", "Configuration for a text field's label, hint, border, icons and floating-label behaviour."),
        ("Validator", "A function String? Function(String?) returning null if the value is valid or an error message if not."),
        ("int.tryParse", "Converts a String to int, returning null instead of throwing when the text is not a whole number."),
        ("RegExp", "A regular expression object used to test whether text matches a pattern."),
        ("AutovalidateMode", "Controls when validators run automatically: disabled, onUserInteraction or always."),
        ("onSaved", "A TextFormField callback invoked by FormState.save() to store the field's value."),
        ("late", "A Dart keyword allowing a non-nullable field to be declared before it is assigned; reading before assignment throws."),
        ("String interpolation", "Writing `$value` or `${expression}` inside a string to insert a value."),
        ("StatelessWidget", "A widget that builds only from its constructor values and has no mutable State object."),
        ("Scaffold", "The basic page skeleton widget holding slots such as appBar, body, floatingActionButton, bottomNavigationBar and drawer."),
        ("AppBar", "The Material top bar widget, usually shown in Scaffold.appBar, with a title, optional actions and a leading widget."),
        ("SafeArea", "A widget that pads its child to avoid system intrusions such as notches, the status bar and rounded screen corners."),
        ("SingleChildScrollView", "A scrollable container for one child; lets tall content scroll instead of overflowing."),
        ("Padding / EdgeInsets", "Padding adds empty space around a child; EdgeInsets (for example all(20.0)) says how much on each side."),
        ("SizedBox", "An invisible box; with only height or width it acts as a spacer, and it can also give its child fixed dimensions."),
        ("Colors", "Material's palette of named colours and shade tones (for example Colors.amberAccent and Colors.teal)."),
    ],
    quiz=[
        ("What is the difference between `validate()` and `save()` on a FormState?", "`validate()` runs every validator and returns true only if all pass; `save()` invokes each field's `onSaved` callback. Save only after validation succeeds."),
        ("Why is `Home` a `StatefulWidget` while `MainApp` is a `StatelessWidget`?", "`MainApp` only builds the constant root `MaterialApp`; `Home`'s State owns changing objects (the Form key, field state and `Order`) that must persist across rebuilds."),
        ("What do `SafeArea` and `SingleChildScrollView` each protect against in this screen?", "`SafeArea` keeps content clear of system areas such as notches and status bars; `SingleChildScrollView` lets the tall form scroll (for example when the keyboard opens) instead of overflowing."),
        ("Why does `int.tryParse('abc')` suit user input better than `int.parse('abc')`?", "`tryParse` returns null for invalid input, so the validator can show an error; `parse` throws a FormatException."),
        ("What does `AutovalidateMode.onUserInteraction` do differently from `always`?", "It waits until the user interacts with a field before showing/updating its errors; `always` validates immediately on first build and shows errors before typing."),
        ("Why is the `GlobalKey<FormState>` created as a field of the State class?", "So the same key persists across rebuilds and stays attached to the Form's FormState; creating it inside build would make a new key each time."),
        ("Why do the validators use `value.trim().isEmpty` rather than `value.isEmpty`?", "Spaces-only input is not empty as a raw string but should be rejected as missing; trim removes surrounding whitespace before checking."),
    ],
)


# ==========================================================================
# 5. formwidget-starter — starter with validation bugs
# ==========================================================================
FORMWIDGET_STARTER = guide(
    intro=(
        "This starter form is deliberately buggy. It has only Item and Quantity fields (no Email), it "
        "validates immediately, and its two validators let several bad inputs through. The preview "
        "reproduces those bugs and explains them in the phone output. Lessons one and two tour every "
        "widget and Dart keyword in the starter, then the bug lessons explain each failure and its fix; "
        "finish by comparing with the completed **Form Widgets** lab."
    ),
    flow=[
        "`_HomeState` holds `_form` and `_order`; `Form(autovalidateMode: AutovalidateMode.always)` validates its two fields on every build.",
        "The Item validator rejects only `''` — whitespace-only input passes. The Quantity validator turns empty into `0`, parses other text with `int.tryParse` and rejects only when the result equals `0`.",
        "Pressing Order calls `_submitOrder()`. If `validate()` returns true, `save()` stores the raw item and `int.tryParse(value!)` into a nullable `int? quantity`, then shows a SnackBar.",
        "Because `abc` parses to null and `null == 0` is false, and because `-3` is not 0, both pass validation. The saved quantity becomes `null` or `-3` and the snackbar displays it.",
    ],
    lessons=[
        lesson(
            "starter-walkthrough",
            "Walk through the starter: what it does and where it goes wrong",
            "The starter is a smaller form than the completed lab: two `TextFormField`s (Item and Quantity), an `Order` class with `late String item; late int? quantity;`, and an `ElevatedButton` labelled Order. `_form` is a `GlobalKey<FormState>`, `_order` holds the result. `autovalidateMode: AutovalidateMode.always` means both validators run as soon as the form builds. `Padding` and `Column` lay the fields out, and `Divider` separates the button. The bugs are in the two validator functions and in the unchecked `int.tryParse` used while saving.",
            "`formwidget-starter/lib/src/home.dart` is only 75 lines. Read `_validateItemRequired`, `_validateItemCount`, `_submitOrder` and `_order` together with the form fields.",
            r'''
String? _validateItemRequired(String value) {
  return value.isEmpty ? 'Item required' : null;
}

String? _validateItemCount(String value) {
  int? _valueAsInt = value.isEmpty ? 0 : int.tryParse(value);
  return _valueAsInt == 0 ? 'At least order one item' : null;
}

void _submitOrder() {
  if (_form.currentState!.validate()) {
    _form.currentState!.save();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          'Your order: \nItem: ${_order.item}\nQuantity: ${_order.quantity}',
        ),
      ),
    );
  }
}
''',
            "At first the screen shows two red errors before you type anything. Type Item `Coffee` and Quantity `abc`, press Order: validation passes and the snackbar says “Quantity: null”. Try `-3`: it also passes and shows “Quantity: -3”. Try Item as three spaces and Quantity `2`: spaces pass and the snackbar shows blank item spaces.",
            "Do not just fix the first thing you see. List each bug separately: whitespace handling, null from parsing, negative/zero range, and immediate validation. Each has a small independent fix.",
            points=[
                "The starter's model is `int? quantity`, while the completed lab uses `int quantity`; the nullable type is a clue that the developer expected parsing to fail.",
                "The button's `onPressed: () => _submitOrder()` uses an arrow function to call the method; `onPressed: _submitOrder` would be equivalent since the signatures match.",
            ],
        ),
        lesson(
            "starter-screen-tour",
            "The screen around the form: every other widget and keyword",
            "The validators get most of the attention, but the starter also uses the standard app skeleton, layout widgets, field decorations, button callbacks and several Dart keywords. This lesson is a map of everything in `formwidget-starter/lib/main.dart` and `lib/src/home.dart` besides the buggy validator logic.",
            "`formwidget-starter/lib/main.dart` and `lib/src/home.dart`; the preview shows the amber AppBar, two fields, divider and Order button, with validation errors visible from the start.",
            r'''
class MainApp extends StatelessWidget {
  const MainApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(
      debugShowCheckedModeBanner: false,
      home: Home(),
    );
  }
}

class Order {
  late String item;
  late int? quantity;
}
''',
            "`main()` runs `MainApp`, which builds a `MaterialApp` whose home is the stateful `Home` page. `Home`'s Scaffold draws the amber AppBar and padded body, the Form groups the two TextFormFields, and the Divider and ElevatedButton sit beneath it. `Order` is the plain data class the form writes into when `save()` runs.",
            "You do not need to memorise every widget here. Learn the three layers: app root (`main` → `runApp` → `MaterialApp` → `StatelessWidget`), page layout (`Scaffold` → `AppBar` → `SafeArea` → `Padding` → `Column` → `Divider`/`ElevatedButton`), and form wiring (`Form` + `GlobalKey<FormState>` → `TextFormField` + `InputDecoration` + `validator`/`onSaved`).",
            points=[
                "**App start and StatelessWidget.** `import 'package:flutter/material.dart';` and `import 'src/home.dart';` bring in the Material widgets and the local screen. `void main()` calls `runApp(const MainApp())`. `class MainApp extends StatelessWidget` overrides `Widget build(BuildContext context)` and returns `const MaterialApp(debugShowCheckedModeBanner: false, home: Home())`. `MaterialApp` supplies Material theming, navigation, text direction and a `ScaffoldMessenger`; `debugShowCheckedModeBanner: false` hides the red DEBUG ribbon. `const` builds a compile-time constant; `super.key` forwards the optional key parameter to `StatelessWidget`.",
                "**StatefulWidget and State.** `class Home extends StatefulWidget` has `const Home({super.key});` and `State<Home> createState() => _HomeState();`. `class _HomeState extends State<Home>` is where the mutable objects live: `final GlobalKey<FormState> _form = GlobalKey<FormState>();` and `Order _order = Order();`. The State object survives rebuilds, which is why the key and the order data are not recreated each time `build` runs. `_HomeState.build(BuildContext context)` returns a `Scaffold`.",
                "**Scaffold, AppBar and colours.** `Scaffold(appBar: AppBar(title: Text('Form Demo'), backgroundColor: Colors.amberAccent), body: ...)`. `Scaffold` is the page skeleton with named slots (`appBar`, `body`, `floatingActionButton`, ...). `AppBar` is the top bar; `title` is a `Text` widget and `backgroundColor: Colors.amberAccent` uses Material's amber accent colour swatch. `Text` is a widget that displays a string.",
                "**SafeArea, Padding, Column and Divider.** `body: SafeArea(child: Padding(padding: EdgeInsets.all(20.0), child: Column(children: [...])))`. `SafeArea` keeps content away from the notch/status bar/rounded corners. `Padding` adds empty space around its child; `EdgeInsets.all(20.0)` means 20 logical pixels on all four sides (inside the `Form` there is a second `Padding(padding: EdgeInsets.all(20.0), child: Column(...))` around the two fields). `Column` stacks children vertically; `Divider(thickness: 1.5)` draws a 1.5-pixel horizontal line between the form and the button. A `Column` does not scroll by itself: if the form grew taller than the screen, wrap it in a `SingleChildScrollView` (as the Common Widgets pages do) so it can scroll.",
                "**Form, GlobalKey and FormState.** `Form(key: _form, autovalidateMode: AutovalidateMode.always, child: ...)` groups the fields and connects to `_form`. A `GlobalKey<FormState>` is a unique key that gives you access to the `Form`'s `FormState` object. `_form.currentState` is nullable (`FormState?`), so the code writes `_form.currentState!.validate()` and `_form.currentState!.save()`; the `!` asserts that the Form has already been built and attached. `validate()` runs every field's validator and returns `true` only if all return `null`; `save()` calls every field's `onSaved` callback. `AutovalidateMode.always` makes the form validate on the first build and after every change.",
                "**TextFormField and InputDecoration.** Each `TextFormField` is a `TextField` with form support (validation, saving, reset). `decoration: InputDecoration(hintText: 'Coffee', labelText: 'Item')` sets the floating label (`labelText`) and the grey placeholder hint shown when the field is empty (`hintText`). Other options include `border: OutlineInputBorder()`, `prefixIcon`, and `floatingLabelBehavior`. The first field has `validator: (value) => _validateItemRequired(value!)` and `onSaved: (value) => _order.item = value!`; the second uses `_validateItemCount(value!)` and `onSaved: (value) => _order.quantity = int.tryParse(value!)`. Both callbacks are closures (inline functions) in arrow form: `(value) => expression` is shorthand for `(value) { return expression; }`.",
                "**Validator signature and nullable input.** Flutter calls a `validator` with `String? value` (the current text, or `null`), and expects `String?` back: `null` means valid, any message string means invalid and is shown under the field. The starter writes `(value) => _validateItemRequired(value!)`, using `!` to pass the nullable `String?` into a method declared with non-nullable `String value`; a cleaner signature is `String? validateItemRequired(String? value)` that checks `value == null || ...` itself. Inside the validator, `String.isEmpty` checks for zero characters (not whitespace-only text), and `int.tryParse` returns `null` instead of throwing when the text is not a whole number.",
                "**ElevatedButton and callbacks.** `ElevatedButton(onPressed: () => _submitOrder(), child: Text('Order'))` is a raised Material button. `onPressed` expects a `VoidCallback` (`void Function()`); `() => _submitOrder()` is a zero-argument arrow closure that calls the method when pressed. Passing `null` for `onPressed` disables the button. The button's `child` is the `Text` shown on it.",
                "**Order, `late` and `int?`.** `class Order { late String item; late int? quantity; }`: `late` lets a non-nullable field be declared without an initial value, promising it will be assigned before it is read (here in `onSaved`, which runs during `save()`). `int?` is a nullable integer: it can hold any `int` or `null`, which is why storing `int.tryParse('abc')` (which returns `null`) compiles. The completed lab uses `late int quantity` and saves with `int.parse` only after validation guarantees a valid whole number. Reading a `late` field before assignment throws a `LateInitializationError`.",
                "**SnackBar feedback and string escapes.** Inside `_submitOrder`, `ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Your order: \\nItem: ${_order.item}\\nQuantity: ${_order.quantity}')))` shows a temporary message at the bottom of the screen. `ScaffoldMessenger.of(context)` finds the messenger that `MaterialApp` creates; `SnackBar` is the message widget with `content`. In Dart strings, `\\n` is a newline escape (a backslash followed by `n` in source becomes a line break), and `${expression}` inserts a value into the string (simple `$name` works too).",
                "**Comments and pubspec.yaml.** Lines starting with `//` (for example the author tag comments `//name:`, `//id:`, `//Telegram: @ashenafik` at the top of `main.dart`) are comments: Dart ignores them, so they are not part of the running app. `pubspec.yaml` is the project manifest: `name: formwidget` names the package used by `package:formwidget/...` imports; `dependencies:` lists the Flutter SDK; `dev_dependencies:` lists `flutter_test` and `flutter_lints`; and `flutter: uses-material-design: true` bundles the Material icon font and design assets. Unlike the Common Widgets projects, this form has no images, so no `assets:` entry is needed.",
            ],
        ),
        lesson(
            "whitespace-bug",
            "Bug 1: `value.isEmpty` lets spaces through",
            "`String.isEmpty` is true only when the string has length zero. Three spaces have length three, so `'   '.isEmpty` is false. The starter's item validator therefore returns null (valid) for a blank-looking item. Because `onSaved` stores `_order.item = value!` without trimming, the SnackBar even displays those spaces as if they were an item. The fix is to `trim()` first: `value.trim().isEmpty` becomes true for both `''` and `'   '`. Trimming when saving (`value!.trim()`) also stores clean data.",
            "The bug is in `_validateItemRequired` (`return value.isEmpty ? ...`) and in the first `TextFormField`'s `onSaved: (value) => _order.item = value!`. Try the “Spaces” preset in the preview.",
            r'''
// Buggy:
String? _validateItemRequired(String value) {
  return value.isEmpty ? 'Item required' : null;
}

// Fixed:
String? validateItemRequired(String? value) {
  return (value == null || value.trim().isEmpty)
      ? 'Item required'
      : null;
}

// And save trimmed text:
// onSaved: (value) => _order.item = value!.trim(),
''',
            "Typing only spaces and pressing Order now shows “Item required” instead of accepting an empty-looking order. Typing `' coffee '` saves `'coffee'`.",
            "Always ask “what does empty mean for a user?” Usually whitespace-only is empty too. `trim()` before checking and before saving removes a whole class of bugs.",
            points=[
                "`trim()` removes spaces, tabs and newlines from both ends; it does not remove spaces inside the text.",
                "The validator signature receives `String?` in Flutter, while the starter methods take non-nullable `String` and call them with `value!`. Making the validator accept `String?` directly is cleaner and avoids `!`.",
            ],
        ),
        lesson(
            "quantity-bug",
            "Bug 2: `int.tryParse`, `null == 0`, negative numbers and `abc`",
            "`_validateItemCount` sets `_valueAsInt` to `0` when the text is empty, otherwise to `int.tryParse(value)`. `int.tryParse` returns `null` for letters such as `abc` or decimals like `2.5`. The validator then returns an error only when `_valueAsInt == 0`. In Dart, `null == 0` is false, and `-3 == 0` is also false, so `abc` and `-3` are both accepted as valid. Even worse, `onSaved` does `_order.quantity = int.tryParse(value!)`, so `abc` saves as `null` and the snackbar prints `Quantity: null`. The fixed validator rejects empty, rejects `null` from parsing, and rejects values less than 1 before returning null for a valid quantity.",
            "The bug is in `_validateItemCount` and in the second field's `onSaved`. Try presets `abc`, `Quantity -3`, `0`, and empty in the preview.",
            r'''
// Buggy:
String? _validateItemCount(String value) {
  int? _valueAsInt = value.isEmpty ? 0 : int.tryParse(value);
  return _valueAsInt == 0 ? 'At least order one item' : null;
}

// Fixed:
String? validateItemCount(String? value) {
  if (value == null || value.trim().isEmpty) return 'Quantity required';
  final number = int.tryParse(value);
  if (number == null) return 'Enter a whole number';
  if (number < 1) return 'Quantity must be greater than 0';
  return null;
}
''',
            "With the fixed validator, `abc` shows “Enter a whole number”, `-3` and `0` show “Quantity must be greater than 0”, empty shows “Quantity required”, and `2` passes and saves as the int `2`.",
            "A single condition (`== 0`) is rarely enough for number validation. Check the three separate failure modes explicitly: empty, not-a-number (`null`), and out-of-range.",
            points=[
                "Comparison with null is allowed in Dart (`x == 0` when x is `int?` is just false if x is null); the compiler will not warn, which is why this bug is easy to miss.",
                "`int.tryParse('2.5')` and `int.tryParse('1e2')` return null; decide whether decimals should be rejected or supported separately.",
                "Saving with `int.tryParse` silently accepts null. Parse with `int.parse` only after validation has guaranteed a valid whole number, or handle the null explicitly.",
            ],
        ),
        lesson(
            "null-safety",
            "Nullable types, `!` and `late` in the starter",
            "The starter declares `late int? quantity` in `Order`. This says: “quantity is not assigned at construction, and once assigned it may still be null.” The `!` operator appears in `value!` in validators and `onSaved`: it forces a nullable `String?` parameter to be treated as `String`. For `TextFormField`, the current text is normally non-null, so those `!` calls usually do not crash — but they hide the possibility and make the code brittle if the field is reset or a custom form field passes null. The completed lab avoids the nullable quantity entirely: `late int quantity` and `int.parse` inside `onSaved` after validation guarantees a number. For the starter, the real fix is not adding more `!`; it is making validation reject `null` parsing results and deciding what quantity should be when invalid data is never saved.",
            "`class Order { late String item; late int? quantity; }` and the `value!` usages in `textFormField` validator/onSaved callbacks are at the bottom and middle of `home.dart`.",
            r'''
// Starter model (nullable result):
class Order {
  late String item;
  late int? quantity;
}

// Safer model once validation guarantees a number:
class OrderFixed {
  late String item;
  late int quantity;
}

// Handling a nullable value explicitly instead of forcing with !:
void storeQuantity(String raw) {
  final parsed = int.tryParse(raw.trim());
  if (parsed == null) {
    // show an error; do not store
    return;
  }
  order.quantity = parsed; // parsed is promoted to non-null int
}
''',
            "In `storeQuantity`, Dart promotes `parsed` to a non-null `int` inside the `if (parsed != null)` path (after the early return), so no `!` is needed. In the starter, forcing `value!` hides the null case, and `int.tryParse` still returns null for `abc`, which is then stored in the nullable quantity.",
            "Use `!` only when you can explain why a null is impossible at that line. Prefer an early return, `??` default, or pattern matching to handle null explicitly. Make data models non-nullable when every valid object must have the value.",
            points=[
                "`late int? quantity` is double-loose: late (unassigned until saved) and nullable (may be null after saving). The completed `Order` keeps `late` (fields are filled on save) but makes `quantity` a non-nullable `int`.",
                "A `String?` parameter to a validator is standard because some form field types can have null values; code defensively with `value == null || ...`.",
                "The starter's `onSaved: (value) => _order.quantity = int.tryParse(value!)` accepts null; changing that alone without fixing the validator would still let `abc` be saved as null.",
            ],
        ),
        lesson(
            "autovalidate-ux",
            "Bug 3: `AutovalidateMode.always` shows errors before typing",
            "`Form(autovalidateMode: AutovalidateMode.always, ...)` runs validators during the very first build. The starter therefore opens with red messages under both fields before the user has done anything, which feels like the form is complaining about empty input they have not had a chance to enter. It also runs the buggy validators on every keystroke, making the error messages flicker as the input changes. For real forms, `AutovalidateMode.onUserInteraction` (as in the completed lab) or the default disabled + validate on submit gives a calmer experience. `always` can still be useful in demos/tests where you want to see errors immediately.",
            "The `Form` widget near the top of `build` in the starter sets `autovalidateMode: AutovalidateMode.always`. Watch the errors visible before any typing in the preview.",
            r'''
Form(
  key: _form,
  // Calmer: validate a field after the user touches it.
  autovalidateMode: AutovalidateMode.onUserInteraction,
  child: Column(children: [ /* TextFormFields */ ]),
)
''',
            "Changing the mode to `onUserInteraction` makes the form start clean; errors appear only after you edit a field or press Order (`validate()` runs all fields).",
            "`AutovalidateMode.always` is not a validation bug by itself — it changes when errors display. Combine the right mode with correct validators; one does not fix the other.",
            points=[
                "Validation still runs on submit regardless of the autovalidate mode, because `_submitOrder()` calls `validate()` explicitly.",
                "When you want errors for untouched fields after a failed submit, `onUserInteraction` + `validate()` gives that at submit time without initial red errors.",
            ],
        ),
        lesson(
            "compare-fix",
            "Compare with the completed form: the fix list",
            "Putting the fixes together: accept `String?` in validators, trim before emptiness checks, parse with `int.tryParse` and reject null/less-than-1, use a non-nullable `int quantity` after validation, save trimmed values with `int.parse` (or a parsed non-null value), add the missing Email field if the assignment requires it, and choose `AutovalidateMode.onUserInteraction` for a friendly initial state. This lesson is a checklist and comparison, not a new concept.",
            "Compare `formwidget-starter/lib/src/home.dart` (75 lines) with `formw/lib/src/home.dart` (126 lines) side by side in the source viewers. The completed lab's `Order` has three fields, validators return descriptive messages, and Submit only shows a snackbar after validate+save.",
            r'''
// Starter -> completed checklist:
// [ ] validator takes String? and checks value == null || value.trim().isEmpty
// [ ] quantity uses int.tryParse; null => 'Enter a whole number'; < 1 => range message
// [ ] Item and Email saved with value!.trim(); quantity saved with int.parse after validation
// [ ] Order.quantity is int (not int?), and add the email field if needed
// [ ] autovalidateMode: AutovalidateMode.onUserInteraction
// [ ] only validate() true -> save() -> showSnackBar()
//
// Regression cases to try: '', '   ', '0', '-3', 'abc', '2.5', '2'
''',
            "After the fixes, the form starts without red errors, rejects spaces, zero, negative and non-numeric quantities, accepts a valid order, and prints the saved values (including quantity as a number, never `null`).",
            "Tests are part of the fix. Keep a short list of edge inputs like `''`, `'   '`, `'0'`, `'-3'`, `'abc'`, `'2.5'` and `'2'`, and try each after any validation change. That catches regressions such as fixing `abc` but re-allowing `-3`.",
            points=[
                "If the assignment only asked for Item and Quantity, adding Email is optional; the validation bugs still need fixing either way.",
                "In real apps, validate on the server too. Client-side validation improves UX and catches mistakes early, but it is not a security boundary.",
                "When comparing starter and completed, note both the bugs that were fixed and the features that were added (Email, message wording, layout decoration).",
            ],
        ),
    ],
    glossary=[
        ("Starter bug", "An intentional mistake in a practice project that you must recognise, explain and fix."),
        ("Whitespace-only input", "Text such as spaces or tabs that looks blank but is not empty until trim() is applied."),
        ("int.tryParse", "Returns an int or null for bad text; unlike int.parse it never throws on bad input."),
        ("Nullable comparison", "Comparing an int? with 0: when the value is null, `null == 0` is simply false."),
        ("`value!`", "A null assertion that throws if the value is null; use only when null is truly impossible."),
        ("LateInitializationError", "The runtime error thrown when a `late` field is read before it has been assigned."),
        ("AutovalidateMode.always", "Validates on the first build and after every change, showing errors before the user interacts."),
        ("AutovalidateMode.onUserInteraction", "Waits for interaction with a field before automatically showing its validation error."),
        ("Regression test", "Rechecking previously working cases after a change to make sure nothing broke."),
    ],
    quiz=[
        ("Why does Quantity `abc` pass the starter's validator?", "`int.tryParse('abc')` returns null; `_valueAsInt == 0` is false for null, so the validator returns null (valid)."),
        ("Why is `-3` accepted by the starter?", "The validator only rejects values equal to 0; -3 is not 0, so it returns null (valid)."),
        ("What does the starter store for `onSaved: (value) => _order.quantity = int.tryParse(value!)` when the text is `abc`?", "It stores null, because `int.tryParse('abc')` is null; the model's `int?` allows it and the snackbar prints `null`."),
        ("How do you reject an item made only of spaces?", "Trim the value first: `value.trim().isEmpty` is true for spaces-only input."),
        ("Why is `AutovalidateMode.always` a poor default for a new form?", "It validates during the first build and shows red errors before the user has typed anything; `onUserInteraction` or submit-time validation is calmer."),
        ("What type should `Order.quantity` have after correct validation?", "Non-nullable `int` (with `late`), because a valid saved order always has a parsed whole number."),
    ],
)


# ==========================================================================
# 6. gesturedemo — GestureDetector taps, long press and drags
# ==========================================================================
GESTUREDEMO = guide(
    intro=(
        "This lab explores how Flutter turns finger movements into callbacks. The screen is a teal "
        "square wrapped in a `GestureDetector`; tapping, double-tapping, holding and dragging each "
        "call a different function that shows a SnackBar. The lessons explain recognizers, gesture "
        "competition, drag details and why some callbacks are better than others."
    ),
    flow=[
        "`main()` calls `runApp(const MainApp())`; `MainApp` is a `StatelessWidget` that builds `MaterialApp(home: Home())`, and `Home` is a `StatelessWidget` containing a `Scaffold` with an `AppBar`.",
        "The body is a `Center` holding a 200×200 teal `Container` inside a `GestureDetector`.",
        "Tapping calls `onTap`, double-tapping calls `onDoubleTap`, and holding calls `onLongPress`; each uses `ScaffoldMessenger.of(context).showSnackBar(...)`.",
        "Dragging triggers either `onHorizontalDragUpdate` (which picks a left/right message from `details.delta.dx`) or `onPanUpdate` (which prints both `dx` and `dy`). Both are registered on the same detector, so they compete in the gesture arena.",
    ],
    lessons=[
        lesson(
            "gesture-detector",
            "GestureDetector, callbacks and hit testing",
            "`GestureDetector` is a widget that listens for touch, mouse, stylus and trackpad gestures on its `child`. You give it named callbacks such as `onTap`, `onDoubleTap`, `onLongPress`, `onHorizontalDragUpdate` and `onPanUpdate`; Flutter calls the matching callback when it recognises that gesture. Callbacks are plain functions (often closures): `() { ... }` for tap-type gestures, and `(details) { ... }` when Flutter passes gesture data such as position or movement. A `Container` with a `color` is hit-testable across its whole area; a transparent child with no colour may let touches pass through empty regions unless you set `behavior: HitTestBehavior.opaque` (or `translucent`).",
            "The body of `gesturedemo/lib/src/home.dart` wraps `Container(width: 200, height: 200, color: Colors.teal, child: Center(child: Text('Touch me')))` inside a `GestureDetector` with five callbacks.",
            r'''
GestureDetector(
  onTap: () {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Tapped')),
    );
  },
  child: Container(
    width: 200,
    height: 200,
    color: Colors.teal,
    alignment: Alignment.center,
    child: const Text('Touch me', style: TextStyle(color: Colors.white)),
  ),
)
''',
            "The teal square shows “Touch me”. Tapping anywhere inside it shows the “Tapped” SnackBar. Tapping outside the square does nothing because the detector only covers the square.",
            "The callback closures capture `context` from `build`, so `ScaffoldMessenger.of(context)` works. `ScaffoldMessenger` is provided by `MaterialApp` above this page. This screen needs no `StatefulWidget` because tapping only shows a message; it does not change any data on the page (unlike the next lab's draggable box).",
            points=[
                "`GestureDetector` has no visible appearance of its own; pair it with a coloured or sized child so there is something to hit.",
                "For hover on web/desktop, `MouseRegion` (or `GestureDetector`'s hover-related options) handles pointer hover; touch devices have no hover.",
                "A `Container` without a child and without width/height/colour can collapse to zero size, making it impossible to tap.",
            ],
        ),
        lesson(
            "tap-double-long",
            "Tap, double tap and long press: timing and the gesture arena",
            "When a pointer touches the screen, Flutter creates gesture recognizers and enters them into a gesture arena. The recognizers watch the pointer until one wins; the losers are rejected. If `onDoubleTap` is registered, a single tap cannot be reported immediately, because the system must wait a short double-tap window (about 300 ms) to see whether a second tap arrives. `onLongPress` fires after the pointer stays down without moving much for about 500 ms (the long-press timeout); moving or lifting earlier cancels it. In the Dart source all three callbacks simply show SnackBars: “Container tapped”, “Container double tapped” and “Container long pressed”.",
            "`onTap`, `onDoubleTap` and `onLongPress` are registered on the same `GestureDetector` in `home.dart`. The preview waits briefly after a tap so double taps are recognised, and holds for half a second to trigger the long press.",
            r'''
GestureDetector(
  onTap: () {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Container tapped')),
    );
  },
  onDoubleTap: () {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Container double tapped')),
    );
  },
  onLongPress: () {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Container long pressed')),
    );
  },
  child: Container(
    width: 200,
    height: 200,
    color: Colors.teal,
    alignment: Alignment.center,
    child: const Text('Touch me', style: TextStyle(color: Colors.white)),
  ),
)
''',
            "Quickly tap twice: “Container double tapped” appears instead of two single-tap messages. Tap once and pause: “Container tapped” appears after the double-tap window. Hold without moving: “Container long pressed” appears.",
            "If you need instant single taps, do not register `onDoubleTap` on the same detector (or accept the small delay). Long press is good for secondary actions such as context menus and reorder handles.",
            points=[
                "A double tap fires `onDoubleTap` instead of two `onTap` calls; the arena/tap recognizers coordinate this for you.",
                "The preview approximates Flutter's timing (280 ms single-tap wait, 500 ms long press) so you can experiment with a mouse or touch.",
                "A SnackBar from a previous gesture is replaced in this preview so the newest result is easy to read; in a real Flutter app, repeated `showSnackBar` calls queue unless you call `hideCurrentSnackBar()` or `removeCurrentSnackBar()` first.",
            ],
        ),
        lesson(
            "drag-pan",
            "Drag updates, DragUpdateDetails and delta",
            "Drag callbacks fire many times while the pointer moves. `onHorizontalDragUpdate` is called for horizontal drags and receives a `DragUpdateDetails`; `details.delta` is an `Offset` describing how far the pointer moved since the previous update. `delta.dx` is positive when moving right and negative when moving left; `delta.dy` is positive downward. The source uses a ternary to choose the message: `details.delta.dx > 0 ? 'Dragging to the right →' : '← Dragging to the left'`. `onPanUpdate` recognises movement in any direction and prints both `details.delta.dx` and `details.delta.dy` in a string. The `details` object also offers `globalPosition` (screen coordinates) and `localPosition` (relative to the detector) when you need actual positions.",
            "The last two callbacks of the `GestureDetector` in `gesturedemo` are `onHorizontalDragUpdate` and `onPanUpdate`; the preview shows a horizontal/pan message when you release a drag, selecting the branch by which axis dominates.",
            r'''
onHorizontalDragUpdate: (DragUpdateDetails details) {
  final message = details.delta.dx > 0
      ? 'Dragging to the right →'
      : '← Dragging to the left';
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(content: Text(message)),
  );
},
onPanUpdate: (DragUpdateDetails details) {
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(
        'Panning: ${details.delta.dx}, ${details.delta.dy}',
      ),
    ),
  );
},
''',
            "Moving right gives “Dragging to the right →”; moving left gives “← Dragging to the left”. Panning reports a pair such as “Panning: 4.2, -1.0” (or with more decimal digits, since the source prints the raw doubles) — dx to the right, dy downward. Moving mostly horizontally shows the horizontal message; moving mostly vertically shows the pan message in this preview.",
            "`delta` is per-update movement, not distance from where the drag began. To measure total movement, add each `delta` to a field in `setState` or subtract positions. `details.delta.dx == 0` in a horizontal drag can happen on the first tiny movement; this source treats 0 as left, which is a minor edge case you could handle with `> 0`, `< 0`, else.",
            points=[
                "Use `DragUpdateDetails` (not `TapDownDetails`) for drag callbacks; each callback type documents its details object.",
                "Throttle work in drag callbacks: they can fire every frame. Showing a SnackBar on every update queues many snackbars, which is why real drag UIs update state or draw a widget instead.",
                "`onHorizontalDragUpdate` only recognises horizontal movement; vertical drags are handled by `onVerticalDragUpdate`, and all directions by `onPanUpdate`.",
            ],
        ),
        lesson(
            "competing-gestures",
            "Registering both horizontal drag and pan",
            "The source registers `onHorizontalDragUpdate` and `onPanUpdate` on the same `GestureDetector`. Both recognizers enter the gesture arena for every pointer down and compete to win the drag. That is usually not what you want: a pan recognizer already accepts horizontal and vertical movement, while a horizontal recognizer accepts only horizontal movement, so having both makes which callback fires depend on recognizer details and movement rather than your intent. Choose one: `onHorizontalDragUpdate` when only left/right matters, `onPanUpdate` when you need both axes (or `onVerticalDragUpdate` for only up/down).",
            "Both callbacks are present in `gesturedemo/lib/src/home.dart`. The lab preview makes the competition visible by choosing the horizontal message for a mostly-horizontal drag and the pan message for a more vertical drag.",
            r'''
// Confusing: two overlapping drag recognizers compete on one detector.
GestureDetector(
  onHorizontalDragUpdate: (d) { /* horizontal */ },
  onPanUpdate: (d) { /* both axes */ },
)

// Clear: pick one based on what the UI needs.
GestureDetector(
  onPanUpdate: (details) {
    // details.delta.dx and details.delta.dy are both meaningful
  },
)
''',
            "With only `onPanUpdate`, every drag (left, right, up, down) consistently calls the same callback and gives both delta components. With only `onHorizontalDragUpdate`, horizontal drags are tracked and vertical movement is ignored.",
            "Gesture recognizers compete; registering overlapping ones leads to surprises. If you need both a drag and a tap on the same area, that is normal and the arena handles it (tap loses once the finger moves past slop). If you need two callbacks that both claim the same movement, restructure the widget or use a custom recognizer.",
            points=[
                "`kTouchSlop` is the small distance a pointer must move before a drag is recognised (about 18 logical pixels); tiny finger jitters still count as taps.",
                "In the preview, the square moves a little as visual feedback and snaps back on release; the Dart source itself does not move the box — it only shows SnackBars.",
                "On desktop/web, drags work with a mouse button held down; on touch, a finger drag can also scroll an ancestor scrollable, which competes in the arena too.",
            ],
        ),
        lesson(
            "context-snackbar",
            "Context, ScaffoldMessenger and SnackBar behaviour",
            "Every callback in this lab calls `ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(...)))`. `ScaffoldMessenger` is a widget above the page (provided by `MaterialApp`) that manages SnackBars for the Scaffold below it. `ScaffoldMessenger.of(context)` searches upward from the given `context`; here `context` is the `build` context of `Home`, which sits below `MaterialApp`, so the lookup succeeds. Note this is different from `Scaffold.of(context)`: `context` was captured before the `Scaffold` this build returns, so it is above that Scaffold. `scaffoldMessengerKey` and `ScaffoldMessengerState` can also control snackbars globally; for most pages, `ScaffoldMessenger.of(context)` is enough.",
            "All five gesture callbacks in `gesturedemo/lib/src/home.dart` use `ScaffoldMessenger.of(context).showSnackBar(...)`. The app bar and Scaffold belong to `Home`; the messenger comes from `MaterialApp` in `main.dart`.",
            r'''
Scaffold(
  appBar: AppBar(title: const Text('Demo')),
  body: Builder(
    builder: (innerContext) {
      // innerContext is below this Scaffold, useful for Scaffold.of(innerContext)
      return ElevatedButton(
        onPressed: () {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Saved')),
          );
        },
        child: const Text('Save'),
      );
    },
  ),
)
''',
            "Pressing Save shows a SnackBar at the bottom. `Builder` creates a `BuildContext` below the `Scaffold` if you ever need `Scaffold.of(innerContext)` (for example to open a drawer or show a bottom sheet); `ScaffoldMessenger.of(context)` works from the page context because the messenger is above the page.",
            "A `SnackBar` is temporary: it disappears after its duration (about 4 seconds by default) unless it has an action or the user dismisses it. Each call to `showSnackBar` adds to a queue; call `hideCurrentSnackBar()` or `removeCurrentSnackBar()` first if you want the newest message to replace the old one immediately.",
            points=[
                "In the preview, only the latest snackbar is displayed and it disappears after a few seconds; real Flutter queues snackbars. Try the TaskMate lab's `_showMessage` helper for the cascade that hides the current snackbar before showing a new one.",
                "`ScaffoldMessenger.of(context)` throws if there is no `ScaffoldMessenger` ancestor; `MaterialApp` supplies one, so a bare `WidgetsApp` without one would need an explicit `ScaffoldMessenger`.",
                "Callbacks that show messages need no `setState`; if a callback changes data displayed by the widget, move that widget's state into a `StatefulWidget` and call `setState`.",
            ],
        ),
    ],
    glossary=[
        ("GestureDetector", "A widget that detects gestures (tap, long press, drag, pan, scale, ...) on its child and calls the matching callbacks."),
        ("Gesture arena", "Flutter's mechanism for deciding which competing gesture recognizer wins a pointer sequence."),
        ("Hit testing", "Deciding which widgets are under a pointer; coloured/sized widgets are hit-testable, transparent empty ones may not be."),
        ("HitTestBehavior", "A GestureDetector setting controlling whether it blocks children, lets hits pass through, or treats the whole area as opaque."),
        ("DragUpdateDetails", "The object passed to drag/pan update callbacks; contains delta, globalPosition, localPosition and more."),
        ("Offset", "A pair of doubles (dx, dy) used for 2D positions and movement deltas."),
        ("delta", "The movement since the previous drag update; dx positive to the right, dy positive downward."),
        ("Drag slop", "The small distance the pointer must move before a drag is recognised (kTouchSlop)."),
        ("SnackBar", "A temporary message bar shown by ScaffoldMessenger."),
        ("ScaffoldMessenger", "A widget above a Scaffold that shows and queues SnackBars; looked up with ScaffoldMessenger.of(context)."),
        ("StatelessWidget", "A widget with no mutable state; fine for gesture callbacks that only show snackbars."),
    ],
    quiz=[
        ("Why does a single tap sometimes wait a moment before firing `onTap` when `onDoubleTap` is also registered?", "The tap recognizer must wait through the double-tap window to see whether a second tap arrives; otherwise every double tap would also fire two single taps."),
        ("What does `details.delta.dx` mean in a drag update, and which sign is right?", "It is the horizontal distance moved since the previous update; positive dx means moving right."),
        ("Should you register both `onHorizontalDragUpdate` and `onPanUpdate` on the same GestureDetector?", "No — they overlap and compete in the gesture arena; choose horizontal drag for left/right only or pan for both axes."),
        ("How do you make a transparent/empty GestureDetector area receive taps?", "Set `behavior: HitTestBehavior.opaque` (or translucent) and give the child a non-zero size."),
        ("How do repeated `showSnackBar` calls behave in real Flutter vs this lab preview?", "Real Flutter queues them one after another; the preview replaces the current message with the latest so repeated drag updates don't pile up."),
    ],
)


# ==========================================================================
# 7. dragdemo — horizontal draggable box (drag_demo.dart)
# ==========================================================================
DRAGDEMO = guide(
    intro=(
        "`drag_demo.dart` is a small separate project file: a teal box you drag left and right inside "
        "a grey track. The first lesson maps the app wrapper and screen skeleton (including why "
        "`main.dart` currently shows a different page); the next lessons cover state, `LayoutBuilder`, "
        "`Stack`/`Positioned`, `clamp` and `setState` inside the drag callbacks, and how to wire the "
        "file into `main.dart`."
    ),
    flow=[
        "`lib/main.dart` calls `runApp(const MainApp())`; `MainApp` is a `StatelessWidget` building `MaterialApp(home: Home())`, and `DragDemo.build` returns a `Scaffold` with an `AppBar` titled “Horizontal Drag” and a padded `Column`.",
        "To show the drag page, import `src/drag_demo.dart` and set `home: const DragDemo()`; `DragDemo` is a `StatefulWidget` whose State holds `_x` (the box's left offset) and `_direction` (the text above the track).",
        "`build` puts the direction `Text` and position `Text` above a 140-pixel-tall `LayoutBuilder`.",
        "The builder receives the track's constraints `c` and returns a grey `Container` with a `Stack`; one `Positioned` child holds the teal box at `left: _x`, vertically centered using `(c.maxHeight - box) / 2`.",
        "As the finger moves, `onHorizontalDragUpdate` adds `details.delta.dx` to `_x`, clamps it between `0` and `c.maxWidth - box`, updates the direction text and calls `setState`.",
        "When the finger lifts, `onHorizontalDragEnd` sets `_direction` to “Released. Drag again” inside `setState`; the box stays at its last valid `_x`.",
    ],
    lessons=[
        lesson(
            "screen-skeleton",
            "The app wrapper and DragDemo's screen skeleton",
            "`drag_demo.dart` declares `DragDemo`, but it has no `main()` or `MaterialApp`. The project's `lib/main.dart` is the entry point: `void main()` calls `runApp(const MainApp())`; `MainApp` is a `StatelessWidget` whose `build` returns `const MaterialApp(home: Home())`. Because `main.dart` imports `src/home.dart` and points `home:` at `Home()`, running the project shows the Gesture Demo — not the drag box. To see `DragDemo`, swap in `home: const DragDemo()` after importing `src/drag_demo.dart`. Inside `DragDemo.build`, the page skeleton is `Scaffold(appBar: AppBar(title: const Text('Horizontal Drag')), body: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [...])))`. The `Column` starts with the direction `Text(_direction, style: Theme.of(context).textTheme.titleLarge)`, a `const SizedBox(height: 4)` spacer, `Text('Position: ${_x.round()}')`, a `const SizedBox(height: 16)` spacer, and then the grey `SizedBox(height: 140)` track.",
            "`gesturedemo/lib/main.dart` (`main`, `MainApp`, `MaterialApp`) and the outer `build` of `DragDemo` in `gesturedemo/lib/src/drag_demo.dart` (Scaffold, AppBar, Padding with `EdgeInsets.all(16)`, Column, `CrossAxisAlignment.start`, SizedBox spacers and the `Theme` text style).",
            r'''
// lib/main.dart (gesturedemo project)
void main() {
  runApp(const MainApp());
}

class MainApp extends StatelessWidget {
  const MainApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(home: Home()); // swap Home() for DragDemo()
  }
}

// lib/src/drag_demo.dart
return Scaffold(
  appBar: AppBar(title: const Text('Horizontal Drag')),
  body: Padding(
    padding: const EdgeInsets.all(16),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(_direction, style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 4),
        Text('Position: ${_x.round()}'),
        const SizedBox(height: 16),
        // SizedBox(height: 140, child: LayoutBuilder(...))
      ],
    ),
  ),
);
''',
            "With `home: const DragDemo()`, launching the app shows a top AppBar titled “Horizontal Drag”. Below it, aligned to the left with 16 pixels of padding, are the direction text in the large theme style, the position line “Position: 0”, and beneath a 16-pixel gap the 140-pixel-tall grey track. Running the unmodified project instead shows the Gesture Demo's teal square with “Touch me” in the middle.",
            "`StatelessWidget` is right for `MainApp` because it only builds the root `MaterialApp`, while `DragDemo` is a `StatefulWidget` because its box position changes. `Scaffold` gives each page an `AppBar` and a body; `Padding` with `EdgeInsets.all(16)` puts a consistent margin around the page content.",
            points=[
                "**`main()`, `runApp` and `MainApp`.** `import 'package:flutter/material.dart';` and `import 'src/home.dart';` load the Material library and the home screen. `void main() { runApp(const MainApp()); }` starts the app. `class MainApp extends StatelessWidget` overrides `Widget build(BuildContext context)` and returns `const MaterialApp(home: Home())`; `const` allows a compile-time constant widget tree, and `super.key` forwards the optional key argument.",
                "**`MaterialApp` and `home`.** `MaterialApp` is the root that supplies theming, a `Navigator`, text direction and a `ScaffoldMessenger`. `home:` is the first screen shown. Changing `home: Home()` to `home: const DragDemo()` (after `import 'src/drag_demo.dart';`) is what makes the drag screen appear when you run the project.",
                "**`Scaffold`, `AppBar` and `appBar`.** `Scaffold(appBar: ..., body: ...)` is the page skeleton. `AppBar(title: const Text('Horizontal Drag'))` draws the top bar with that title; it is passed through `Scaffold`'s named `appBar` slot. In this lab the AppBar has no actions and no `backgroundColor`, so it uses the theme's default surface colour.",
                "**`Padding`, `EdgeInsets` and `Column`.** `body: Padding(padding: const EdgeInsets.all(16), child: Column(...))` leaves 16 logical pixels of space on all four sides. `Column` stacks its children top-to-bottom. `crossAxisAlignment: CrossAxisAlignment.start` aligns the direction text, position line and track to the left edge (the default, `center`, would center them horizontally); `mainAxisAlignment` would distribute them vertically.",
                "**`SizedBox` spacers and the text row.** `const SizedBox(height: 4)` adds a small 4-pixel vertical gap under the direction text, and `const SizedBox(height: 16)` adds 16 pixels before the track. `SizedBox(height: 140, child: ...)` both spaces and gives the track a fixed 140-pixel height. `Text(_direction, style: Theme.of(context).textTheme.titleLarge)` renders the current direction in the theme's large title style; `Theme.of(context)` looks up the nearest theme from `MaterialApp`.",
                "**`LayoutBuilder` and the grey track.** Inside `SizedBox(height: 140)`, `LayoutBuilder(builder: (context, c) { ... })` receives `c` (`BoxConstraints`) and returns `Container(color: Colors.grey.shade200, child: Stack(...))` — a light grey track. `Colors.grey.shade200` picks a light tone from Material's grey palette. The track's width comes from the screen width minus the 32 pixels of page padding.",
            ],
        ),
        lesson(
            "state-drag",
            "StatefulWidget state for a moving box",
            "The box's position must change while the app runs, so `DragDemo` is a `StatefulWidget` and `_DragDemoState` stores the moving data. `double _x = 0;` is the box's distance from the left edge of the track, and `String _direction` is the message at the top. `static const double box = 80;` is a class-level constant shared by every instance of the State — the box's width and height. Changing `_x` inside `setState(() { ... })` tells Flutter to rebuild the State, so `Positioned(left: _x, ...)` places the box at its new position on the next frame. Without `setState`, `_x` would change in memory but the screen would not update.",
            "`DragDemo` and `_DragDemoState` in `gesturedemo/lib/src/drag_demo.dart`. `_x`, `_direction`, `box` and both `setState` calls are at the top and inside the `Positioned` child.",
            r'''
class MovingDot extends StatefulWidget {
  const MovingDot({super.key});
  @override
  State<MovingDot> createState() => _MovingDotState();
}

class _MovingDotState extends State<MovingDot> {
  double _x = 40;
  int _moves = 0;

  void moveRight() {
    setState(() {
      _x += 10;
      _moves++;
    });
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: moveRight,
      child: SizedBox(
        width: 300,
        height: 60,
        child: Stack(
          children: [
            Positioned(
              left: _x,
              top: 10,
              child: Container(
                width: 40,
                height: 40,
                color: Colors.teal,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
''',
            "Tapping calls `moveRight`, which updates `_x` and `_moves` inside `setState`; rebuild places the dot 10 pixels farther right and updates any text using `_moves`. Changing `_x` without `setState` would leave the dot visually where it was.",
            "`static const` is useful for a value that never changes per instance; `double _x` is instance state because each State object has its own box position. Keep mutable state in the State class, not in the widget's `final` fields.",
            points=[
                "`_x.round()` in the position text converts a double such as `72.4` to the integer `72` for display.",
                "In the source, initial `_direction` is “Drag the box left or right”; after a drag it updates to a left/right message and on release to “Released. Drag again”.",
            ],
        ),
        lesson(
            "layoutbuilder",
            "LayoutBuilder and BoxConstraints: measuring available space",
            "A widget normally knows only its parent's constraints, not the screen size in advance. `LayoutBuilder(builder: (context, constraints) { ... })` gives you a `BoxConstraints` object `c` during layout, with `c.maxWidth` and `c.maxHeight` telling you the largest width/height the parent allows. The builder runs again when those constraints change (for example when the phone rotates or a split-screen window resizes), so you can compute positions from the actual space. In `drag_demo.dart`, the `LayoutBuilder` sits inside `SizedBox(height: 140)`, so `c.maxHeight` is 140 and `c.maxWidth` is the available width inside the 16-pixel `Padding` on the page.",
            "`LayoutBuilder(builder: (context, c) { ... })` wraps the grey `Container` and `Stack` under the direction text in `drag_demo.dart`; `c.maxWidth` and `c.maxHeight` are used in the `Positioned` formulas and the drag clamp.",
            r'''
LayoutBuilder(
  builder: (context, constraints) {
    final width = constraints.maxWidth;
    final height = constraints.maxHeight;
    return Container(
      color: Colors.grey.shade200,
      alignment: Alignment.center,
      child: Text('${width.round()} × ${height.round()}'),
    );
  },
)
''',
            "On a 360-pixel-wide phone with 16-pixel page padding on each side, the builder reports about 328 × 140 and the centered label shows “328 × 140”. Rotating or resizing changes the numbers and rebuilds the layout.",
            "`c.maxWidth`/`c.maxHeight` are constraints, not necessarily the final size, and they can be `double.infinity` in a scrollable direction. Here the `SizedBox(height: 140)` provides a finite height. Use `c.maxWidth - box` for the rightmost allowed `_x` so the 80-pixel box stays inside the track.",
            points=[
                "`SizedBox(height: 140)` around the `LayoutBuilder` gives the track a fixed height; without a height from the parent, a `Stack` in a `Column` has no vertical bound and cannot position with `top:` reliably.",
                "`LayoutBuilder`'s builder runs during layout, so avoid calling `setState` synchronously inside it; just compute values and let the normal build use them.",
                "`MediaQuery.of(context).size` gives the whole window size; `LayoutBuilder` gives the space this particular widget actually has, which is usually what you want.",
            ],
        ),
        lesson(
            "stack-positioned",
            "Stack and Positioned: placing widgets by coordinates",
            "A `Stack` lets children overlap on top of each other. A non-positioned child is sized and aligned by the Stack; a `Positioned` child is taken out of normal flow and placed with `left`, `top`, `right`, `bottom`, `width` and `height` relative to the Stack's edges. `Positioned` must be a direct descendant of `Stack` to work. In this lab, `Positioned(left: _x, top: (c.maxHeight - box) / 2, child: GestureDetector(...))` places the teal 80×80 box horizontally at `_x` and vertically centers it in the 140-pixel track: `(140 - 80) / 2 = 30` pixels from the top. The teal `Container` inside the detector provides the visible square and the hit area for dragging.",
            "The `LayoutBuilder`'s `Container` child is a `Stack` with one `Positioned` child in `drag_demo.dart`. The box is an 80×80 teal `Container` with a white `Icons.swap_horiz` icon.",
            r'''
SizedBox(
  height: 140,
  child: Stack(
    children: [
      Positioned(
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        child: ColoredBox(color: Colors.grey.shade200),
      ),
      Positioned(
        left: 120,
        top: 30,
        child: Container(width: 80, height: 80, color: Colors.teal),
      ),
    ],
  ),
)
''',
            "The grey background fills the 140-pixel-tall track and the teal box sits at x = 120, y = 30 (vertically centered). Stacking order is list order: later children paint on top of earlier ones.",
            "`Stack` without any non-positioned children sizes itself to the biggest constraints when they are bounded; with only `Positioned` children inside an unbounded parent it could collapse or throw layout errors, so provide a bounded box such as `SizedBox(height: ...)` or a `Container` with size. Give `Positioned` at least one horizontal and one vertical constraint (left/right or width; top/bottom or height) so its position is fully defined.",
            points=[
                "`Positioned(left: _x, ...)` sets the box's left edge; with a width of 80, the box's right edge is `_x + 80`. It must stay ≤ `c.maxWidth`.",
                "The source uses `Container` with `color: Colors.grey.shade200` for the track and `color: Colors.teal` for the box; `Container` with a child fills available constraints as needed.",
                "`top: (c.maxHeight - box) / 2` uses `box = 80`, so in a 140-high track top = 30, leaving 30 above and 30 below the box.",
            ],
        ),
        lesson(
            "drag-clamp",
            "Horizontal drag updates, clamp and setState",
            "The draggable `GestureDetector` wraps the teal box and registers `onHorizontalDragUpdate` and `onHorizontalDragEnd`. On every update, `details.delta.dx` is how far the finger moved horizontally since the last event. The new position is `_x + details.delta.dx`, clamped to the range `0.0 .. c.maxWidth - box` so the box can never leave the track. `clamp` returns a `num`, so `.toDouble()` converts it back to the `double` type of `_x`. That calculation happens inside `setState(() { ... })`, which rebuilds the widget and moves the box. The direction text also updates: positive dx says right, negative dx says left. On release, `onHorizontalDragEnd` sets the text to “Released. Drag again” and keeps the final `_x`.",
            "The `GestureDetector` around the teal box in `drag_demo.dart` contains the `_x = (_x + details.delta.dx).clamp(0.0, c.maxWidth - box).toDouble()` expression and the direction checks inside `setState`.",
            r'''
onHorizontalDragUpdate: (details) {
  setState(() {
    _x = (_x + details.delta.dx)
        .clamp(0.0, c.maxWidth - box)
        .toDouble();

    if (details.delta.dx > 0) {
      _direction = 'Dragging to the right →';
    } else if (details.delta.dx < 0) {
      _direction = '← Dragging to the left';
    }
  });
},
onHorizontalDragEnd: (details) {
  setState(() => _direction = 'Released. Drag again');
},
''',
            "Drag right: the box follows the finger and stops at the right edge when `_x` reaches `c.maxWidth - 80`; the top text says “Dragging to the right →”. Drag left: it stops at 0 and says “← Dragging to the left”. Let go: the top text changes to “Released. Drag again” and the box stays where you left it.",
            "Clamping inside the drag callback is essential: without it, large or fast drags could move `_x` beyond the track. Use `clamp` for any bounded value. Remember that drag updates are incremental: add `delta.dx` to the current value, and read `_x` inside `setState` so each rebuild uses the latest field.",
            points=[
                "`onHorizontalDragEnd` does not reset `_x`; it only changes the message. If you want the box to snap back, set `_x = 0` there inside `setState`.",
                "The `details` parameter in `onHorizontalDragEnd` is a `DragEndDetails`; the source ignores it and uses `_` style naming only in the lab explanation — in Dart, name unused parameters `_` to avoid analyzer warnings.",
                "`setState` should contain only synchronous state changes; the assignment and direction update are cheap and appropriate here.",
            ],
        ),
        lesson(
            "wiring-edgecases",
            "Wiring DragDemo into main.dart, text themes and resize edge cases",
            "`drag_demo.dart` declares `class DragDemo`, but `gesturedemo/lib/main.dart` imports only `src/home.dart` and sets `home: Home()`. So pressing Run on the original project shows the Gesture Demo, not this horizontal drag box. To run it, import `src/drag_demo.dart` in `main.dart` and set `home: const DragDemo()` (or add a route and navigate to it). This lesson also covers two small details in the source: `Theme.of(context).textTheme.titleLarge` styles the direction text using the app's Material text theme, and `_x.round()` shows a whole-number position. A real edge case is resizing: if the screen becomes narrower while `_x` is near the old right edge, the stored `_x` can be larger than `c.maxWidth - box` until the next drag.",
            "`gesturedemo/lib/main.dart` currently has `home: Home()`, so `drag_demo.dart` is unused there. The lab preview runs the drag screen standalone. The `Text(_direction, style: Theme.of(context).textTheme.titleLarge)` line is at the top of `DragDemo.build`.",
            r'''
// lib/main.dart — how to run DragDemo from the project
import 'package:flutter/material.dart';
import 'src/drag_demo.dart';

void main() {
  runApp(const MaterialApp(home: DragDemo()));
}

// Bonus robustness: keep the displayed position inside the track after resize.
final safeX = _x.clamp(0.0, (c.maxWidth - box).clamp(0.0, double.infinity));
Positioned(
  left: safeX,
  top: (c.maxHeight - box) / 2,
  child: /* draggable box */,
)
''',
            "With the import and `home: const DragDemo()`, running the project starts on “Horizontal Drag” and you can drag the box. In the bonus clamp, a narrow window where `c.maxWidth < box` cannot produce a negative upper limit; `safeX` stays 0 and the box remains at the left edge. The next drag also uses the latest `c.maxWidth`.",
            "`_x` itself is not updated on resize in the original file; `Positioned(left: _x)` could put the box partly outside the track after rotating/shrinking until the user drags again. Clamping at build/display time (without calling `setState` in `build`) fixes that. Also guard the maximum bound with `max(0.0, c.maxWidth - box)` before clamping, because `num.clamp` expects the lower limit to be ≤ the upper limit.",
            points=[
                "`Theme.of(context).textTheme.titleLarge` returns a `TextStyle?` from the theme; `Text` accepts null style and falls back to default, so no `!` is required.",
                "To add `DragDemo` as a second screen instead of replacing Home, use `routes: {'/drag': (context) => const DragDemo()}` and a button that calls `Navigator.pushNamed(context, '/drag')` (see the Navigation lab).",
                "When you wire in a file, remove the old `import 'src/home.dart';` if it becomes unused, or `flutter analyze` will warn.",
                "Check the source's `onHorizontalDragEnd` message after release: the box still responds to the next drag because the GestureDetector remains mounted.",
            ],
        ),
    ],
    glossary=[
        ("LayoutBuilder", "A widget whose builder receives the parent BoxConstraints, letting layout adapt to available space and rebuild when constraints change."),
        ("BoxConstraints", "The minimum/maximum width and height a parent allows a child; LayoutBuilder exposes maxWidth and maxHeight."),
        ("Stack", "A layout widget that paints children on top of one another; children can be positioned or non-positioned."),
        ("Positioned", "A Stack child placed with left/top/right/bottom/width/height relative to the Stack; must be a direct child of Stack."),
        ("clamp", "A num method that restricts a value to a lower and upper bound; returns num, so call toDouble() for doubles."),
        ("DragUpdateDetails.delta", "Movement since the previous drag update, in logical pixels; dx is horizontal, dy vertical."),
        ("DragEndDetails", "The object passed to onHorizontalDragEnd/onPanEnd; describes velocity and primary velocity."),
        ("setState", "Marks a State object as changed and schedules its build method to run again."),
        ("TextTheme", "Theme-defined TextStyles such as titleLarge, titleMedium, bodyMedium; accessed through Theme.of(context).textTheme."),
        ("Hot reload vs restart", "Hot reload applies code changes to the running app; routing/home changes that alter the root may need a restart or rerun."),
        ("StatelessWidget", "A widget that builds only from its constructor values and has no mutable State object."),
        ("Scaffold", "The basic page skeleton widget holding slots such as appBar, body, floatingActionButton and bottomNavigationBar."),
        ("AppBar", "The Material top bar widget, usually shown in Scaffold.appBar, with a title, actions and optional leading widget."),
        ("EdgeInsets", "Describes empty space on each side: all(), symmetric(), only() and fromLTRB()."),
        ("CrossAxisAlignment", "How a Row or Column aligns children across its cross axis: start, center, end, stretch or baseline."),
    ],
    quiz=[
        ("Why does `main.dart` show a teal square with “Touch me” instead of the drag box?", "`main.dart` imports `src/home.dart` and builds `MaterialApp(home: Home())`; `DragDemo` in `drag_demo.dart` is never imported or used as `home`. Changing the import and `home:` to `const DragDemo()` runs it instead."),
        ("What does `crossAxisAlignment: CrossAxisAlignment.start` do on the `Column` in DragDemo?", "It aligns the Column's children (direction text, position text and track) to the left edge instead of centering them across the Column's width."),
        ("What does `LayoutBuilder` give you that `MediaQuery.of(context).size` does not?", "Constraints available to this specific widget (after padding, parent sizing, split-screen, etc.), which is what positions inside the track need."),
        ("Why is `Positioned` used inside the `Stack`?", "It lets the box be placed at exact left/top coordinates within the track on top of the grey background."),
        ("What does `(c.maxWidth - box)` represent in the clamp upper bound?", "The largest left offset that keeps the 80-pixel-wide box fully inside the track's right edge."),
        ("Why does the source need `.toDouble()` after `.clamp(...)`?", "`num.clamp` returns `num` (int or double), but `_x` is a double, so the result is converted to double."),
        ("Why doesn't running main.dart show the drag box?", "main.dart uses `home: Home()` and never imports or routes to `DragDemo`; you must import drag_demo.dart and use `home: const DragDemo()` or a route."),
        ("What can go wrong with `_x` after the window becomes narrower?", "The old `_x` may exceed the new `c.maxWidth - box`, placing the box past the right edge until the next drag; clamp the displayed position or update `_x` when constraints shrink."),
    ],
)


# ==========================================================================
# 8. navi — tabs, drawer, named routes and the missing '/about' route
# ==========================================================================
NAVI = guide(
    intro=(
        "This lab teaches screen navigation in Flutter. The app has a `Mainscreen` with a bottom bar "
        "for three pages (Home / Search / Profile) and a side `Drawer` that switches the same pages. "
        "It also contains a fourth, disconnected `Home` widget whose button pushes a named route "
        "`/about` — but that route is commented out in `main.dart`, so pressing it throws a real "
        "Flutter error. The final lesson fixes the bug and shows safer alternatives."
    ),
    flow=[
        "`main()` calls `runApp(const MainApp())`; `MainApp` is a `StatelessWidget` that builds `MaterialApp(initialRoute: '/', routes: {...})`. The route `'/'` returns `Mainscreen`.",
        "`Mainscreen` is a `StatefulWidget`; `_MainscreenState` stores `_currentIndex` and a list `pages` of `Homepage`, `Searchpage` and `Profilepage`.",
        "`Scaffold.body` shows `pages[_currentIndex]`. `BottomNavigationBar.onTap` updates `_currentIndex` inside `setState`, so the displayed page swaps.",
        "`Scaffold.drawer` contains a `Drawer` with a `DrawerHeader` and three `ListTile`s. Tapping one updates `_currentIndex` and calls `Navigator.pop(context)` to close the drawer.",
        "`aboutpage.dart` defines `Aboutpage(title, id)`, and `home.dart` defines a `Home` button that calls `Navigator.pushNamed(context, '/about')`. However `Home` is never used by `Mainscreen`, and the `/about` entry in `routes` is commented out. Pushing it produces “Could not find a generator for route …”. The lab's fix switch uncomments the route and lets you test the About page.",
    ],
    lessons=[
        lesson(
            "routes-navigator",
            "Named routes, the routes table and the Navigator stack",
            "A Flutter app navigates between screens with a `Navigator`, which keeps a stack of `Route`s; the top route is what you see. `MaterialApp` creates the root navigator. `initialRoute: '/'` chooses the first route, and `routes: { '/': (context) => const Mainscreen() }` is a lookup table mapping route names (Strings) to builder functions that return a screen widget. `Navigator.pushNamed(context, '/about')` asks the table for `'/about'` and pushes the returned screen on top of the current one. `Navigator.pop(context)` removes the current route and returns to the one below. For screens created directly in code, `MaterialPageRoute(builder: (_) => const Aboutpage(...))` is the non-named alternative.",
            "The `MaterialApp` in `navi/lib/main.dart` has `initialRoute: '/'` and a `routes` map containing only `'/'`; the `'/about'` line is commented out. `Home` in `home.dart` calls `Navigator.pushNamed(context, '/about')`.",
            r'''
MaterialApp(
  debugShowCheckedModeBanner: false,
  initialRoute: '/',
  routes: {
    '/': (context) => const Mainscreen(),
    '/about': (context) => const Aboutpage(title: 'John Doe', id: 123),
  },
)

// From any screen below MaterialApp:
Navigator.pushNamed(context, '/about');
Navigator.pop(context);
''',
            "With the `'/about'` entry present, `pushNamed` slides the About page over the current screen; `pop` returns. Without the entry, the Navigator has no generator for `/about` and Flutter throws the error shown in the lab.",
            "`routes` is convenient when route names are fixed and need no runtime arguments. If the screen needs data that changes (a user id, a product), use `onGenerateRoute` and read `RouteSettings.arguments`, or push a `MaterialPageRoute` built with those values directly. If you add a route with slashes like `'/settings/profile'`, Flutter also looks up parent routes such as `'/settings'` unless handled, so use simple names or `onGenerateRoute`.",
            points=[
                "The function `(context) => const Mainscreen()` is a `WidgetBuilder`: given a `BuildContext`, return the widget for that route.",
                "`pushNamed` returns a `Future` that completes when the pushed route is popped; you can `await` it if you need a result.",
                "The Navigator stack is per `MaterialApp` (per Navigator). A nested Navigator can be used for tab-local navigation, but this lab uses one root navigator.",
            ],
        ),
        lesson(
            "bottom-nav-tabs",
            "State-driven bottom navigation: swapping pages",
            "`Mainscreen` is a `StatefulWidget` because the selected tab changes. Its State holds `int _currentIndex = 0;` and `final List<Widget> pages = [const Homepage(), const Searchpage(), const Profilepage()];`. `Scaffold.body: pages[_currentIndex]` shows one page at a time. `BottomNavigationBar` takes `currentIndex: _currentIndex`, an `onTap: (index) { setState(() { _currentIndex = index; }); }` callback, and a list of `BottomNavigationBarItem`s, each with an `icon` and `label`. Tapping Search calls `onTap(1)`, updates `_currentIndex`, and the rebuild replaces `pages[0]` with `pages[1]`. `backgroundColor: const Color.fromARGB(255, 209, 238, 245)` sets the pale-blue bar colour (alpha 255, then red, green, blue components).",
            "`_MainscreenState` and its `Scaffold.bottomNavigationBar` in `navi/lib/src/mainscreen.dart`; the tab icons and labels appear at the bottom of the preview.",
            r'''
class TabsScreen extends StatefulWidget {
  const TabsScreen({super.key});
  @override
  State<TabsScreen> createState() => _TabsScreenState();
}

class _TabsScreenState extends State<TabsScreen> {
  int _currentIndex = 0;
  static const _pages = [
    Center(child: Text('Home tab')),
    Center(child: Text('Search tab')),
    Center(child: Text('Profile tab')),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: _pages[_currentIndex],
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _currentIndex,
        backgroundColor: const Color.fromARGB(255, 209, 238, 245),
        onTap: (index) => setState(() => _currentIndex = index),
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.home), label: 'Home'),
          BottomNavigationBarItem(icon: Icon(Icons.search), label: 'Search'),
          BottomNavigationBarItem(
            icon: Icon(Icons.person),
            label: 'Profile',
          ),
        ],
      ),
    );
  }
}
''',
            "Tap Home, Search or Profile: the selected item highlights and the body swaps to that page. Because `currentIndex` is always passed from `_currentIndex`, the bar highlights the same tab that the drawer selects too.",
            "The source uses `BottomNavigationBar`, the Material 2-style bar; Material 3 apps often use `NavigationBar` with `NavigationDestination` (as in TaskMate). Conceptually they are the same: an index in State, an `onTap`/`onDestinationSelected` callback that calls `setState`, and a list of destinations. Keep the body and the bar's selected index tied to the same `_currentIndex` variable, or the UI will disagree with itself.",
            points=[
                "`Color.fromARGB(255, 209, 238, 245)` is the long form of a colour; in newer Dart you can also write `const Color(0xFFD1EEF5)`. Both are compile-time constants.",
                "`BottomNavigationBarItem` items are `const`; `items: const [...]` makes the whole list constant.",
                "`pages[_currentIndex]` uses the index as a list offset; if `_currentIndex` were ever out of range, it would throw a RangeError, so keep it in sync with the number of items.",
            ],
        ),
        lesson(
            "drawer",
            "Drawer, ListTile navigation and Navigator.pop",
            "A `Drawer` is a slide-in panel opened from the side of a `Scaffold` (usually from the left). `Scaffold(drawer: Drawer(child: ...))` attaches it. Inside, `DrawerHeader` is a decorative top area and `ListView(padding: EdgeInsets.zero, children: [...])` makes the items scrollable and removes the default list padding. Each `ListTile` has a `title` and `onTap`. In this lab, tapping Home/Search/Profile sets `_currentIndex` to 0/1/2 inside `setState`, then calls `Navigator.pop(context)` to close the drawer and reveal the selected page. The `Drawer` is presented on the navigator as a route/local-history entry, so `pop` closes the drawer itself rather than popping the whole page.",
            "`Scaffold.drawer` in `mainscreen.dart` contains `Drawer` → `ListView` → `DrawerHeader` + three `ListTile`s. Use the preview's ☰ button to open it, tap an item or the dark scrim to close it.",
            r'''
Scaffold(
  appBar: AppBar(title: Text('Page $_tab')),
  drawer: Drawer(
    child: ListView(
      padding: EdgeInsets.zero,
      children: [
        const DrawerHeader(
          decoration: BoxDecoration(color: Color(0xFFD1EEF5)),
          child: Text('Navigation Drawer'),
        ),
        ListTile(
          title: const Text('Home'),
          onTap: () {
            setState(() => _tab = 0);
            Navigator.pop(context);
          },
        ),
        ListTile(
          title: const Text('Search'),
          onTap: () {
            setState(() => _tab = 1);
            Navigator.pop(context);
          },
        ),
      ],
    ),
  ),
  body: pages[_tab],
)
''',
            "Tap ☰: the drawer slides in from the left with its header and Home/Search/Profile items. Tap “Search”: the page swaps to Search and the drawer closes. Tapping outside the drawer (the scrim) closes it without changing the page.",
            "In a real app the hamburger icon appears automatically in an `AppBar` only when its `Scaffold` has a `drawer:` and the AppBar is part of that same Scaffold. This lab's `Mainscreen` has the drawer, but each page (`Homepage`, `Searchpage`, `Profilepage`) is its own `Scaffold` with its own `AppBar`. Those inner Scaffolds do not know about the outer drawer, so in compiled Flutter the AppBar would not show a menu icon automatically. The preview adds a ☰ button on the page AppBar for accessibility. To make it work in the real app, move the AppBar up to the outer `Mainscreen` Scaffold (pages return just their body), or give pages a menu button that opens the outer drawer (for example via a callback or a GlobalKey).",
            points=[
                "`Navigator.pop(context)` inside a `ListTile.onTap` uses the State's `context`, which is below the outer Scaffold's Navigator, so it closes the top-most route/local history entry (the open drawer).",
                "`DrawerHeader` is just a styled area; it is not interactive by itself. Use it for a title, user name/avatar, or app branding.",
                "`ListView(padding: EdgeInsets.zero)` is a common idiom inside `Drawer` because the default ListView padding would leave awkward gaps below the header.",
            ],
        ),
        lesson(
            "page-widgets",
            "Each tab page is a StatelessWidget with its own Scaffold",
            "`Homepage`, `Searchpage` and `Profilepage` are three small `StatelessWidget` classes in their own files. Each has a `const` constructor, a `build` method, and returns a `Scaffold` with an `AppBar` (title and pale-blue background) and a `Center` body containing a large coloured `Icon`. Constants such as `const Color.fromARGB(255, 243, 33, 121)` give the icons their bright pink/purple/green colours. Because the pages have no changing data, `StatelessWidget` is appropriate; the `Mainscreen` State decides which one to show.",
            "The three page files in `navi/lib/src/` (`homepage.dart`, `searchpage.dart`, `profilepage.dart`) are listed in the **View source** tabs. The preview shows their titles and big icons as you switch tabs.",
            r'''
class Profilepage extends StatelessWidget {
  const Profilepage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile Page'),
        backgroundColor: const Color.fromARGB(255, 209, 238, 245),
      ),
      body: const Center(
        child: Icon(
          Icons.person,
          size: 200,
          color: Color.fromARGB(255, 33, 243, 121),
        ),
      ),
    );
  }
}
''',
            "Choosing Profile shows an AppBar titled “Profile Page” above a large green person icon. The `Icon`'s `size: 200` makes it 200 logical pixels tall; its colour comes from the ARGB value.",
            "Having a `Scaffold` in every page is fine for simple apps, but it creates nested Scaffolds when one lives in another's `body`. Nested Scaffolds give each page its own AppBar and `ScaffoldMessenger` scope; for a shared bottom bar or drawer, a common pattern is one outer Scaffold with an AppBar and pages that return only their body content. The double `Center(child: Center(child: Icon(...)))` in `Homepage` is harmless (the inner Center has no extra effect) but unnecessary.",
            points=[
                "`const Homepage()` in the `pages` list creates compile-time constant widgets; since they never change, Flutter can reuse them.",
                "The `pages` list is `final List<Widget> pages = [...]` inside the State; its elements are fixed, but the selected index is mutable.",
                "Keeping each page in its own file makes the project easier to navigate; imports in `mainscreen.dart` use `package:navi/src/...`.",
            ],
        ),
        lesson(
            "aboutpage-params",
            "Aboutpage: constructor parameters, interpolation and popping back",
            "`Aboutpage` shows how data is passed into a screen. It has two `final` fields: `String? title` and `num? id`, and a constructor `const Aboutpage({super.key, required this.title, required this.id});`. Both fields are nullable (`?`), yet both parameters are `required` — callers must supply them explicitly, but may pass `null`. The body is a centered `ElevatedButton` whose label uses string interpolation `\"I am $title and my id is $id\"`; pressing it calls `Navigator.pop(context)`, returning to the previous screen. `num?` means id can be an `int` or `double` (or null), so `123` and `123.5` both work. A cleaner model would be `final String title; final int id;` with `required` (non-nullable), unless null is genuinely allowed.",
            "`Aboutpage` in `navi/lib/src/aboutpage.dart`; `Home` in `home.dart` has a button calling `Navigator.pushNamed(context, '/about')`. In the preview's About panel, enable the route fix and press the push button to see the About screen and its button.",
            r'''
class Aboutpage extends StatelessWidget {
  final String title;
  final int id;
  const Aboutpage({super.key, required this.title, required this.id});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('About Page')),
      body: Center(
        child: ElevatedButton(
          onPressed: () => Navigator.pop(context),
          child: Text('I am $title and my id is $id'),
        ),
      ),
    );
  }
}
''',
            "The screen shows a button reading “I am John Doe and my id is 123”. Pressing it pops About and returns to the previous screen. The route in `main.dart` builds it as `const Aboutpage(title: 'John Doe', id: 123)`.",
            "`pushNamed` only passes a route name plus an optional `arguments` object; it cannot call a constructor with named parameters directly. Fixed data (like the demo's John Doe/123) is fine in the route table. For dynamic data, either push a `MaterialPageRoute` directly (`Navigator.push(context, MaterialPageRoute(builder: (_) => Aboutpage(title: t, id: i)))`) or read typed arguments from `ModalRoute.of(context)!.settings.arguments` in the target screen. Prefer non-nullable types for values that must always exist; nullable + `required` is a confusing combination.",
            points=[
                "`\"I am $title and my id is $id\"` uses simple `$identifier` interpolation; use `${expression}` for method calls or arithmetic.",
                "`Navigator.pop(context)` on the About page removes it from the stack and reveals the screen beneath.",
                "The button is the entire body, so it is large and tappable; a real About page would likely include an AppBar back button too (Scaffold adds one automatically when the route can pop).",
            ],
        ),
        lesson(
            "missing-route-fix",
            "The latent bug: missing route generator and unreachable Home",
            "`main.dart` has `// '/about': (context) => const Aboutpage(title: 'John Doe', id: 123),` commented out. When something calls `Navigator.pushNamed(context, '/about')`, the `Navigator` asks the app's route generator for a route named `/about`. None exists, so the framework throws: “Could not find a generator for route RouteSettings(\\\"/about\\\", null) in the _WidgetsAppState. Make sure your root app widget has provided this route in the route table (e.g. routes) or onGenerateRoute.” There is a second, quieter problem: `Mainscreen` uses `Homepage`, `Searchpage` and `Profilepage`, and never imports or shows `Home` (the widget with the push button), so in the running app the About button is unreachable. The bug is *latent*: it only appears when someone runs `Home` and presses its button. The lab's fix toggle registers the route and lets you test the push/pop; in the real project you must also wire `Home` into reachability.",
            "The commented route line is in `navi/lib/main.dart`; `Mainscreen.pages` in `mainscreen.dart` lists `Homepage/Searchpage/Profilepage`; `home.dart` defines `Home`. The About panel below the preview phone has the **Register the '/about' route** switch and the push button.",
            r'''
// lib/main.dart — fixed route table
MaterialApp(
  debugShowCheckedModeBanner: false,
  initialRoute: '/',
  routes: {
    '/': (context) => const Mainscreen(),
    '/about': (context) =>
        const Aboutpage(title: 'John Doe', id: 123),
  },
)

// If About needs dynamic arguments, prefer a typed direct push:
Navigator.push(
  context,
  MaterialPageRoute(
    builder: (context) => Aboutpage(title: 'John Doe', id: 123),
  ),
);

// Or with onGenerateRoute:
onGenerateRoute: (settings) {
  if (settings.name == '/about') {
    return MaterialPageRoute(
      builder: (_) => const Aboutpage(title: 'John Doe', id: 123),
    );
  }
  return null;
},
''',
            "With the route registered, pressing `Navigator.pushNamed(context, '/about')` opens the About page, whose button reads “I am John Doe and my id is 123”; pressing that button pops back. Pressing the Home button without the route shows the missing-generator error in the Phone output instead.",
            "When a route is missing, check three things: (1) the route name in `pushNamed` matches a key in `routes` exactly, including the leading slash; (2) the routes table is inside the same `MaterialApp`/`Navigator` that handles the push; (3) the screen with the button is actually reachable in the widget tree. To make `Home` reachable, you could use `const Home()` as the first page in `pages` or route `'/'` to it, or put a button somewhere that pushes a route returning `Home`. Use one import style consistently (`package:navi/...` in files under `lib/` or relative `src/...`); mixing styles is confusing and can create duplicate-looking types if package names/roots differ.",
            points=[
                "`RouteSettings` carries the route name (`'/about'`) and optional arguments (`null` here); the error message includes it so you can compare with your `routes` keys.",
                "`MaterialPageRoute` builds a screen directly with a `WidgetBuilder`; it is ideal when you already have the values in hand and don't need a string route name.",
                "`onGenerateRoute` is checked for names not found in `routes`; return null for unknown names so Flutter reports the missing route instead of silently doing nothing.",
                "Use the **View source** tabs to confirm that `home.dart` exists but is never imported by `main.dart` or `mainscreen.dart` — a file can be in the project and still be dead code. `flutter analyze` may not warn about an unused file, only unused imports in files that are compiled.",
            ],
        ),
    ],
    glossary=[
        ("Navigator", "The widget that manages a stack of routes and handles push/pop transitions between screens."),
        ("Route", "One screen/page entry in the Navigator stack; MaterialPageRoute is a common concrete route using platform transitions."),
        ("routes table", "A Map<String, WidgetBuilder> on MaterialApp mapping named route strings to screen builders."),
        ("initialRoute", "The route name used when the app starts (here '/')."),
        ("pushNamed / pop", "Navigator methods to open a named route on top of the stack or remove the top route."),
        ("RouteSettings", "Metadata for a route: its name and optional arguments; shown in missing-route errors."),
        ("BottomNavigationBar", "Material's bottom tab bar with items, currentIndex and onTap."),
        ("BottomNavigationBarItem", "One tab in a BottomNavigationBar, with icon and label."),
        ("Drawer", "A side panel attached to a Scaffold that slides in; opened by a menu button or programmatically."),
        ("DrawerHeader", "A decorative header area commonly placed at the top of a Drawer."),
        ("Scrim", "The dark translucent overlay behind an open drawer; tapping it dismisses the drawer."),
        ("Nested Scaffold", "A Scaffold inside another Scaffold's body; each has its own AppBar/drawer knowledge, which can hide an outer drawer button."),
        ("ModalRoute", "A route that blocks interaction with routes below it (like a page); ModalRoute.of(context).settings holds its arguments."),
        ("onGenerateRoute", "A MaterialApp callback that builds a route for a name not found in the routes table; useful for dynamic arguments."),
    ],
    quiz=[
        ("Why does `Navigator.pushNamed(context, '/about')` fail in the starter navi project?", "The `'/about'` entry in MaterialApp.routes is commented out, so the navigator has no route generator for that name."),
        ("What does `Navigator.pop(context)` do inside a Drawer ListTile's onTap?", "It removes the drawer's route/local-history entry, closing the drawer; the page stays and the updated tab is visible."),
        ("Why is the About button in `home.dart` a latent bug rather than an immediate crash?", "`Home` is never used by `Mainscreen` (which uses Homepage/Searchpage/Profilepage), so its button is unreachable until someone wires Home into the app."),
        ("What is the difference between `routes` and `MaterialPageRoute`?", "`routes` maps names to builders for `pushNamed`; `MaterialPageRoute` is a Route you can construct directly and pass to `Navigator.push` with any constructor arguments."),
        ("Why might an inner page's AppBar not show the drawer hamburger icon even though the outer Scaffold has a drawer?", "The inner page has its own Scaffold without a drawer; AppBar's automatic menu button checks the Scaffold it belongs to, so it doesn't see the outer drawer."),
        ("How do you pass dynamic data such as a user's name to an About screen?", "Push a MaterialPageRoute built with `Aboutpage(title: name)` directly, or use onGenerateRoute/route arguments and read them in the screen."),
    ],
)


# ==========================================================================
# 9. coffee — custom widgets, state and assets
# ==========================================================================
COFFEE = guide(
    intro=(
        "The Coffee Preferences app is small but touches a lot of Flutter: a brown Material 3 look, "
        "two reusable custom widgets (`StyleBodyText` and `StyledButton`), a `StatefulWidget` with "
        "increment-and-wrap counters, loops that draw beans and sugar cubes, and images declared in "
        "`pubspec.yaml`. Read the lessons in order and press the **+** buttons in the preview to see "
        "state and loops in action."
    ),
    flow=[
        "`main()` calls `runApp(MaterialApp(home: Home()))`.",
        "`Home` is a `StatelessWidget`: its `Scaffold` has a brown `AppBar` titled “My Coffee ☕” and a `Column` body stretched to full width.",
        "The body stacks a brown banner (`StyleBodyText('Coffee Preferences')`), a second container with `Coffeeprefs()`, and an `Expanded` image that fills the rest of the screen with `coffee_bg.jpg`.",
        "`Coffeeprefs` is a `StatefulWidget`; its State holds `strength = 1` and `sugar = 0`. Each row shows a label, one bean/sugar image per count via a `for` loop, a flexible spacer, and a `StyledButton('+')`.",
        "Pressing + calls `setState` in the relevant `increase…` method; the counter increments, wraps at 5, rebuilds the rows, and the loop draws the new number of icons.",
    ],
    lessons=[
        lesson(
            "app-structure",
            "The Coffee app's structure and imports",
            "`lib/main.dart` is tiny: it imports the Material library, `home.dart` and `coffeeprefs.dart`, then calls `runApp(MaterialApp(home: Home()))`. There is no `StatelessWidget` wrapper around `MaterialApp` here, which is fine for a small demo — `runApp` accepts the `MaterialApp` widget directly. In `home.dart`, the screen is composed from a `Scaffold` containing an `AppBar` and a `Column` of three areas: a banner, the preferences panel and a background image. The commented-out `SandBox` class in `main.dart` shows an earlier experiment that placed two `Coffeeprefs()` widgets in one column; it is kept commented for reference.",
            "`coffee/lib/main.dart`, `coffee/lib/src/home.dart`, `coffee/lib/src/coffeeprefs.dart`, `coffee/lib/src/styled_button.dart` and `coffee/lib/src/style_body_text.dart` are all available in **View source** and in the zip.",
            r'''
import 'package:flutter/material.dart';
import 'src/home.dart';

void main() {
  runApp(const MaterialApp(home: Home()));
}
''',
            "Running the project shows a brown AppBar and the “Coffee Preferences” banner above the Strength and suger rows, with the coffee image filling the space underneath. Wrapping `Home` in `const MaterialApp` marks the root as constant; `MaterialApp` itself is not created by a custom `MainApp` widget, but the result is the same.",
            "Split widgets into separate files by responsibility: `home.dart` lays out the screen, `coffeeprefs.dart` owns the interactive state, and `style_body_text.dart` / `styled_button.dart` hold reusable pieces. `package:coffee/...` imports use the package name from `pubspec.yaml` (`name: coffee`); relative imports like `src/home.dart` also work within `lib/`. Pick one style and stay consistent. `main.dart` imports `coffeeprefs.dart` but does not use it there, which makes `flutter analyze` warn about an unused import — you can remove that import if it is not needed.",
            points=[
                "`runApp` can take any widget as the root; `MaterialApp` provides Material theming, navigation and a ScaffoldMessenger.",
                "`Home` is a `StatelessWidget` because it only composes other widgets; all changing numbers live in `Coffeeprefs`.",
                "Every file under `lib/` can import another with a relative path or a `package:` URI; the package URI requires `name:` in `pubspec.yaml`.",
            ],
        ),
        lesson(
            "scaffold-column",
            "Scaffold, AppBar colours and Column alignment",
            "`Home.build` returns a `Scaffold` whose `appBar` is an `AppBar(title: Text('My Coffee ☕'), centerTitle: true, backgroundColor: Colors.brown[600], foregroundColor: Colors.white)`. `centerTitle: true` centers the title (iOS-style; on Android it may be centered anyway on newer Material versions). `foregroundColor` sets the default colour for AppBar contents such as the title and icons — white contrasts on brown. The body is a `Column(crossAxisAlignment: CrossAxisAlignment.stretch, mainAxisAlignment: MainAxisAlignment.start, children: [...])`. `CrossAxisAlignment.stretch` makes each child as wide as the Column (the screen width); `MainAxisAlignment.start` packs children at the top. The first child is a `Container(color: Colors.brown[200], padding: EdgeInsets.all(15), child: StyleBodyText('Coffee Preferences'))`; the second is a similar `Container(color: Colors.brown[100], padding: EdgeInsets.all(15), child: Coffeeprefs())`.",
            "`Home.build` in `coffee/lib/src/home.dart`; the brown AppBar and the two coloured bands appear at the top of the preview.",
            r'''
Scaffold(
  appBar: AppBar(
    title: const Text('My Coffee ☕'),
    centerTitle: true,
    backgroundColor: Colors.brown[600],
    foregroundColor: Colors.white,
  ),
  body: Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    mainAxisAlignment: MainAxisAlignment.start,
    children: [
      Container(
        color: Colors.brown[200],
        padding: const EdgeInsets.all(15),
        child: const StyleBodyText('Coffee Preferences'),
      ),
      Container(
        color: Colors.brown[100],
        padding: const EdgeInsets.all(15),
        child: const Coffeeprefs(),
      ),
      Expanded(
        child: Image.asset('assets/img/coffee_bg.jpg', fit: BoxFit.fitWidth),
      ),
    ],
  ),
)
''',
            "The AppBar is dark brown with centered white title text. Below it, a darker beige band holds the bold “Coffee Preferences” text and a lighter band holds the Strength/suger controls; the photo fills whatever height remains at the bottom. Without `crossAxisAlignment: stretch`, the bands would shrink to the width of their text instead of spanning the screen.",
            "A `Column` in a `Scaffold.body` gets the bounded height of the screen, so `Expanded` works inside it: the image takes all remaining vertical space after the two bands. `Expanded`/`Flexible` only work inside a `Row`, `Column` or `Flex` with a bounded main-axis size — putting an `Expanded` inside a vertically scrolling Column without a bounded height throws a layout error.",
            points=[
                "`Expanded(child: Image.asset(...))` makes the image fill the leftover height; `BoxFit.fitWidth` scales the image to the width while preserving aspect ratio, potentially cropping/fitting vertically.",
                "`Colors.brown[100]`/`[200]`/`[600]`/`[800]` are from Material's brown swatch: larger shade numbers are darker.",
                "`padding` in `Container` sits between the coloured background and the child; `margin` would sit outside. Both can be set with `EdgeInsets`.",
            ],
        ),
        lesson(
            "custom-widgets",
            "Reusable custom widgets: StyleBodyText and StyledButton",
            "A custom widget is just a class that extends `StatelessWidget` (or `StatefulWidget`) and returns other widgets from `build`. `StyleBodyText` takes a positional `String text` and renders a bold brown 20-pixel `Text`, so that typography is defined once and reused for labels. `StyledButton` takes a `Widget child` and a `VoidCallback onPressed`, both `required` named parameters, and returns a `FilledButton` whose colours are configured with `FilledButton.styleFrom(foregroundColor: Colors.brown[100], backgroundColor: Colors.brown[600])`. Its constructor is written `const new({super.key, required this.child, required this.onPressed});` — a constructor literally named `new` is legal Dart (the unnamed constructor can be named `new`), and `flutter analyze` accepts it; however it is unusual and confusing, so prefer naming the constructor after the class: `const StyledButton({super.key, required this.child, required this.onPressed});`.",
            "`style_body_text.dart` and `styled_button.dart` in `coffee/lib/src/`; `StyledButton` is used for both **+** buttons inside `Coffeeprefs`.",
            r'''
class StyleBodyText extends StatelessWidget {
  const StyleBodyText(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) {
    return Text(
      text,
      style: const TextStyle(
        fontSize: 20,
        fontWeight: FontWeight.bold,
        color: Colors.brown,
      ),
    );
  }
}

class StyledButton extends StatelessWidget {
  const StyledButton({
    super.key,
    required this.child,
    required this.onPressed,
  });

  final Widget child;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return FilledButton(
      onPressed: onPressed,
      style: FilledButton.styleFrom(
        foregroundColor: Colors.brown[100],
        backgroundColor: Colors.brown[600],
      ),
      child: child,
    );
  }
}
''',
            "`StyleBodyText('Strength')` renders the bold brown label, and `StyledButton(onPressed: increaseStrength, child: const Text('+'))` renders a brown rounded button with light text. `onPressed` is optional in `FilledButton`; passing a non-null callback makes it enabled. Pressing the button calls `increaseStrength` (the `VoidCallback` passed in).",
            "Wrapping a standard widget in a small StatelessWidget is a common way to standardise styling and reduce repetition. Passing `child` as a `Widget` makes `StyledButton` flexible: it can hold a `Text`, an `Icon` or a row. `VoidCallback` is the type for `void Function()`; `required` ensures callers cannot forget `onPressed` or `child`. The `const new(...)` constructor in this project is verified to compile, but naming a constructor `new` is not idiomatic; conventional class-named constructors are clearer and work with `const StyledButton(...)`.",
            points=[
                "`const StyleBodyText(this.text, {super.key});` uses a positional required parameter for the text and a named optional `key`; callers write `StyleBodyText('Strength')`.",
                "A StatelessWidget's fields should be `final`; if a field changes, make the widget StatefulWidget or rebuild it from a parent with new values.",
                "`FilledButton.styleFrom` builds a ButtonStyle from simple properties; it is an easy way to customise individual buttons without changing the theme.",
            ],
        ),
        lesson(
            "prefs-state",
            "Coffeeprefs: StatefulWidget, setState and ternary wrapping",
            "`Coffeeprefs` is a `StatefulWidget` because pressing + changes two numbers that the UI displays. Its State class `_CoffeeprefsState` starts with `int strength = 1;` and `int sugar = 0;`. `increaseStrength()` calls `setState(() { strength = strength < 5 ? strength + 1 : 1; });` — a ternary: if strength is below 5, add 1; otherwise wrap back to 1. `increaseSugar()` uses `sugar = sugar < 5 ? sugar + 1 : 0;`, wrapping 5 back to 0. `setState` marks the State dirty, Flutter calls `build` again, and the rows redraw with the new count of bean/sugar images. Calling the methods outside `setState` would change the fields but not update the screen.",
            "`coffee/lib/src/coffeeprefs.dart`; tap **+** on Strength in the preview and watch the beans count up 1→2→3→4→5 then reset to 1. Sugar starts at 0 and goes 0→1→…→5→0.",
            r'''
class Coffeeprefs extends StatefulWidget {
  const Coffeeprefs({super.key});
  @override
  State<Coffeeprefs> createState() => _CoffeeprefsState();
}

class _CoffeeprefsState extends State<Coffeeprefs> {
  int strength = 1;
  int sugar = 0;

  void increaseStrength() {
    setState(() {
      strength = strength < 5 ? strength + 1 : 1;
    });
  }

  void increaseSugar() {
    setState(() {
      sugar = sugar < 5 ? sugar + 1 : 0;
    });
  }
  // build() below draws strength beans and sugar cubes
}
''',
            "Strength starts at 1 bean and cycles 1 → 2 → 3 → 4 → 5 → 1. Sugar starts at 0 cubes and cycles 0 → 1 → 2 → 3 → 4 → 5 → 0. Each press rebuilds the rows immediately so the image count always matches the number.",
            "A ternary `condition ? a : b` is a compact if/else expression. The reset values differ deliberately: strength never goes to 0 (minimum 1, so at least one bean is shown), while sugar can be 0. Notice the update logic is in a method and `setState` wraps only the state assignment; keeping build free of side effects makes state easy to reason about.",
            points=[
                "`State<Coffeeprefs> createState()` returns `_CoffeeprefsState`, connecting the widget to its mutable State object.",
                "Fields like `strength` and `sugar` are not `final` because `setState` reassigns them; `Coffeeprefs` widget itself remains immutable.",
                "If state should survive switching tabs or being rebuilt by a parent, it must live above the widget or use keys/state restoration; here the widget stays mounted on the page.",
            ],
        ),
        lesson(
            "collection-for-row",
            "Collection-for in children lists and Row layout",
            "Dart lets you write `for` loops and `if` statements directly inside a list literal — this is called collection-for/collection-if. In `Coffeeprefs.build`, each row is a `Row(children: [...])` containing `StyleBodyText('Strength')`, then `for (int i = 0; i < strength; i++) Image.asset(...)`, then `Expanded(child: SizedBox())`, then a `StyledButton`. The `for` adds one `Image` widget per iteration, so three beans means three widget elements. `Expanded(child: SizedBox())` is an empty flexible child that pushes the label+icons to the left and the + button to the right, using the extra horizontal space. `const SizedBox(height: 12)` between the two rows adds a 12-pixel vertical gap.",
            "The two `Row`s inside `Coffeeprefs.build` in `coffeeprefs.dart`; the preview shows a bean/cube per count and the + button aligned at the far right.",
            r'''
Row(
  children: [
    const StyleBodyText('Strength'),
    for (int i = 0; i < strength; i++)
      Image.asset(
        'assets/img/coffee_bean.png',
        width: 25,
        color: Colors.brown[100],
        colorBlendMode: BlendMode.multiply,
      ),
    const Expanded(child: SizedBox()), // takes up the free horizontal space
    StyledButton(onPressed: increaseStrength, child: const Text('+')),
  ],
)
''',
            "With `strength == 2`, the row lays out “Strength”, two 25-pixel-wide bean images, a flexible gap, then the + button at the right edge. With `strength == 5`, five beans still fit because of the fixed 25-pixel width; if the row runs out of space on a very narrow screen, it would overflow, so keep counts and widths in mind.",
            "`for` inside a list is evaluated when the widget list is built, so it responds to the current value of `strength`/`sugar` on every rebuild. `Expanded` gives its child the remaining space in a Row; `SizedBox()` with no size takes as little as it can while Expanded fills that slot — an easy spacer idiom. An alternative for the icons is `List.generate(strength, (i) => Image.asset(...))`, which produces a list of widgets.",
            points=[
                "You can also use `if (condition) Widget(...)` in a children list to include a widget conditionally; no `else` is needed if absence is fine.",
                "`Image.asset` inside the loop repeats the same image; varying any property per iteration (e.g. width) would use the loop variable `i`.",
                "The `for` loop variable `i` exists only in the loop; the widget list does not need to keep it.",
            ],
        ),
        lesson(
            "assets-images",
            "Images and pubspec: beans, sugar cubes and the background",
            "`Image.asset` loads an image bundled with the app. Every image path used must be listed in `pubspec.yaml` under `flutter: assets:`. This project lists each file individually: `assets/img/coffee_bean.png`, `assets/img/sugar_cube.png` and `assets/img/coffee_bg.jpg`. The small icons use `width: 25`, `color: Colors.brown[100]` and `colorBlendMode: BlendMode.multiply`: `color` tints the image, and multiply blends the tint with the image's pixels (white backgrounds become brown-tinted, while dark outlines remain visible). The background uses `Image.asset('assets/img/coffee_bg.jpg', fit: BoxFit.fitWidth, alignment: Alignment.bottomCenter)` inside `Expanded` so it fills the remaining height and anchors to the bottom. If a listed asset file is missing from disk, the app throws “Unable to load asset” at runtime.",
            "`coffee/pubspec.yaml` lists the three images; `coffee/lib/src/coffeeprefs.dart` draws the beans/cubes; `coffee/lib/src/home.dart` draws `coffee_bg.jpg` in the `Expanded` at the bottom.",
            r'''
// pubspec.yaml
flutter:
  uses-material-design: true
  assets:
    - assets/img/coffee_bean.png
    - assets/img/sugar_cube.png
    - assets/img/coffee_bg.jpg

// lib/src/coffeeprefs.dart
Image.asset(
  'assets/img/coffee_bean.png',
  width: 25,
  color: Colors.brown[100],
  colorBlendMode: BlendMode.multiply,
),

// lib/src/home.dart
Expanded(
  child: Image.asset(
    'assets/img/coffee_bg.jpg',
    fit: BoxFit.fitWidth,
    alignment: Alignment.bottomCenter,
  ),
),
''',
            "Each bean and sugar cube sits at 25 logical pixels wide, tinted light brown; pressing + adds another one. The large coffee photo fills the area below the preference panel, stretched to the screen width while keeping its aspect ratio and aligned to the bottom. If `coffee_bg.jpg` is missing or misspelled in pubspec, the app fails with an asset error instead of showing the photo.",
            "Large images inflate app download size and memory. The original `assets/img/coffee_bg.jpg` in the source project is 7500×3214 pixels and about 5.3 MB; the web preview and the zip use a resized copy for practicality. In a real app, resize/compress such background images to the sizes phones actually display. Declare individual paths for a few images, or a folder (ending in `/`) to include all files directly in it; subfolders need separate entries. After editing pubspec or adding assets, run `flutter pub get` if needed and restart the app — hot reload doesn't pick up new assets.",
            points=[
                "`BoxFit.fitWidth` scales the image so its width fits the box, preserving aspect ratio; the height may overflow and be clipped by the parent (`Expanded` has a bounded height).",
                "`Alignment.bottomCenter` positions the scaled image's bottom center at the bottom center of its box, keeping the interesting part visible.",
                "The UI label is spelled `suger` in the source — a typo preserved in the preview and source so you can spot it. It does not affect the code logic, but UI text typos are worth fixing before shipping.",
                "The `color` property only applies when `colorBlendMode` (or a blend mode) is used appropriately; without blending, setting a colour can tint or replace the image in ways that differ by version — here the source sets both explicitly.",
            ],
        ),
    ],
    glossary=[
        ("StatelessWidget", "A widget with immutable configuration and no state of its own; builds UI from its constructor fields and context."),
        ("StatefulWidget / State", "A widget split into an immutable widget and a State object that holds mutable data and can trigger rebuilds."),
        ("setState", "Schedules a rebuild after updating fields in a State object."),
        ("Custom widget", "A class extending StatelessWidget/StatefulWidget that composes existing widgets into a reusable piece."),
        ("VoidCallback", "A function type void Function(); used for onPressed/onTap when no arguments are needed."),
        ("FilledButton.styleFrom", "A helper that builds a ButtonStyle from individual colours and shapes."),
        ("Collection-for", "Dart syntax `for (...) element` inside a list literal, repeating an element for each loop iteration."),
        ("Expanded", "A flex child that fills the remaining space along a Row/Column main axis; child SizedBox() is a common spacer."),
        ("Ternary operator", "The expression `condition ? valueIfTrue : valueIfFalse`."),
        ("Image.asset", "A widget that loads a bundled image declared in pubspec.yaml."),
        ("BoxFit / Alignment", "How a scaled image fits its box and how it is aligned inside that box."),
        ("BlendMode.multiply", "A colour blend mode that multiplies source and destination colours, useful for tinting white-background icons."),
        ("pubspec.yaml", "Project manifest: package name, dependencies, Flutter settings and asset declarations."),
    ],
    quiz=[
        ("What happens if you change `strength` in `increaseStrength` without wrapping it in `setState`?", "The field changes but the widget does not rebuild, so the bean images and UI do not update until another rebuild happens."),
        ("Why does Strength wrap back to 1 while sugar wraps back to 0?", "The source uses `strength < 5 ? strength + 1 : 1` (minimum 1 bean) and `sugar < 5 ? sugar + 1 : 0` (sugar may be 0)."),
        ("What is the purpose of `Expanded(child: SizedBox())` in each preference row?", "It consumes the free horizontal space so the + button is pushed to the right edge."),
        ("How does the row draw `strength` bean images?", "Collection-for inside the Row's children list creates one Image.asset per iteration for `i` from 0 to strength-1."),
        ("Is a constructor named `const new(...)` legal in Dart, and should you write it?", "It compiles and is legal, but it is unconventional and confusing; use `const ClassName(...)` instead."),
        ("Why can `Image.asset('assets/img/coffee_bg.jpg')` fail even if the file exists on your computer?", "The asset must be bundled via a matching entry under `flutter: assets:` in pubspec.yaml (or its folder), and the app restarted; otherwise Flutter's asset bundle doesn't include it."),
    ],
)


# ==========================================================================
# 10. practice — ThemeData(colorSchemeSeed), Text.rich and compact layout
# ==========================================================================
PRACTICE = guide(
    intro=(
        "This short practice snippet builds a compact profile row entirely from the app's theme: a "
        "circular avatar coloured with `colorScheme.secondaryContainer`, a name using "
        "`textTheme.titleMedium`, and a rich text line mixing weights. It is the best small example "
        "of why Material 3 themes exist and how `Theme.of(context)` keeps colours and typography "
        "consistent. Use the seed-colour buttons in the preview to see the same relationships with "
        "different palettes."
    ),
    flow=[
        "`main()` calls `runApp(MaterialApp(theme: ThemeData(colorSchemeSeed: Colors.teal), home: const Scaffold(body: Demo())))`.",
        "`Demo.build` asks `Theme.of(context)` for the current theme and stores `theme.colorScheme` in `colors`.",
        "The body is a `Center` containing a `Row` that takes only the width it needs (`mainAxisSize: MainAxisSize.min`).",
        "The first child is a 48×48 `Container` with a circular `secondaryContainer` background and centered “HT” text coloured `onSecondaryContainer`.",
        "Next is a 12-pixel `SizedBox` gap and a `Column` (also minimum size, left-aligned) with the name Text and a `Text.rich` role line using two `TextSpan`s.",
    ],
    lessons=[
        lesson(
            "theme-seed",
            "ThemeData(colorSchemeSeed) and Theme.of(context)",
            "Material 3 can generate a full colour scheme from a single seed colour. `ThemeData(colorSchemeSeed: Colors.teal)` tells Flutter to derive a `ColorScheme` with roles such as `primary`, `onPrimary`, `surface`, `onSurface`, `secondaryContainer` and `onSecondaryContainer`. The roles come in pairs: a container colour and an “on” colour chosen to be readable on top of it. `Theme.of(context)` looks up the nearest `Theme` inherited widget (inserted by `MaterialApp`) and returns its `ThemeData`; `theme.colorScheme` exposes the colours, and `theme.textTheme` exposes text styles. Because widgets read colours from the theme at build time, changing the seed or switching light/dark rebuilds them with the new palette automatically. The code assigns `final theme = Theme.of(context); final colors = theme.colorScheme;` once at the top of `Demo.build`.",
            "`practice/lib/main.dart`: `main()` sets `theme: ThemeData(colorSchemeSeed: Colors.teal)`; `Demo.build` reads `Theme.of(context)` and uses `colors.secondaryContainer`, `colors.onSecondaryContainer`. Use the seed buttons under the preview to switch the seed.",
            r'''
void main() => runApp(
  MaterialApp(
    theme: ThemeData(colorSchemeSeed: Colors.teal),
    home: const Scaffold(body: Demo()),
  ),
);

class Demo extends StatelessWidget {
  const Demo({super.key});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return Container(
      color: colors.secondaryContainer,
      padding: const EdgeInsets.all(12),
      child: Text(
        'Themed box',
        style: TextStyle(color: colors.onSecondaryContainer),
      ),
    );
  }
}
''',
            "With `Colors.teal` as the seed, the box gets Material 3's pale teal container colour and dark teal text that is readable on it. Change the seed to indigo, pink or amber and both colours change together.",
            "Never hard-code a colour when a theme role fits; hard-coded colours break in dark mode and ignore the user's theme. `colorSchemeSeed` is a quick way to brand an app consistently. Newer Flutter versions default to Material 3, but writing `useMaterial3: true` explicitly makes your intent clear. `Theme.of(context)` depends on `context`, so it must be called in a `build` method (or with a valid context under `MaterialApp`), not in a static field.",
            points=[
                "`ColorScheme` roles include primary/onPrimary, secondary/onSecondary, secondaryContainer/onSecondaryContainer, surface/onSurface, error/onError, and outline for borders/hints.",
                "`Colors.teal` is a MaterialColor swatch; `colorSchemeSeed` accepts a `Color` and works with any seed, including `Color(0xFF...)`.",
                "Changing the theme at runtime is done by rebuilding `MaterialApp` with a new theme (for example using `ThemeMode` in TaskMate); widgets that call `Theme.of(context)` receive the update automatically.",
            ],
        ),
        lesson(
            "avatar-container",
            "Container, BoxDecoration and paired on-colours",
            "The avatar is a `Container(width: 48, height: 48, alignment: Alignment.center, decoration: BoxDecoration(color: colors.secondaryContainer, shape: BoxShape.circle), child: Text('HT', style: ...))`. `width`/`height` size the box, `alignment: Alignment.center` centers the child inside it, and `BoxDecoration` paints the background. `shape: BoxShape.circle` makes the 48×48 box a circle (instead of a rectangle; `borderRadius` is for rounded rectangles). The letters use `colors.onSecondaryContainer`, the theme's guaranteed-readable colour for that container. The source passes `color` inside `decoration`, which is the correct place when using `BoxDecoration` (setting both `Container.color` and `Container.decoration` is an error because `color` is shorthand for a decoration).",
            "The circular “HT” avatar in `practice/lib/main.dart`; it sits on the left of the name and role column in the preview.",
            r'''
Container(
  width: 48,
  height: 48,
  alignment: Alignment.center,
  decoration: BoxDecoration(
    color: colors.secondaryContainer,
    shape: BoxShape.circle,
  ),
  child: Text(
    'HT',
    style: theme.textTheme.titleMedium?.copyWith(
      color: colors.onSecondaryContainer,
    ),
  ),
)
''',
            "A 48-pixel circle appears with “HT” centered. With the teal seed it is pale teal with dark text; switching the seed to pink gives a pale pink circle with dark maroon text. The label remains legible because background and foreground come from paired roles.",
            "Using `secondaryContainer` for a decorative accent and `onSecondaryContainer` for its content is a standard Material 3 pairing. The same idea applies to `primary`/`onPrimary`, `surface`/`onSurface`, and `error`/`onError`. If you only need a plain coloured box, `Container(color: ...)` is fine; use `decoration: BoxDecoration(...)` for shape, borders, gradients, shadows or rounded corners.",
            points=[
                "`BoxShape.circle` ignores `borderRadius` (the shape is already circular); use `BoxShape.rectangle` with `borderRadius: BorderRadius.circular(...)` for rounded rectangles.",
                "`alignment: Alignment.center` works because the Container has an explicit size; without a size, a Container may shrink to its child and have no extra space to align within.",
                "A `Text` style can combine theme typography (`theme.textTheme.titleMedium`) with a colour override through `copyWith`.",
            ],
        ),
        lesson(
            "text-theme",
            "TextTheme, copyWith and lines that end in an ellipsis",
            "`ThemeData` includes a `TextTheme` with named styles: `displayLarge`, `headlineMedium`, `titleMedium`, `bodyMedium`, `labelLarge`, and so on. Using `theme.textTheme.titleMedium` gives the name a consistent size/weight for its role, and `?.copyWith(color: colors.onSecondaryContainer)` creates a copy of that style with only the colour changed. The `?.` is needed because TextTheme style fields are nullable (`TextStyle?`); if the style were null, the whole expression is null and `Text` uses its default. `maxLines: 1` limits the name to one line, and `overflow: TextOverflow.ellipsis` replaces text that would be cut off with `…` instead of overflowing or clipping abruptly. The role line below uses `theme.textTheme.bodyMedium` as its base style.",
            "`Demo.build` in `practice/lib/main.dart`: the name `Text('Hanna Tesfaye', style: theme.textTheme.titleMedium, maxLines: 1, overflow: TextOverflow.ellipsis)` and the role `Text.rich(..., style: theme.textTheme.bodyMedium)`.",
            r'''
Text(
  'Hanna Tesfaye',
  style: theme.textTheme.titleMedium,
  maxLines: 1,
  overflow: TextOverflow.ellipsis,
),
Text.rich(
  TextSpan(
    children: [
      TextSpan(
        text: 'Lecturer',
        style: const TextStyle(fontWeight: FontWeight.w600),
      ),
      const TextSpan(text: ' · Room 214'),
    ],
  ),
  style: theme.textTheme.bodyMedium,
),
''',
            "The name appears in the titleMedium style on one line; if it is too long for the available width, it ends with “…”. The second line shows “Lecturer” in semi-bold followed by “· Room 214” in the regular body style — both share the base bodyMedium theme.",
            "Avoid copying raw font sizes everywhere; pick a theme text role first, then use `copyWith` only for deliberate adjustments such as colour or weight. `TextStyle?` means you can pass it directly to `Text.style` (which also accepts null) or use `?.copyWith` safely. `maxLines` + `overflow` prevents long names from wrapping to many lines or overflowing a tight layout, especially on small phones.",
            points=[
                "`TextOverflow.ellipsis` requires a width constraint (the `Column` is in a `Row` with a bounded width) and usually `maxLines`; without a width limit there is nothing to overflow.",
                "`copyWith` returns a new `TextStyle`; it does not mutate the theme's style object.",
                "`FontWeight.w600` is semi-bold (between normal w400 and bold w700).",
            ],
        ),
        lesson(
            "row-column-min",
            "Row, Column and MainAxisSize.min: a compact centered profile",
            "The outer `Center` centers its child in the available space. Inside it, `Row(mainAxisSize: MainAxisSize.min, children: [avatar, SizedBox(width: 12), Column(...)])` lays out the avatar and text column horizontally. By default a `Row` in a bounded-width parent takes as much horizontal space as it can (`MainAxisSize.max`); `MainAxisSize.min` tells it to shrink to the width of its children. That keeps the profile pair together and centered by the outer `Center`. Similarly, the inner `Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [name, role])` takes only the height its two texts need and left-aligns them. `SizedBox(width: 12)` adds the horizontal gap between avatar and text.",
            "The outer `Center` → `Row` → (`Container` avatar, `SizedBox`, `Column`) structure in `practice/lib/main.dart`.",
            r'''
Center(
  child: Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      const CircleAvatar(child: Text('HT')),
      const SizedBox(width: 12),
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: const [
          Text('Hanna Tesfaye'),
          Text('Lecturer · Room 214'),
        ],
      ),
    ],
  ),
)
''',
            "The avatar and two text lines sit together as one compact group in the center of the screen. If you remove `MainAxisSize.min` from the Row, the Row stretches to full width and the children start at the left edge unless the Row also has `mainAxisAlignment: MainAxisAlignment.center`.",
            "`mainAxisSize` controls how much space a Row/Column takes along its own direction; `mainAxisAlignment` distributes that space among children. With `.min`, there is no extra space to distribute, so `Center` around the parent or alignment of the outer widget does the centering. `crossAxisAlignment.start` on the Column aligns the name and role to the same left edge.",
            points=[
                "In a `Row`, the main axis is horizontal and the cross axis is vertical; in a `Column`, the main axis is vertical and the cross axis is horizontal.",
                "`SizedBox(width: 12)` is a fixed 12-pixel gap between the avatar and the text column; `const` lets Flutter reuse it.",
                "`CircleAvatar` could replace the custom `Container` + `BoxDecoration(shape: circle)`; both achieve a round avatar, but the custom Container lets the code demonstrate theme colour roles explicitly.",
            ],
        ),
        lesson(
            "text-rich",
            "Text.rich, TextSpan and const spans",
            "`Text.rich` lays out a `TextSpan` tree rather than a single string. A `TextSpan` can have its own `text` and/or a `children` list of child spans; child spans inherit the parent style and can override parts (here `fontWeight: FontWeight.w600` for “Lecturer”). The outer `Text.rich(TextSpan(...), style: theme.textTheme.bodyMedium)` gives the whole line a base style, while the first child span adds semi-bold for one word and the second child is plain “· Room 214”. Neither `TextSpan` is a widget — they are text model objects; `Text.rich` is the widget that renders the tree. Because the spans are immutable constants, `const TextSpan(...)` can be used for the child spans (the source writes `const TextSpan(children: [...])` around the children).",
            "The `Text.rich(...)` second line in `Demo.build` in `practice/lib/main.dart`; in the preview it reads “Lecturer · Room 214” with “Lecturer” slightly bolder.",
            r'''
Text.rich(
  const TextSpan(
    children: [
      TextSpan(
        text: 'Lecturer',
        style: TextStyle(fontWeight: FontWeight.w600),
      ),
      TextSpan(text: ' · Room 214'),
    ],
  ),
  style: theme.textTheme.bodyMedium,
)
''',
            "The line renders as one text run: “Lecturer” uses semi-bold from its child span, and “ · Room 214” uses the regular weight inherited from the outer `bodyMedium` style. The spacing and baseline are handled by the text layout engine as one paragraph.",
            "Use `Text.rich` when part of a sentence needs a different style (bold label + plain value, links, units, prices). If you only need different colours/sizes for separate blocks, separate `Text` widgets in a `Row`/`Wrap` are often simpler. Remember that the parent span's style is inherited; the effective style is the merge of the outer `Text.style`, each `TextSpan.style`, and the default text style from the theme.",
            points=[
                "`TextSpan(text: ...)` can be a leaf or have `children`; a parent with both text and children renders the text before its children.",
                "`const TextSpan(children: [ ... ])` requires all child spans/styles to be constant too; dynamic text should be non-const.",
                "For tappable rich text (links), `TextSpan` has `recognizer`/`onTap` support via gesture recognizers; this lab only styles text.",
            ],
        ),
        lesson(
            "try-it",
            "Changing the seed, reading the preview honestly and testing in Flutter",
            "The preview's seed buttons (teal, indigo, pink, amber) change the palette for the same `Demo` widget. Each palette in this web preview uses representative Material 3 tonal values for that seed; Flutter's real `ColorScheme.fromSeed` algorithm computes exact tones that may differ slightly by Flutter version. The lesson is the relationship: container + on-container stay readable together, text uses theme roles, and layout is compact. `Demo` is a `StatelessWidget` with a `const` constructor because it holds no mutable state; it reads the theme from `BuildContext` on every build, so it updates when `MaterialApp`'s theme changes.",
            "The seed buttons below the phone come from the lab preview (`practice` JavaScript re-implementation), not from the original Dart file. In the Dart source, the seed is fixed to `Colors.teal`; in a real project you would pass a chosen `Color` to `ThemeData(colorSchemeSeed: ...)` or switch themes at runtime.",
            r'''
// Concept: change the seed by rebuilding MaterialApp with a new ThemeData
MaterialApp(
  theme: ThemeData(colorSchemeSeed: Colors.indigo),
  home: const Scaffold(body: Demo()),
)

// In a real app with a stateful theme choice, keep the seed/theme in State:
// setState(() => _seed = Colors.pink);
// MaterialApp(theme: ThemeData(colorSchemeSeed: _seed), home: ...);
''',
            "Choosing the indigo seed in the preview changes the avatar background and “HT” colour together, and the surface behind the profile takes on the indigo-tinted scheme. The layout stays centered and readable. In a real Flutter app you can verify exact shades by running the project with your Flutter SDK's Material 3 implementation.",
            "Be honest about what a browser preview is: this one is a JavaScript re-implementation built to teach the concepts, not compiled Flutter. Use it to reason about structure and behaviour, then run the downloaded project with `flutter run` to confirm exact colours and any SDK-version differences. The code concepts here — theme lookup, colour roles, text themes, `Text.rich`, `MainAxisSize.min` — are the same ones you will use in real Flutter apps.",
            points=[
                "To try it locally: unzip `practice.zip`, run `flutter create .` once, then `flutter pub get` and `flutter run`.",
                "If you change the seed, use `ThemeData(colorSchemeSeed: Colors.pink)` and inspect `Theme.of(context).colorScheme` values; avoid hard-coded hex colours unless a brand requires them.",
                "`Demo` doesn't own state; if a parent rebuilds it with a new `MaterialApp` theme, the inherited `Theme` changes and `Demo.build` runs again with new `colors`.",
            ],
        ),
    ],
    glossary=[
        ("ThemeData", "An object holding an app's visual theme: ColorScheme, TextTheme and component themes."),
        ("colorSchemeSeed", "A single seed Color from which Material 3 generates a complete ColorScheme."),
        ("ColorScheme", "A set of semantic colour roles (primary, surface, onSurface, secondaryContainer, ...) for Material widgets."),
        ("Theme.of(context)", "Looks up the nearest Theme inherited widget and returns its ThemeData; rebuilds when the theme changes."),
        ("TextTheme", "Named text styles such as titleMedium and bodyMedium provided by the theme."),
        ("copyWith", "Creates a modified copy of an immutable object such as TextStyle or ThemeData."),
        ("BoxDecoration", "Paints a box's background, border, borderRadius, shape, gradient or shadow inside a Container."),
        ("BoxShape.circle", "A BoxDecoration shape that makes the box circular instead of rectangular."),
        ("MainAxisSize.min", "Makes a Row/Column take only the space its children need along the main axis."),
        ("maxLines / overflow", "Limit text to a number of lines and choose how extra text is shown, e.g. TextOverflow.ellipsis."),
        ("Text.rich", "A Text widget that renders a tree of TextSpans with mixed styles."),
        ("TextSpan", "An immutable piece of styled text with optional child spans; not a widget itself."),
        ("Material 3", "The current Material Design version Flutter implements; generates tonal colour roles from a seed."),
    ],
    quiz=[
        ("What does `ThemeData(colorSchemeSeed: Colors.teal)` give you?", "A Material 3 ColorScheme (and matching ThemeData) generated from teal as a seed, including roles like primary, surface, secondaryContainer and onSecondaryContainer."),
        ("Why use `colors.onSecondaryContainer` for the “HT” text instead of `Colors.white`?", "It is the theme's paired foreground colour for secondaryContainer, guaranteed to contrast in light/dark and for any seed; hard-coded white may be unreadable."),
        ("Why does the source write `theme.textTheme.titleMedium?.copyWith(...)` with `?.`?", "TextTheme style fields are nullable (`TextStyle?`); `?.` only calls copyWith if the style exists, otherwise the result is null."),
        ("What is the effect of `mainAxisSize: MainAxisSize.min` on the outer Row?", "The Row shrinks to the combined width of the avatar, gap and text column instead of expanding to full width, so the outer Center can center the compact group."),
        ("What is the difference between `Text.rich` and `TextSpan`?", "`Text.rich` is the widget that renders text; `TextSpan` is the immutable text/style node tree passed to it."),
        ("Is the web preview's colour palette exactly what Flutter generates for a seed?", "Not necessarily; the preview uses representative Material 3 tonal values to teach the role relationships. Run the Flutter project to see exact generated shades."),
    ],
)


LAB_CONCEPTS = {
    "commonw": COMMONW,
    "commonwidget-starter": COMMONWIDGET_STARTER,
    "taskmate": TASKMATE,
    "formw": FORMW,
    "formwidget-starter": FORMWIDGET_STARTER,
    "gesturedemo": GESTUREDEMO,
    "dragdemo": DRAGDEMO,
    "navi": NAVI,
    "coffee": COFFEE,
    "practice": PRACTICE,
}
