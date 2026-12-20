import 'package:flutter/material.dart';

class Searchpage extends StatelessWidget {
  const Searchpage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Search Page'),
        backgroundColor: const Color.fromARGB(255, 209, 238, 245),
      ),
      body: Center(
        child: Icon(
          Icons.search,
          size: 200,
          color: const Color.fromARGB(255, 243, 33, 236),
        ),
      ),
    );
  }
}
