/* ==========================================================================
   Interactive demos — Book 5 (part 3): test runner, error decoder quiz
   ========================================================================== */
(function () {
  'use strict';
  const DEMOS = window.DEMOS;

  // --------------------------------------------------------------- test-runner
  DEMOS['test-runner'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const bugs = { notify: false, remove: false, noSetState: false };
    let results = [];       // 'idle' | 'pass' | 'fail'
    let messages = [];      // failure detail per test
    let outLines = [];      // { html, cls }
    let selected = 0;
    let running = false;
    let ranAnything = false;

    const tests = [
      {
        id: 'empty', kind: 'Unit test', group: 'CartModel', name: 'starts empty',
        why: '<b>Unit test</b> — runs pure Dart with no widgets. It constructs a fresh <code>CartModel</code> in Arrange and asserts the initial count is 0. This is the simplest happy-path check.',
        code: `test('starts empty', () {
  // Arrange
  final cart = CartModel();
  // Act + Assert
  expect(cart.count, 0);
  expect(cart.items, isEmpty);
});`,
        run() { return { pass: true }; },
      },
      {
        id: 'add', kind: 'Unit test', group: 'CartModel', name: 'addItem increases the count',
        why: '<b>Unit test</b> — Arrange a CartModel, Act by calling <code>addItem</code>, Assert both the count and the contents with the <code>contains</code> matcher. One behaviour per test.',
        code: `test('addItem increases the count', () {
  final cart = CartModel();
  cart.addItem('Coffee');
  expect(cart.count, 1);
  expect(cart.items, contains('Coffee'));
});`,
        run() { return { pass: true }; },
      },
      {
        id: 'notify', kind: 'Unit test', group: 'CartModel', name: 'addItem notifies listeners',
        why: '<b>Unit test</b> — verifies the notifier contract: add a listener that counts notifications, call <code>addItem</code>, expect exactly 1 notification. If <code>notifyListeners()</code> is missing, the UI would never rebuild — this test catches it without any widgets.',
        code: `test('addItem notifies listeners', () {
  final cart = CartModel();
  int notifications = 0;
  cart.addListener(() => notifications++);

  cart.addItem('Coffee');

  expect(notifications, 1);
});`,
        run() {
          return bugs.notify
            ? { pass: false, message: 'Expected: <1>\n  Actual: <0>\n\nnotifyListeners() was never called in addItem().' }
            : { pass: true };
        },
      },
      {
        id: 'remove', kind: 'Unit test', group: 'CartModel', name: 'removeItem removes the item',
        why: '<b>Unit test</b> — adds two items, removes the first, then checks the count and that the list no longer contains it using the <code>isNot(contains(...))</code> matcher.',
        code: `test('removeItem removes the item', () {
  final cart = CartModel()
    ..addItem('Coffee')
    ..addItem('Tea');

  cart.removeItem('Coffee');

  expect(cart.count, 1);
  expect(cart.items, isNot(contains('Coffee')));
});`,
        run() {
          return bugs.remove
            ? { pass: false, message: 'Expected: <1>\n  Actual: <2>\n\nremoveItem() skipped index 0, so both items are still in the cart.' }
            : { pass: true };
        },
      },
      {
        id: 'counter', kind: 'Widget test', group: 'widget', name: 'counter increments on tap',
        why: '<b>Widget test</b> — pumps the real widget tree, asserts what is on screen, taps the <code>+</code> icon like a user, pumps one frame, then asserts the new text. If the button forgets <code>setState()</code>, the counter field changes but <code>build()</code> never runs again, so <code>find.text(\'1\')</code> finds nothing.',
        code: `testWidgets('counter starts at 0 and increments on tap', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: CounterPage()));

  expect(find.text('0'), findsOneWidget);

  await tester.tap(find.byIcon(Icons.add));
  await tester.pump();                       // one frame

  expect(find.text('1'), findsOneWidget);
  expect(find.text('0'), findsNothing);
});`,
        run() {
          return bugs.noSetState
            ? { pass: false, message: 'Expected: exactly one matching candidate\n  Actual: Found 0 widgets with text "1": []\n  Actual: Found 1 widget with text "0": [Text("0")]\n\nThe + button changed _count without calling setState(), so build() never re-ran.' }
            : { pass: true };
        },
      },
      {
        id: 'form', kind: 'Widget test', group: 'widget', name: 'empty form shows validator errors',
        why: '<b>Widget test</b> — pumps <code>OrderForm</code>, taps the Order button, pumps one frame and checks that both validator messages appear. It tests user-visible behaviour, not private fields.',
        code: `testWidgets('empty order form shows validation errors', (tester) async {
  await tester.pumpWidget(const MaterialApp(home: OrderForm()));

  await tester.tap(find.text('Order'));
  await tester.pump();

  expect(find.text('Item required'), findsOneWidget);
  expect(find.text('Quantity required'), findsOneWidget);
});`,
        run() { return { pass: true }; },
      },
    ];

    const bugInfo = {
      notify: { title: 'Bug: addItem() forgets notifyListeners()', code: `void addItem(String item) {\n  _items.add(item);\n  // notifyListeners();  ← removed\n}`, test: 'notify' },
      remove: { title: 'Bug: removeItem() ignores index 0', code: `void removeItem(String item) {\n  final i = _items.indexOf(item);\n  if (i <= 0) return;       // ← bug: index 0 returns early\n  _items.removeAt(i);\n}`, test: 'remove' },
      noSetState: { title: 'Bug: + button forgets setState()', code: `onPressed: () {\n  _count++;                  // ← no setState(() { ... })\n},`, test: 'counter' },
    };
    const delay = ms => new Promise(res => setTimeout(res, ms));

    root.innerHTML = `
<div class="lab">
  <div class="lab-grid two">
    <div class="lab-col">
      <div class="test-output" id="trOut" style="min-height:150px;max-height:320px">$ flutter test</div>
      <div class="lab-row">
        <button type="button" class="btn btn-primary" id="trRunAll">▶ Run all tests</button>
        <button type="button" class="btn" id="trRunSel">▶ Run selected test</button>
        <span class="pill" id="trSummary">not run yet</span>
      </div>
      <div class="lab-col" id="trList" style="gap:6px"></div>
    </div>
    <div class="lab-col">
      <div class="control">Inject a bug into the app code, then re-run
        <label class="switch danger" style="margin-top:4px"><input type="checkbox" id="trBugNotify"><span class="track"></span>${esc(bugInfo.notify.title)}</label>
        <label class="switch danger" style="margin-top:4px"><input type="checkbox" id="trBugRemove"><span class="track"></span>${esc(bugInfo.remove.title)}</label>
        <label class="switch danger" style="margin-top:4px"><input type="checkbox" id="trBugNoSetState"><span class="track"></span>${esc(bugInfo.noSetState.title)}</label>
      </div>
      <div id="trBugNote"></div>
      <div class="lab-callout" id="trWhy"></div>
      <pre class="code-mini" id="trCode" style="max-height:320px"></pre>
    </div>
  </div>
</div>`;
    const $ = s => root.querySelector(s);

    function rowsHtml() {
      return tests.map((t, i) => {
        const st = results[i] || 'idle';
        const bg = st === 'pass' ? '' : st === 'fail' ? '' : 'background:#cbd5e1;color:#334155';
        const mark = st === 'pass' ? '✓' : st === 'fail' ? '✕' : '·';
        return `<button type="button" class="test-row${st === 'pass' ? ' pass' : st === 'fail' ? ' fail' : ''}${i === selected ? ' active' : ''}" data-tr-sel="${i}" style="width:100%;text-align:left;cursor:pointer;font-family:inherit;${i === selected ? 'border-color:#7aa7e0;box-shadow:0 0 0 3px rgba(47,109,179,.1);' : ''}">
          <span class="tic"${st === 'idle' ? ` style="${bg}"` : ''}>${mark}</span>
          <span class="tname">${esc(t.group)} · ${esc(t.name)}</span>
          <span class="pill" style="font-size:10.5px;padding:1px 7px">${t.kind}</span>
        </button>`;
      }).join('');
    }

    function outHtml() {
      if (!outLines.length) return '<span class="dim">$ flutter test\n(no tests run yet — press “Run all tests”)</span>';
      return outLines.map(l => l.cls ? `<span class="${l.cls}">${l.html}</span>` : l.html).join('\n');
    }

    function bugNoteHtml() {
      const active = Object.keys(bugs).filter(k => bugs[k]);
      if (!active.length) return '';
      return active.map(k => `<div class="lab-callout bad" style="font-size:12.5px;padding:9px 12px"><b>${esc(bugInfo[k].title)}</b><pre class="code-mini" style="margin:6px 0 0;font-size:11.5px;max-height:110px">${S.hl(bugInfo[k].code)}</pre></div>`).join('');
    }

    function paint() {
      const out = $('#trOut');
      out.innerHTML = outHtml();
      out.scrollTop = out.scrollHeight;
      $('#trList').innerHTML = rowsHtml();
      const done = results.filter(r => r === 'pass' || r === 'fail').length;
      let failed = results.filter(r => r === 'fail').length;
      let passed = results.filter(r => r === 'pass').length;
      const sum = $('#trSummary');
      if (running) { sum.className = 'pill warn'; sum.textContent = 'running…'; }
      else if (!done) { sum.className = 'pill'; sum.textContent = 'not run yet'; }
      else if (failed) { sum.className = 'pill bad'; sum.textContent = `${passed} passed · ${failed} failed`; }
      else { sum.className = 'pill good'; sum.textContent = `${passed} passed · 0 failed`; }
      const t = tests[selected];
      $('#trWhy').innerHTML = t.why;
      $('#trCode').innerHTML = S.hl(t.code);
      $('#trBugNote').innerHTML = bugNoteHtml();
      $('#trRunAll').disabled = running;
      $('#trRunSel').disabled = running;
      $('#trBugNotify').checked = bugs.notify;
      $('#trBugRemove').checked = bugs.remove;
      $('#trBugNoSetState').checked = bugs.noSetState;
    }

    function resetResults() {
      results = tests.map(() => 'idle'); messages = tests.map(() => ''); outLines = []; ranAnything = false;
    }

    async function runTests(indices) {
      if (running) return;
      running = true;
      outLines = [];
      if (indices.length === tests.length) {
        results = tests.map(() => 'idle'); messages = tests.map(() => '');
      } else {
        indices.forEach(i => { results[i] = 'idle'; messages[i] = ''; });
      }
      ranAnything = true;
      outLines.push({ html: '$ flutter test', cls: '' });
      paint();
      let plus = 0, minus = 0;
      let sec = 1;
      const totalStart = results.filter(r => r === 'pass' || r === 'fail').length;
      plus = results.filter(r => r === 'pass').length;
      minus = results.filter(r => r === 'fail').length;
      for (const idx of indices) {
        await delay(300);
        const t = tests[idx];
        const r = t.run();
        results[idx] = r.pass ? 'pass' : 'fail';
        messages[idx] = r.pass ? '' : (r.message || 'Test failed');
        selected = idx;
        if (r.pass) plus++; else minus++;
        const prefix = `00:0${sec} +${plus}${minus ? ' -' + minus : ''}: `;
        outLines.push({ html: esc(prefix + t.group + ' ' + t.name) + (r.pass ? '' : ' <span class="fail">[E]</span>'), cls: r.pass ? 'pass' : 'fail' });
        if (!r.pass) {
          r.message.split('\n').forEach(ln => outLines.push({ html: '  ' + esc(ln), cls: 'fail' }));
          outLines.push({ html: '', cls: '' });
        }
        sec = sec >= 5 ? 1 : sec + 1;
        if (sec === 1) outLines.push({ html: '00:0' + (sec + 1) + ' +' + plus + (totalStart + indices.length > tests.length ? '' : '') + ': continuing…', cls: 'dim' });
        paint();
      }
      await delay(220);
      const lastLine = minus
        ? `00:0${sec} +${plus} -${minus}: Some tests failed.`
        : `00:0${sec} +${plus}: All tests passed!`;
      outLines.push({ html: esc(lastLine), cls: minus ? 'fail' : 'pass' });
      running = false;
      paint();
      if (indices.length < tests.length) {
        // summary only counts the run window if partial; keep terminal clear
      }
    }

    root.addEventListener('click', e => {
      const row = e.target.closest('[data-tr-sel]');
      if (row) {
        selected = Number(row.dataset.trSel);
        paint(); return;
      }
      if (e.target.closest('#trRunAll')) { runTests(tests.map((_, i) => i)); return; }
      if (e.target.closest('#trRunSel')) { runTests([selected]); return; }
    });
    root.addEventListener('change', e => {
      if (e.target.id === 'trBugNotify') bugs.notify = e.target.checked;
      else if (e.target.id === 'trBugRemove') bugs.remove = e.target.checked;
      else if (e.target.id === 'trBugNoSetState') bugs.noSetState = e.target.checked;
      else return;
      resetResults();
      outLines.push({ html: '// app code changed — results cleared. Run the tests again.', cls: 'dim' });
      paint();
    });

    resetResults();
    outLines = [{ html: '// Select a test to read it, or press “Run all tests”.', cls: 'dim' }];
    paint();
  };

  // ------------------------------------------------------------- error-decoder
  DEMOS['error-decoder'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const questions = [
      {
        tag: 'Layout',
        error: 'A RenderFlex overflowed by 42 pixels on the right.',
        ctx: 'A Row holds three fixed-width cards inside a 360px-wide screen.',
        options: [
          'A Row or Column child is wider than the space available and cannot shrink.',
          'An image asset is missing from pubspec.yaml.',
          'setState() was called after dispose().',
        ],
        answer: 0,
        why: 'Row/Column measure their non-flex children at natural size. When the total width (or height) exceeds the incoming constraints, the extra pixels are drawn outside the bound — yellow-and-black stripes in debug — and the error names the overflow in pixels.',
        fix: 'Wrap flexible children in <code>Expanded</code>/<code>Flexible</code>, use <code>Wrap</code>, or scroll horizontally with <code>SingleChildScrollView(scrollDirection: Axis.horizontal)</code>.',
      },
      {
        tag: 'Layout',
        error: 'Vertical viewport was given unbounded height.',
        ctx: 'A Column has a title Text and a ListView below it.',
        options: [
          'The ListView has more than 100 items.',
          'A ListView or GridView sits inside a Column (or other unbounded-height parent) without a bounded height.',
          'A list item is missing a ValueKey.',
        ],
        answer: 1,
        why: 'A Column measures its non-flex children with unbounded vertical constraints. A vertical ListView wants to expand to fill whatever height it is given — infinite height is impossible, so it throws.',
        fix: 'Give the ListView a bounded height: wrap it in <code>Expanded</code> (fills remaining Column space) or <code>SizedBox(height: …)</code>. For short lists only, <code>shrinkWrap: true</code> also works (it disables lazy building).',
      },
      {
        tag: 'Styling',
        error: 'Cannot provide both a color and a decoration.\nThe color argument is just a shorthand for "decoration: BoxDecoration(color: color)".',
        ctx: 'A Container is supposed to have a background colour, rounded corners and a shadow.',
        options: [
          'Two Containers are siblings with the same ValueKey.',
          'The BoxDecoration has a borderRadius but no shape.',
          'The Container received both color: and decoration: at the same time.',
        ],
        answer: 2,
        why: 'Container.color is shorthand for BoxDecoration(color: …). Passing both makes Flutter unable to tell which background should win, so the constructor asserts.',
        fix: 'Pass only <code>decoration: BoxDecoration(color: Colors.blue, borderRadius: …)</code> and remove the top-level <code>color:</code> — or remove <code>decoration</code>.',
      },
      {
        tag: 'Lifecycle',
        error: 'setState() called after dispose():\n_CounterState#123 (lifecycle state: defunct, not mounted)',
        ctx: 'A page starts a Future/timer in initState; the user navigates back before it finishes.',
        options: [
          'An async callback completed after the widget was removed from the tree and called setState().',
          'setState() was called inside initState().',
          'The State class is missing a key.',
        ],
        answer: 0,
        why: 'Popping the route disposes the State: <code>mounted</code> becomes false forever. A Future, timer or stream callback that finishes later still runs and calls <code>setState()</code> on the dead State.',
        fix: 'After every <code>await</code> (or in the timer callback) check <code>if (!mounted) return;</code>. Cancel timers and subscriptions in <code>dispose()</code>.',
      },
      {
        tag: 'Provider',
        error: 'Error: Could not find the correct Provider<Cart>\nabove this Consumer<Cart> Widget',
        ctx: 'HomePage works, but pushing DetailsPage throws this while building DetailsPage.',
        options: [
          'Cart does not extend ChangeNotifier.',
          'Consumer was created inside build().',
          'The ChangeNotifierProvider<Cart> is missing from above this widget — commonly it was wrapped around home: (below MaterialApp), so a pushed route cannot see it.',
        ],
        answer: 2,
        why: 'Provider exposes values through an InheritedWidget, so lookup only walks up the ancestors of the widget. If the provider wraps <code>home:</code>, it sits below the Navigator; a newly pushed route is a sibling branch and finds nothing.',
        fix: 'Wrap the whole <code>MaterialApp</code>: <code>ChangeNotifierProvider(create: (_) =&gt; Cart(), child: MaterialApp(…))</code>, and make sure the type matches (<code>ChangeNotifierProvider&lt;Cart&gt;</code>).',
      },
      {
        tag: 'Provider',
        error: 'Tried to use `context.watch` outside the build method.\n\nThis is likely a mistake caused by either:\n* you used context.watch in a callback (like onPressed), or\n* you used context.watch in initState.',
        ctx: 'An ElevatedButton calls context.watch<Cart>().add(\'Coffee\') inside onPressed.',
        options: [
          'context.watch was called in onPressed / initState / an async callback instead of build().',
          'A StatelessWidget is not allowed to watch providers.',
          'The provider was placed above MaterialApp.',
        ],
        answer: 0,
        why: '<code>watch</code> subscribes the current widget to rebuild when the notifier fires — but callbacks and <code>initState</code> are not part of <code>build()</code>, so there is no build to re-run. Provider asserts to catch the misuse.',
        fix: 'Use <code>context.read&lt;Cart&gt;()</code> in callbacks and <code>initState</code> to call methods. Keep <code>watch</code> for displaying state inside <code>build()</code> (or <code>didChangeDependencies</code>).',
      },
      {
        tag: 'Navigation',
        error: 'Could not find a generator for route RouteSettings("/About", null)\nin the _WidgetsAppState.',
        ctx: 'The routes map contains \'/about\': (context) => const AboutPage(), and a button calls Navigator.pushNamed(context, \'/About\').',
        options: [
          'MaterialApp is missing a home: property.',
          'Another page called Navigator.pop() twice.',
          'The route name \'/About\' is not registered in the routes map — route names are case-sensitive, so it must match \'/about\' exactly.',
        ],
        answer: 2,
        why: 'Named navigation looks up the exact string in <code>MaterialApp.routes</code> (or <code>onGenerateRoute</code>). <code>\'/About\'</code> and <code>\'/about\'</code> are different keys, so no builder is found for the requested name.',
        fix: 'Use the exact registered name <code>pushNamed(context, \'/about\')</code>, or register <code>\'/About\'</code>; alternatively push a <code>MaterialPageRoute</code> directly.',
      },
      {
        tag: 'Keys',
        error: 'Duplicate keys found.\nIf multiple keyed nodes exist as siblings, each key must be unique.',
        ctx: 'A Column builds three rows, each with key: ValueKey(\'row\') or each with the same GlobalKey.',
        options: [
          'Two siblings in the same parent have the same key — keys must be unique among siblings.',
          'Any use of ValueKey in a list is an error.',
          'The Form has a GlobalKey<FormState>.',
        ],
        answer: 0,
        why: 'Flutter matches new children to old Elements by their keys. Two siblings presenting the same key make matching ambiguous, so the framework throws. A GlobalKey is even stricter: it must be unique across the whole tree.',
        fix: 'Give each sibling a unique, stable key based on the item identity — <code>ValueKey(item.id)</code>, not <code>ValueKey(index)</code> for reorderable lists, and never reuse the same GlobalKey twice.',
      },
      {
        tag: 'Forms',
        error: 'Null check operator used on a null value\n\n#0  _OrderFormState._submitOrder (package:my_app/order_form.dart:24:5)',
        ctx: 'The Order button runs if (_formKey.currentState!.validate()) { … }. The Form widget has no key: parameter.',
        options: [
          'The validator returned null for a valid field.',
          'The GlobalKey was never attached to the Form (or the form is not built yet), so _formKey.currentState is null and the ! operator throws.',
          'TextEditingController was not disposed.',
        ],
        answer: 1,
        why: '<code>_formKey.currentState</code> is only non-null while the key is attached to a mounted <code>Form</code>. Without <code>Form(key: _formKey, …)</code> — or if you call it in <code>initState</code> before build — the null-check <code>!</code> throws. (Returning null from a validator is correct: null means valid.)',
        fix: 'Pass <code>key: _formKey</code> to the <code>Form</code> and call <code>validate()</code> from a button callback (not initState). Note: <code>validate()</code> alone does not run <code>onSaved</code> — call <code>save()</code> too if you rely on it.',
      },
      {
        tag: 'Provider',
        error: 'A ChangeNotifier was used after being disposed.\n\nOnce you have called dispose() on a ChangeNotifier, it can no longer be used.',
        ctx: 'A provider-owned Cart has an async method that awaits 1 second and then calls notifyListeners(). The user pops the page before it finishes.',
        options: [
          'notifyListeners() was called too many times in one frame.',
          'Two widgets watched the same provider.',
          'An async callback called notifyListeners() after the provider left the tree and disposed the notifier.',
        ],
        answer: 2,
        why: 'Provider calls <code>dispose()</code> on the notifier it created when that provider is removed. A pending Future or timer started earlier still completes; calling <code>notifyListeners()</code> on the disposed ChangeNotifier throws.',
        fix: 'Track a <code>_disposed</code> flag set in <code>dispose()</code> and bail out after every <code>await</code>; cancel timers/subscriptions in <code>dispose()</code>. Do not call <code>dispose()</code> yourself on a provider-owned notifier.',
      },
    ];

    let idx = 0;
    let chosen = null;      // null = unanswered, else option index
    let score = 0;
    let missed = [];        // indexes answered wrongly
    let finished = false;

    root.innerHTML = `
<div class="lab">
  <div class="lab-row between">
    <div class="lab-row">
      <span class="pill info" id="edProg"></span>
      <span class="pill good" id="edScore"></span>
    </div>
    <button type="button" class="btn" id="edRestart">↺ Restart quiz</button>
  </div>
  <div id="edMain" class="lab-grid two" style="margin-top:12px"></div>
  <div id="edDone"></div>
</div>`;
    const $ = s => root.querySelector(s);

    function paint() {
      const q = questions[idx];
      $('#edProg').textContent = finished ? 'Quiz complete' : `Error ${idx + 1} / ${questions.length}`;
      $('#edScore').textContent = `Score ${score} / ${finished ? questions.length : idx + (chosen != null ? 1 : 0)}`;
      if (finished) {
        $('#edMain').hidden = true;
        const pct = score / questions.length;
        const msg = pct === 1 ? 'Perfect — you can decode every one of these errors.'
          : pct >= 0.7 ? 'Strong work. Read the missed ones once more before the exam.'
          : 'Good start — read the explanations below, then restart and try to beat your score.';
        const review = missed.length
          ? `<div class="section-head compact" style="margin:18px 0 8px"><div><h3 style="margin:0">Review the ones you missed</h3></div></div>` +
            missed.map(i => `<div class="lab-callout bad" style="margin-bottom:9px"><b>${esc(questions[i].tag)} · ${esc(questions[i].error.split('\n')[0])}</b><br>${questions[i].why}<br><b>Fix:</b> ${questions[i].fix}</div>`).join('')
          : '<div class="lab-callout good">You did not miss any — every cause and fix was correct.</div>';
        $('#edDone').innerHTML = `<div class="lab-callout good" style="font-size:16px"><b>You scored ${score} / ${questions.length}.</b> ${esc(msg)}</div><div style="margin-top:10px">${review}</div>`;
        return;
      }
      $('#edMain').hidden = false;
      $('#edDone').innerHTML = '';
      const opts = q.options.map((o, i) => {
        let cls = 'quiz-opt';
        if (chosen != null) {
          if (i === q.answer) cls += ' correct';
          else if (i === chosen) cls += ' wrong';
        }
        return `<button type="button" class="${cls}" data-ed-opt="${i}" ${chosen != null ? 'disabled' : ''}>${esc(o)}</button>`;
      }).join('');
      let explain = '';
      if (chosen != null) {
        const good = chosen === q.answer;
        explain = `<div class="lab-callout ${good ? 'good' : 'bad'}"><b>${good ? 'Correct ✓' : 'Not quite — the correct answer is highlighted.'}</b><br>${q.why}<div style="margin-top:7px"><b>The fix:</b> ${q.fix}</div></div>
          <div class="lab-row" style="margin-top:10px"><button type="button" class="btn btn-primary" id="edNext">${idx === questions.length - 1 ? 'See results →' : 'Next error →'}</button></div>`;
      }
      $('#edMain').innerHTML = `
<div class="lab-col">
  <div class="error-box"><span class="e-title">${esc(q.tag)} error · what you see</span>${esc(q.error).replace(/\n/g, '<br>')}</div>
  <div class="lab-callout"><b>Scenario:</b> ${esc(q.ctx)}</div>
</div>
<div class="lab-col">
  <div class="quiz-q">What is the cause?</div>
  <div class="quiz-opts">${opts}</div>
  <div class="quiz-explain">${explain}</div>
</div>`;
    }

    root.addEventListener('click', e => {
      const restart = e.target.closest('#edRestart');
      if (restart) {
        idx = 0; chosen = null; score = 0; missed = []; finished = false; paint(); return;
      }
      const opt = e.target.closest('[data-ed-opt]');
      if (opt && chosen == null && !finished) {
        chosen = Number(opt.dataset.edOpt);
        if (chosen === questions[idx].answer) score++;
        else missed.push(idx);
        paint(); return;
      }
      if (e.target.closest('#edNext') && chosen != null) {
        if (idx === questions.length - 1) { finished = true; }
        else { idx++; chosen = null; }
        paint();
      }
    });

    paint();
  };
})();
