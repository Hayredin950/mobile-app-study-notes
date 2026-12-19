---
title: "Chapter 3 — Learning Dart Basics"
subtitle: "Comments, variables, null safety, operators, flow, functions, imports, classes, inheritance, mixins and asynchronous programming — explained from zero, with every tricky output verified by running it."
kicker: "Book 3 · Chapter 3"
covermeta: |
  **Exam topics:** why Dart · commenting code · referencing & declaring variables · operators · flow statements · functions · import packages · using classes · inheritance · mixins · asynchronous programming<br>
  **Paper parts:** B (predict output — biggest source of questions), C (find the error), D (complete code), E (test a function)
coverbox: |
  This is the longest book because every Part B question about Dart comes from here. Read it with a Dart file open: type each example, run it with `dart run file.dart`, and check the real output before reading ours.
boxhead: "How to use this book"
---

# Chapter 3 — Learning Dart Basics

Dart is Flutter's language. You cannot write a widget without writing Dart, and Part B of the exam (25 %) is mostly “what does this Dart program print?”. This book starts from `main()` and ends at `async`/`await`.

::: note
You can run every example without Flutter: save it as `test.dart` and run `dart run test.dart` in the terminal. (Flutter imports are the only things that need a full Flutter project.) Do this — reading code is not learning to code.
:::

## 1. What the exam asks from this chapter

| Topic | Typical question | Part |
|---|---|---|
| Why Dart | 2–3 sentences: AOT/JIT, no bridge, object-oriented | A |
| Commenting | Which comment type is this? Why comment? | A, B |
| Variables & types | Predict `print` of int/double/String/bool/List/Map; `final` vs `const` vs `var` | B, C |
| Null safety | Which line fails to compile? What prints with `?`, `!`, `??`, `??=`? | B, C |
| Operators | `~/`, `%`, `??`, `? :`, `..`, `is`, bitwise | B |
| Flow | Output of `if/switch/for/while/do-while` | B |
| Functions | Positional/named/optional/required parameters; output | B, D |
| Imports | `package:` vs relative vs `dart:` | A, C |
| Classes | Getters/setters, constructors, `toString`, private `_` | B, D |
| Inheritance | `extends`, `super`, `@override`, abstract | B, C |
| Mixins | `with`, order, why Flutter uses them (`TickerProviderStateMixin`) | A, B, D |
| Async | Exact output order of `print`/`Future`/`async`/`await`, `Future.wait`, errors | **B** (very high value) |

## 2. Why Dart?

::: def
**Why Dart?** Dart is a modern, object-oriented language with C-style syntax that is designed for UI development. It can be **AOT-compiled** to native machine code for fast release builds and **JIT-compiled** for fast development, which is what makes Flutter's Hot Reload possible. Because Flutter draws its own UI, Dart needs no JavaScript bridge or markup language to build interfaces.
:::

Four facts worth remembering:

| Feature | Benefit to Flutter |
|---|---|
| **AOT** (Ahead-Of-Time) compilation | release apps run as native machine code — fast start-up, 60/120 fps, no interpreter |
| **JIT** (Just-In-Time) compilation | debug apps can accept new code while running → **Hot Reload** |
| **Sound null safety** | the compiler stops you from using a value that might be `null`, so entire classes of crash never reach users |
| **Object-oriented** | everything is an object; classes, inheritance, mixins and interfaces model widgets naturally |

(Sound null safety is explained in §4.3 — it is the most examinable Dart feature.)

## 3. Your first Dart program

### 3.1 Comments — three kinds

Comments are notes for humans; Dart ignores them. Their job is readability and explaining *why* code exists.

```dart
// 1. Single-line comment — to the end of the line

/* 2. Multi-line comment
   spans several lines */

/// 3. Documentation comment — attaches to the declaration below it.
/// Shows up in IDE tooltips and generated docs.
///
/// Returns the sum of [a] and [b].
int add(int a, int b) => a + b;
```

| Kind | Syntax | Best for |
|---|---|---|
| Single-line | `// ...` | short explanation next to code |
| Multi-line | `/* ... */` | temporarily disabling a block, long notes |
| Documentation | `/// ...` | documenting public classes/functions; supports `[links]` and markdown |

::: memory
**One slash to note, slash-star to block, three slashes to document.**
:::

::: trap
`///` documents **the declaration that follows it**. A doc comment floating in the middle of a function does nothing useful. Also, do not state what the code literally does (`// increments i`); explain **why**.
:::

### 3.2 `main()` — the entry point

Every Dart program starts at a top-level function called `main`. It returns `void` (nothing) and optionally receives command-line arguments as a `List<String>`.

```dart
// Form 1: block body
void main() {
  print('Hello, Dart');
}

// Form 2: arrow body (single expression)
void main() => print('Hello, Dart');

// Form 3: with command-line arguments
void main(List<String> args) {
  print('args: $args');
}
```

- **Why `void`?** Because there is nobody to return a value to — the runtime calls `main` and ignores its result.
- **Why `List<String> args`?** So `dart run app.dart one two` gives you `['one', 'two']`.
- The type is `List<String>`, not `List<Strings>` (the course slide has a typo there).

`print()` writes a line to the console (with a newline). In Flutter it appears in the debug console / `flutter logs`.

### 3.3 String interpolation

You can put any Dart expression inside a string with `$`:

```dart
String name = 'Liya';
int age = 20;

print('Name: $name');            // simple variable -> Name: Liya
print('Age: ${age + 1}');        // expression needs braces -> Age: 21
print('$name is $age');          // Name is 20
print('Price: \$${age}');        // \$ prints a literal dollar sign -> Price: $20
```

::: memory
**`$name` for a name; `${anything}` for anything else.**
:::

## 4. Variables

### 4.1 What a variable is

A variable is a **named box in memory that holds a reference to a value**. In Dart every variable also has a declared or inferred **type**, and once the type is fixed it cannot hold a different type.

```dart
int count = 0;          // type int,    name count, value 0
String city = 'Addis';  // type String, name city,  value 'Addis'
count = 1;              // OK: still an int
// count = 'one';       // ERROR: A value of type 'String' can't be assigned to a variable of type 'int'
```

### 4.2 Declaring a variable — `var`, explicit type, `final`, `const`, `late`, `dynamic`

```dart
var x = 10;              // type INFERRED from the value -> int
x = 20;                  // fine, still an int
// x = 'text';           // ERROR: x is already an int

int y = 10;              // type written explicitly
final z = 30;            // assigned once, never changes
const k = 40;            // compile-time constant
late final w = 50;       // assigned once, later (at runtime)
dynamic d = 'anything';  // type checked only at runtime — avoid
```

| Keyword | Type known? | Reassignable? | When is the value set? | Use for |
|---|---|---|---|---|
| `var` / `Type` | yes (inferred or written) | yes | any time | normal variables |
| `final` | yes | **no (once)** | **runtime** (can come from user/API) | values computed at runtime, widget fields |
| `const` | yes | no | **compile time** (must be a constant expression) | values known while writing code, `const` widgets |
| `late` | yes | with `final` no; without `final` yes | promised before first read | non-nullable fields set later (`initState`) |
| `dynamic` | **no** | yes | runtime | rare/JSON; loses type safety |

::: keyidea
`final` = **value is set when the program runs**, once. `const` = **value is known before the program runs**, and it is deeply constant (a `const` list cannot even be modified). Every `const` is also `final`, but not the reverse.
:::

```dart
final DateTime now = DateTime.now();   // OK: runtime value
// const DateTime t = DateTime.now();  // ERROR: not a compile-time constant
const int maxItems = 20;               // OK
final int maxItems2 = 20;              // also OK (just less strict)
```

```dart
const list1 = [1, 2, 3];   // compile-time constant list
// list1.add(4);            // runtime error: Unsupported operation: Cannot add to an unmodifiable list

final list2 = [1, 2, 3];   // final variable, ordinary mutable list
list2.add(4);              // OK -> [1, 2, 3, 4]
```

::: trap
“`final` list cannot change” is **false**. `final` freezes the *variable* (you cannot assign a new list to `list2`), not the *contents*. Only `const` makes the object itself immutable. This exact point is a classic Part B/C question.
:::

::: exam
`const` constructors are why Flutter can rebuild cheaply: `const Text('Hi')` is created **once at compile time** and reused, so on rebuilds Flutter sees the *identical* widget and can skip work.
:::

### 4.3 Null safety — the big one

Before null safety, any variable could silently be `null`, and the app crashed later at the point of use. Dart's **sound null safety** makes `null` a type-level fact:

- **By default a variable cannot be `null`.** `String name;` must be given a non-null value before it is read.
- **To allow `null`, add `?` to the type:** `String? nickname;` — its value starts as `null`.
- The compiler then **forces you to handle the null** before using it.

```dart
String name = 'Liya';      // non-nullable: never null
String? nickname;          // nullable: null right now
// print(nickname.length); // COMPILE ERROR: The property 'length' can't be unconditionally accessed
                           // because the receiver can be 'null'
```

There are exactly **five tools** for dealing with a nullable value:

```dart
String? maybe;                            // starts as null

// 1. Test first (type promotion — Dart knows it is non-null inside the if)
if (maybe != null) {
  print(maybe.length);
}

// 2. ?.  call only if not null (result is nullable)
print(maybe?.length);                     // null

// 3. ??  "if null, use this default"
print(maybe ?? 'Guest');                  // Guest

// 4. ??= assign only if the variable is currently null
maybe ??= 'first';                        // maybe was null -> becomes 'first'
maybe ??= 'second';                       // already non-null -> stays 'first'

// 5. !   "I promise this is not null" (null check operator)
String known = maybe!;                    // OK now, but throws if it IS null
```

| Tool | Name | Meaning | If value is `null` |
|---|---|---|---|
| `?` after type | nullable type | “this may be null” | allowed |
| `?.` | null-aware access | access only if non-null | whole expression is `null` |
| `??` | null-coalescing | left side if non-null, else right side | returns right side |
| `??=` | null-aware assignment | assign only when currently null | assigns |
| `!` | null assertion | “trust me, it is non-null” | **throws** `Null check operator used on a null value` |

::: def
**Null safety** is Dart's guarantee that a variable of type `String` can never hold `null`; only a `String?` can. The compiler rejects any use of a nullable value that does not first handle the `null` case with a test, `?.`, `??`, or the assertion operator `!`. Because this is checked at compile time, “null is not a subtype of String” errors are caught before the app runs.
:::

Worked example — predict the output:

```dart
void main() {
  int? a;
  int? b = 5;
  print(a ?? 10);        // 10   (a is null)
  print(b ?? 10);        // 5    (b is not null)
  a ??= 3;
  a ??= 7;
  print(a);              // 3    (second ??= did nothing)
  print(b?.isEven);      // false (b is 5, not null -> calls isEven)
  print(a?.isEven);      // false (a is 3)
  print(null?.toString()); // null
  String? s;
  print(s?.toUpperCase() ?? 'none'); // none
}
```

```text
10
5
3
false
false
null
none
```

::: trap
`!` does **not** make a value non-null. It only silences the compiler. If the value is actually null at runtime, the program crashes with:
`Null check operator used on a null value`. Most Part C “null” questions are a `!` on the wrong thing.
:::

More null-safety rules you need:

- **`late`** promises “I will assign this non-nullable variable before anyone reads it.” If you break the promise on a **field**, you get `LateInitializationError` at runtime. (On a local variable the compiler catches it as *“The late local variable 'x' is definitely unassigned”*.)
- **`required`** on a named parameter means the caller must pass it, and it may be non-nullable.
- **Nullable collections:** `List<String>?` means the list may be null; `List<String?>` means the list exists but items may be null. Different!
- **`dynamic` and `Object?`** both accept `null`; `Object` does not.

### 4.4 The built-in types

| Type | Keyword | Examples | Notes |
|---|---|---|---|
| Integer | `int` | `-5`, `0`, `42` | 64-bit, whole numbers only |
| Floating point | `double` | `3.14`, `-0.5`, `1.0` | decimal numbers |
| Any number | `num` | `int` or `double` | supertype of both |
| Text | `String` | `'hello'`, `"hi"`, `'''multi'''` | immutable sequence of UTF-16 code units |
| Truth | `bool` | `true`, `false` | no “truthy” values like JS: `if (1)` is an error |
| List | `List<T>` | `[1, 2, 3]` | ordered, index starts at 0 |
| Map | `Map<K, V>` | `{'a': 1}` | key → value |
| Set | `Set<T>` | `{1, 2}` | unordered, unique items |
| Unicode | `Runes` | `Runes('\u{1f607}')` | 32-bit code points (emojis) |
| Symbol | `Symbol` | `#name` | rarely used; metadata |
| Null | `Null` | `null` | the only value of type `Null` |

#### Numbers

```dart
int counter = 0;
double price = 0.0;
price = 125.00;
num n = 5;               // could be int or double
n = 2.5;                 // still num

print(7 / 2);            // 3.5   <- "/" ALWAYS returns double
print(7 ~/ 2);           // 3     <- "~/" truncating integer division
print(7 % 2);            // 1     <- remainder
print(1 / 0);            // Infinity
print(0 / 0);            // NaN
print((3.7).round());    // 4
print(3.2.ceil());       // 4
print(3.9.toInt());      // 3     (chops, does not round)
print(int.parse('42'));  // 42
print(int.tryParse('x'));// null  (no crash)
```

::: trap
`7 / 2` is `3.5`, never `3`. If you need an `int` from division of ints use `~/`. And `1 ~/ 0` (or `1 % 0`) **throws** `IntegerDivisionByZeroException`, while `1 / 0` returns `Infinity` — because doubles have an infinity, ints do not.
:::

Dart `%` always returns a non-negative result: `-7 % 2 == 1` and `7 % -2 == 1`. (C and Java would give `-1`.) And `-7 ~/ 2 == -3` (truncates toward zero).

#### Strings

```dart
String a = 'single quotes';
String b = "double quotes";
String multi = '''line one
line two''';

print('main' ' ' 'function');        // main function  (adjacent literals concatenate)
print('co' 'ffee');                  // coffee
print('Hello' + ', ' + 'world');     // Hello, world

print('hello'.toUpperCase());        // HELLO
print('hello'.length);               // 5
print('hello'.substring(1, 4));      // ell  (start inclusive, end exclusive)
print('  spaces  '.trim());          // spaces
print('a,b,c'.split(','));           // [a, b, c]
print('banana'.replaceAll('a', 'o'));// bonono
print('abc'.contains('b'));          // true
print('5'.padLeft(3, '0'));          // 005
```

Strings are **immutable**: every method returns a *new* string, it never changes the original.

```dart
String s = 'hello';
s.toUpperCase();          // result thrown away!
print(s);                 // hello   <- unchanged
s = s.toUpperCase();      // assign the result
print(s);                 // HELLO
```

#### Booleans

```dart
bool isDone = false;
isDone = true;
print(isDone);            // true
// if (1) {}              // ERROR: 1 is not a bool
```

#### Lists

A **List** is an ordered collection accessed by an integer index starting at **0**. Length is `.length`, last index is `length - 1`.

```dart
List<String> filters = ['company', 'city', 'state'];
print(filters[0]);         // company
print(filters.length);     // 3
print(filters.last);       // state
print(filters[3]);         // runtime error: RangeError (index): Invalid value: 3

// Growable (default) — can add and remove
var grow = <int>[];
grow.add(1);
grow.addAll([2, 3]);
grow.insert(0, 0);         // [0, 1, 2, 3]
grow.remove(2);            // removes first 2 -> [0, 1, 3]
grow.removeAt(0);          // [1, 3]

// Fixed length
var fixed = List<int>.filled(3, 0);   // [0, 0, 0]
// fixed.add(1);            // runtime error: cannot add to fixed-length list

// The functional methods — learn these five
var nums = [3, 1, 2];
print(nums.map((x) => x * 2).toList());       // [6, 2, 4]  transform each
print(nums.where((x) => x > 1).toList());     // [3, 2]     keep matching
print(nums.fold<int>(0, (sum, x) => sum + x));// 6          reduce to one value (with seed)
print(nums.reduce((a, b) => a + b));          // 6          reduce using first item as seed
print(nums.any((x) => x > 2));                // true       at least one
print(nums.every((x) => x > 0));              // true       all
print(nums.contains(2));                      // true
print(nums.indexOf(2));                       // 2
nums.sort();                                  // in place -> [1, 2, 3]
print(nums.reversed.toList());                // [3, 2, 1]
print([1, 2, ...[3, 4]]);                     // [1, 2, 3, 4]  spread operator
print([for (var i = 0; i < 3; i++) i * i]);   // [0, 1, 4]     collection-for
```

::: trap
The old course slide shows `List contacts = List();` and `List contact = List(25);`. Those constructors were **removed** in modern Dart. Write `List<String> contacts = [];` for growable and `List<String?>.filled(25, null)` for fixed. If an exam question shows the old form, it does not compile — that itself can be the error to find.
:::

::: memory
`map` = **m**orph (same length, new values). `where` = **w**hich ones (shorter, same values). `fold` = **f**old everything into one. `any/every` = true/false tests.
:::

#### Maps

A **Map** stores **key → value** pairs. Keys are unique; looking up a missing key returns `null`.

```dart
Map<String, String> mapOfFilters = {
  'id1': 'company',
  'id2': 'city',
  'id3': 'state',
};
print(mapOfFilters['id2']);        // city
mapOfFilters['id3'] = 'my filter'; // change
mapOfFilters['id4'] = 'region';    // add new key
print(mapOfFilters['id9']);        // null (no crash)

mapOfFilters.remove('id1');
print(mapOfFilters.containsKey('id2'));  // true
print(mapOfFilters.keys.toList());       // [id2, id3, id4]
print(mapOfFilters.values.toList());     // [city, my filter, region]
mapOfFilters.putIfAbsent('id5', () => 'zone');   // add only if missing
mapOfFilters.update('id2', (v) => '$v!');        // change existing
```

::: trap
A map lookup returns **`V?`** (nullable) even if all values in it are non-null, precisely because the key might not exist. So `int count = map['a'];` is a compile error; write `map['a'] ?? 0` or `map['a']!` if you are sure.
:::

#### Sets and Runes

```dart
Set<int> ids = {1, 2, 2, 3};       // duplicates removed
print(ids);                        // {1, 2, 3}
print(ids.contains(2));            // true

Runes emoji = Runes('\u{1f607}');  // 😇 (code point U+1F607)
print(emoji);                      // (128519)
print(String.fromCharCodes(emoji));// 😇
```

A **Set** is an unordered collection of **unique** values. **Runes** expose the Unicode code points behind a string (emojis need more than one UTF-16 unit, which is why `String` has them as surrogates).

### 4.5 `dynamic`, `var`, `Object`

```dart
var a = 5;          // a is int permanently
dynamic b = 5;      // b is dynamic: no compile-time type checks
Object c = 5;       // c is Object: any non-null value, but only Object's members

print(a + 1);       // 6
print(b + 1);       // 6 (checked at runtime)
b = 'now a string'; // allowed, because dynamic
// print(b + 1);    // compiles, then CRASHES at runtime: NoSuchMethodError
```

::: trap
`dynamic` turns compile-time errors into runtime crashes. Use `Object?` with `is` checks, or generics, instead. If a question shows `dynamic x = 5; x.foo();` the answer is **compiles, throws `NoSuchMethodError` at runtime**.
:::

## 5. Operators

Dart has eight families listed in the course. Learn what each one returns — most “predict output” questions are about the type and sign of a result.

### 5.1 Arithmetic

| Operator | Name | Example | Result |
|---|---|---|---|
| `+` | addition | `2 + 3` | `5` |
| `-` | subtraction | `2 - 3` | `-1` |
| `-expr` | unary minus | `-d` | negates |
| `*` | multiply | `2 * 3` | `6` |
| `/` | division | `7 / 2` | **`3.5`** (always double) |
| `~/` | truncating division | `7 ~/ 2` | **`3`** (always int) |
| `%` | modulo (remainder) | `7 % 2` | **`1`** |

```dart
int a = 2, b = 3;
print(a + b);      // 5
print(b - a);      // 1
print(-(b - a));   // -1
print(a * b);      // 6
print(b / a);      // 1.5
print(b ~/ a);     // 1
print(b % a);      // 1
```

::: memory
`~/` is “**slash that stays integer**”. If the question output is a whole number for a division, it used `~/`; if it has `.0` or `.5`, it used `/`.
:::

### 5.2 Relational (comparison) — always return `bool`

`>`, `<`, `>=`, `<=`, `==`, `!=`

```dart
print(3 > 2);      // true
print(3 < 2);      // false
print(3 >= 3);     // true
print(2 <= 1);     // false
print(3 == 3);     // true
print(3 != 3);     // false
```

::: trap
`==` in Dart compares **value**, and you can override it in your classes. For objects that do not override it, `==` is identity (same object in memory). Strings and numbers compare by value: `'a' == 'a'` is `true`.
:::

### 5.3 Type-test: `is`, `is!`, `as`

```dart
String s = 'GFG';
double d = 3.3;
print(s is String);   // true
print(d is int);      // false
print(d is! int);     // true  (is not)
print(3 is num);      // true  (int is a num)
print(3 is int);      // true
print(3 is! String);  // true

num n = 3;
if (n is int) {
  print(n + 1);       // promotion: n is treated as int inside the if
}
Object o = 'hello';
if (o is String) print(o.length);  // 5
```

`is` tests the runtime type and — importantly — **promotes** the variable's type inside the `if` branch so you can use its members. `as` is a forced cast; it throws if wrong.

::: trap
The slide writes `b is !int` with a space. Dart's operator is **`is!`** with no space: `print(d is! int);`.
:::

### 5.4 Bitwise — operate on the binary representation

| Operator | Name | Example (a=5=0101, b=7=0111) | Result |
|---|---|---|---|
| `&` | AND | `5 & 7` | `5` (0101) |
| `\|` | OR | `5 \| 7` | `7` (0111) |
| `^` | XOR | `5 ^ 7` | `2` (0010) |
| `~` | NOT | `~5` | `-6` (flips all bits: `-x - 1`) |
| `<<` | left shift | `5 << 7` | `640` (5 × 2⁷) |
| `>>` | right shift | `5 >> 7` | `0` |

```dart
int a = 5, b = 7;
print(a & b);   // 5
print(a | b);   // 7
print(a ^ b);   // 2
print(~a);      // -6
print(a << b);  // 640
print(a >> b);  // 0
```

::: memory
`~x == -x - 1` always. `x << n == x * 2^n`. `x >> n == x ~/ 2^n`. If you forget binary, use these three formulas.
:::

### 5.5 Assignment: `=`, `??=`, and the compound forms

```dart
int? d;
d ??= 2 + 3;      // d is null -> assign 5
print(d);         // 5
d ??= 2 - 3;      // d is not null -> do nothing
print(d);         // 5

int x = 10;
x += 5;   // 15
x -= 3;   // 12
x *= 2;   // 24
x ~/= 5;  // 4
x %= 3;   // 1
```

`??=` reads: “assign this value **only if the variable is null**”.

### 5.6 Logical: `&&`, `||`, `!`

```dart
bool isOpen = true, isWeekend = false;
print(isOpen && isWeekend); // false  both must be true
print(isOpen || isWeekend); // true   at least one
print(!isOpen);             // false
```

`&&` and `||` are **short-circuit**: if the left side decides the result, the right side is not evaluated.

```dart
String? name;
// Safe: the right side runs only when name != null
if (name != null && name.isNotEmpty) print('hi $name');
```

### 5.7 Conditional: `? :` and `??`

```dart
int marks = 70;
String result = marks >= 50 ? 'Pass' : 'Fail';   // ternary: condition ? ifTrue : ifFalse
print(result);                                   // Pass

String? entered;
print(entered ?? 'No name');                     // ?? : first non-null
```

| Expression | Chooses between | Returns |
|---|---|---|
| `cond ? a : b` | two values, by a boolean | `a` if `cond` true, else `b` |
| `a ?? b` | two values, by null-ness | `a` if `a != null`, else `b` |

### 5.8 Cascade: `..`

The cascade calls several members on **the same object** and returns **the object**, not the method result. It works on any expression by adding `?..` for nullable ones.

```dart
class User {
  String? name;
  int? age;
  @override
  String toString() => '$name ($age)';
}

void main() {
  var u = User()
    ..name = 'Liya'
    ..age = 20;
  print(u);            // Liya (20)

  // Without cascade you repeat the variable:
  var u2 = User();
  u2.name = 'Liya';
  u2.age = 20;
}
```

Why it exists in Flutter: `ListView.builder(...)` style chains and `Paint()..color = Colors.red` in custom painters. In exams, `var x = Person()..name = 'A'..age = 3;` assigns the **Person**, not `'A'` or `3`.

### 5.9 Precedence — who runs first

```text
1.  !  ~  -x            unary
2.  *  /  %  ~/
3.  +  -
4.  <<  >>  &  ^  |
5.  <  >  <=  >=  is  is!
6.  ==  !=
7.  &&  then  ||
8.  ??  and  ? :
9.  ..  cascade
10. =  ??=  += ...       (right to left)
```

When in doubt, add parentheses. Exam trap: `2 + 3 * 4` is `14`, not `20`.

## 6. Flow statements

### 6.1 `if` / `else if` / `else`

```dart
bool isClosed = false, isOpen = true, isOutOfStock = false;

if (isClosed) {
  print('Store is closed');
} else if (isOpen) {
  print('Store is open');
} else if (isOutOfStock) {
  print('Item is out of stock');
} else {
  print('Nothing matched');
}
```

- Only **one** branch runs.
- You can have many `else if`s but at most one `else`, and it must be last.
- The condition must be a `bool`. No `if (name)`.

### 6.2 Ternary — the short `if/else`

```dart
isClosed ? askToOpen() : askToClose();
final label = score >= 50 ? 'Pass' : 'Fail';
```

### 6.3 `switch`

`switch` compares one value against compile-time constant cases using `==`. In modern Dart (3.x) a non-empty case **does not fall through** — it ends automatically, and writing `break;` at the end is optional (the course slides still show `break;`, so include it in exam answers for safety). **An empty case falls through** to the next one, which is how you group labels.

```dart
String coffee = 'espresso';
switch (coffee) {
  case 'flavored':
    orderFlavored();
    break;
  case 'dark-roast':
    orderDarkRoast();
    break;
  case 'espresso':
    orderEspresso();
    break;
  default:
    orderNotAvailable();
}
```

Multiple labels for one body (fall through via an **empty** case):

```dart
switch (day) {
  case 'Sat':
  case 'Sun':
    print('Weekend');
    break;
  default:
    print('Weekday');
}
```

::: trap
In Dart 3, forgetting `break` is **not** a fall-through bug: only the matching case runs (`switch (2) { case 1: print('one'); case 2: print('two'); }` prints just `two`). `break;` is optional now, but the slide-era style keeps it — write it in exams. The “empty case falls through” rule still holds: `case 1: case 2: print('one or two');` prints for both 1 and 2.
:::

**Switch expression** (Dart 3) — returns a value, uses `=>` and `_` as default:

```dart
String size = switch (3) {
  1 => 'one',
  2 => 'two',
  _ => 'many',
};
print(size); // many
```

### 6.4 Loops

| Loop | Use it when | Runs at least once? |
|---|---|---|
| `for (init; condition; step)` | you know the count or need the index | no |
| `for (x in collection)` | you need each value, no index | no |
| `collection.forEach(...)` | same, with a function | no |
| `while (condition)` | repeat until a condition changes | no |
| `do { } while (condition)` | must run before testing | **yes** |

```dart
// Classic for
for (var i = 0; i < 4; i += 2) {
  print('i=$i');          // i=0, i=2
}

// for-in
var a = [1, 2, 3, 4, 5];
for (int i in a) {
  print(i);               // 1 2 3 4 5
}

// forEach with a closure
a.forEach((num) => print(num));

// while
int w = 3;
while (w > 0) {
  w--;
}
print(w);                 // 0

// do-while: body runs BEFORE the first check
int d = 0;
do {
  d++;
} while (d < 1);
print(d);                 // 1
```

#### `break`, `continue`, and labels

```dart
for (var i = 0; i < 5; i++) {
  if (i == 2) continue;   // skip this iteration
  if (i == 4) break;      // leave the loop
  print(i);               // 0, 1, 3
}

// break out of two nested loops with a label
int? found;
outer:
for (var i = 0; i < 3; i++) {
  for (var j = 0; j < 3; j++) {
    if (i * j == 2) {
      found = i * 10 + j;
      break outer;         // breaks the loop named outer
    }
  }
}
print(found);              // 12
```

::: trace
`found` is 12, not 2: the loops reach `i = 1, j = 2` first (1×2 = 2), and `i * 10 + j = 12`. Note `0 * j == 2` is never true, so `i = 0` produces no hit.
:::

::: memory
- `for` = **f**ixed count. `for-in` = **i**tems. `while` = **w**ait for condition. `do-while` = **d**o first, ask later.
- `break` = **b**ail out. `continue` = **c**arry on to next round.
:::
