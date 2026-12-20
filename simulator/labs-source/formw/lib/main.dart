//name : Hayredin mohammed
// id : UGR/2361/16
// Telegram: @HayreKhan

//name : Bemnet Tesfaye
// id : UGR/3266/16
// Telegram: @bemnet836
import 'package:flutter/material.dart';

import 'src/home.dart';

void main() {
  runApp(const MainApp());
}

class MainApp extends StatelessWidget {
  const MainApp({super.key});
  @override
  Widget build(BuildContext context) {
    return const MaterialApp(home: Home(), debugShowCheckedModeBanner: false);
  }
}
