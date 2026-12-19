## 7. Functions

A function is a reusable block of logic with a name, zero or more **parameters**, and optionally a **return value**. In Dart functions are **objects** (type `Function`): you can store them in variables, pass them as arguments and return them from other functions.

```dart
// name      params          return type
int           add(int a, int b) {
  return a + b;
}

// Arrow syntax: for a body that is a single expression
int multiply(int a, int b) => a * b;

// void = returns nothing
void greet(String name) {
  print('Hello, $name');
}

void main() {
  print(add(2, 3));       // 5
  print(multiply(2, 3));  // 6
  greet('Liya');          // Hello, Liya
}
```

::: note
The course slide says “if no return statement is specified, Dart automatically returns `null`”. In modern Dart a non-`void` function **must** return a value on every path (compile error otherwise). A `void` function returns nothing and its result cannot be used (`print(greet('x'))` is a compile error).
:::

### 7.1 Parameters — the four flavours

Dart lets you combine positional and named parameters. This flexibility is why Dart does not need constructor/method overloading.

| Kind | Syntax in declaration | At the call site | Required? |
|---|---|---|---|
| **Positional required** | `(int a, String b)` | `f(1, 'x')` | yes, in order |
| **Optional positional** | `(int a, [int b = 0])` | `f(1)` or `f(1, 2)` | no, must come last |
| **Named optional** | `({int a = 0, String? b})` | `f(a: 1)` | no (unless `required`) |
| **Named required** | `({required int a})` | `f(a: 1)` | yes |

```dart
// 1. positional required
void debugger(String message, int lineNum) {
  print('$message (line $lineNum)');
}
debugger('A bug!', 55);

// 2. optional positional, with default value
int addSomeNums(int x, int y, [int z = 0]) {
  return x + y + z;
}
print(addSomeNums(2, 3));       // 5
print(addSomeNums(2, 3, 4));    // 9

// 3. named optional
void makeCoffee({String type = 'latte', int shots = 1}) {
  print('$type with $shots shot(s)');
}
makeCoffee();                       // latte with 1 shot(s)
makeCoffee(type: 'mocha');          // mocha with 1 shot(s)
makeCoffee(shots: 2, type: 'flat'); // flat with 2 shot(s)  (order does not matter)

// 4. named required — caller MUST pass it
Widget build({required Widget child}) => child;
```

Rules and traps:

- Default values must be **compile-time constants**: `int z = 0` is fine, `int z = getDefault()` is not.
- Named parameters are wrapped in `{ }`; optional positional in `[ ]`. You can mix them: `f(int a, {required int b}, [int c = 0])` — but positional must come before named.
- `required` only makes sense on named parameters (and on non-optional positional parameters, where it is implicit).
- A nullable named parameter without a default starts as `null`: `{String? name}`.
- Flutter's constructors are built on named optional parameters: `Text('hi', style: TextStyle(...), textAlign: TextAlign.center)`. Now you know why widget calls look like that.

::: memory
**Curly = Keyed (named). Square = Sequence (positional).** `{name: value}` at call site ↔ `{name}` in declaration.
:::

### 7.2 Functions as objects: passing, returning, closures

```dart
// Assign a function to a variable
int Function(int, int) op = add;
print(op(2, 3));                    // 5

// Pass a function as an argument (higher-order function)
void runTwice(void Function() task) {
  task();
  task();
}
runTwice(() => print('hi'));        // hi hi

// Return a function — and capture a variable (a CLOSURE)
Function makeCounter() {
  int count = 0;                    // lives on inside the returned closure
  return () => ++count;
}
var counter = makeCounter();
print(counter());                   // 1
print(counter());                   // 2
print(counter());                   // 3

var other = makeCounter();
print(other());                     // 1  (a fresh closure with its own count)
```

A **closure** is a function that remembers variables from the scope where it was created, even after that scope has finished. Every `onPressed: () { setState(() { _count++; }); }` in Flutter is a closure capturing `this` (the State object).

```dart
// Tear-off: passing a named function by name (no parentheses)
ElevatedButton(
  onPressed: _increment,     // correct: the function itself
  child: const Text('Add'),
)
// onPressed: _increment()  // WRONG: this CALLS it during build and passes the result
```

::: trap
`onPressed: _increment()` with parentheses calls the function **when the widget is built** (often causing “setState called during build”) and passes its `void` result to `onPressed`, which does not type-check. Write `onPressed: _increment` or `onPressed: () => _increment()`.
:::

### 7.3 Recursion and typedef

```dart
int factorial(int n) => n <= 1 ? 1 : n * factorial(n - 1);
print(factorial(5));                // 120

// typedef gives a function type a readable name
typedef Validator = String? Function(String? value);

String? required(String? v) => (v == null || v.isEmpty) ? 'Required' : null;
Validator v = required;
print(v(''));                       // Required
print(v('coffee'));                 // null
```

`typedef` is everywhere in Flutter: `ValueChanged<T>`, `VoidCallback`, `Widget Function(BuildContext)`. Seeing `Validator = String? Function(String?)` tells you a validator takes a nullable string and returns a nullable error message — `null` means “valid”. That is the Part D “form validator” in one line.

## 8. Imports

An `import` makes another library's classes, functions and variables visible in your file.

```dart
import 'dart:async';                        // a core Dart library (async, Future, Stream)
import 'dart:math';                         // sqrt, Random, pi
import 'dart:io';                           // files, sockets, Platform (NOT on web)

import 'package:flutter/material.dart';     // a package library from Flutter
import 'package:provider/provider.dart';    // a third-party package from pub.dev

import 'src/home.dart';                     // your own file, relative path
import 'src/score_model.dart';              // a class in the same project

import 'package:my_app/src/home.dart';      // same file using the package: form
```

| Form | Meaning | Example |
|---|---|---|
| `dart:` | built into the SDK | `dart:async`, `dart:math`, `dart:convert` |
| `package:` | a library from a package (Flutter, pub.dev, or your own app name) | `package:flutter/material.dart` |
| relative path | a file next to you in the same project | `src/home.dart`, `./home.dart`, `../models/user.dart` |

Extras:

```dart
import 'dart:math' as math;                  // prefix: math.sqrt(16)
import 'package:flutter/material.dart' show Text, Container;   // only these names
import 'package:flutter/material.dart' hide Dialog;            // everything except these
export 'src/home.dart';                      // make it visible to importers of this file (barrel files)
```

::: why
Why `package:` instead of relative paths in Flutter apps? Because `package:my_app/src/home.dart` is stable no matter where the importing file sits, and it is the convention the framework uses. Relative imports are fine for files in the same feature folder.
:::

::: trap
Importing a name that exists in two libraries causes an ambiguity error, fixed with `as` or `hide`. Importing `dart:io` breaks web builds. Importing `src/home.dart` **and** `package:my_app/src/home.dart` for the same file creates two “different” duplicates — pick one style.
:::

## 9. Classes and objects

Dart is **object-oriented**: a class is a blueprint; an object (instance) is one thing built from it. Objects hold **fields** (data) and expose **methods** (behaviour).

### 9.1 Anatomy of a class

```dart
class Person {
  // Fields (instance variables)
  String firstName;
  String lastName;
  int? _age;                      // "_" = private to the library (this file)

  // Constructor: same name as the class; this.x assigns the field
  Person(this.firstName, this.lastName);

  // Getter: computed property, accessed without ()
  String get fullName => '$firstName $lastName';

  // Getter/setter pair for a private field
  int? get age => _age;
  set age(int? value) {           // setter is accessed by assignment
    if (value != null && value >= 0) _age = value;
  }

  // Method
  bool isAdult() => (_age ?? 0) >= 18;

  // static: belongs to the class, not to an object
  static int minAge = 0;

  // Override Object.toString so print(person) is readable
  @override
  String toString() => fullName;
}

void main() {
  var p = Person('Abebe', 'Kebede');
  print(p.fullName);              // Abebe Kebede     (getter)
  print(p.firstName);             // Abebe            (implicit getter)
  p.age = 21;                     // setter
  print(p.age);                   // 21
  print(p.isAdult());             // true
  print(p);                       // Abebe Kebede     (toString)
  print(Person.minAge);           // 0
}
```

Key points that are examined:

- **Implicit getters/setters.** Every field automatically gets a getter and a setter. `p.firstName` is really calling a getter. Only the one you write explicitly can validate (like `age` above).
- **Encapsulation in Dart is library-level.** There is no `private`/`protected` keyword. A name starting with `_` is private **to the file (library)** — even inside the same class file, and even from another class declared in the same file it is visible. Other files cannot see it.
- **Explicit getters** are written `Type get name => ...`; **setters** `set name(Type value) { ... }`. They are used like fields: `p.age = 5`, not `p.age(5)`.
- **`static`** members belong to the class (`Person.minAge`), not to instances. Static methods cannot use `this`.
- **All classes extend `Object`** implicitly, which provides `toString()`, `==`, `hashCode`, `runtimeType`.
- Dart has **no constructor overloading** and **no method overloading**: you cannot declare two constructors with the same name. Use **named constructors** or optional/named parameters.

### 9.2 Constructors, the full set

```dart
class Point {
  final int x;
  final int y;

  // 1. Generative constructor with shorthand
  Point(this.x, this.y);

  // 2. Named constructor — alternative way to build (no overloading needed)
  Point.origin() : x = 0, y = 0;

  // 2b. Named constructor redirecting to another constructor
  Point.origin2() : this(0, 0);

  // 3. Initializer list — run logic before the body
  Point.fromJson(Map<String, int> json)
      : x = json['x'] ?? 0,
        y = json['y'] ?? 0;

  // 4. const constructor — compile-time constant (all fields final)
  // (the main constructor can be const:)
  // const Point(this.x, this.y);

  // 5. Factory constructor — can return anything, including a cached instance
  factory Point.zero() => Point._cached;
  static final Point _cached = Point(0, 0);
}
```

| Constructor kind | Syntax | Use for |
|---|---|---|
| Generative | `Point(this.x, this.y);` | normal creation |
| Named | `Point.origin() : x = 0, y = 0;` | alternative creation paths |
| Initializer list | `: x = ..., y = ...` | compute/validate fields, call `super` |
| Redirecting | `Point.alias() : this(0, 0);` | alias for another constructor |
| `const` | `const Point(this.x, this.y);` | widgets and constants; `const Point(1, 2)` |
| `factory` | `factory Point.fromJson(...) { return ...; }` | caching, returning a subtype, parsing |

```dart
// const constructor in action
class Offset2 {
  final double dx, dy;
  const Offset2(this.dx, this.dy);
}
void main() {
  var a = const Offset2(1, 2);
  var b = const Offset2(1, 2);
  print(identical(a, b));   // true! the compiler reuses one constant object
}
```

::: why
Why do `const` constructors matter in Flutter? Because `const` widgets are canonicalised: `const Text('Hi')` is created once and reused, so rebuilding the parent passes the *same* widget instance and Flutter can skip that subtree entirely. A `const` constructor requires **all fields to be `final`** and the constructor body to be empty.
:::

### 9.3 Equality and `toString`

By default, `==` compares **identity** (same object). Two `Person('A')`s are not equal. Override `==` and `hashCode` together when you want value equality:

```dart
class Point {
  final int x, y;
  const Point(this.x, this.y);

  @override
  bool operator ==(Object other) =>
      other is Point && other.x == x && other.y == y;

  @override
  int get hashCode => Object.hash(x, y);   // equal objects MUST have equal hashCodes

  @override
  String toString() => 'Point($x, $y)';
}

void main() {
  print(Point(1, 2) == Point(1, 2));   // true  (value equality)
  print(const Point(1, 2) == const Point(1, 2)); // true (also identical)
  print(Point(1, 2));                  // Point(1, 2)
}
```

::: trap
In Flutter, if you do not override `==`, a rebuilt `Widget` with the same values is still a different object. Flutter's element matching does **not** use `==` — it uses `runtimeType` + `key` — so this rarely bites widgets, but it matters for model classes, `Set`s and `Map` keys.
:::

## 10. Inheritance, abstraction, interfaces and mixins

### 10.1 `extends` — inheritance

A **subclass** inherits all fields and methods of its **superclass**, can add new ones, and can **override** existing ones.

```dart
class Person {
  String firstName;
  String lastName;
  Person(this.firstName, this.lastName);
  String get fullName => '$firstName $lastName';
  @override
  String toString() => fullName;
}

class Student extends Person {
  String nickName;

  // super(...) forwards arguments to the parent constructor.
  // Constructors are NOT inherited — the subclass must call one.
  Student(super.firstName, super.lastName, this.nickName);

  @override
  String toString() => '${super.toString()}, aka $nickName';
}

void main() {
  var s = Student('Abebe', 'Kebede', 'Abe');
  print(s);            // Abebe Kebede, aka Abe
  print(s.fullName);   // Abebe Kebede  (inherited getter)
  print(s is Person);  // true  (a Student IS-A Person)
}
```

Rules:

- Dart allows **single inheritance**: one direct superclass only (`class A extends B`). No `extends C, D`.
- `super` refers to the parent: `super.toString()`, `super.firstName`, `super(...)` in the initializer list.
- **Constructors are not inherited.** The subclass declares its own and calls `super(...)`.
- `@override` is a hint to the compiler; it is optional but if the parent has no such member the analyzer warns you — always use it.
- A subclass can also call `super.method()` to reuse the parent's version.
- Every class implicitly extends `Object`, so every class already inherits `toString()`, `==`, `hashCode`.

### 10.2 Polymorphism

“The ability of an object to behave like another type” — a `Student` can be used anywhere a `Person` is expected, and the overridden method runs.

```dart
List<Person> people = [Person('A', 'B'), Student('C', 'D', 'Cee')];
for (final p in people) {
  print(p);   // calls each object's own toString: A B, then C D, aka Cee
}
```

The declared type is `Person`; the **runtime type** decides which `toString` runs. That is polymorphism, and it is why in Flutter a `Widget` variable can hold a `Container` or a `Text`.

### 10.3 Abstract classes and methods

An **abstract class** cannot be instantiated. It exists to be extended and to declare a contract: methods with no body that subclasses **must** implement.

```dart
abstract class Shape {
  final String name;
  Shape(this.name);

  double area();                    // abstract: no body, ends with ;

  void describe() => print('$name has area ${area()}');  // concrete method
}

class Circle extends Shape {
  final double radius;
  Circle(this.radius) : super('Circle');

  @override
  double area() => 3.14 * radius * radius;
}

class Rectangle extends Shape {
  final double w, h;
  Rectangle(this.w, this.h) : super('Rectangle');

  @override
  double area() => w * h;
}

void main() {
  // Shape s = Shape('x');   // ERROR: abstract classes can't be instantiated
  List<Shape> shapes = [Circle(2), Rectangle(3, 4)];
  for (final s in shapes) {
    s.describe();     // Circle has area 12.56 / Rectangle has area 12.0
  }
}
```

### 10.4 Interfaces: `implements`

Dart has **no `interface` keyword**. Instead **every class is implicitly an interface**: any class can be `implement`ed by another, which means “I promise to provide every public member of that class, but I write the code myself”.

```dart
class Printer {
  void printText(String s) => print('Printer: $s');
}

class FancyPrinter implements Printer {
  @override
  void printText(String s) => print('*** $s ***');   // must implement it
}

class LoudPrinter implements Printer {
  @override
  void printText(String s) => print(s.toUpperCase());
}
```

| | `extends` | `implements` | `with` (mixin) |
|---|---|---|---|
| Gives you the code? | **yes** (inherited) | **no** — you must write every member | **yes** (mixed in) |
| How many? | one class | many interfaces | many mixins |
| Relationship | “is a kind of” | “promises to behave like” | “adds behaviour” |
| Constructor inheritance | calls `super(...)` | none | none |

Using `implements` on a class also forces you to implement its fields as getters/setters. To define a pure contract, declare an abstract class and `implements` it.

### 10.5 Mixins: `with`

A **mixin** is a reusable bundle of methods you can add to a class without inheritance. It solves the “multiple inheritance” problem: one class can only `extend` one parent, but it can `with` several mixins.

```dart
mixin ProgrammingSkills {
  void code() => print('writing code...');
}

mixin ManagementSkills {
  void manage() => print('managing project...');
}

class SeniorDeveloper extends Person with ProgrammingSkills, ManagementSkills {
  SeniorDeveloper(super.firstName, super.lastName);
}

class JuniorDeveloper extends Person with ProgrammingSkills {
  JuniorDeveloper(super.firstName, super.lastName);
}

void main() {
  var s = SeniorDeveloper('Abebe', 'Kebede');
  s.code();      // writing code...
  s.manage();    // managing project...
  var j = JuniorDeveloper('Liya', 'T');
  j.code();      // writing code...  (same implementation, not duplicated)
}
```

Rules:

- A mixin is declared `mixin Name { ... }` (or `class Name` used as a mixin in older code).
- `class X extends Y with M1, M2` — mixins come after `extends`, in the order applied.
- **Order matters:** if two mixins define the same method, **the last one applied wins**. `with A, B` → `B`'s version is used.
- `mixin M on Base` restricts the mixin to classes that extend `Base` (`on` = “only usable on”).
- A mixin cannot declare a constructor.
- Inside a mixin, `super.method()` calls the next implementation in the chain — this is how Flutter's mixins cooperate.

::: why
Why does Flutter lean on mixins? Because a `State` class needs to be a `State<T>` **and** get extra capabilities. For example, an `AnimationController` needs a `TickerProvider`, which `SingleTickerProviderStateMixin` provides:
```dart
class _MyState extends State<MyWidget> with SingleTickerProviderStateMixin {
  late final AnimationController _c =
      AnimationController(vsync: this, duration: const Duration(seconds: 1));
  @override
  void dispose() { _c.dispose(); super.dispose(); }
}
```
The mixin adds `createTicker`, which the controller needs; no multiple inheritance required.
:::

### 10.6 Enums and a note on class modifiers

```dart
enum Status { loading, success, error }

void main() {
  Status s = Status.loading;
  print(s);            // Status.loading
  print(s.name);       // loading
  print(s.index);      // 0  (position in the enum)
  print(Status.values); // [Status.loading, Status.success, Status.error]
  switch (s) {
    case Status.loading: print('Loading...');
    case Status.success: print('Done');
    case Status.error:   print('Failed');
  }
}
```

An **enum** is a fixed set of named constants. Use `values` to list them (needed for dropdowns and `BottomNavigationBar` items), `.index` for positions.

Class modifiers (Dart 3) — know the names:

| Modifier | Effect |
|---|---|
| `final class` | cannot be extended or implemented outside its library |
| `base class` | can be extended but not implemented |
| `interface class` | can be implemented but not extended |
| `sealed class` | abstract + cannot be extended outside its library; enables exhaustive `switch` |
| `abstract class` | cannot be instantiated; may have abstract members |

### 10.7 Extension methods (a Flutter favourite)

Add a method to an existing type without changing it or subclassing:

```dart
extension StringCasing on String {
  String get capitalized => isEmpty ? this : '${this[0].toUpperCase()}${substring(1)}';
}

print('flutter'.capitalized);   // Flutter
```

Flutter uses this everywhere: `context.watch<T>()`, `context.read<T>()`, `'12'.isNumeric`, `Theme.of(context)`. When you see `context.read<Cart>()`, it is an extension method on `BuildContext` provided by Provider.

## 11. Asynchronous programming

This is the most important section for Part B. Read it twice, then run the examples.

### 11.1 Why async exists

Dart is **single-threaded**: all your Dart code runs on one thread with one call stack. If a piece of code blocks — waits for a file, a network response, or `sleep(2 seconds)` — the whole UI freezes: no animation, no scrolling, no response to taps.

```dart
import 'dart:io';

void longRunningOperation() {
  for (int i = 0; i < 5; i++) {
    sleep(const Duration(seconds: 1));   // BLOCKS the whole thread
    print('index: $i');
  }
}

void main() {
  print('start of long running operation');
  longRunningOperation();                // main waits here; UI would be frozen
  print('continuing main body');
  print('end of main');
}
```

Output is strictly sequential: the “continuing main body” line waits 5 seconds. In an app the screen would be frozen for those 5 seconds.

**Asynchronous** code says: “start the slow thing, and let the rest of the program continue; tell me when it's done”.

### 11.2 `Future<T>` — a value that will arrive later

```dart
Future<String> fetchUser() {
  return Future.delayed(const Duration(seconds: 2), () => 'Liya');
}
```

A `Future<String>` is a **box that will contain a `String` later** — or an error. It has three states: uncompleted, completed with a value, completed with an error.

Ways to create a Future:

```dart
Future.value(42);                                  // already completed with 42
Future.error(Exception('boom'));                   // already failed
Future.delayed(const Duration(seconds: 1), () => 'x');  // completes after a delay
Future(() => print('runs as an event'));           // runs the closure later (event queue)
Future.microtask(() => print('runs very soon'));   // runs as a microtask
```

### 11.3 `async` and `await`

- Mark the function **`async`** → it is allowed to use `await`, and it **always returns a `Future`** (if you declare `Future<T>` and return a `T`, Dart wraps it).
- **`await`** inside an `async` function pauses **that function** until the future completes, then gives you the value. The rest of the program (the event loop) keeps running.

```dart
Future<String> fetchUser() async {
  await Future.delayed(const Duration(seconds: 1));   // pause HERE, not the world
  return 'Liya';                                       // wrapped in Future<String>
}

Future<void> main() async {
  print('before');
  final user = await fetchUser();      // waits for the future, then continues
  print('user: $user');
  print('after');
}
```

```text
before
(user: Liya)   <- about 1 second later
after
```

Rules of syntax:

- `await` can only be used inside an `async` function. (Top-level code in `main` needs `async` too: `Future<void> main() async`.)
- An `async` function with no `await` still returns a Future.
- `void main()` can be `Future<void> main() async`.
- Skipping `await` gives you the **Future itself**, not the value: `print(fetchUser())` prints `Instance of 'Future<String>'`.

::: trap
`print(await fetchUser())` prints `Liya`. `print(fetchUser())` prints `Instance of 'Future<String>'`. Exam questions love to show one missing `await`.
:::

### 11.4 The event loop — exact output order

Dart's event loop has **two queues**:

1. the **microtask queue** (high priority, drained completely after each turn),
2. the **event queue** (timers, I/O, platform messages, `Future(...)` callbacks).

The rules, in order:

1. Run synchronous code from top to bottom until the call stack is empty.
2. Drain **every** microtask (in FIFO order; new microtasks created while draining run in the same drain).
3. Take **one** event from the event queue, run it.
4. Drain all microtasks again.
5. Repeat 3–4 forever.

And the mappings:

| Construct | Goes to | When it runs |
|---|---|---|
| `await` continuation (code after `await`) | **microtask** | after sync code, very soon |
| `Future.microtask(cb)` | **microtask** | same |
| `scheduleMicrotask(cb)` | **microtask** | same |
| `Future(cb)` | **event** queue | after all microtasks |
| `Future.delayed(Duration.zero, cb)` / `Timer` | **event** queue (timer) | after all microtasks |
| `Future.value(x).then(cb)` | the `then` callback is a **microtask** | after sync code |
| `.then` on an already-completed future | **microtask** | after sync code |

**Example 1 — verified output:**

```dart
import 'dart:async';

void main() {
  print('1');
  scheduleMicrotask(() => print('m1'));
  Future(() => print('e1'));
  Future.microtask(() => print('m2'));
  print('2');
}
```

```text
1
2
m1
m2
e1
```

Why: `1` and `2` are synchronous. Then the microtask queue holds `m1` and `m2` (in that order), and the event queue holds `e1`. Microtasks drain first, then the event.

**Example 2 — `await` is a microtask:**

```dart
Future<void> f() async {
  print('inside 1');
  await null;               // pauses f; continuation becomes a microtask
  print('inside 2');
}

void main() async {
  print('before');
  f();                      // not awaited: runs until its first await
  print('after');
}
```

```text
before
inside 1
after
inside 2
```

Why: `before` runs, `f()` starts synchronously and prints `inside 1`, hits `await`, schedules the rest as a microtask, returns to `main`, which prints `after`. When the sync code is done, the microtask prints `inside 2`.

**Example 3 — value future:**

```dart
void main() {
  print('start');
  Future.delayed(const Duration(milliseconds: 1), () => print('delayed'));
  Future.value(1).then((_) => print('value'));
  Future.microtask(() => print('micro'));
  print('end');
}
```
```text
start
end
value
micro
delayed
```
`value` and `micro` are both microtasks, queued in the order the code registers them (`then` first), and `delayed` is a timer event.

::: keyidea
**Sync first. Then all microtasks (FIFO). Then one event. Then microtasks again.**

When you see `await` → think **microtask**. When you see `Future(...)`, `Timer`, `Future.delayed` → think **event**. `Future.microtask` → microtask.
:::

### 11.5 Running things in parallel: `Future.wait`

`await` one after another is sequential. To start several slow operations **at the same time**, create all the futures first, then await them together:

```dart
Future<String> fetchUser() async {
  await Future.delayed(const Duration(milliseconds: 100));
  return 'Liya';
}
Future<int> fetchOrders() async {
  await Future.delayed(const Duration(milliseconds: 100));
  return 5;
}

Future<void> main() async {
  // Sequential: total ~200 ms
  final user = await fetchUser();
  final orders = await fetchOrders();
  print('$user $orders');

  // Concurrent: total ~100 ms
  final results = await Future.wait([fetchUser(), fetchOrders()]);
  print(results);              // [Liya, 5]  — in the order given, not completion order
}
```

::: trap
`Future.wait` returns the results **in the order of the input list**, even if the second future finishes first. And if any future fails, `Future.wait` fails with that error (unless you pass `eagerError: false`).
:::

### 11.6 Errors in async code

A thrown error inside an `async` function becomes a **failed Future** — it does not crash at the `throw` line; it surfaces where the future is awaited.

```dart
Future<String> fail() async {
  await Future.delayed(const Duration(milliseconds: 10));
  throw Exception('No Internet');
}

Future<void> main() async {
  try {
    final r = await fail();           // error arrives HERE
    print(r);
  } catch (e) {
    print('caught: $e');              // caught: Exception: No Internet
  } finally {
    print('done');                    // always runs
  }
}
```

The older `.then/.catchError/.whenComplete` style does the same thing:

```dart
Future.delayed(const Duration(milliseconds: 10), () => 'ok')
    .then((v) => print('then: $v'))
    .catchError((e) => print('error: $e'))
    .whenComplete(() => print('finished'));

fail()
    .then((v) => print('value: $v'))
    .catchError((e) => print('Error: $e'))
    .whenComplete(() => print('finished'));
```

**Which style should you write?** `async`/`await` with `try`/`catch` — it reads top to bottom. `.then` chains are common in older code and in exam snippets.

::: trap
An un-awaited failed future produces an “Unhandled Exception” in the console and can crash the isolate. Always `await` futures or attach `catchError`.
:::

### 11.7 Blocking vs non-blocking: `sleep` vs `Future.delayed`

```dart
import 'dart:io';
import 'dart:async';

// STILL BLOCKS: sleep() is synchronous
Future<void> bad() async {
  for (int i = 0; i < 5; i++) {
    sleep(const Duration(seconds: 1));     // thread stuck
    print('index: $i');
  }
}

// DOES NOT BLOCK: await yields to the event loop
Future<void> good() async {
  for (int i = 0; i < 5; i++) {
    await Future.delayed(const Duration(seconds: 1));   // thread free
    print('index: $i');
  }
}
```

Making a function `async` does **not** make its body non-blocking. Only `await` on an asynchronous operation releases the thread. `sleep()` blocks no matter what.

### 11.8 Streams — many values over time

A `Future` delivers **one** value (or error). A `Stream` delivers **zero or more** values over time.

```dart
Stream<int> countTo(int n) async* {     // async* = generator that yields
  for (var i = 1; i <= n; i++) {
    await Future.delayed(const Duration(milliseconds: 100));
    yield i;                            // deliver one value
  }
}

Future<void> main() async {
  await for (final n in countTo(3)) {   // consume like a loop
    print('got $n');                    // got 1, got 2, got 3 (100ms apart)
  }

  countTo(2).listen(
    (n) => print('listen $n'),
    onError: (e) => print('error $e'),
    onDone: () => print('done'),
  );
}
```

In Flutter you will use `StreamBuilder` (a widget that rebuilds on each stream event) and `StreamSubscription` (remember to `cancel()` in `dispose`).

### 11.9 Isolates — true parallelism (reading assignment)

- All code in one isolate runs on one thread.
- An **isolate** is an independent worker with its **own memory and its own event loop**; isolates do **not** share variables. They communicate only by **messages** (ports).
- Heavy CPU work (parsing a huge JSON, image processing, encryption) can freeze the UI even with `await`, because it never yields. Move it to an isolate.

```dart
import 'dart:isolate';

void worker(SendPort port) {
  port.send('hello from isolate');
}

Future<void> main() async {
  final receive = ReceivePort();
  await Isolate.spawn(worker, receive.sendPort);
  print(await receive.first);       // hello from isolate
}
```

In Flutter, the `compute()` function from `foundation` runs a function in a background isolate in one line. **Remember:** no shared memory, only messages — so send simple/serialisable data.

## 12. Common errors in Dart (Part C)

| Error / symptom | Cause | Fix |
|---|---|---|
| `A value of type 'String' can't be assigned to a variable of type 'int'` | wrong type, or `'5' + 5` mixing string and int | use `int.parse`, proper types |
| `The property 'length' can't be unconditionally accessed because the receiver can be 'null'` | using a nullable without handling null | check, `?.`, `??`, or `!` when truly non-null |
| `Null check operator used on a null value` (runtime) | `!` on something that is actually null | test first |
| `The late local variable 'x' is definitely unassigned` | `late` read before assignment | assign first; for fields use `initState` |
| `LateInitializationError` (runtime) | `late` field never initialised | initialise in `initState` or drop `late` |
| `NoSuchMethodError` (runtime) | `dynamic` call to a nonexistent method; null was not checked in old code | fix name/type; use static types |
| `RangeError (index): Invalid value` | list index out of range | check `length`, loop `< length` |
| `IntegerDivisionByZeroException` | `x ~/ 0` or `x % 0` | guard the divisor; `/` returns Infinity instead |
| `FormatException` | `int.parse('abc')` | use `tryParse` and handle `null` |
| `Compile error: The argument type 'void' can't be assigned...` | using the result of a `void` function | don't `print(voidFunction())` |
| `Unsupported operation: Cannot add to an unmodifiable list` | calling `add` on a `const` list | remove `const`, or use `final` |
| `TypeError: type 'Null' is not a subtype of type 'String'` | JSON/null value assigned to a non-nullable variable via `dynamic` | parse with null checks |
| `Multiple markers ... case ... is not exhaustive` | `switch` expression missing a case / no default `_` | add `_` or all enum values |

::: exam
In Part C you may be shown a **compile-time** error (something underlined in the IDE) or a **runtime** error (the app runs and throws). Say which kind it is. “Null safety” errors are compile-time — the code does not even build. `!` on null is runtime.
:::

## 13. Recap

::: recap
- **Why Dart:** OOP, C-style, AOT (release speed) + JIT (hot reload), sound null safety.
- **Comments:** `//`, `/* */`, `///` (docs on the declaration below).
- **Entry point:** `void main()`, optional `List<String> args`.
- **Variables:** `var`/typed (mutable), `final` (runtime constant, one assignment), `const` (compile-time, deeply immutable), `late` (promised), `dynamic` (unsafe).
- **Null safety:** `T?` nullable; `?.`, `??`, `??=`, `!`, promotion with `is`/`!= null`.
- **Types:** `int`, `double`, `num`, `String`, `bool`, `List`, `Map`, `Set`, `Runes`.
- **Operators:** `/` → double; `~/` → int; `%` non-negative; bitwise `& | ^ ~ << >>`; `is`/`is!`; `? :`; `??`; `..` cascade.
- **Flow:** if/else-if/else, ternary, switch (empty cases fall through, else `break`), switch expressions, `for`, `for-in`, `forEach`, `while`, `do-while`, `break`/`continue`/labels.
- **Functions:** positional, optional `[]`, named `{}`, `required`, defaults must be const; arrow `=>`; functions are objects; closures; typedef; tear-offs.
- **Imports:** `dart:`, `package:`, relative; `as`, `show`, `hide`; barrel `export`.
- **Classes:** fields, `this.x` constructors, named, initializer lists, `const`, `factory`, getters/setters, `static`, `_` library-private, `toString`, `==`/`hashCode`; no overloading.
- **Inheritance:** `extends` (single), `super`, `@override`, polymorphism; `abstract`; every class is an interface → `implements`; `mixin` + `with` (last wins, no constructors, `on`); enums.
- **Async:** single-threaded; `Future<T>`; `async`/`await`; order = **sync → microtasks → events**; `Future.wait` preserves input order; errors via `try/await/catch` or `.catchError`; `sleep` blocks, `await Future.delayed` does not; Streams = many values; Isolates = separate memory, messages only.
:::

## 14. Self-test

**Part B — predict the output.**

1.
```dart
void main() {
  int a = 7, b = 2;
  print(a / b);
  print(a ~/ b);
  print(a % b);
  print(-a % b);
}
```
2.
```dart
void main() {
  String? name;
  print(name ?? 'Guest');
  name ??= 'Liya';
  name ??= 'Other';
  print(name);
  print(name?.length);
}
```
3.
```dart
void main() {
  final list = [1, 2, 3];
  list.add(4);
  const fixed = [1, 2, 3];
  try {
    fixed.add(4);
  } catch (e) {
    print('caught');
  }
  print(list.length);
}
```
4.
```dart
void main() {
  for (var i = 0; i < 5; i++) {
    if (i.isEven) continue;
    if (i > 3) break;
    print(i);
  }
}
```
5.
```dart
int f(int a, [int b = 10]) => a * b;
void main() {
  print(f(2));
  print(f(2, 3));
}
```
6.
```dart
class A {
  String who() => 'A';
}
class B extends A {
  @override
  String who() => 'B';
}
void main() {
  A x = B();
  print(x.who());
  print(x is A);
  print(x is B);
}
```
7.
```dart
void main() async {
  print('1');
  Future(() => print('2'));
  await Future.value(0);
  print('3');
  Future.microtask(() => print('4'));
  print('5');
}
```
8.
```dart
Future<int> work() async {
  await Future.delayed(const Duration(milliseconds: 10));
  return 5;
}
void main() {
  print(work());
  work().then((v) => print(v + 1));
}
```

**Part C — find and fix the error.**

9.
```dart
void main() {
  String name;
  print(name.length);
}
```
10.
```dart
class User {
  final String name;
  User({this.name});
}
```
11.
```dart
void main() {
  var p = Person()
    p.name = 'A';
}
```
12.
```dart
Future<void> load() async {
  final data = await fetch();
  setState(() { _data = data; });
}
```
13.
```dart
mixin A { void hi() => print('A'); }
mixin B { void hi() => print('B'); }
class C with A, B {}
void main() => C().hi();
```
What prints? And how do you make it print `A`?

**Part E — write a test.**

14. Write two test cases for `int multiply(int a, int b) => a * b;` — one normal, one edge.

::: answer
**1.** `3.5`, `3`, `1`, `1`.
**2.** `Guest`, `Liya`, `4` (`name?.length` is `4`).
**3.** `caught`, then `4`. `final` list is mutable; the `const` list throws `UnsupportedError` at `add`, caught.
**4.** `1`, `3` (`0` is even → skipped; `1` printed; `2` skipped; `3` printed; `4` even skipped; loop ends at 5 — the `break` never fires).
**5.** `20`, `6`.
**6.** `B`, `true`, `true`. Runtime type decides the overridden method; a `B` is both a `B` and an `A`.
**7.** `1`, `3`, `5`, `4`, `2`.
   - `1` sync. `Future(() => ...)` → event queue.
   - `await Future.value(0)`: continuation scheduled as a microtask; `main` pauses.
   - Microtasks drain: the continuation prints `3`. It then registers `Future.microtask(4)` (microtask) and prints `5` synchronously.
   - Microtask `4` runs before the event queue.
   - Event `2` runs last.
**8.** `Instance of 'Future<int>'` first (printing the future object), then `6` (`.then` runs after the 10 ms work returns 5).
**9.** `String name;` is non-nullable and uninitialised. Make it `String? name;` or initialise it (`String name = 'Liya';`). Then `name.length` needs a null check (`name?.length`) if nullable.
**10.** A final field `name` must be initialised. With a nullable named parameter you cannot assign it to a non-nullable `final String` directly. Make it `required this.name` or `String? name`, e.g. `User({required this.name});`.
**11.** Missing semicolon after `Person()`, and no cascade `..`: write `var p = Person()..name = 'A';` (or two statements with `;`).
**12.** `setState` is a `State` method, not a top-level function, and it must not be called after an `await` without a `mounted` check. Inside a `State`: `if (!mounted) return; setState(() { _data = data; });` — or assign `_data = data;` without `setState` if `_data` is already in a `ChangeNotifier`/`ValueNotifier`. Also make sure `_data` and `fetch` exist.
**13.** `B` prints, because the last mixin in `with A, B` wins. To print `A`, write `class C with B, A {}`.
**14.**
```dart
import 'package:test/test.dart';

void main() {
  test('multiply returns the product of two positive numbers', () {
    expect(multiply(3, 4), 12);
    expect(multiply(2, 0), 0);
  });

  test('multiply handles negative numbers', () {
    expect(multiply(-3, 4), -12);
    expect(multiply(-3, -4), 12);
  });
}
```
:::

Next: **Book 4 — Using Common Widgets**, where all of this becomes a screen.
