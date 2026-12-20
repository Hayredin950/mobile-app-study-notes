import 'package:flutter/material.dart';
import 'package:coffee/src/style_body_text.dart';
import 'package:coffee/src/styled_button.dart';

class Coffeeprefs extends StatefulWidget {
  const new({super.key});

  @override
  State<Coffeeprefs> createState() => _CoffeeprefsState();
}

class _CoffeeprefsState extends State<Coffeeprefs> {
  int strength = 1;
  int sugar = 0;

  void increaseStrength() {
    setState(() {
      strength = strength < 5 ? strength + 1 : 1;
    });
  }

  void increaseSugar() {
    setState(() {
      sugar = sugar < 5 ? sugar + 1 : 0;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Row(
          children: [
            StyleBodyText("Strength"),
            for (int i = 0; i < strength; i++)
              Image.asset(
                "assets/img/coffee_bean.png",
                width: 25,
                color: Colors.brown[100],
                colorBlendMode: BlendMode.multiply,
              ),
            Expanded(child: SizedBox()),
            StyledButton(child: Text("+"), onPressed: increaseStrength),
          ],
        ),
        const SizedBox(height: 12), // gap between the rows

        Row(
          children: [
            StyleBodyText("suger"),
            for (int i = 0; i < sugar; i++)
              Image.asset(
                "assets/img/sugar_cube.png",
                width: 25,
                color: Colors.brown[100],
                colorBlendMode: BlendMode.multiply,
              ),

            Expanded(child: SizedBox()),
            StyledButton(onPressed: increaseSugar, child: Text("+")),
          ],
        ),
      ],
    );
  }
}
