import "package:flutter/material.dart";
import 'package:coffee/src/coffeeprefs.dart';
import 'package:coffee/src/style_body_text.dart';

class Home extends StatelessWidget {
  const Home({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('My Coffee ☕'),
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
            padding: EdgeInsets.all(15),
            child: StyleBodyText("Coffee Preferences"),
          ),

          Container(
            color: Colors.brown[100],
            padding: EdgeInsets.all(15),
            child: Coffeeprefs(),
          ),
          Expanded(
            child: Image.asset(
              'assets/img/coffee_bg.jpg',
              fit: BoxFit.fitWidth,
              alignment: Alignment.bottomCenter,
            ),
          ),
        ],
      ),
    );
  }
}
