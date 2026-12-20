import 'package:flutter/material.dart';

// ---------------------------------------------------------------
// TaskMate - a simple demo to-do app
// Features: add, complete, swipe-to-delete with undo, filters,
// stats page, dark mode, bottom navigation.
// No packages and no images needed.
// ---------------------------------------------------------------

void main() => runApp(const TaskApp());

// 1) DATA: what a task looks like
class Task {
  String title;
  String category;
  bool done;

  Task({required this.title, required this.category, this.done = false});
}

const List<String> kCategories = ['Study', 'Work', 'Personal'];

// 2) APP ROOT: holds the theme (light/dark)
class TaskApp extends StatefulWidget {
  const TaskApp({super.key});

  @override
  State<TaskApp> createState() => _TaskAppState();
}

class _TaskAppState extends State<TaskApp> {
  bool _isDark = false;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'TaskMate',
      themeMode: _isDark ? ThemeMode.dark : ThemeMode.light,
      theme: ThemeData(colorSchemeSeed: Colors.teal, useMaterial3: true),
      darkTheme: ThemeData(
        colorSchemeSeed: Colors.teal,
        brightness: Brightness.dark,
        useMaterial3: true,
      ),
      home: HomeShell(
        isDark: _isDark,
        onThemeChanged: (value) => setState(() => _isDark = value),
      ),
    );
  }
}

// 3) MAIN SCREEN: app bar + bottom navigation + 3 pages
class HomeShell extends StatefulWidget {
  final bool isDark;
  final ValueChanged<bool> onThemeChanged;

  const HomeShell({
    super.key,
    required this.isDark,
    required this.onThemeChanged,
  });

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _tab = 0; // 0 = Tasks, 1 = Stats, 2 = Settings
  int _filter = 0; // 0 = All, 1 = Active, 2 = Done

  final List<Task> _tasks = [
    Task(title: 'Finish Flutter lab', category: 'Study'),
    Task(title: 'Read chapter 4 notes', category: 'Study', done: true),
    Task(title: 'Reply to emails', category: 'Work'),
    Task(title: 'Buy groceries', category: 'Personal'),
  ];

  // ---------- helpers ----------
  List<Task> get _visibleTasks {
    if (_filter == 1) return _tasks.where((t) => !t.done).toList();
    if (_filter == 2) return _tasks.where((t) => t.done).toList();
    return _tasks;
  }

  void _addTask(String title, String category) {
    setState(() => _tasks.insert(0, Task(title: title, category: category)));
  }

  void _clearCompleted() {
    setState(() => _tasks.removeWhere((t) => t.done));
  }

  void _showMessage(String text, {SnackBarAction? action}) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(text), action: action));
  }

  // ---------- add-task bottom sheet ----------
  void _showAddSheet() {
    final controller = TextEditingController();
    String category = kCategories.first;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true, // lets the sheet move above the keyboard
      showDragHandle: true,
      builder: (sheetContext) {
        // StatefulBuilder lets the sheet redraw itself when a chip is chosen
        return StatefulBuilder(
          builder: (context, setSheetState) {
            void submit() {
              final text = controller.text.trim();
              if (text.isEmpty) return; // ignore empty input
              _addTask(text, category);
              Navigator.pop(sheetContext);
            }

            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                0,
                20,
                MediaQuery.of(context).viewInsets.bottom + 20,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'New task',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: controller,
                    autofocus: true,
                    textInputAction: TextInputAction.done,
                    onSubmitted: (_) => submit(),
                    decoration: const InputDecoration(
                      labelText: 'What needs to be done?',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Wrap(
                    spacing: 8,
                    children: kCategories.map((c) {
                      return ChoiceChip(
                        label: Text(c),
                        selected: category == c,
                        onSelected: (_) => setSheetState(() => category = c),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: submit,
                      child: const Text('Add task'),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  // ---------- PAGE 1: tasks ----------
  Widget _buildTasksPage() {
    final tasks = _visibleTasks;

    return Column(
      children: [
        // Filter chips
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
          child: Row(
            children: [
              for (final entry in ['All', 'Active', 'Done'].asMap().entries)
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(entry.value),
                    selected: _filter == entry.key,
                    onSelected: (_) => setState(() => _filter = entry.key),
                  ),
                ),
            ],
          ),
        ),
        // List or empty state
        Expanded(
          child: tasks.isEmpty
              ? _buildEmptyState()
              : ListView.builder(
                  padding: const EdgeInsets.fromLTRB(12, 4, 12, 90),
                  itemCount: tasks.length,
                  itemBuilder: (context, index) => _buildTaskTile(tasks[index]),
                ),
        ),
      ],
    );
  }

  Widget _buildEmptyState() {
    final color = Theme.of(context).colorScheme.outline;
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.task_alt, size: 72, color: color),
          const SizedBox(height: 12),
          Text('Nothing here yet', style: TextStyle(fontSize: 18, color: color)),
          const SizedBox(height: 4),
          Text('Tap + to add a task', style: TextStyle(color: color)),
        ],
      ),
    );
  }

  Widget _buildTaskTile(Task task) {
    final scheme = Theme.of(context).colorScheme;

    return Dismissible(
      key: ObjectKey(task), // unique identity for each tile
      direction: DismissDirection.endToStart, // swipe right-to-left
      background: Container(
        alignment: Alignment.centerRight,
        padding: const EdgeInsets.only(right: 24),
        margin: const EdgeInsets.symmetric(vertical: 4),
        decoration: BoxDecoration(
          color: scheme.errorContainer,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Icon(Icons.delete, color: scheme.onErrorContainer),
      ),
      onDismissed: (_) {
        final position = _tasks.indexOf(task);
        setState(() => _tasks.remove(task));
        _showMessage(
          '"${task.title}" deleted',
          action: SnackBarAction(
            label: 'UNDO',
            onPressed: () => setState(() => _tasks.insert(position, task)),
          ),
        );
      },
      child: Card(
        margin: const EdgeInsets.symmetric(vertical: 4),
        child: ListTile(
          leading: Checkbox(
            value: task.done,
            onChanged: (value) => setState(() => task.done = value ?? false),
          ),
          title: Text(
            task.title,
            style: TextStyle(
              decoration: task.done ? TextDecoration.lineThrough : null,
              color: task.done ? scheme.outline : null,
            ),
          ),
          subtitle: Text(task.category),
          onTap: () => setState(() => task.done = !task.done),
        ),
      ),
    );
  }

  // ---------- PAGE 2: stats ----------
  Widget _buildStatsPage() {
    final total = _tasks.length;
    final done = _tasks.where((t) => t.done).length;
    final progress = total == 0 ? 0.0 : done / total;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          children: [
            _statCard('Total', '$total', Icons.list_alt),
            const SizedBox(width: 12),
            _statCard('Done', '$done', Icons.check_circle_outline),
            const SizedBox(width: 12),
            _statCard('Left', '${total - done}', Icons.pending_actions),
          ],
        ),
        const SizedBox(height: 24),
        Text('Progress', style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        ClipRRect(
          borderRadius: BorderRadius.circular(8),
          child: LinearProgressIndicator(value: progress, minHeight: 12),
        ),
        const SizedBox(height: 6),
        Text('${(progress * 100).round()}% completed'),
        const SizedBox(height: 24),
        Text('By category', style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        for (final c in kCategories)
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.label_outline),
            title: Text(c),
            trailing: Text(
              '${_tasks.where((t) => t.category == c).length}',
              style: Theme.of(context).textTheme.titleMedium,
            ),
          ),
      ],
    );
  }

  Widget _statCard(String label, String value, IconData icon) {
    return Expanded(
      child: Card(
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 16),
          child: Column(
            children: [
              Icon(icon),
              const SizedBox(height: 8),
              Text(
                value,
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              Text(label),
            ],
          ),
        ),
      ),
    );
  }

  // ---------- PAGE 3: settings ----------
  Widget _buildSettingsPage() {
    return ListView(
      children: [
        SwitchListTile(
          secondary: const Icon(Icons.dark_mode_outlined),
          title: const Text('Dark mode'),
          value: widget.isDark,
          onChanged: widget.onThemeChanged,
        ),
        ListTile(
          leading: const Icon(Icons.cleaning_services_outlined),
          title: const Text('Clear completed tasks'),
          onTap: () {
            _clearCompleted();
            _showMessage('Completed tasks cleared');
          },
        ),
        const Divider(),
        const ListTile(
          leading: Icon(Icons.info_outline),
          title: Text('TaskMate'),
          subtitle: Text('Demo app, version 1.0'),
        ),
      ],
    );
  }

  // ---------- the screen ----------
  @override
  Widget build(BuildContext context) {
    const titles = ['My Tasks', 'Statistics', 'Settings'];
    final pages = [_buildTasksPage(), _buildStatsPage(), _buildSettingsPage()];

    return Scaffold(
      appBar: AppBar(
        title: Text(titles[_tab]),
        actions: [
          if (_tab == 0)
            PopupMenuButton<String>(
              onSelected: (value) {
                if (value == 'clear') {
                  _clearCompleted();
                  _showMessage('Completed tasks cleared');
                }
              },
              itemBuilder: (context) => const [
                PopupMenuItem(value: 'clear', child: Text('Clear completed')),
              ],
            ),
        ],
      ),
      body: SafeArea(child: pages[_tab]),
      floatingActionButton: _tab == 0
          ? FloatingActionButton.extended(
              onPressed: _showAddSheet,
              icon: const Icon(Icons.add),
              label: const Text('Add task'),
            )
          : null,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (index) => setState(() => _tab = index),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.checklist_outlined),
            selectedIcon: Icon(Icons.checklist),
            label: 'Tasks',
          ),
          NavigationDestination(
            icon: Icon(Icons.bar_chart_outlined),
            selectedIcon: Icon(Icons.bar_chart),
            label: 'Stats',
          ),
          NavigationDestination(
            icon: Icon(Icons.settings_outlined),
            selectedIcon: Icon(Icons.settings),
            label: 'Settings',
          ),
        ],
      ),
    );
  }
}
