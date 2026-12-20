//name : Hayredin mohammed
// id : UGR/2361/16
// Telegram: @HayreKhan

//name : Bemnet Tesfaye
// id : UGR/3266/16
// Telegram: @bemnet836

import 'package:flutter/material.dart';

class Home extends StatefulWidget {
  const Home({super.key});

  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> {
  final GlobalKey<FormState> _form = GlobalKey<FormState>();
  final Order order = Order();

  String? validateItemRequired(String? value) =>
      (value == null || value.trim().isEmpty) ? 'Item required' : null;

  String? validateItemCount(String? value) {
    if (value == null || value.trim().isEmpty) return 'Quantity required';
    final number = int.tryParse(value);
    if (number == null) return 'Enter a whole number';
    if (number < 1) return 'Quantity must be greater than 0';
    return null;
  }

  String? validateEmail(String? value) {
    if (value == null || value.trim().isEmpty) return 'Email required';
    final emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$');
    if (!emailPattern.hasMatch(value.trim())) {
      return 'Enter a valid email (example: hayredin===@mail.com)';
    }
    return null;
  }

  void _submit() {
    if (_form.currentState!.validate()) {
      _form.currentState!.save();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Ordered ${order.quantity} x ${order.item}, receipt to ${order.email}',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Form Demo'),
        backgroundColor: Colors.amberAccent,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          child: Padding(
            padding: const EdgeInsets.all(20.0),
            child: Form(
              key: _form,
              autovalidateMode: AutovalidateMode.onUserInteraction,
              child: Column(
                children: [
                  TextFormField(
                    decoration: const InputDecoration(
                      labelText: 'Item',
                      hintText: 'coffee', // placeholder
                      floatingLabelBehavior: FloatingLabelBehavior.always,
                      border: OutlineInputBorder(),
                    ),
                    validator: validateItemRequired,
                    onSaved: (value) => order.item = value!.trim(),
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'Quantity',
                      hintText: '2', // placeholder
                      floatingLabelBehavior: FloatingLabelBehavior.always,
                      border: OutlineInputBorder(),
                    ),
                    validator: validateItemCount,
                    onSaved: (value) =>
                        order.quantity = int.parse(value!.trim()),
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(
                      labelText: 'Email',
                      hintText: 'hayredin@gmail.com', // placeholder
                      floatingLabelBehavior: FloatingLabelBehavior.always,
                      prefixIcon: Icon(Icons.email_outlined),
                      border: OutlineInputBorder(),
                    ),
                    validator: validateEmail,
                    onSaved: (value) => order.email = value!.trim(),
                  ),
                  const SizedBox(height: 16),
                  ElevatedButton(
                    onPressed: _submit,
                    child: const Text('Submit'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class Order {
  late String item;
  late int quantity;
  late String email;
}
