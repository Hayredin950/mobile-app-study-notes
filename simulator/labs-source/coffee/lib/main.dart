import 'package:coffee/src/coffeeprefs.dart';
import 'package:flutter/material.dart';
import 'package:coffee/src/home.dart';

void main() {
  runApp(MaterialApp(home: Home()));
}

// class SandBox extends StatelessWidget {
//   const new({super.key});

//   @override
//   Widget build(BuildContext context) {
//     return Scaffold(
//       appBar: AppBar(
//         title: Text('My Coffee ☕'),
//         centerTitle: true,
//         backgroundColor: Colors.brown[600],
//         foregroundColor: Colors.white,
//       ),
//       body: Column(
//         crossAxisAlignment: CrossAxisAlignment.stretch,
//         mainAxisAlignment: MainAxisAlignment.start,
//         children: [
//           Container(
//             color: Colors.brown[600],
//             padding: EdgeInsets.all(15),
//             child: Coffeeprefs(),
//           ),

//           Container(
//             color: Colors.brown[600],
//             padding: EdgeInsets.all(15),
//             child: Coffeeprefs(),
//           ),
//         ],
//       ),
//     );
//   }
// }
