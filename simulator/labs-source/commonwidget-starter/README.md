# CommonWidget starter

The starter widget project shared as `resource/CommonWidget` (only `lib/` was
provided in the original zip).

## Known issues to fix

1. The first `Row` holds two unwrapped `Text` widgets; on narrow phones it
   overflows (`A RenderFlex overflowed by N pixels on the right`). Replace the
   `Row` with `Wrap`.
2. `Image.asset('assets/images/CS.jpg')` points at a file that was never shipped.
   Add the image under `assets/images/` (and keep `assets/images/` listed in
   `pubspec.yaml`), or the app throws `Unable to load asset`.
3. `ToDoMenuItem` uses `late final` nullable fields; the completed project uses
   `const` fields with `required` and a typed `PopupMenuButton<ToDoMenuItem>`.

Run: unzip, then inside the folder run `flutter create .` once to add the
platform folders, `flutter pub get`, and `flutter run`.
