import 'package:flutter/material.dart';

class Home extends StatelessWidget {
  const Home({super.key});
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(icon: Icon(Icons.menu), onPressed: () {}),
        title: Text("Common Widget"),
        backgroundColor: Colors.amber,
        actions: [
          IconButton(onPressed: () {}, icon: Icon(Icons.more_vert)),
          IconButton(onPressed: () {}, icon: Icon(Icons.bookmark_add_outlined)),
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          child: Padding(
            padding: EdgeInsets.all(20.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Wrap(
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      'Elective I:  ',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 16,
                      ),
                    ),
                    Text('Mobile Application Development'),
                  ],
                ),
                SizedBox(height: 20),
                Container(
                  height: 40,
                  width: 200,
                  decoration: BoxDecoration(color: Colors.grey),
                  child: Text('Within container'),
                ),
                Divider(color: Colors.black, thickness: 1.3),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    ElevatedButton(onPressed: () {}, child: Text('Register')),
                    ElevatedButton(onPressed: () {}, child: Text('Cancel')),
                  ],
                ),
                Divider(color: Colors.black, thickness: 1.3),
                const PopupMenuB(),
                Divider(color: Colors.black, thickness: 1.3),
        	Image.asset(
  'assets/images/photo1.png',
  width: 1000,
  height: 1000,
),
		
              ],
            ),
          ),
        ),
      ),
      //floatingActionButtonLocation: FloatingActionButtonLocation.endDocked,
      floatingActionButton: FloatingActionButton(
        shape: CircleBorder(),
        onPressed: () {},
        child: Icon(Icons.add_outlined),
        backgroundColor: Colors.lightGreen.shade500,
      ),
      bottomNavigationBar: BottomAppBar(
        shape: CircularNotchedRectangle(),
        color: Colors.lightGreen.shade100,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: [
            IconButton(onPressed: () {}, icon: Icon(Icons.play_arrow)),
            Icon(Icons.pause),
            SizedBox(width: 25.0),
            Icon(Icons.stop),
            Icon(Icons.record_voice_over),
            Padding(padding: EdgeInsets.all(32.0)),
          ],
        ),
      ),
    );
  }
}

class ToDoMenuItem {
  final String title;
  final IconData icon;

  const ToDoMenuItem({required this.title, required this.icon});
}

const List<ToDoMenuItem> todo = [
  ToDoMenuItem(title: 'Food', icon: Icons.fastfood),
  ToDoMenuItem(title: 'Music', icon: Icons.audiotrack),
  ToDoMenuItem(title: 'Flight', icon: Icons.flight),
];

class PopupMenuB extends StatelessWidget {
  const PopupMenuB({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      color: Colors.lightGreen.shade200,
      height: 150,
      width: double.infinity,
      child: Center(
        child: PopupMenuButton<ToDoMenuItem>(
          icon: const Icon(Icons.view_list),
          onSelected: (selectedItem) {
            ScaffoldMessenger.of(context)
                .showSnackBar(SnackBar(content: Text(selectedItem.title)));
          },

          itemBuilder: (context) => todo
              .map(
                (item) => PopupMenuItem<ToDoMenuItem>(
                  value: item,
                  child: Row(
                    children: [
                      Icon(item.icon),
                      const SizedBox(width: 8),
                      Text(item.title),
                    ],
                  ),
                ),
              )
              .toList(),
        ),
      ),
    );
  }
}
