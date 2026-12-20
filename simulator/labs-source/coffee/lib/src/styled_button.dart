import 'package:flutter/material.dart';

class StyledButton extends StatelessWidget {
  const new({super.key, required this.child, required this.onPressed});

  final Widget child;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return FilledButton(
      onPressed: onPressed,
      child: child,
      style: FilledButton.styleFrom(
        foregroundColor: Colors.brown[100],
        backgroundColor: Colors.brown[600],
      ),
    );
  }
}
