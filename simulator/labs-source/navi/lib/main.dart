import 'package:flutter/material.dart';

import 'src/aboutpage.dart';
import 'src/homepage.dart';
import 'src/mainscreen.dart';

void main() {
  runApp(const MainApp());
}

class MainApp extends StatelessWidget {
  const MainApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      initialRoute: '/',
      routes: {
        '/': (context) => const Mainscreen(),
        // '/about': (context) => const Aboutpage(title: 'John Doe', id: 123),
      },
    );
  }
}
