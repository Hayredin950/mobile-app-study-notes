import 'package:flutter/material.dart';
class Home extends StatefulWidget {
  const Home({super.key});
  @override
  State<Home> createState() => _HomeState();
}
class _HomeState extends State<Home> {
  final GlobalKey<FormState> _form = GlobalKey<FormState>();
  Order _order = Order();
  String? _validateItemRequired(String value) {
    return value.isEmpty ? 'Item required' : null;
  }

  String? _validateItemCount(String value) {
    int? _valueAsInt = value.isEmpty ? 0 : int.tryParse(value);
    return _valueAsInt == 0 ? 'At least order one item' : null;
  }

  void _submitOrder() {
    if (_form.currentState!.validate()) {
      _form.currentState!.save();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content:
        Text('Your order: \nItem: ${_order.item}\nQuantity: ${_order.quantity}')));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Form Demo'),
        backgroundColor: Colors.amberAccent,
      ),
      body: SafeArea(
        child: Padding(
          padding: EdgeInsets.all(20.0),
          child: Column(children: [
            Form(
              key: _form,
              autovalidateMode: AutovalidateMode.always,
              child: Padding(padding: EdgeInsets.all(20.0),
              child: Column(
                children: [
                  TextFormField(
                    decoration: InputDecoration(
                      hintText: 'Coffee', labelText: 'Item',
                    ),
                    validator: (value) => _validateItemRequired(value!),
                    onSaved: (value) => _order.item = value!,
                  ),
                  TextFormField(
                    decoration: InputDecoration(
                      hintText: '2', labelText: 'Quantity'
                    ),
                    validator: (value) => _validateItemCount(value!),
                    onSaved: (value) => _order.quantity = int.tryParse(value!),
                  )
                ],
              ),),
            ),
            Divider(thickness: 1.5,),
            ElevatedButton(
              onPressed: () => _submitOrder(),
              child: Text('Order'))]),
        ),
      ),
    );
  }
}

class Order {
  late String item;
  late int? quantity;
}
