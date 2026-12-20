import 'package:flutter/material.dart';

class Homepage extends StatelessWidget {
  const Homepage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Homepage'),
        backgroundColor: const Color.fromARGB(255, 209, 238, 245),
      ),
      body: Center(
        child: Center(
          child: Icon(
            Icons.home,
            size: 200,
            color: const Color.fromARGB(255, 243, 33, 121),
          ),
        ),
      ),
    );
  }
}
