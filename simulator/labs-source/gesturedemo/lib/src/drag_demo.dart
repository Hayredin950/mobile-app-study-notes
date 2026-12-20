import 'package:flutter/material.dart';

class DragDemo extends StatefulWidget {
  const DragDemo({super.key});

  @override
  State<DragDemo> createState() => _DragDemoState();
}

class _DragDemoState extends State<DragDemo> {
  static const double box = 80; // size of the draggable box

  double _x = 0; // the box's distance from the left edge
  String _direction = 'Drag the box left or right'; // text shown on screen

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Horizontal Drag')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // The text that reports what the finger is doing
            Text(_direction, style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 4),
            Text('Position: ${_x.round()}'),
            const SizedBox(height: 16),

            // The grey track the box moves in
            SizedBox(
              height: 140,
              child: LayoutBuilder(
                builder: (context, c) {
                  return Container(
                    color: Colors.grey.shade200,
                    child: Stack(
                      children: [
                        Positioned(
                          left: _x,
                          top: (c.maxHeight - box) / 2,
                          child: GestureDetector(
                            onHorizontalDragUpdate: (details) {
                              setState(() {
                                // move the box
                                _x = (_x + details.delta.dx)
                                    .clamp(0.0, c.maxWidth - box)
                                    .toDouble();

                                // report the direction
                                if (details.delta.dx > 0) {
                                  _direction = 'Dragging to the right →';
                                } else if (details.delta.dx < 0) {
                                  _direction = '← Dragging to the left';
                                }
                              });
                            },
                            onHorizontalDragEnd: (details) {
                              setState(
                                () => _direction = 'Released. Drag again',
                              );
                            },
                            child: Container(
                              width: box,
                              height: box,
                              color: Colors.teal,
                              child: const Icon(
                                Icons.swap_horiz,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
