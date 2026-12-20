---
title: "Past-Year Test — Full Paper, Worked Answers & Explanations"
subtitle: "The real past-year paper — 20 multiple-choice questions, 4 output snippets and a program-writing task — transcribed from the four photographed pages, with a verified answer key, compiler-checked outputs and a complete model program."
kicker: "Book 8 · Past-Year Test"
covermeta: |
  **Part I:** 20 multiple-choice questions (20 marks) · **Part II:** determine the output, 4 code snippets (10 marks) · **Part III:** program writing, 1 task (10 marks)<br>
  **Topics:** Dart basics (async/await, `final`, `=>`, `is`, collections, null safety, mixins) · Flutter (Hot Reload, `StatelessWidget`) · mobile computing foundations (handoff, GPS, cloud, mobile OS)<br>
  **Inside:** clean exam transcription · quick answer grid · explanation for every option · exact Dart compiler output · full runnable model program
coverbox: |
  Sit the paper first under exam conditions, then mark it with the explained key. The photographed copy contains handwritten answers and marks; they are not copied here and are not used as the answer key. Every Dart answer was checked by running Dart 3.13, and two badly worded questions are flagged clearly instead of being silently repeated.
boxhead: "How to use this book"
---

# Past-Year Test — Full Paper, Worked Answers & Explanations

This book is the **past-year test** transcribed from the four photographed pages, followed by a full answer key and teaching explanations. It follows the same pattern as the mock exams in Book 7: sit the paper first, then mark yourself and read why every wrong option is wrong.

## 0. How to use this past-year paper

| Part | Task | Questions | Marks | Suggested time |
|---|---|---|---|---|
| **Part I** | Multiple choice | 20 | 20 (1 each) | 20 minutes |
| **Part II** | Determine the output | 4 code snippets | 10 (2.5 each) | 15 minutes |
| **Part III** | Program writing | 1 Dart program | 10 | 25 minutes |
| **Total** | | 25 | **40** | **60 minutes** |

The paper itself prints **Part II — Determine the output [10 Pts.]** and **Part III — Program Writing [10 Pts.]**. The Part I score box on the cover of the photographed copy is out of 20, so each MCQ is worth one mark.

::: exam
**Sit the paper before reading the answers.** Close this book after Part III, write your MCQ letters on paper, and write out the outputs and program by hand or in a Dart file. Then mark with the key in Part I and the worked solutions in Part II and Part III. A question you got right by guessing is worth re-reading as much as one you missed.
:::

::: note
**About this transcription.** Spelling, option order and wording are kept as printed on the paper; only line-wrapping and spacing have been tidied. Two questions have wording problems — **Q12** and **Q14** — flagged in the answer key with the exam key and the correct networking facts. Everything else is unambiguous.
:::

## Part I — Multiple Choice Questions

*Instruction: For each question, choose the best answer from the choices given and put the letter of your choice in the space provided.*

**1.** The await keyword works in  
**a.** sync function only  
**b.** async function only  
**c.** both async and sync function  
**d.** none of the above

**2.** Which command is used to run dart file "technologychannel.dart"?  
**a.** dart technologychannel.dart  
**b.** run technologychannel.dart  
**c.** d technologychannel.dart  
**d.** start technologychannel.dart

**3.** Which of the following is not a feature of Dart programming language?  
**a.** Multithreading  
**b.** Asynchronous programming support  
**c.** Garbage collection  
**d.** Functional programming support

**4.** What is the purpose of the "final" keyword in Dart?  
**a.** To define a variable that can be accessed from any scope  
**b.** To define a constant variable  
**c.** To define a variable that cannot be changed after its initial assignment  
**d.** To define a variable that can only be accessed within its scope

**5.** What is the purpose of the "async" keyword in Dart?  
**a.** To define a function that can be run concurrently with other functions  
**b.** To define a function that returns a Future  
**c.** To define a function that can be run in a separate isolate  
**d.** To define a function that can be run in a separate thread

**6.** What does the '=> ' syntax represent in Dart?  
**a.** A lambda operator.  
**b.** An equality check.  
**c.** The fat arrow syntax for defining functions or expressions.  
**d.** A comment.

**7.** What is the purpose of the 'async' and 'await' keywords in Dart?  
**a.** To define constants.  
**b.** To create a new object.  
**c.** To check for null values.  
**d.** To handle asynchronous operations and wait for the result.

**8.** What is the purpose of the 'is' keyword in Dart?  
**a.** To compare two objects for equality.  
**b.** To create a new instance of a class.  
**c.** To define a constant value.  
**d.** To check the type of an object.

**9.** The process of transferring a mobile station from one base station to another is  
**a.** Hand off  
**b.** Transferring  
**c.** Roaming  
**d.** Forward channel

**10.** High availability is the basic characteristics of  
**a.** Personal computing  
**b.** Pervasive computing  
**c.** Distributed computing  
**d.** Mobile computing

**11.** The system of satellites that circle the earth and can determine any position is known as:  
**a.** Trilateration  
**b.** GPS  
**c.** Triangulation  
**d.** receiver

**12.** All are challenges behind mobile software development, except  
**a.** Sensors  
**b.** Input methods  
**c.** Screen size  
**d.** Security  
**e.** None of the above

**13.** A student is browsing the Internet from his/her home, accessing different sites, downloading files, uploading short videos on social media, etc... What is computing is he/she doing  
**a.** Personal  
**b.** Cloud  
**c.** Distributed  
**d.** Parallel

**14.** One of the following is true  
**a.** Mobile networks have low bandwidth variability  
**b.** Wired networks have low bandwidth  
**c.** Mobile networks require proximity  
**d.** Mobile networks have low delay

**15.** Which initialization is true in map?  
**a.** `Map user_map={'User1':23,'User2':27,'User3':25};`  
**b.** `Map user_map={'User1';23,'User2'27,'User3'25};`  
**c.** Both A & B  
**d.** None of above

**16.** The major functionality of mobile OS is  
**a.** Provide user interface  
**b.** Manage CPU time  
**c.** Without the need for device drivers, manage sensors  
**d.** a and b  
**e.** All of the above

**17.** Unlike other programming languages Dart doesn't support ................  
**a.** arrays  
**b.** classes  
**c.** interfaces  
**d.** object-oriented

**18.** Which of the following option is used to represent a collection of objects in Dart?  
**a.** Lists and Maps  
**b.** String  
**c.** Numbers  
**d.** Booleans

**19.** What is hot reload in Flutter?  
**a.** A feature that provides real-time analytics for the app  
**b.** A feature that allows developers to see the changes they make to the code in real-time  
**c.** A feature that automatically saves code changes as they are made  
**d.** A feature that optimizes the performance of the app

**20.** What is the purpose of the StatelessWidget in Flutter?  
**a.** To build a widget tree that does not depend on any mutable state  
**b.** To build a widget tree based on the state of a future  
**c.** To manage the state of the application  
**d.** To create a new widget

## Part II — Determine the Output [10 Pts.]

*Write the exact output produced by each snippet, or state clearly why it produces no output.*

**1.**

```dart
void main()
{
    List? list1 = List.filled(3, null, growable: false);
    list1[0] = 'Mobile';
    list1[1] = App;
    print(list1);
    print(list1[2]);
}
```

**2.**

```dart
int counter = 0;
while (counter < 5) {
  counter++;
  if (counter == 4) {
    break;
  } else if (counter == 2) {
    continue;
  }
  print(counter);
}
```

**3.**

```dart
int a;
a ??= 11;
print(a);
a ??= 5;
print(a);
```

**4.**

```dart
Future<void> fetch() {
  return Future.delayed(const Duration(seconds: 2), () => print('Basic user'));
}

void main() {
  fetch();
  print('Fetching data...');
}
```

## Part III — Program Writing [10 Pts.]

**1.** You have the following class:

- **Person** class with **speak** method
- **Walk** class with **walk** method, and
- **Running** class with **run** method

Every method displays the purpose that reflects its method name, for example, speak method does "speaking".

You have a **student** class that inherits from all the above classes overriding their methods.

Write a Dart program that implements the above functionality along with the **main** method to create and initialize a student class.

## Answer key — Part I

::: answer
**Quick mark grid (20 marks — 1 mark each)**

| Q | Ans | Q | Ans | Q | Ans | Q | Ans |
|---|---|---|---|---|---|---|---|
| 1 | **B** | 6 | **C** | 11 | **B** | 16 | **D** |
| 2 | **A** | 7 | **D** | 12 | **A** | 17 | **C** |
| 3 | **A** | 8 | **D** | 13 | **B** | 18 | **A** |
| 4 | **C** | 9 | **A** | 14 | **D** | 19 | **B** |
| 5 | **B** | 10 | **C** | 15 | **A** | 20 | **A** |

**Q12** and **Q14** are flawed as printed — see their explanations. **Q5** also has a wording trap: the expected exam key is **B** (returns a Future), not the loose concurrency wording in A.
:::

### Part I — explanations

**1. B — async function only.** `await` pauses the current `async` function until the `Future` it is waiting on completes, then resumes with that value. A normal (synchronous) function cannot use `await`: writing it there is a compile error. An `async` function still starts running synchronously until its first `await`, then returns a `Future` to its caller.

**2. A — `dart technologychannel.dart`.** The `dart` command-line tool runs a Dart source file directly (JIT mode), for example `dart run bin/main.dart`. `dart technologychannel.dart` is shorthand for a simple script. `run`, `d` and `start` are not the `dart` subcommands shown here (`dart run` exists, but `run technologychannel.dart` alone is not a shell command).

**3. A — Multithreading.** Dart does not offer traditional shared-memory threads like Java or C++. Each Dart isolate has its own memory and single-threaded event loop; concurrency comes from the event loop (`async`/`await`, `Future`, `Stream`) and parallelism from separate isolates. Asynchronous programming support, garbage collection and functional-style features (first-class functions, closures, `=>`) are all Dart features.

**4. C — To define a variable that cannot be changed after its initial assignment.** `final` declares a single-assignment variable: it must be assigned once, and after that it is read-only. The value can be computed at runtime (`final stamp = DateTime.now();`), so `final` is not the same as `const`, which requires a compile-time constant (option B is the classic distractor). `final` says nothing about scope: local variables are block-scoped whether or not they are `final`.

**5. B — To define a function that returns a Future.** Adding `async` to a function makes it asynchronous: the function returns a `Future` (or a `Stream` with `async*`), its return value is wrapped in that `Future`, and its body may use `await`. Option A describes the *effect* loosely — an `async` function does not block while awaiting, so other code can run on the event loop — but Dart's `async` does not run the function concurrently on another thread, and the exam key is the precise “returns a Future”. Options C and D describe isolates/threads, which `async` does not create.

**6. C — The fat arrow syntax for defining functions or expressions.** `=>` is Dart's fat arrow: `int square(int x) => x * x;` is shorthand for `int square(int x) { return x * x; }`. It returns the value of a single expression and is also used for short lambdas such as `(item) => item.length`. It is not an equality check (`==`) and not a comment (`//`, `/* */`).

**7. D — To handle asynchronous operations and wait for the result.** `async` marks a function as asynchronous; `await` waits for a `Future` inside it and gives you the completed value (or throws its error). The point is to write asynchronous code that reads like synchronous code without blocking the UI thread. They do not define constants, create objects or check for `null`.

**8. D — To check the type of an object.** `is` is Dart's type-test operator: `if (value is String)` is `true` when `value` is a `String` (or a subtype), and the compiler promotes the variable's type inside that branch. Its negation is `is!`. Equality uses `==`, creating an instance uses a constructor (`new` is optional), and compile-time constants use `const`.

**9. A — Hand off.** Handoff (also called handover) is the transfer of an active mobile station (phone) from one base station/cell to another while a call or data session continues — for example, when you move between cells and the network switches your connection so the call does not drop. **Roaming** is broader: using a visited network outside your home network. A **forward channel** is the downlink from base station to mobile.

**10. C — Distributed computing.** Distributed computing spreads work across multiple independent computers that communicate over a network. Because another machine can take over if one fails, **high availability**, fault tolerance and scalability are its classic characteristics. Personal computing is one user on one machine; pervasive computing embeds many small devices in everyday life; mobile computing emphasises mobility and wireless connectivity.

**11. B — GPS.** GPS (Global Positioning System) is the satellite constellation that circles the Earth and lets a receiver determine its position anywhere on the planet. The receiver measures signal travel times from several satellites and uses **trilateration** to compute its coordinates. *Trilateration* is the position-finding technique (using distances), *triangulation* uses angles, and a *receiver* is the device that listens to the satellites — none of those names the whole satellite system.

**12. A — Sensors (exam key).** Screen size, input methods and security are the classic constraints behind mobile software development: small screens, awkward touch keyboards and untrusted networks/devices shape every design decision. Sensors are a phone capability that apps *use*, so this paper treats them as the exception. **Wording note:** sensors can also be a challenge in practice (many sensor types, permissions, calibration, battery drain), so “e. None of the above” is arguable if your lecturer counts sensor handling as a challenge. For this paper the expected answer is **A**.

**13. B — Cloud.** Browsing websites, downloading files and uploading videos to social media from home means the student is using services, storage and applications hosted in data centres and delivered over the Internet — cloud computing. It is not purely personal computing (work is done on remote servers, not just the local PC), distributed computing (that describes how one application is built across machines) or parallel computing (that means solving one task simultaneously on many processors).

**14. D — Mobile networks have low delay (exam key — wording problem flagged).** The photographed script's marking ticks **D**, so that is the answer to give for this paper. Be careful with the real networking facts, however: in the standard wired-versus-mobile comparison, **wired** networks have high bandwidth, low delay and low bandwidth variability, while **mobile/cellular** networks have less bandwidth, higher delay and much more variability. As printed, **A** is false (mobile bandwidth varies a lot), **B** is false (wired bandwidth is high), **C** is false for cellular networks (they cover kilometres; only short-range wireless technologies require proximity), and **D** is the reverse of the usual table. Treat it as a flawed/typo question: know the paper's key **D**, and know the real comparison in the table below.

| Property | Wired network | Mobile/cellular network |
|---|---|---|
| Bandwidth | High | Lower than wired; shared with users in the cell |
| Delay (latency) | Low | Higher and more variable |
| Bandwidth variability | Low | High — signal, distance and load change constantly |
| Proximity needed? | No — cable connects the endpoints | No — cellular base stations cover kilometres |
| Security | Physical access helps | Radio links need encryption and authentication |

**15. A.** Dart map literals put a **colon** between each key and value and a **comma** between pairs: `{'User1': 23, 'User2': 27, 'User3': 25}`. In option **B** the colons are missing/semicolons replace commas and the quotes are misplaced, so it is not valid Dart. `Map user_map = {...};` is valid (with type arguments optional), so **A** is the only correct initialization.

**16. D — a and b.** A mobile OS provides the user interface and manages CPU time (scheduling processes/threads) and memory, among other jobs. Option **c** is wrong because an OS does **not** manage sensors “without device drivers”: the kernel talks to hardware through drivers/HAL, and sensor access is provided on top of them. Since c is false, “all of the above” is also false; the correct pair is **a and b**.

**17. C — interfaces.** Unlike Java or C#, Dart has no `interface` keyword. Instead every class implicitly defines an interface, and another class can implement it with `implements` (or you can use an `abstract class` as an interface). Dart does have arrays (the `List` type and typed lists), classes and full object-oriented features. So “Dart doesn't support interfaces” means the dedicated language keyword/declaration, not the concept.

**18. A — Lists and Maps.** `List` is an ordered collection of objects (for example `[1, 2, 3]` or `['a', 'b']`) and `Map` is a collection of key-value pairs (for example `{'name': 'Hana', 'age': 20}`). `String`, numbers and `Booleans` are single values, not collections of objects.

**19. B — A feature that allows developers to see the changes they make to the code in real-time.** Hot Reload injects updated Dart code into the running app (JIT), rebuilds the widget tree and shows the change in about a second while preserving the app's state. It is not analytics, an autosave feature or a performance optimizer. Remember the pair: **Hot Reload** keeps state and re-runs `build()`; **Hot Restart** restarts from `main()` and loses state.

**20. A — To build a widget tree that does not depend on any mutable state.** A `StatelessWidget` is immutable: its `build()` output depends only on its constructor fields and inherited widgets/context, so it has no internal mutable state to change. When its parent rebuilds with a new configuration, Flutter creates a new instance and rebuilds its UI. Stateful widgets hold mutable state; `FutureBuilder` rebuilds from a `Future`'s snapshot; managing app state is done with a state object/Provider/ChangeNotifier, not by `StatelessWidget`.

## Answer key — Part II

### Snippet 1 — the `App` without quotes

**As written: compile-time error, no output.**

```text
Error: Undefined name 'App'.
  list1[1] = App;
             ^^^
```

**Why.** Dart is statically typed and checks every expression before the program runs, so nothing prints. `App` is not a declared variable and it is not in quotes; the author clearly meant the string `'App'`. Also check the type of the list: `List? list1 = List.filled(3, null, growable: false);` creates a fixed-length list of three `null`s. The local variable is immediately promoted to the non-null `List` after its non-null initializer, so `list1[0]` is accepted; the list elements themselves are dynamic/nullable here. `growable: false` means the length stays 3 — you can replace existing elements, but you cannot `add` or `remove`.

**Corrected and runnable.**

```dart
void main() {
  List? list1 = List.filled(3, null, growable: false);
  list1[0] = 'Mobile';
  list1[1] = 'App'; // quotes fix the undefined name
  print(list1);
  print(list1[2]);
}
```

```text
[Mobile, App, null]
null
```

The first `print` shows the whole list (index 0 is `Mobile`, index 1 is `App`, index 2 was never assigned so it is still `null`); the second prints index 2 on its own line. If you wanted a list that can only hold strings and may be null, write `List<String?> list1 = List<String?>.filled(3, null);`.

### Snippet 2 — `continue`, `break` and the loop counter

**Output.**

```text
1
3
```

**Trace.**

| Iteration | `counter++` makes | Branch taken | Printed |
|---|---|---|---|
| 1 | 1 | neither `== 4` nor `== 2` | `1` |
| 2 | 2 | `counter == 2` → `continue` | nothing |
| 3 | 3 | neither condition | `3` |
| 4 | 4 | `counter == 4` → `break` | nothing — loop exits |

`continue` jumps to the next evaluation of the `while` condition, skipping the rest of the body (so 2 is never printed). `break` exits the loop completely (so 4 is never printed, and 5 is never reached). `counter` ends at 4 and the loop stops; the program prints `1` on one line and `3` on the next.

### Snippet 3 — `??=` on an uninitialized non-nullable `int`

**As written: compile-time error, no output.**

```text
Error: Non-nullable variable 'a' must be assigned before it can be used.
  a ??= 11;
  ^
```

**Why.** `int a;` declares a non-nullable variable that must be definitely assigned before it is read. The null-aware assignment `a ??= 11` first **reads** `a` to check whether it is `null`, which is illegal while `a` is unassigned — so the compiler rejects the program. The snippet only makes sense if `a` is nullable (`int? a;`) or assigned a value first.

**Corrected to the intended nullable version.**

```dart
void main() {
  int? a; // nullable and starts as null
  a ??= 11;
  print(a);
  a ??= 5;
  print(a);
}
```

```text
11
11
```

`??=` means “assign only if the left side is currently `null`”. The first `a ??= 11` sees `null` and stores `11`, so the first print shows `11`. The second `a ??= 5` sees `11` (not `null`) and leaves it alone, so the second print also shows `11`. (With `int a = 0;`, both prints would be `0` because `0` is not `null`.)

### Snippet 4 — ordering of synchronous code and `Future.delayed`

**Output (the second line appears about 2 seconds after the first).**

```text
Fetching data...
Basic user
```

**Why.** `fetch()` returns a `Future` created by `Future.delayed(...)`, which schedules the callback to run after two seconds and returns immediately. `main()` calls `fetch()` **without `await`** (and `main` itself is not `async`), so the pending timer is put on the event loop and execution continues to the next statement. That synchronous `print('Fetching data...')` runs immediately. Then `main` returns; the Dart event loop stays alive for the timer, and two seconds later the delayed callback runs `() => print('Basic user')`.

If you want the message first, `main` must wait for the `Future`:

```dart
Future<void> fetch() async {
  await Future.delayed(const Duration(seconds: 2));
  print('Basic user');
}

Future<void> main() async {
  await fetch(); // wait until fetch finishes
  print('Fetching data...');
}
```

```text
Basic user
Fetching data...
```

The rule to remember: **synchronous code runs first, in order; `await` only pauses inside an `async` function and only if the caller actually awaits (or chains `.then`) the returned Future.**

## Answer key — Part III

### What the task is testing

There are two parts: **OOP design** (a `Person` base class, reusable `Walk` and `Running` behaviour, and a `Student` that has all of it while overriding every method) and a **`main()`** that creates and initializes a `Student` and demonstrates the methods. Every method must display its purpose — `speak` prints something about speaking, `walk` about walking, `run` about running.

::: trap
**Dart is single-inheritance.** A class can `extends` only **one** class. Writing `class Student extends Person, Walk, Running` is a syntax error, and writing `class Student extends Person with Walk, Running` fails as well if `Walk` and `Running` are declared as ordinary `class` declarations: Dart reports `The class 'Walk' can't be used as a mixin because it isn't a mixin class nor a mixin.` To inherit reusable behaviour from more than one type in Dart, declare the reusable types as `mixin` (or, in Dart 3, `mixin class`) and mix them in with `with`. Order matters: the last mixin wins if two mixins define the same method, and `Student`'s own overrides beat all of them.
:::

### Model solution (verified with Dart 3.13)

```dart
// Base class
class Person {
  void speak() {
    print('Person is speaking.');
  }
}

// Mixins supply reusable behaviour that classes can mix in with `with`.
mixin Walk {
  void walk() {
    print('Walking: the purpose of walk().');
  }
}

mixin Running {
  void run() {
    print('Running: the purpose of run().');
  }
}

// Student inherits from Person and mixes in Walk and Running,
// overriding all three methods with student-specific messages.
class Student extends Person with Walk, Running {
  final String name;
  final String id;

  Student(this.name, this.id); // initialize a Student

  @override
  void speak() {
    print('Student $name ($id) is speaking.');
  }

  @override
  void walk() {
    print('Student $name ($id) is walking.');
  }

  @override
  void run() {
    print('Student $name ($id) is running.');
  }
}

void main() {
  // create and initialize a student
  var student = Student('Hana', 'CS-2026-041');
  print('Created student: ${student.name} (${student.id})');

  // call the overridden methods
  student.speak(); // speaking
  student.walk();  // walking
  student.run();   // running
}
```

**Output.**

```text
Created student: Hana (CS-2026-041)
Student Hana (CS-2026-041) is speaking.
Student Hana (CS-2026-041) is walking.
Student Hana (CS-2026-041) is running.
```

### How it works

- **`class Person`** is the superclass. Its `speak()` method prints a message whose purpose matches its name.
- **`mixin Walk` and `mixin Running`** are mixins, not subclasses. A `mixin` is a reusable bundle of methods and fields that can be mixed into any class with `with`; it cannot be instantiated on its own. This is how `Student` “inherits from all three” without illegal multiple inheritance.
- **`class Student extends Person with Walk, Running`** builds a linear chain: `Object → Person → Walk → Running → Student`. `Student` gets `speak`, `walk` and `run`, and its own **`@override`** versions replace all three so the output identifies the student. `@override` is optional for the compiler when signatures match, but it documents the intent and catches typos.
- **Constructor `Student(this.name, this.id);`** initializes the two fields when `Student('Hana', 'CS-2026-041')` is constructed. `main()` creates the object and calls each method once.
- **If the question insists that `Walk` and `Running` stay `class` declarations**, Dart 3 allows `mixin class Walk { ... }`: it can be used both as a class and as a mixin. The `mixin` version above is the standard, idiomatic answer.

**Alternative using the Dart 3 `mixin class` form.**

```dart
class Person {
  void speak() => print('Person is speaking.');
}

mixin class Walk {
  void walk() => print('Walk: walking.');
}

mixin class Running {
  void run() => print('Running: running.');
}

class Student extends Person with Walk, Running {
  final String name;
  Student(this.name);

  @override
  void speak() => print('$name is speaking.');
  @override
  void walk() => print('$name is walking.');
  @override
  void run() => print('$name is running.');
}

void main() {
  var s = Student('Hana');
  s.speak();
  s.walk();
  s.run();
}
```

### Common mistakes to avoid

- **Writing `class Student extends Person with Walk, Running` while `Walk`/`Running` are plain `class`** — compile error; make them `mixin` (or `mixin class`).
- **Trying `extends Person, Walk, Running`** — Dart allows only one superclass; use `with` for the mixins.
- **Creating separate `Person()`, `Walk()` and `Running()` objects in `main`** — that does not create a `Student` and does not demonstrate inheritance or overriding. Create one `Student` object and call its methods.
- **Forgetting the overrides** — the program still runs, but it prints the base/mixin messages instead of `Student`-specific ones, losing marks for “overriding their methods”.
- **Forgetting to print anything** — each method must actually display its purpose; a method that only returns a string does not satisfy “displays”.

### Marking guide (10 marks)

| Requirement | Marks |
|---|---|
| `Person`, `Walk` and `Running` each define their method printing a purpose matching the name | 3 |
| `Student` correctly inherits all behaviour (`extends Person with Walk, Running` with valid mixin declarations) | 2 |
| `Student` overrides `speak`, `walk` and `run` | 3 |
| Fields initialized through a constructor | 1 |
| `main()` creates/initializes a `Student` and calls the methods | 1 |
| **Total** | **10** |

## Final checklist

::: checklist
- [ ] I can name the part of a Dart program where `await` is allowed (`async` functions) and explain what `async` returns (`Future`).
- [ ] I can explain `final` vs `const` and why `final` is not the same as “constant at compile time”.
- [ ] I can say what `=>`, `is` and `??=` do and give a one-line example of each.
- [ ] I can read a `while` loop with `continue`/`break` and list every printed value in order.
- [ ] I can spot an uninitialized non-nullable variable and fix it with `int?` (or an initial value).
- [ ] I can predict print order for synchronous code mixed with an un-awaited `Future.delayed`.
- [ ] I can explain why Dart needs `mixin`/`with` for a `Student` that gets behaviour from `Person`, `Walk` and `Running`.
- [ ] I can write the `Student` program from memory, including constructor, overrides and `main()`.
- [ ] I know the mobile computing definitions from Q9–Q16 and the wording caveats on Q12 and Q14.
:::
