# FormWidget starter

The starter form project shared as `resource/FormWidget` (only `lib/` was
provided in the original zip).

## Known bugs to fix

1. Quantity accepts negative numbers (`-3` passes validation).
2. Quantity accepts non-numbers (`abc` passes validation and saves `null`).
3. `autovalidateMode: AutovalidateMode.always` shows errors before the user has
   typed anything.
4. No email field.

The completed `formw` lab adds proper validators (`int.tryParse`, `number < 1`),
trims input, adds an email field with a regex, and uses
`AutovalidateMode.onUserInteraction`.

Run: unzip, then inside the folder run `flutter create .`, `flutter pub get`,
and `flutter run`.
