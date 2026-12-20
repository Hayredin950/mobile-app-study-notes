import 'package:flutter/material.dart';

class Home extends StatelessWidget {
  const Home({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Gesture Demo')),
      body: Center(
        child: GestureDetector(
          child: Container(
            width: 200,
            height: 200,
            color: Colors.teal,
            child: const Center(
              child: Text('Touch me', style: TextStyle(color: Colors.white)),
            ),
          ),
          onTap: () {
            ScaffoldMessenger.of(
              context,
            ).showSnackBar(const SnackBar(content: Text('Container tapped')));
          },
          onDoubleTap: () {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Container double tapped')),
            );
          },
          onLongPress: () {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Container long pressed')),
            );
          },
          onHorizontalDragUpdate: (details) {
            String message = details.delta.dx > 0
                ? 'Dragging to the right →'
                : '← Dragging to the left';

            ScaffoldMessenger.of(context)
                .showSnackBar(SnackBar(content: Text(message)));
          },
          onPanUpdate: (details) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(
                  "Panning: ${details.delta.dx}, ${details.delta.dy}",
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
