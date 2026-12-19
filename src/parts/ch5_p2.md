## 6. Forms and validation

### 6.1 The pieces

| Widget / class | Role |
|---|---|
| `Form` | groups fields; owns validation and saving through its `FormState` |
| `GlobalKey<FormState>` | lets you reach that `FormState` from your button |
| `TextFormField` | a `TextField` with `validator` and `onSaved` |
| `InputDecoration` | `labelText`, `hintText`, icons, borders, error text |
| `validator` | `String? Function(String?)` — returns `null` if valid, an error message if not |
| `onSaved` | `void Function(String?)` — called by `FormState.save()` |
| `autovalidateMode` | when validation runs automatically |

### 6.2 A complete, working form

```dart
class OrderForm extends StatefulWidget {
  const OrderForm({super.key});
  @override
  State<OrderForm> createState() => _OrderFormState();
}

class _OrderFormState extends State<OrderForm> {
  final _formKey = GlobalKey<FormState>();
  String? _item;
  int? _quantity;

  String? _validateItem(String? value) {
    if (value == null || value.trim().isEmpty) {
      return 'Item required';
    }
    return null;
  }

  String? _validateQuantity(String? value) {
    if (value == null || value.isEmpty) return 'Quantity required';
    final n = int.tryParse(value);
    if (n == null) return 'Enter a number';
    if (n <= 0) return 'At least order one item';
    return null;
  }

  void _submitOrder() {
    if (_formKey.currentState!.validate()) {     // runs every validator
      _formKey.currentState!.save();             // calls every onSaved
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Your order: ${_quantity}x $_item')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Form Demo')),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Form(
            key: _formKey,
            autovalidateMode: AutovalidateMode.onUserInteraction,
            child: Column(
              children: [
                TextFormField(
                  decoration: const InputDecoration(
                    labelText: 'Item',
                    hintText: 'Coffee',
                  ),
                  validator: _validateItem,
                  onSaved: (value) => _item = value,
                ),
                TextFormField(
                  decoration: const InputDecoration(
                    labelText: 'Quantity',
                    hintText: '2',
                  ),
                  keyboardType: TextInputType.number,
                  validator: _validateQuantity,
                  onSaved: (value) => _quantity = int.tryParse(value ?? ''),
                ),
                const SizedBox(height: 20),
                ElevatedButton(
                  onPressed: _submitOrder,
                  child: const Text('Order'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
```

### 6.3 The validator pattern (Part D)

A validator **always returns `null` when the value is valid** and a **non-empty `String`** (the message shown under the field) when it is invalid.

```dart
String? _validateItemRequired(String? value) {
  return (value == null || value.trim().isEmpty) ? 'Item required' : null;
}
```

Four rules:

1. **Signature** must be `String? Function(String?)`. `TextFormField.validator` passes a nullable string (it can be `null` in some states).
2. **`null` means OK.** Returning `'OK'` or `''` is an error message (an empty message shows a red border with no text). Always `return null;`.
3. **Trim before checking.** `'   '` is not empty for `isEmpty` unless you trim.
4. **Check in order:** null/empty → format (`tryParse`) → range/business rule.

A grab-bag of validators you should be able to write from memory:

```dart
// required
String? requiredField(String? v) =>
    (v == null || v.trim().isEmpty) ? 'This field is required' : null;

// email (simple but accepted on exams)
String? email(String? v) {
  if (v == null || v.isEmpty) return 'Email required';
  final ok = RegExp(r'^[\w\.-]+@[\w\.-]+\.\w+$').hasMatch(v);
  return ok ? null : 'Enter a valid email';
}

// password minimum length
String? password(String? v) {
  if (v == null || v.length < 8) return 'At least 8 characters';
  return null;
}

// number and range
String? quantity(String? v) {
  if (v == null || v.isEmpty) return 'Quantity required';
  final n = int.tryParse(v);
  if (n == null) return 'Must be a number';
  if (n < 1 || n > 99) return 'Between 1 and 99';
  return null;
}

// confirm password
String? confirm(String? v, String original) =>
    v != original ? 'Passwords do not match' : null;

// phone
String? phone(String? v) {
  if (v == null || v.isEmpty) return 'Phone required';
  if (!RegExp(r'^\+?\d{9,13}$').hasMatch(v)) return 'Invalid phone number';
  return null;
}
```

### 6.4 Validation triggers, controllers and reset

| `AutovalidateMode` | Behaviour |
|---|---|
| `disabled` (default) | only runs when `_formKey.currentState!.validate()` is called |
| `always` | validates after every change and immediately on first build (errors show before the user types — often harsh) |
| `onUserInteraction` | validates a field after the user edits it, then re-validates as they type |
| `onUnfocus` | validates when the field loses focus |

```dart
// Read and set values directly with a controller
class _NameState extends State<NameForm> {
  final _nameController = TextEditingController();

  @override
  void dispose() {
    _nameController.dispose();          // always dispose controllers
    super.dispose();
  }

  // TextFormField(controller: _nameController, ...)
  // _nameController.text       -> current value
  // _nameController.clear()    -> reset
}

// Reset the whole form (fields go back to their initialValue)
_formKey.currentState!.reset();
```

Other `TextFormField` options worth knowing: `obscureText: true` (passwords), `keyboardType: TextInputType.emailAddress / number / phone / multiline`, `maxLines: 5`, `enabled: false`, `initialValue: 'Coffee'`, `onChanged: (v) {...}`, `onFieldSubmitted: (v) {...}`, `focusNode`.

::: trap
- `_formKey.currentState!` is nullable because the form might not be built yet. In a button callback it is safe; in `initState` it is null. If you get **“Null check operator used on a null value”** on `currentState!`, you are calling it too early or the `Form` is not actually attached to that key.
- `validate()` does **not** call `onSaved`. If your submit handler only calls `validate()` and then reads the variables set by `onSaved`, they will still be `null` — call `save()` too (or use a controller and read `controller.text`).
- A `TextEditingController` created inside `build()` is recreated every rebuild and leaks. Create it as a field of the `State` and dispose it.
- `TextFormField` gets its validation from its enclosing `Form`; without the `Form(key: _formKey)` ancestor, `validate()`/`save()` are never triggered.
:::

::: exam
Part D asks you to complete a validator, e.g.:

```dart
String? _validateItemCount(String value) {
  int? _valueAsInt = value.isEmpty ? 0 : ______________;
  return _valueAsInt == 0 ? 'At least order one item' : ______;
}
```
Answer: `int.tryParse(value)` and `null`. Note why the lab uses `tryParse`: if the user types `abc`, `tryParse` returns `null`, `null == 0` is `false`, so the lab's version would accept `abc` (a subtle bug you can mention); a stricter version checks `_valueAsInt == null || _valueAsInt == 0`.
:::

## 7. Testing — Part E and real life

### 7.1 The three levels

| Level | What it tests | Tool | Speed |
|---|---|---|---|
| **Unit test** | one function/class in isolation (no UI) | `test()` | milliseconds |
| **Widget test** | a widget tree: renders, taps, text entry, rebuilds | `testWidgets()` + `WidgetTester` | fast (simulated) |
| **Integration test** | the whole app on a real device/emulator | `integration_test` | slow |

Part E asks for **two test cases for a given function** — “unit or widget test with `expect`”. For a pure function (like `add`, `validateEmail`, `calculateTotal`), the answer is a **unit test**. For a function that returns or drives a widget, a widget test.

### 7.2 Anatomy of a unit test

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/src/cart_model.dart';

void main() {
  group('CartModel', () {
    late CartModel cart;

    setUp(() {                     // runs before every test
      cart = CartModel();
    });

    tearDown(() {                  // runs after every test
      cart.dispose();
    });

    test('starts empty', () {
      expect(cart.count, 0);
    });

    test('addItem increases the count', () {
      cart.addItem('Coffee');
      expect(cart.count, 1);
      expect(cart.items, contains('Coffee'));
    });
  });
}
```

- `test('description', () { ... })` — one behaviour per test.
- `expect(actual, matcher)` — throws a `TestFailure` if they do not match.
- `group('name', () { ... })` — organises related tests and shares `setUp`/`tearDown`.
- File name **must end in `_test.dart`** and live in `test/`.
- Run with `flutter test` (all) or `flutter test test/cart_test.dart` (one file).

### 7.3 Matchers you should know

| Matcher | Passes when |
|---|---|
| `equals(x)` / just `x` | `actual == x` (deep for collections) |
| `isTrue`, `isFalse`, `isNull`, `isNotNull` | obvious |
| `isA<Type>()` | `actual is Type` |
| `greaterThan(x)`, `lessThan(x)`, `greaterThanOrEqualTo(x)` | numeric comparison |
| `closeTo(3.14, 0.01)` | doubles within tolerance |
| `contains(x)` | string/list/map contains |
| `hasLength(n)` | length equals n |
| `isEmpty`, `isNotEmpty` | collections/strings |
| `isPositive`, `isNegative`, `isZero` | numbers |
| `throwsA(isA<FormatException>())` | the function throws |
| `returnsNormally` | no throw (use with `expect(() => f(), returnsNormally)`) |
| `predicate<T>((v) => ...)` | custom condition |

For functions that throw, the expectation takes a **closure**:

```dart
test('int.parse throws on invalid input', () {
  expect(() => int.parse('abc'), throwsFormatException);
  expect(() => current ~/ 0, throwsA(isA<IntegerDivisionByZeroException>()));
});
```

### 7.4 Anatomy of a widget test

```dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:my_app/main.dart';

void main() {
  testWidgets('counter starts at 0 and increments on tap', (tester) async {
    // 1. Build the widget under test in a widget tree
    await tester.pumpWidget(const MaterialApp(home: CounterPage()));

    // 2. Assert the initial UI
    expect(find.text('0'), findsOneWidget);

    // 3. Interact like a user
    await tester.tap(find.byIcon(Icons.add));
    await tester.pump();                            // rebuild one frame

    // 4. Assert the new UI
    expect(find.text('1'), findsOneWidget);
    expect(find.text('0'), findsNothing);
  });
}
```

**Finders** — how to locate a widget:

| Finder | Finds |
|---|---|
| `find.text('Hello')` | any `Text`/`RichText` containing exactly that string |
| `find.byType(ElevatedButton)` | widgets of that runtime type |
| `find.byIcon(Icons.add)` | an `Icon` with that icon data |
| `find.byKey(const ValueKey('add-btn'))` | a widget with that key (most robust) |
| `find.widgetWithText(ElevatedButton, 'Save')` | a button that contains that text |
| `find.descendant(of:, matching:)` | nested inside another finder |
| `find.byWidgetPredicate((w) => ...)` | custom condition |

**Common matchers:** `findsOneWidget`, `findsNothing`, `findsWidgets` (≥ 1), `findsNWidgets(n)`, `findsAtLeastNWidgets(n)`.

**Actions:**

```dart
await tester.tap(find.text('Save'));
await tester.longPress(find.byIcon(Icons.delete));
await tester.enterText(find.byType(TextFormField).first, 'Coffee');
await tester.drag(find.byType(ListView), const Offset(0, -300));
await tester.ensureVisible(find.text('Item 20'));
```

**Pumping — the part that confuses beginners:**

| Call | What it does |
|---|---|
| `await tester.pump()` | processes one frame (rebuilds dirty widgets) |
| `await tester.pump(const Duration(seconds: 1))` | advances fake time by 1 s, then a frame — needed for `Future.delayed`, timers, animations |
| `await tester.pumpAndSettle()` | pumps repeatedly until no more frames are scheduled (animation finished, `setState` from futures done) |
| `await tester.runAsync(() async { ... })` | runs real asynchronous work (real timers, I/O, HTTP) outside fake time |

::: trap
`testWidgets` runs inside a **fake async zone**: `Future.delayed(Duration(seconds: 1))` in your code does not complete by itself. Call `await tester.pump(const Duration(seconds: 1))` to move time forward. `pumpAndSettle()` **times out** if an animation never ends — e.g. an indeterminate `CircularProgressIndicator` spinning forever. In that case use `pump()` instead.
:::

**Reading widget properties and geometry:**

```dart
final text = tester.widget<Text>(find.text('Total'));
expect(text.style?.fontSize, 24);

final size = tester.getSize(find.byType(ElevatedButton));
expect(size.height, greaterThanOrEqualTo(48));

final topLeft = tester.getTopLeft(find.byKey(const ValueKey('card')));
expect(topLeft, const Offset(16, 16));
```

**Testing a form:**

```dart
testWidgets('empty order form shows validation errors', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: OrderForm()));

  await tester.tap(find.text('Order'));
  await tester.pump();

  expect(find.text('Item required'), findsOneWidget);
  expect(find.text('Quantity required'), findsOneWidget);
});

testWidgets('valid order shows confirmation', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: OrderForm()));

  await tester.enterText(find.byType(TextFormField).at(0), 'Coffee');
  await tester.enterText(find.byType(TextFormField).at(1), '2');
  await tester.tap(find.text('Order'));
  await tester.pump();

  expect(find.textContaining('Coffee'), findsWidgets);
  expect(find.text('Item required'), findsNothing);
});
```

**Testing with Provider:** wrap `pumpWidget` yourself and pass a `ChangeNotifierProvider.value` or a `create:` so you control the instance.

```dart
testWidgets('cart badge updates when item added', (tester) async {
  final cart = Cart();
  await tester.pumpWidget(
    ChangeNotifierProvider<Cart>.value(
      value: cart,
      child: const MaterialApp(home: CartPage()),
    ),
  );

  expect(find.text('0'), findsOneWidget);
  await tester.tap(find.byIcon(Icons.add));
  await tester.pump();
  expect(find.text('1'), findsOneWidget);
  addTearDown(cart.dispose);
});
```

**Testing a `ChangeNotifier` method (the Part D “notifier method”):**

```dart
test('addItem notifies listeners', () {
  final cart = Cart();
  int notifications = 0;
  cart.addListener(() => notifications++);

  cart.addItem('Coffee');

  expect(notifications, 1);
  expect(cart.count, 1);
});
```

**Testing asynchronous code:**

```dart
testWidgets('shows data after the future completes', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: DataPage()));

  expect(find.byType(CircularProgressIndicator), findsOneWidget);

  await tester.pump(const Duration(seconds: 1));   // advance fake time past Future.delayed

  expect(find.text('Loaded data'), findsOneWidget);
  expect(find.byType(CircularProgressIndicator), findsNothing);
});
```

### 7.5 Why tests fail — the usual suspects

| Failure message | Meaning | Fix |
|---|---|---|
| `Expected: exactly one matching candidate ... Actual: Found 0 widgets` | the finder found nothing: text differs (case, whitespace), widget not built yet, or wrong finder | `pump()` after the action; check the exact text; print the widget tree with `debugDumpApp()` |
| `Expected: exactly one matching candidate ... Actual: Found 2 widgets` | finder matched more than one (e.g. the label appears in a button and a snackbar) | use `.first`, `findsNWidgets(2)`, or a more specific finder/key |
| `pumpAndSettle timed out` | an endless animation/progress indicator or a loop of frames | use `pump()` with a duration, or stop the animation |
| `A Timer is still pending even after the widget tree was disposed` | code started a timer and never cancelled it | cancel timers in `dispose()`; or complete them with `pump(duration)` |
| `setState() called after dispose()` | async callback finished after the widget was removed | `if (!mounted) return;` |
| test passes alone, fails in the group | leaked global/static state or listeners from an earlier test | reset state in `setUp`/`tearDown`, dispose objects |
| `MissingPluginException` | a plugin (SharedPreferences, path_provider) called in a unit/widget test without a mock | use `SharedPreferences.setMockInitialValues({})`, or mock the channel |
| `The following assertion was thrown...` inside a widget test | the widget tree itself threw (layout, provider not found, null) | read the first assertion; it is the real bug, not the test |

### 7.6 What makes a good test answer (Part E)

Write two tests that cover **two different behaviours**:

1. **Happy path** — normal input → expected output.
2. **Edge / error case** — zero, empty, negative, boundary value, invalid input, or a thrown exception.

Use Arrange–Act–Assert. A complete answer for a function `double discount(double price, int percent)`:

```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('discount', () {
    test('applies the percentage to a normal price', () {
      // Arrange
      const price = 200.0;
      const percent = 10;
      // Act
      final result = discount(price, percent);
      // Assert
      expect(result, closeTo(180.0, 0.001));
    });

    test('returns the full price for 0 percent and throws on invalid percent', () {
      expect(discount(100.0, 0), 100.0);
      expect(() => discount(100.0, -5), throwsArgumentError);
      expect(() => discount(100.0, 150), throwsArgumentError);
    });
  });
}
```

::: exam
Marks in Part E are typically: correct test file/import (1), valid `test`/`expect` structure (1), meaningful test 1 with an assert (1), meaningful edge-case test 2 (1). You do **not** need to run the code; you need syntactically valid, logical tests. Always include at least one `expect` per test and make the second test **different** from the first.
:::

## 8. The debugging playbook

### 8.1 How to read a Flutter error

Every framework error has the same shape:

```text
════════ Exception caught by widgets library ════════════
The following assertion was thrown building Container (color: ...):
Cannot provide both a color and a decoration.                  ← 1. the message
'package:flutter/src/widgets/container.dart':                  ← 2. framework file (not yours)
Failed assertion: line 277 pos 10: 'color == null || decoration == null'
...
#2  new Container (package:flutter/src/widgets/container.dart:277:10)
#3  MyCard.build (package:my_app/src/my_card.dart:14:9)         ← 3. YOUR line: find it here
...
════════════════════════════════════════════════════════════
```

Read it in this order: **(a)** the message (first two lines), **(b)** the first stack frame that points to *your* file (`package:my_app/...`), **(c)** the widget being built. The framework frames are not your bug; they are where the check lives.

For layout errors the console also prints the whole widget tree with **“creator”** chains and the size constraints:

```text
The relevant error-causing widget was:
  Container Container:file:///.../my_card.dart:14:9
The overflowing RenderFlex has an orientation of Axis.horizontal.
The edge of the RenderFlex that is overflowing has been marked ...
constraints: BoxConstraints(w=360.0, h=600.0)
size: Size(360.0, 640.0)
```

`size` larger than `constraints` = overflow. `maxHeight: Infinity` = unbounded.

### 8.2 The six-step debugging routine

1. **Reproduce** the smallest possible case (one screen, one widget).
2. **Read the first error** (not the last; later errors are consequences).
3. **Locate your line** in the stack trace.
4. **State a hypothesis** (“the Row is giving the Text unbounded width”).
5. **Test the hypothesis** with the smallest change (wrap in `Expanded`; print the value; comment out half the tree).
6. **Fix and re-run everything** — not just the failing case.

### 8.3 Tools

| Tool | Use |
|---|---|
| `print()` / `debugPrint()` | quick value tracing (prefer `debugPrint` for long output; remove before submission) |
| `flutter analyze` | finds compile errors, null-safety problems, unused imports, lint issues before running |
| IDE breakpoints / `dart debug` | pause execution, inspect variables, step over/into |
| **Flutter DevTools — Widget Inspector** | select a widget on screen, see the widget tree, its render object, constraints and size |
| `debugDumpApp()`, `debugDumpRenderTree()` | print the widget/render tree from code |
| `debugPaintSizeEnabled = true` | draws layout boxes and padding on screen |
| Performance overlay (`flutter run --profile`) | see whether frames exceed 16 ms |
| Logs (`flutter logs`, VS Code Debug Console) | errors + prints from the device |

### 8.4 The runtime exception table

| Exception | Typical cause | Fix |
|---|---|---|
| `NoSuchMethodError` | calling a method that does not exist on `dynamic`, or calling `.length` on null in old code | correct the name; use typed variables |
| `TypeError` / `type 'Null' is not a subtype of type 'String'` | a `null` (often JSON or route argument) assigned to non-nullable | null-aware parsing, defaults, `as String?` |
| `RangeError (index)` | index ≥ length or negative | bounds check; use `length - 1` |
| `FormatException` | `int.parse` / `jsonDecode` on invalid input | `tryParse`, try/catch |
| `IntegerDivisionByZeroException` | `~/ 0` or `% 0` | guard the divisor |
| `LateInitializationError` | a `late` field read before assignment | initialise in `initState` / constructor |
| `StateError: Bad state: No element` | `.first`, `.single`, `.firstWhere` on an empty/unsuitable iterable | check `isEmpty`; use `firstWhere(..., orElse:)` |
| `ConcurrentModificationError` | adding/removing from a list while iterating it | iterate over a copy: `for (final x in [...list])` |
| `UnsupportedError` | `add` on a `const`/unmodifiable list, or a removed feature | remove `const`, return a modifiable copy |
| `StackOverflowError` | recursion without a base case | fix the base case |
| `setState() called after dispose()` | async completion after the screen closed | `if (!mounted) return;` |
| `A ChangeNotifier was used after being disposed` | `notifyListeners()` after dispose | cancel async work; check a disposed flag |
| `Multiple heroes that share the same tag` | two FABs/Heroes same tag | unique `heroTag` or `null` |

### 8.5 “It doesn't update” — the state debugging tree

```text
Data changed but screen did not?
├─ Is the value changed inside setState (or via a notifier that calls notifyListeners)?
│   └─ No  → the UI has no reason to rebuild. Fix: wrap the change.
├─ Does the widget that DISPLAYS the value use context.watch / Consumer?
│   └─ No  → it used read, or got the value once. Fix: watch for display.
├─ Is the provider ABOVE the widget that watches (and above MaterialApp for routes)?
│   └─ No  → "Could not find the correct Provider". Fix: move it up.
├─ Did the notifier method call notifyListeners()?
│   └─ No  → the object changed but nobody heard.
└─ Is the State object the same one (keys, provider created in build)?
    └─ No  → state is being recreated each frame. Fix: stable key / stable provider.
```

### 8.6 Async bug checklist

- [ ] Forgot `await` → you are handling a `Future` object instead of the value (`Instance of 'Future<...>'`).
- [ ] `await` inside `setState` closure — do the async work first, then `setState`.
- [ ] Touching `context` after `await` without `if (!mounted) return;` (lint: `use_build_context_synchronously`).
- [ ] `initState` marked `async` — it cannot be; start a separate `async` method and do not `await` in `initState`.
- [ ] Creating `TextEditingController` / `AnimationController` / `Timer` and not disposing/cancelling.
- [ ] `FutureBuilder` future created inside `build()` → refetches every rebuild.
- [ ] Not handling errors → unhandled exception, spinner forever.

## 9. Compact bridge: Chapters 5–7 essentials

Your stated exam stops at Chapter 4, but your lab and the sample paper touch these. Learn them at the level of “I know what it does and can write the basic form”.

### 9.1 Gestures (Chapter 6)

`GestureDetector` is an invisible widget that listens for gestures on its child:

```dart
GestureDetector(
  onTap: () => print('tap'),
  onDoubleTap: () => print('double tap'),
  onLongPress: () => print('long press'),
  onPanUpdate: (details) => print('moved by ${details.delta}'),
  onHorizontalDragUpdate: (details) => print('dx = ${details.delta.dx}'),
  onHorizontalDragEnd: (details) => print('stopped'),
  child: Container(width: 200, height: 200, color: Colors.teal),
)
```

- `details.delta` = movement since the last event; `details.localPosition` / `globalPosition` = where the pointer is.
- Dragging + `setState` → move a box (see the `DragDemo` in your `gesturedemo` lab: `_x = (_x + details.delta.dx).clamp(0.0, maxWidth - box).toDouble()`).
- **`InkWell`** gives a visible Material ripple on tap; it needs a `Material` ancestor (so inside a `Scaffold` it is fine) and clips properly only inside a `Material`. Use `InkWell` for tappable list items, `GestureDetector` for arbitrary gestures.
- **`Draggable<T>` + `DragTarget<T>`**: drag a widget onto a drop zone. `Draggable` has `data`, `feedback`, `child`; `DragTarget` has `onAcceptWithDetails`, `builder`.

### 9.2 JSON (Chapter 7)

```dart
import 'dart:convert';

final String raw = '{"id": 1, "name": "Coffee", "price": 3.5}';
final Map<String, dynamic> map = jsonDecode(raw);     // decode -> Map / List / num / String
print(map['name']);                                   // Coffee
final String back = jsonEncode(map);                  // encode -> String
```

- `jsonDecode` returns `dynamic`: a `Map<String, dynamic>`, a `List<dynamic>`, or primitives. Cast and null-check.
- Numbers: a JSON `1` decodes to `int`, `3.5` to `double`; `(map['price'] as num).toDouble()` is the safe way if it could be either.
- A model class with `fromJson` and `toJson`:

```dart
class Coffee {
  final int id;
  final String name;
  final double price;
  const Coffee({required this.id, required this.name, required this.price});

  factory Coffee.fromJson(Map<String, dynamic> json) => Coffee(
        id: json['id'] as int,
        name: json['name'] as String? ?? 'Unknown',
        price: (json['price'] as num?)?.toDouble() ?? 0.0,
      );

  Map<String, dynamic> toJson() => {'id': id, 'name': name, 'price': price};
}

// A list of objects from a JSON array
List<Coffee> coffees = (jsonDecode(rawList) as List)
    .map((e) => Coffee.fromJson(e as Map<String, dynamic>))
    .toList();
```

### 9.3 Dates (Chapter 7)

```dart
final now = DateTime.now();
final parsed = DateTime.parse('2026-12-19T08:30:00');     // ISO-8601
final d = DateTime(2026, 12, 19);
print(d.year); print(d.month); print(d.day);              // 2026 12 19
final diff = DateTime(2026, 12, 25).difference(DateTime(2026, 12, 19)); // Duration(days: 6)
print(diff.inDays);                                       // 6
print(d.toIso8601String());                               // 2026-12-19T00:00:00.000
```

- `DateTime` has no built-in formatter like `dd/MM/yyyy`; use `intl`'s `DateFormat('dd/MM/yyyy').format(date)` or `'${d.day}/${d.month}/${d.year}'`.
- **Sorting dates:** `DateTime` implements `Comparable`, so:
  ```dart
  dates.sort();                                   // oldest -> newest
  dates.sort((a, b) => b.compareTo(a));           // newest -> oldest
  dates.sort((a, b) => a.compareTo(b));           // explicit
  ```
  For a list of objects by date: `items.sort((a, b) => a.date.compareTo(b.date));`
- `DateTime.parse` throws `FormatException` on invalid strings — `DateTime.tryParse` returns `null`.

### 9.4 `FutureBuilder` (Chapter 7)

`FutureBuilder` is a widget that rebuilds as a `Future` goes from waiting to done.

```dart
class CoffeeList extends StatefulWidget {
  const CoffeeList({super.key});
  @override
  State<CoffeeList> createState() => _CoffeeListState();
}

class _CoffeeListState extends State<CoffeeList> {
  late final Future<List<Coffee>> _future;          // create the future ONCE

  @override
  void initState() {
    super.initState();
    _future = _loadCoffees();
  }

  Future<List<Coffee>> _loadCoffees() async {
    await Future.delayed(const Duration(seconds: 1));  // pretend network
    return const [Coffee(id: 1, name: 'Latte', price: 4.0)];
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<Coffee>>(
      future: _future,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return Center(child: Text('Error: ${snapshot.error}'));
        }
        final coffees = snapshot.data ?? [];
        return ListView.builder(
          itemCount: coffees.length,
          itemBuilder: (context, i) => ListTile(title: Text(coffees[i].name)),
        );
      },
    );
  }
}
```

| `snapshot` member | Meaning |
|---|---|
| `connectionState` | `none` (no future), `waiting` (running), `active` (stream with data, still open), `done` (finished) |
| `hasData` / `data` | completed successfully |
| `hasError` / `error` | completed with an error |
| `hasConnectionError` | connection-level error |

::: trap
Calling an API *inside `build()`* to create the future passed to `FutureBuilder` (e.g. `future: fetchData()`) starts a **new request on every rebuild** — every setState, every keyboard popup. Create the future in `initState` (or store it in a provider/model) and pass the stored future. This is a very common Part B/C question.
:::

### 9.5 Local persistence (Chapter 7) — the 10-second version

| Tool | What it stores | API |
|---|---|---|
| `shared_preferences` | tiny key-value pairs (settings, flags, strings, ints, bools) | `await SharedPreferences.getInstance()`, `getString`, `setString`, `getInt`, `setInt`, `remove` |
| JSON file (`path_provider` + `dart:io`) | a whole list of objects serialised with `jsonEncode` | `getApplicationDocumentsDirectory()`, `File(path).writeAsString(...)`, `readAsString()` |
| `sqflite` | relational tables | SQL |

```dart
final prefs = await SharedPreferences.getInstance();
await prefs.setString('username', 'Liya');
final name = prefs.getString('username') ?? 'Guest';
```

All of these are **asynchronous** (`await`), and all of them need mocking in widget tests.

## 10. Exam skeletons: the sample paper's C and D items

### 10.1 Part C — “a provider used wrongly”

```dart
// BUG 1: provider below MaterialApp's Navigator
MaterialApp(home: ChangeNotifierProvider(create: (_) => Cart(), child: const HomePage()))
// FIX
ChangeNotifierProvider(create: (_) => Cart(), child: MaterialApp(home: const HomePage()))

// BUG 2: watch inside onPressed
onPressed: () => context.watch<Cart>().add('Coffee')
// FIX
onPressed: () => context.read<Cart>().add('Coffee')

// BUG 3: read used to display, so the count never updates
final count = context.read<Cart>().count;
// FIX
final count = context.watch<Cart>().count;

// BUG 4: provider recreated on rebuild
@override
Widget build(BuildContext context) =>
    ChangeNotifierProvider(create: (_) => Cart(), child: const CartPage());
// FIX: move it to main()/above the widget that rebuilds

// BUG 5: forgetting notifyListeners
void add(String item) { _items.add(item); }
// FIX: add notifyListeners(); after the mutation
```

### 10.2 Part C — “a route”

```dart
// BUG 1: route not registered
MaterialApp(routes: {'/': (context) => const Home()})
Navigator.pushNamed(context, '/about');          // no '/about' in routes
// FIX: add '/about': (context) => const About()

// BUG 2: Navigator.of from a context above MaterialApp
// FIX: use the context inside a page (below MaterialApp), or a Builder

// BUG 3: expecting a result but not awaiting
Navigator.push(context, MaterialPageRoute(builder: (_) => const EditPage())); // result ignored
// FIX: final result = await Navigator.push<String>(...);

// BUG 4: argument read with wrong type
final id = ModalRoute.of(context)!.settings.arguments as int;  // was passed as String
// FIX: pass int, or parse: int.tryParse(args as String? ?? '')

// BUG 5: calling Navigator.pop on the root route — nothing happens
// FIX: only pop when there is something to pop (Navigator.canPop(context)), or use pushReplacement when the page should not stay
```

### 10.3 Part D — the three blanks

**(a) Notifier method**

```dart
class TodoList extends ChangeNotifier {
  final List<String> _todos = [];
  List<String> get todos => List.unmodifiable(_todos);

  void addTodo(String title) {
    if (title.trim().isEmpty) return;
    _todos.________(title.trim());
    ________();
  }
}
```
→ `add`, `notifyListeners`

**(b) Form validator**

```dart
String? _validateEmail(String? value) {
  if (value == null || value.________) return 'Email is required';
  final valid = RegExp(r'^[\w\.-]+@[\w\.-]+\.\w+$').hasMatch(value);
  return valid ? ________ : 'Enter a valid email';
}
```
→ `trim().isEmpty` (or `isEmpty`), `null`

**(c) Widget**

```dart
Scaffold(
  appBar: AppBar(title: const Text('Profile')),
  body: ________(                       // avoids the notch
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: ________(                  // vertical layout
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('Welcome', style: TextStyle(fontSize: 24)),
          const SizedBox(________: 16), // spacing
          ElevatedButton(
            ________: _save,            // tear-off
            child: const Text('Save'),
          ),
        ],
      ),
    ),
  ),
)
```
→ `SafeArea`, `Column`, `height`, `onPressed`

### 10.4 Part E — the reusable answer template

```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('myFunction', () {
    test('returns the expected result for a normal input', () {
      expect(myFunction(2, 3), 5);          // happy path
    });

    test('handles the edge case', () {
      expect(myFunction(0, 0), 0);          // edge case
      expect(() => myFunction(-1, 0), throwsArgumentError);  // error case (if applicable)
    });
  });
}
```

For a widget:

```dart
testWidgets('shows the greeting and responds to tap', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: GreetingPage()));
  expect(find.text('Hello'), findsOneWidget);
  await tester.tap(find.byType(ElevatedButton));
  await tester.pump();
  expect(find.text('Tapped'), findsOneWidget);
});
```

## 11. Recap

::: recap
- **Ephemeral state** = one widget, lives in `State`, `setState`. **App state** = shared/long-lived, lives in a `ChangeNotifier` above the widgets, changed through methods that call `notifyListeners()`.
- **Provider:** `ChangeNotifierProvider` above `MaterialApp`; `context.watch<T>()` in `build` (subscribes, rebuilds); `context.read<T>()` in callbacks (no subscribe); `Consumer` / `Selector` for partial rebuilds.
- **Provider errors:** not-found means the provider is not above the widget (or below `MaterialApp`); watch outside build asserts; missing `notifyListeners` means no update.
- **Navigation:** `Navigator` = stack of routes; `push(MaterialPageRoute(...))`, `pop(context[, result])`, `pushNamed` + `routes` map, `arguments` + `ModalRoute.of(context)!.settings.arguments`; `pushReplacement`; drawer + `Scaffold.of`; `DefaultTabController`/`TabBar`/`TabBarView`; bottom bar with ephemeral index.
- **Forms:** `Form(key: _formKey)` + `TextFormField(validator:, onSaved:)`; validator returns `null` or a message; `validate()` then `save()`; `autovalidateMode`; dispose controllers.
- **Keys:** identity for element matching; `ValueKey(item.id)` for reorderable lists; `GlobalKey<FormState>` for forms; never create in `build`; never duplicate.
- **Testing:** unit = `test` + `expect`; widget = `testWidgets` + `pumpWidget` + finders + `tap`/`enterText` + `pump`/`pumpAndSettle`; fake async needs `pump(duration)`; files end `_test.dart`; two tests = happy path + edge case.
- **Debugging:** read message → find your frame → hypothesise → minimal fix. Know the exception table. For “UI doesn't update” follow setState → watch → provider above → notify → stable state.
- **Bridge:** gestures (`GestureDetector`, `InkWell`), JSON (`jsonDecode`/`jsonEncode`, `fromJson`), dates (`DateTime`, `compareTo`, `sort`), `FutureBuilder` (create future once), persistence (`SharedPreferences`).
:::

## 12. Self-test

**Part A.**

1. Explain ephemeral state vs app state in two or three sentences.
2. Explain `context.watch` vs `context.read`.

**Part B — predict what rebuilds / what happens.**

3. A `CartPage` displays `context.watch<Cart>().count` and has a button whose `onPressed` calls `context.read<Cart>().add('x')`. You tap the button. Which widgets rebuild, and what does the count show?
4. Same code but the display line uses `context.read<Cart>().count`. What do you see after the tap?
5. A `List<NameField>` (stateful, owns a `TextEditingController`) is built with `for (final n in names) NameField(name: n)` and `names` is reversed. What is the visible bug and the one-line fix?

**Part C — find and fix.**

6. `MaterialApp(home: ChangeNotifierProvider(create: (_) => Cart(), child: HomePage()))` and a pushed `CartPage` calls `context.watch<Cart>()`. What error, and what is the fix?
7. `routes: {'/': (c) => Home(), '/about': (c) => About()}`; button calls `Navigator.pushNamed(context, '/About')`. What happens?
8. A `Form` has `TextFormField(validator: (v) => v.isEmpty ? 'Required' : 'OK')`. The user types “Coffee”. What does the field show when `validate()` runs?

**Part D — complete.**

9. Fill in the notifier method: `void remove(String item) { _items.________(item); ________(); }`
10. Write a validator `String? _validateQuantity(String? v)` that rejects empty, non-numeric, and “< 1”.

**Part E — write two tests.**

11. For `int countVowels(String s)`.
12. For a widget `GreetingPage` that shows “Hello” and a button that changes it to “Goodbye”.

::: answer
1. Ephemeral state belongs to a single widget and nothing else needs it — text field input, selected tab, animation — and it lives in the `State` object, changed with `setState`. App state is shared across widgets/screens or must outlive a screen — logged-in user, cart, order list — so it is kept outside the widget tree, typically in a `ChangeNotifier` provided with Provider, and changed through methods that call `notifyListeners()`. The rule: if another widget or another screen needs it, it is app state.
2. `context.watch<Cart>()` reads the provider **and subscribes** the widget, so it rebuilds whenever `Cart` calls `notifyListeners()` — used inside `build` for displaying state. `context.read<Cart>()` reads the instance **without subscribing** — used in callbacks such as `onPressed` and in `initState` to call methods, and never causes a rebuild.
3. Only widgets that called `context.watch<Cart>()` (the `CartPage` / its `Consumer`) rebuild. The count shows 1 (after `add` mutates and notifies).
4. Nothing changes: `read` did not subscribe, so the page does not rebuild and the old count stays on screen (the cart's internal count is 1, but the UI is stale).
5. The text typed in each field stays in the same screen position, so it now belongs to the wrong name (or appears under the new first name). Fix: give each field a stable key derived from the item, e.g. `NameField(key: ValueKey(n), name: n)`.
6. `Error: Could not find the correct Provider<Cart> above ...`: the provider is below `MaterialApp`'s `Navigator`, so pushed routes are not descendants of it. Wrap the whole `MaterialApp`: `ChangeNotifierProvider(create: (_) => Cart(), child: MaterialApp(home: HomePage()))`.
7. `Could not find a generator for route RouteSettings("/About", null)`: route names are case-sensitive and `'/About'` is not in `routes`. Change the call to `'/about'` (or add `'/About'`).
8. It shows the error **“OK”**, because any non-null string returned by a validator is treated as an error message. Fix: `v.isEmpty ? 'Required' : null`.
9. `remove`, `notifyListeners`.
10.
```dart
String? _validateQuantity(String? v) {
  if (v == null || v.trim().isEmpty) return 'Quantity is required';
  final n = int.tryParse(v);
  if (n == null) return 'Enter a valid number';
  if (n < 1) return 'Quantity must be at least 1';
  return null;
}
```
11.
```dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('countVowels', () {
    test('counts vowels in a normal word', () {
      expect(countVowels('Flutter'), 2);       // u, e
      expect(countVowels('AEIOU'), 5);
    });

    test('returns 0 for an empty or consonant-only string', () {
      expect(countVowels(''), 0);
      expect(countVowels('rhythm'), 0);
    });
  });
}
```
12.
```dart
testWidgets('shows Hello and changes to Goodbye on tap', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: GreetingPage()));
  expect(find.text('Hello'), findsOneWidget);

  await tester.tap(find.byType(ElevatedButton));
  await tester.pump();

  expect(find.text('Goodbye'), findsOneWidget);
  expect(find.text('Hello'), findsNothing);
});
```
:::

Next: **Book 6 — Exercise Workbook** (drills per chapter with solutions), then **Book 7 — Mock Exams**.
