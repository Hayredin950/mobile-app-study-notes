import 'package:flutter/material.dart';

class Profilepage extends StatelessWidget {
  const Profilepage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile Page'),
        backgroundColor: const Color.fromARGB(255, 209, 238, 245),
      ),
      body: Center(
        child: Icon(
          Icons.person,
          size: 200,
          color: const Color.fromARGB(255, 33, 243, 121),
        ),
      ),
    );
  }
}
