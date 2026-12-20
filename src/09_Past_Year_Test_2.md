---
title: "Past-Year Test 2 — Full Paper, Worked Answers & Explanations"
subtitle: "A second real past-year paper — 20 multiple-choice questions, 4 determine-the-output snippets and a Flutter UI program — transcribed from the six photographed pages, with a verified answer key, compiler-checked Dart outputs and a complete runnable model app."
kicker: "Book 9 · Past-Year Test 2"
covermeta: |
  **Part I:** 20 multiple-choice questions (20 marks) · **Part II:** determine the output, 4 code snippets (10 marks) · **Part III:** program writing, 1 Flutter UI task (10 marks)<br>
  **Topics:** Flutter widgets (`setState`, `Container`, `Scaffold`, `Stack`, the widget tree) · Dart OOP (`is`, inheritance, `final`/`const`, optional parameters, `Future`, functions) · Flutter UI (`PopupMenuButton`, hot reload, `BottomNavigationBar`)<br>
  **Inside:** clean exam transcription · quick answer grid · explanation for every option · exact Dart compiler output · full runnable Flutter model app
coverbox: |
  Sit the paper first under exam conditions, then mark it with the explained key. The photographed copy contains no answer key or marks; nothing is copied from handwriting. Every Dart output was checked by running Dart 3.13, and the Flutter program was checked with Flutter 3.47 (`flutter analyze` and a widget test). Four questions have wording or null-safety problems — Q13, Q15, Q19 and Q20 — and each is flagged instead of being silently repeated.
boxhead: "How to use this book"
---

# Past-Year Test 2 — Full Paper, Worked Answers & Explanations

This is the **second past-year test**, transcribed from the six photographed pages, followed by a full answer key and teaching explanations. It follows the same pattern as Book 8: sit the paper first, then mark yourself and read why every wrong option is wrong.

## 0. How to use this past-year paper

| Part | Task | Questions | Marks | Suggested time |
|---|---|---|---|---|
| **Part I** | Multiple choice | 20 | 20 (1 each) | 20 minutes |
| **Part II** | Determine the output | 4 code snippets | 10 (2.5 each) | 15 minutes |
| **Part III** | Program writing | 1 Flutter app | 10 | 25 minutes |
| **Total** | | 25 | **40** | **60 minutes** |

The paper prints **Part II — Determine the output [10 Pts.]** and **Part III — Program Writing [10 Pts.]**. The Part I score box is out of 20, so each MCQ is worth one mark.

::: exam
**Sit the paper before reading the answers.** Close this book after Part III, write your MCQ letters on paper, and write out the outputs and the Flutter program by hand or in a Dart/Flutter file. Then mark with the key in Part I and the worked solutions in Parts II and III. A question you got right by guessing is worth re-reading as much as one you missed.
:::

::: note
**About this transcription.** Spelling, option order and wording are kept as printed on the paper; only line-wrapping and spacing have been tidied. Four questions need a comment: **Q13** prints two identical options, **Q15** has two valid syntaxes, **Q19** uses a non-nullable optional parameter that modern Dart rejects, and **Q20** prints two identical map literals. The answer key gives the expected exam letter and the precise Dart 3 behaviour for each.
:::

## Part I — Multiple Choice Questions

*Instruction: For each question, choose the best answer from the choices given and put the letter of your choice in the space provided.*

**1.** What does the `setState()` method do in Flutter?  
**a.** It triggers a rebuild of the widget tree when the state of the widget changes.  
**b.** It sets the initial state of the widget when it is first created.  
**c.** It only updates the appearance of the widget without rebuilding the widget tree.  
**d.** It is used to navigate to different screens in the app.

**2.** What is the default color of an `ElevatedButton` in Flutter when no color is provided?  
**a.** Red  
**b.** Blue  
**c.** Gray  
**d.** The primary color of the app's theme

**3.** Which of the following best describes the `Container` widget in Flutter?  
**a.** A flexible widget that automatically sizes itself based on its children.  
**b.** A widget that allows you to modify the padding, margin, color, and decoration of its child widget.  
**c.** A widget that only holds one child, and cannot be used to arrange multiple widgets.  
**d.** A widget used exclusively for animation purposes.

**4.** What is the primary function of the `Scaffold` widget in Flutter?  
**a.** To manage the navigation stack and routes.  
**b.** To define the basic visual structure of the screen, such as `AppBar`, `Drawer`, and `BottomNavigationBar`.  
**c.** To create a background color for the screen.  
**d.** To define custom animations for widgets.

**5.** Which of the following Flutter widgets allows you to control the position of child widgets relative to each other?  
**a.** `Stack`  
**b.** `Container`  
**c.** `Scaffold`  
**d.** `Row`

**6.** What is the root widget of a Flutter application typically?  
**a.** `MaterialApp`  
**b.** `Widget`  
**c.** `Scaffold`  
**d.** `RunApp`

**7.** What is the difference between `StatelessWidget` and `StatefulWidget`?  
**a.** A `StatefulWidget` can hold mutable state, while a `StatelessWidget` cannot.  
**b.** A `StatelessWidget` is a container for other widgets, while a `StatefulWidget` is not.  
**c.** A `StatefulWidget` cannot update its state, while a `StatelessWidget` can.  
**d.** There is no difference between them.

**8.** Which of the following is true about the widget tree in Flutter?  
**a.** Widgets are immutable and cannot be changed after they are created.  
**b.** Widgets are mutable and can be updated frequently.  
**c.** Widgets are always rebuilt when the app state changes.  
**d.** Widgets can only be modified by their parent widget.

**9.** What does the `is` keyword do in Dart?  
**a.** It checks if an object is an instance of a specific class.  
**b.** It compares two objects for equality.  
**c.** It defines a method.  
**d.** It creates a new instance of a class.

**10.** Which of the following is a characteristic of inheritance in Dart OOP?  
**a.** A subclass can access all private members of the parent class.  
**b.** A subclass can only access public members of the parent class.  
**c.** A subclass cannot override methods of the parent class.  
**d.** Inheritance is not supported in Dart.

**11.** What is the result of the following Dart code?

```dart
class Animal {
  void sound() {
    print("Animal sound");
  }
}

class Dog extends Animal {
  @override
  void sound() {
    print("Bark");
  }
}

void main() {
  var dog = Dog();
  dog.sound();
}
```

**a.** Animal sound  
**b.** Bark  
**c.** Error  
**d.** null

**12.** What is the primary difference between `final` and `const` in Dart?  
**a.** `final` variables can be assigned at runtime, while `const` variables must be assigned at compile time.  
**b.** `const` variables can be reassigned, while `final` cannot.  
**c.** `const` variables are mutable, while `final` are immutable.  
**d.** There is no difference.

**13.** Which of the following is a valid way to declare an optional named parameter in a Dart function?  
**a.** `void func(int a, int b) {}`  
**b.** `void func(int a, int b) {}`  
**c.** `void func(int a, int b, {optional}) {}`  
**d.** `void func(int a, int b, [optional]) {}`

**14.** Which of the following is true about the `Future` class in Dart?  
**a.** It represents a value that might not be available yet but will be available in the future.  
**b.** It is used to handle synchronous operations.  
**c.** It represents a value that will never be available.  
**d.** It is used to define a function that runs in parallel with the main thread.

**15.** Which of the following is the correct syntax for creating a function in Dart that takes two integers and returns their sum?  
**a.** `int add(int a, int b) { return a + b; }`  
**b.** `add(int a, int b) => a + b;`  
**c.** `function add(a, b) { return a + b; }`  
**d.** Both A and B

**16.** Which of the following is the primary purpose of the Dart programming language?  
**a.** Web development  
**b.** Mobile app development (iOS/Android)  
**c.** Desktop development  
**d.** All of the above

**17.** Which of the following code snippets correctly defines a `PopupMenuButton` with custom menu items that return integers?

```dart
PopupMenuButton<int>(
  onSelected: (int value) { print(value); },
  itemBuilder: (BuildContext context) {
    return [
      PopupMenuItem<int>(
        value: 1,
        child: Text('Item 1'),
      ),
    ];
  },
);
```

**a.** Correct  
**b.** Incorrect — You cannot pass integer values to `PopupMenuItem`  
**c.** Incorrect — `onSelected` should not take a dynamic argument  
**d.** Incorrect — You should not use `itemBuilder` for this purpose

**18.** Which of the following is the primary benefit of Flutter's "hot reload" feature?  
**a.** It increases the speed of app execution  
**b.** It enables faster development by preserving the app state during code changes  
**c.** It optimizes the memory usage of the app  
**d.** It allows apps to run on multiple platforms simultaneously

**19.** Which statement calls function `fullName` correctly? Given `fullName` is defined as:

```dart
String fullName(String first, String last, [String middle]) {
  return middle == null ? '$first $last' : '$first $middle $last';
}
```

**a.** `var a = fullName('First', 'Last', ['Middle']);`  
**b.** `var a = fullName('First', 'Last', null);`  
**c.** `var a = fullName('First', 'last', middle: 'Middle');`  
**d.** None of the above

**20.** Which initialization is true in map?  
**a.** `Map user_map={'User1':23,'User2':27,'User3':25};`  
**b.** `Map user_map={'User1':23,'User2':27,'User3':25};`  
**c.** Both A & B  
**d.** None of above

## Part II — Determine the Output [10 Pts.]

*Write the exact output produced by each snippet, or state clearly why it produces no output.*

**1.**

```dart
void main() async {
  var future = Future.delayed(Duration(seconds: 2),
      () => 'Hello!');
  future.then((value) => print(value));
  print('Start');
}
```

**2.**

```dart
class Vehicle {
  String brand;

  Vehicle(this.brand);

  void showBrand() {
    print("Brand: $brand");
  }
}

class Car extends Vehicle {
  int wheels;

  Car(String brand, this.wheels) : super(brand);

  void showDetails() {
    showBrand();
    print("Wheels: $wheels");
  }
}

void main() {
  var car = Car("Toyota", 4);
  car.showDetails();
}
```

**3.**

```dart
void main()
{
    List? list1 = List.filled(3, null, growable: false);
    list1[0] = 'iOS';
    list1[1] = 'Android';
    print(list1);
    print(list1[2]);
}
```

**4.**

```dart
class Person {
  String name;

  Person(this.name);

  void greet() {
    print("Hello, $name");
  }
}

void main() {
  var p = Person("Abebe");
  p.greet();
}
```

<div style="page-break-before: always;"></div>

## Part III — Program Writing [10 Pts.]

**1.** Create a Flutter app that has the following look with the necessary widgets (Layout and UI elements).  
**NB:** The choices are buttons.

**Target layout (reconstructed from the paper).**

```text
┌─────────────────────────────────────┐
│ Click Multi color                   │  ← AppBar (dark bar, white title)
├─────────────────────────────────────┤
│              Question 0             │
│  ┌───────────────────────────────┐  │
│  │              Yes              │  │  ← three full-width buttons
│  ├───────────────────────────────┤  │
│  │              No               │  │
│  ├───────────────────────────────┤  │
│  │              N/A              │  │
│  └───────────────────────────────┘  │
│              Question 1             │
│  ┌───────────────────────────────┐  │
│  │              Yes              │  │
│  ├───────────────────────────────┤  │
│  │              No               │  │
│  ├───────────────────────────────┤  │
│  │              N/A              │  │
│  └───────────────────────────────┘  │
│              Question 2             │
│  ┌───────────────────────────────┐  │
│  │              Yes              │  │
│  └───────────────────────────────┘  │
├─────────────────────────────────────┤
│         ←          ⌂          ☰     │  ← BottomNavigationBar
└─────────────────────────────────────┘
```

The third question is cut off by the bottom bar in the photograph; the app should still contain all three question groups and scroll if the screen is short.

## Answer key — Part I

::: answer
**Quick mark grid (20 marks — 1 mark each)**

| Q | Ans | Q | Ans | Q | Ans | Q | Ans |
|---|---|---|---|---|---|---|---|
| 1 | **A** | 6 | **A** | 11 | **B** | 16 | **D** |
| 2 | **D** | 7 | **A** | 12 | **A** | 17 | **A** |
| 3 | **B** | 8 | **A** | 13 | **C** | 18 | **B** |
| 4 | **B** | 9 | **A** | 14 | **A** | 19 | **B\*** |
| 5 | **A** | 10 | **B** | 15 | **D\*** | 20 | **C\*** |

`*` **Q15:** B is valid Dart, so D is the technically correct answer; some marking keys accept only A. **Q19:** B is the intended answer, but the printed signature is invalid under Dart 3 null safety; a strict compiler gives D. **Q20:** A and B are printed identically and both are valid, so C; if your copy's B is malformed, A. The explanations below give the exact Dart behaviour.
:::

### Part I — explanations

**1. A — It triggers a rebuild of the widget tree when the state changes.** `setState()` tells Flutter that the `State` object's data has changed. Flutter schedules a rebuild of that `State`'s `build()` method (and the widgets below it that need updating), so the UI reflects the new values. It does not set the initial state (field initializers or `initState()` do that), it does not update only the appearance without rebuilding, and it does not navigate.

**2. D — The primary color of the app's theme (expected key).** The intended answer is that an unstyled `ElevatedButton` takes its colors from the app's `ThemeData`/`ColorScheme` rather than a hard-coded red, blue or gray. In modern Material 3 the exact default is a surface-container fill with a primary-colored label, so the precise statement is "it comes from the theme's color scheme"; for this paper, choose **D**.

**3. B — A widget that lets you modify padding, margin, color and decoration around its child.** `Container` is the all-purpose box: `padding` inside, `margin` outside, `color`/`decoration` for the background and border, plus optional `width`, `height` and `alignment`. It takes one `child`, but that child can be a `Row` or `Column` containing many widgets, so option **c** is false. It is not "flexible" in the `Flexible`/`Expanded` sense (option a), and it is not only for animation (option d).

**4. B — It defines the basic visual structure of the screen.** `Scaffold` supplies the standard Material screen skeleton: `appBar`, `body`, `floatingActionButton`, `drawer`, `bottomNavigationBar`, `bottomSheet`, and so on. Navigation is handled by `Navigator`/routes, a background color alone is just a `Container`/`Scaffold.backgroundColor`, and animations are separate widgets/controllers.

**5. A — `Stack`.** A `Stack` overlays children and, with `Positioned`, places each child at a chosen offset from the stack's edges. That is the widget used for relative positioning. `Row`/`Column` arrange siblings in sequence, `Container` is a single-child box, and `Scaffold` is the screen skeleton. (Strictly, `Stack` positions children relative to the stack, not to one another; the exam's expected answer is still **A**.)

**6. A — `MaterialApp`.** A typical Flutter app calls `runApp()` with a root widget; that root is usually `MaterialApp`, which supplies Material theming, navigation and localization. `runApp` is a function, not a widget; `Scaffold` is a screen inside the app; `Widget` is the base class.

**7. A — A `StatefulWidget` can hold mutable state, while a `StatelessWidget` cannot.** A `StatefulWidget` creates a `State` object whose fields can change; calling `setState()` rebuilds it. A `StatelessWidget` is immutable: its `build()` output depends only on its constructor fields and inherited data. The other options reverse or deny this.

**8. A — Widgets are immutable and cannot be changed after they are created.** A widget is a lightweight, immutable description of part of the UI. When something changes, Flutter creates new widget objects and compares them with the old tree; it does not mutate the old widgets in place. The element/render objects underneath are reused and updated. Option **c** is too strong: only affected parts are rebuilt, not "always the whole tree".

**9. A — It checks whether an object is an instance of a specific class.** `value is String` is `true` when `value` is a `String` (or a subtype), and Dart promotes the variable's type inside that branch. Equality is `==`; methods are declared with a return type/name; instances are created with constructors.

**10. B — A subclass can only access public members of the parent class (expected key).** Dart marks members private with a leading underscore (`_name`), and privacy is **library-level**, not class-level. A subclass in a different library cannot see the parent's private members; a subclass in the same library can. The exam's textbook answer is **B**. A subclass *can* override methods (option c is false), and Dart fully supports single inheritance (option d is false).

**11. B — `Bark`.** `Dog` extends `Animal` and overrides `sound()`. The variable `dog` has static type `Dog`, and the object is a `Dog`, so the override runs and prints `Bark`. This is runtime polymorphism: the actual object's method wins. There is no error; `null` would require a null return/print.

**12. A — `final` can be assigned at runtime; `const` must be a compile-time constant.** A `final` variable is single-assignment but its value can be computed when the program runs (`final now = DateTime.now();`). A `const` value must be known at compile time and is deeply immutable. Neither can be reassigned, so options b and c are false, and they are not the same (d).

**13. C — `void func(int a, int b, {optional}) {}`.** Curly braces declare **named** parameters; `{optional}` is an optional named parameter (its type is inferred as `dynamic` here). Option **d** uses square brackets, which declare **optional positional** parameters, not named ones. Options **a** and **b** are printed identically and declare only two required positional parameters — no optional parameter at all.

**14. A — It represents a value that might not be available yet but will be available in the future.** A `Future<T>` is a placeholder for a value (or error) that completes later. `async`/`await` and `.then()` consume it. It is for asynchronous work, not synchronous work; it does not mean "never available"; and it does not create a separate thread — Dart's event loop handles the callbacks.

**15. D — Both A and B (technically correct).** `int add(int a, int b) { return a + b; }` is the explicit form. `add(int a, int b) => a + b;` is also valid Dart: the return type is inferred (as `dynamic` here) and the arrow body returns the sum. Both compile and print `5` for `add(2, 3)`. Option **c** is invalid (`function` is not a Dart keyword). If your lecturer requires an explicit `int` return type, they may mark **A**; the language itself accepts both.

**16. D — All of the above.** Dart is a general-purpose language used for web, mobile (Flutter on iOS/Android), desktop, and server/command-line code. Flutter is the UI toolkit most students meet first, but the language itself is not limited to mobile.

**17. A — Correct.** `PopupMenuButton<int>` declares the menu value type as `int`; `PopupMenuItem<int>(value: 1, ...)` supplies an integer value, and `onSelected: (int value) { ... }` receives it. `itemBuilder` is exactly the right callback for building the menu items. The other options invent restrictions that do not exist.

**18. B — It enables faster development by preserving app state during code changes.** Hot reload injects updated Dart code into the running app (JIT), rebuilds the widget tree, and usually keeps the current state — scroll position, form text, navigation stack — so you see the change in about a second. It is not a runtime speed-up, a memory optimizer, or a cross-platform switch.

**19. B — `var a = fullName('First', 'Last', null);` (intended key — but see the null-safety note).** The third parameter is optional **positional**, so the third argument is passed by position. Passing `null` is the call the author intended, because the body checks `middle == null`. Option **a** passes a `List<String>` where a `String` is expected; option **c** uses a named argument (`middle:`) for a positional parameter. **Important:** as printed, `[String middle]` is invalid under Dart 3 null safety — an optional parameter of non-nullable type cannot default to `null`. The declaration itself fails to compile:

```text
Error: The parameter 'middle' can't have a value of 'null' because of its type 'String', but the implicit default value is 'null'.
```

Fix it to `[String? middle]`; then **B** works and prints `First Last`. A strict reading of the paper as written therefore gives **D** ("none of the above"), because no call can compile against the invalid declaration.

**20. C — Both A and B (as printed).** Both options show the same valid map literal: a colon between each key and value, commas between pairs, and the whole map in braces. `Map user_map = {'User1': 23, 'User2': 27, 'User3': 25};` compiles and prints `{User1: 23, User2: 27, User3: 25}`. If your copy of option **b** has the malformed punctuation from the earlier paper (`'User1';23`, missing colons), then only **A** is valid. As printed here, the two options are identical, so **C** is the logical answer.

## Answer key — Part II

### Snippet 1 — `Future.delayed` and `.then`

**Output (the second line appears about 2 seconds after the first).**

```text
Start
Hello!
```

**Why.** `Future.delayed(Duration(seconds: 2), () => 'Hello!')` schedules a timer and returns a `Future<String>` immediately. `future.then(...)` registers a callback but does not block. Execution continues to `print('Start')`, which runs first. `main` then returns; the Dart event loop stays alive for the pending timer, and two seconds later the timer completes, the `.then` callback runs, and `Hello!` is printed.

If you `await` the future instead, the order reverses:

```dart
Future<void> main() async {
  var future = Future.delayed(const Duration(seconds: 2), () => 'Hello!');
  print(await future); // waits, then prints Hello!
  print('Start');
}
```

```text
Hello!
Start
```

### Snippet 2 — inheritance, `super` and overridden methods

**Output.**

```text
Brand: Toyota
Wheels: 4
```

**Why.** `Car` extends `Vehicle`. The `Car` constructor `Car(String brand, this.wheels) : super(brand);` initializes `wheels` from the second argument and forwards `brand` to the `Vehicle` constructor. `car.showDetails()` calls the inherited `showBrand()` (which prints `Brand: Toyota`) and then prints its own `wheels` field (`Wheels: 4`). The order follows the statements in `showDetails()`.

### Snippet 3 — fixed-length list with unassigned slots

**Output.**

```text
[iOS, Android, null]
null
```

**Why.** `List.filled(3, null, growable: false)` creates a fixed-length list of three `null` elements. Index assignment replaces existing elements, so `list1[0] = 'iOS'` and `list1[1] = 'Android'` are allowed even though the length cannot change. Index 2 was never assigned, so it is still `null`. The first `print` shows the whole list; the second prints index 2 on its own line.

`growable: false` means you cannot `add`, `remove`, `insert` or `clear` — those throw `Unsupported operation: Cannot add to a fixed-length list` (or the matching remove/clear message). Replacing an existing index, sorting, or `setAll` is allowed.

### Snippet 4 — a simple class, constructor and interpolation

**Output.**

```text
Hello, Abebe
```

**Why.** `Person("Abebe")` calls the constructor `Person(this.name)`, which stores `"Abebe"` in the `name` field. `p.greet()` runs `print("Hello, $name")`; the `$name` interpolation inserts the field value, producing `Hello, Abebe`.

## Answer key — Part III

### What the task is testing

The task checks whether you can build a **screen skeleton** and a **repeated layout**:

- a `Scaffold` with an `AppBar` whose title is `Click Multi color`;
- a scrollable body containing three question groups (`Question 0`, `Question 1`, `Question 2`);
- three full-width **buttons** per group (`Yes`, `No`, `N/A`) — the paper explicitly says the choices are buttons, not text;
- a `BottomNavigationBar` with three icons (back, home, menu);
- sensible styling: dark app bar/bottom bar, light buttons with rounded corners, spacing that does not overflow on a phone.

The paper asks for the **look**, so a static layout is enough to pass. The model below also makes each choice selectable and changes its color, which matches the title "Click Multi color" and demonstrates `StatefulWidget`/`setState`.

### Model solution (verified with Flutter 3.47)

```dart
import 'package:flutter/material.dart';

void main() => runApp(const ClickMultiColorApp());

class ClickMultiColorApp extends StatelessWidget {
  const ClickMultiColorApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Click Multi color',
      debugShowCheckedModeBanner: false,
      home: const QuestionsPage(),
    );
  }
}

class QuestionsPage extends StatelessWidget {
  const QuestionsPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.blueGrey,
        foregroundColor: Colors.white,
        centerTitle: false,
        title: const Text('Click Multi color'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          QuestionCard(number: 0),
          QuestionCard(number: 1),
          QuestionCard(number: 2),
        ],
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: 1,
        backgroundColor: Colors.blueGrey,
        selectedItemColor: Colors.white,
        unselectedItemColor: Colors.white70,
        showSelectedLabels: false,
        showUnselectedLabels: false,
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.arrow_back), label: 'Back'),
          BottomNavigationBarItem(icon: Icon(Icons.home), label: 'Home'),
          BottomNavigationBarItem(icon: Icon(Icons.menu), label: 'Menu'),
        ],
      ),
    );
  }
}

class QuestionCard extends StatefulWidget {
  final int number;

  const QuestionCard({super.key, required this.number});

  @override
  State<QuestionCard> createState() => _QuestionCardState();
}

class _QuestionCardState extends State<QuestionCard> {
  String? _selected;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 4),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: Colors.grey.shade300),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        children: [
          Text(
            'Question ${widget.number}',
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 12),
          _choiceButton('Yes', Colors.blue),
          _choiceButton('No', Colors.orange),
          _choiceButton('N/A', Colors.green),
        ],
      ),
    );
  }

  Widget _choiceButton(String label, Color selectedColor) {
    final isSelected = _selected == label;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: SizedBox(
        width: double.infinity,
        child: ElevatedButton(
          onPressed: () => setState(() => _selected = label),
          style: ElevatedButton.styleFrom(
            backgroundColor: isSelected ? selectedColor : Colors.grey.shade400,
            foregroundColor: Colors.white,
            elevation: 0,
            padding: const EdgeInsets.symmetric(vertical: 14),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(24),
            ),
          ),
          child: Text(label),
        ),
      ),
    );
  }
}
```

**What you see.** A dark blue-grey app bar with the white title `Click Multi color`; three bordered question cards, each with a centred `Question N` label and three full-width rounded buttons; a dark bottom navigation bar with back, home and menu icons. Tapping `Yes`, `No` or `N/A` changes that button to blue, orange or green respectively, while the other two stay grey. The `ListView` scrolls if the screen is too short for all three cards.

### How it works

- **`MaterialApp`** is the root widget. It supplies Material theming and the navigation context; `home:` is the first screen.
- **`Scaffold`** supplies the screen structure: `appBar`, `body` and `bottomNavigationBar`.
- **`AppBar`** uses `backgroundColor: Colors.blueGrey` and `foregroundColor: Colors.white` so the title and icons are readable.
- **`ListView`** is the body. Unlike a bare `Column`, it scrolls, so three question cards cannot overflow on a short phone. `padding` keeps the cards away from the edges.
- **`QuestionCard`** is a `StatefulWidget` because each question remembers its selected choice. Its `State` class holds `String? _selected`, which starts as `null` (nothing selected).
- **`Question ${widget.number}`** reads the constructor field from the `State` via `widget.number`. This is how a `State` accesses its owning widget's fields.
- **`_choiceButton`** builds one `ElevatedButton`. `SizedBox(width: double.infinity)` makes it full width. `ElevatedButton.styleFrom` sets the background, foreground, padding and rounded shape. The conditional `isSelected ? selectedColor : Colors.grey.shade400` is what makes the selected answer colorful.
- **`setState(() => _selected = label)`** changes the state and schedules a rebuild. On the next `build`, the selected button gets its color; the others stay grey.
- **`BottomNavigationBar`** uses `currentIndex: 1` so the home icon is selected, hides the labels with `showSelectedLabels: false`/`showUnselectedLabels: false`, and provides three `BottomNavigationBarItem`s.

::: note
If you only need the **layout** for the exam, you can keep `QuestionCard` as a `StatelessWidget` and remove `_selected`, `setState` and the conditional color. The screen still satisfies the paper. The stateful version is a stronger answer because the title says "Click" and the buttons visibly respond.
:::

### Marking guide (10 marks)

| Requirement | Marks |
|---|---|
| `MaterialApp` + `Scaffold` with an `AppBar` titled `Click Multi color` | 1 |
| Three question groups labelled `Question 0`, `Question 1`, `Question 2` | 2 |
| `Yes`, `No`, `N/A` are actual buttons (not `Text`) for every group | 2 |
| Buttons are full-width, rounded and consistently styled | 2 |
| `BottomNavigationBar` with three icons (back, home, menu) | 1 |
| Layout scrolls / does not overflow on a phone-sized screen | 1 |
| Buttons respond (`onPressed`; optional `setState` color change) | 1 |
| **Total** | **10** |

### Common mistakes to avoid

- **Using `Text` instead of buttons.** The paper's NB says the choices are buttons. Use `ElevatedButton`, `TextButton`, `OutlinedButton` or `FilledButton`; a plain `Text` loses the interaction marks.
- **Forgetting `onPressed`.** A button with `onPressed: null` is disabled and looks greyed out. Use `onPressed: () {}` for a static layout, or a real callback.
- **A bare `Column` for the body.** Three question cards plus an app bar and bottom bar can exceed the screen height, producing a `RenderFlex overflowed` error. Use `ListView` or wrap the `Column` in `SingleChildScrollView`.
- **Hard-coded widths.** `width: 300` can overflow a 320-pixel phone. Prefer `double.infinity` inside a padded parent, or `Expanded`.
- **`BottomNavigationBar` with fewer than two items.** Flutter asserts that it needs at least two items; this paper uses three.
- **Putting `setState` in a `StatelessWidget`.** Only a `State` has `setState`. If you need selection state, make the card a `StatefulWidget`.
- **Nesting a `ListView` inside a `Column` without a height.** The inner list gets unbounded height. Use `Expanded` around it or `shrinkWrap: true` with `NeverScrollableScrollPhysics` for a short list.

## Final checklist

::: checklist
- [ ] I can explain what `setState()` does and why it must be called inside a `State`.
- [ ] I know the default `ElevatedButton` colors come from the theme, and I can style one with `styleFrom`.
- [ ] I can describe `Container`, `Scaffold`, `Stack`, `Row` and `ListView` in one sentence each.
- [ ] I can explain why widgets are immutable and what "the widget tree" means.
- [ ] I can distinguish `final` from `const`, and `is` from `==`.
- [ ] I can declare optional positional (`[String? x]`) and optional named (`{String? x}`) parameters.
- [ ] I can predict the order of `print` calls around `Future.delayed` with and without `await`.
- [ ] I can read a subclass constructor with `super(...)` and trace which overridden method runs.
- [ ] I can build the `Click Multi color` screen from memory: `Scaffold`, `AppBar`, `ListView`, three `QuestionCard`s, three buttons each, `BottomNavigationBar`.
- [ ] I can explain the Q13, Q15, Q19 and Q20 wording caveats and the exact Dart 3 behaviour.
:::
