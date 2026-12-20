import 'package:flutter/material.dart';

class Aboutpage extends StatelessWidget {
  final String? title;
  final num? id;
  const Aboutpage({super.key, required this.title, required this.id});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('About Page')),
      body: Center(
        child: ElevatedButton(
          onPressed: () {
            Navigator.pop(context);
          },
          child: Text("I am $title and my id is $id"),
        ),
      ),
    );
  }
}
