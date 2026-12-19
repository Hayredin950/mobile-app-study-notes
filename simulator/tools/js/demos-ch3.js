/* ==========================================================================
   Interactive demos — Book 3: Dart playground, event loop
   ========================================================================== */
(function () {
  'use strict';
  const DEMOS = window.DEMOS;

  // ------------------------------------------------------- dart-playground
  DEMOS['dart-playground'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const presets = {
      classes: { label: 'Classes & collections', code: `class Student {
  final String name;
  int score;
  Student(this.name, this.score);

  bool get passed => score >= 50;

  @override
  String toString() => name + (passed ? ' (Pass)' : ' (Fail)');
}

void main() {
  final students = [
    Student('Amina', 78),
    Student('Ben', 42),
    Student('Chloe', 65),
  ];
  for (final s in students) {
    print(s);
  }
  final scores = students.map((s) => s.score).toList();
  final total = scores.fold(0, (a, b) => a + b);
  print('Total: ' + total.toString());
  print('Passed: ' + students.where((s) => s.passed).length.toString());
  final top = students.reduce((a, b) => a.score >= b.score ? a : b);
  print('Top: ' + top.name);
}` },
      hello: { label: 'Hello', code: `void main() {
  print('Hello, Flutter!');
  print('Dart ' + (2 + 3).toString() + ' is fun');
}` },
      collections: { label: 'Collections', code: `void main() {
  final numbers = [1, 2, 3, 4, 5];
  final doubled = numbers.map((n) => n * 2).toList();
  final evens = numbers.where((n) => n.isEven).toList();
  final sum = numbers.fold(0, (a, b) => a + b);
  print('doubled: ' + doubled.toString());
  print('evens:   ' + evens.toString());
  print('sum:     ' + sum.toString());
  final scores = {'Ali': 70, 'Sara': 88};
  print('Sara: ' + scores['Sara'].toString());
}` },
      async: { label: 'Async / await', code: `Future<void> main() async {
  print('start');
  await Future.delayed(Duration(milliseconds: 20));
  print('after await');
  final value = await Future.value(21);
  print('value * 2 = ' + (value * 2).toString());
  try {
    await Future.error(FormatException('bad data'));
  } catch (e) {
    print('caught: ' + e.toString());
  }
  print('end');
}` },
      errors: { label: 'Errors & try/catch', code: `void main() {
  final text = '42';
  print('parsed: ' + (int.parse(text) + 8).toString());
  try {
    print(int.parse('abc'));
  } catch (e) {
    print('caught: ' + e.toString());
  }
  final list = ['a', 'b'];
  print(list[1]);
  // Next line would throw RangeError:
  // print(list[5]);
}` },
    };
    let current = 'classes', timer = null;
    root.innerHTML = `
<div class="lab">
  <div class="lab-row between">
    <div class="seg" id="dpPresets">
      ${Object.keys(presets).map(k => `<button type="button" data-preset="${k}" class="${k === current ? 'active' : ''}">${esc(presets[k].label)}</button>`).join('')}
    </div>
    <span class="pill info" id="dpStatus">ready</span>
  </div>
  <div class="lab-grid two">
    <div class="lab-col">
      <div class="editor"><div class="editor-gutter" id="dpGutter">1</div><textarea id="dpEditor" spellcheck="false" aria-label="Dart code editor">${esc(presets[current].code)}</textarea></div>
      <div class="editor-bar">
        <button class="btn btn-run" id="dpRun" type="button"><span class="play">▶</span> Run (Ctrl+Enter)</button>
        <button class="btn" id="dpReset" type="button">Reset preset</button>
        <button class="btn" id="dpClear" type="button">Clear output</button>
      </div>
    </div>
    <div class="lab-col">
      <div class="console-label" style="border-radius:10px 10px 0 0"><span class="dot"></span>Simulated Dart output<span class="src">DartLite · runs in your browser</span></div>
      <div class="console" id="dpOut" style="border-radius:0 0 12px 12px;min-height:250px"></div>
      <div class="lab-callout" id="dpNote"><b>Run the snippet</b> to see its output. DartLite is a small Dart subset interpreter: it executes the same statements and prints line by line, and reports the same kind of runtime errors (FormatException, RangeError, NoSuchMethodError…).</div>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    const editor = $('#dpEditor'), gutter = $('#dpGutter'), out = $('#dpOut'), status = $('#dpStatus'), note = $('#dpNote');
    function syncGutter() {
      const n = editor.value.split('\n').length;
      gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
    }
    function setPreset(key) {
      current = key;
      editor.value = presets[key].code;
      root.querySelectorAll('#dpPresets button').forEach(b => b.classList.toggle('active', b.dataset.preset === key));
      syncGutter(); run();
    }
    function explain(code, res) {
      const c = code;
      if (!res.ok) {
        const msg = res.error || 'error';
        if (/FormatException/.test(msg)) return `<b>FormatException:</b> the text could not be parsed into a number. <code>int.parse('abc')</code> throws; use <code>int.tryParse</code> (returns null) or validate first.`;
        if (/RangeError/.test(msg)) return `<b>RangeError:</b> the index is outside the list's valid range (0 to length − 1). Dart lists are zero-based and throw instead of returning null.`;
        if (/NoSuchMethodError|Undefined name/.test(msg)) return `<b>${esc(msg.split(':')[0])}:</b> DartLite does not know that name or method. Check spelling, imports, or simplify the snippet — the playground supports the subset used in the notes.`;
        return `<b>Runtime error:</b> ${esc(msg)}. Execution stopped at the failing line and printed the error like a real Dart program would.`;
      }
      if (/\basync\b|\bawait\b|Future\./.test(c)) return '<b>async / await:</b> the function runs synchronously until its first <code>await</code>. <code>await Future.delayed</code> yields while the timer runs; <code>await Future.error</code> throws at the await point and is caught by the surrounding <code>try/catch</code>. Lines after each await are printed in order once the future completes.';
      if (/\bclass\s+\w+/.test(c)) return '<b>Classes & collections:</b> <code>Student(...)</code> runs the constructor and field initialisers; <code>print(s)</code> uses your overridden <code>toString()</code>. <code>map</code>/<code>where</code> return lazy iterables, so <code>toList()</code> materialises them; <code>fold</code> combines values; <code>reduce</code> returns an element of the list.';
      if (/\.map\(|\.where\(|\.fold\(|\.reduce\(/.test(c)) return '<b>Collections:</b> <code>map</code> transforms each element, <code>where</code> filters, <code>toList()</code> turns the lazy iterable into a real list, <code>fold</code> combines with a starting value and <code>reduce</code> uses the first element as the starting value.';
      if (/int\.parse|try\s*\{|catch/.test(c)) return '<b>Parsing & exceptions:</b> <code>int.parse</code> converts valid text to an int and throws <code>FormatException</code> on bad input. <code>try/catch</code> catches the thrown exception so the program keeps running instead of terminating.';
      return '<b>Dart executes top to bottom:</b> each <code>print()</code> writes one line. The output above is produced by actually running your edited code in the browser simulator.';
    }
    async function run() {
      if (timer) { clearTimeout(timer); timer = null; }
      status.textContent = 'running…';
      status.className = 'pill warn';
      out.innerHTML = '<span class="dim">Running Dart in the browser…</span>';
      const t0 = performance.now();
      const res = await S.runDart(editor.value);
      const ms = Math.max(1, Math.round(performance.now() - t0));
      out.innerHTML = S.outHtml(res);
      status.textContent = res.ok ? `finished in ${ms} ms` : 'stopped with an error';
      status.className = 'pill ' + (res.ok ? 'good' : 'bad');
      const n = (res.lines || []).filter(l => l.type !== 'err').length;
      note.innerHTML = explain(editor.value, res) + `<div style="margin-top:8px;opacity:.8">Output lines printed: <b>${n}</b>.</div>`;
    }
    editor.addEventListener('input', syncGutter);
    editor.addEventListener('scroll', () => { gutter.scrollTop = editor.scrollTop; });
    editor.addEventListener('keydown', e => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = editor.selectionStart, en = editor.selectionEnd;
        editor.value = editor.value.slice(0, s) + '  ' + editor.value.slice(en);
        editor.selectionStart = editor.selectionEnd = s + 2;
        syncGutter();
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault(); run();
      }
    });
    root.querySelector('#dpPresets').addEventListener('click', e => {
      const b = e.target.closest('[data-preset]');
      if (b) setPreset(b.dataset.preset);
    });
    $('#dpRun').addEventListener('click', run);
    $('#dpReset').addEventListener('click', () => setPreset(current));
    $('#dpClear').addEventListener('click', () => { out.innerHTML = '<span class="dim">(cleared)</span>'; });
    syncGutter();
    run();
  };

  // ------------------------------------------------------------ event-loop
  DEMOS['event-loop'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const presets = {
      sync: {
        label: 'Sync + microtask',
        code: `void main() {\n  print('A');\n  Future.microtask(() => print('B'));\n  print('C');\n}`,
        steps: [
          { stack: ['main()'], micro: [], events: [], out: [], note: 'Before main() starts: only the synchronous call stack exists.' },
          { stack: ['main()'], micro: [], events: [], out: ['A'], note: "print('A') is synchronous: it runs immediately and writes A." },
          { stack: ['main()'], micro: ['print B'], events: [], out: ['A'], hot: ['micro', 0], note: 'Future.microtask schedules print B on the microtask queue — it does NOT run yet. main() keeps going.' },
          { stack: ['main()'], micro: ['print B'], events: [], out: ['A', 'C'], note: "print('C') runs now, before the queued microtask. Output so far: A, C." },
          { stack: [], micro: ['print B'], events: [], out: ['A', 'C'], hot: ['micro', 0], note: 'main() finished, so the call stack is empty. The event loop always drains the microtask queue before taking another event.' },
          { stack: [], micro: [], events: [], out: ['A', 'C', 'B'], note: 'Microtask B ran. Final output: A, C, B — microtasks jump ahead of all events and timers.' },
        ],
      },
      timer: {
        label: 'Future.delayed',
        code: `void main() {\n  print('start');\n  Future.delayed(Duration(seconds: 1), () => print('timer'));\n  print('end');\n}`,
        steps: [
          { stack: ['main()'], micro: [], events: [], out: [], note: 'Before main() starts.' },
          { stack: ['main()'], micro: [], events: [], out: ['start'], note: "print('start') runs immediately." },
          { stack: ['main()'], micro: [], events: ['1s timer: print timer'], out: ['start'], hot: ['events', 0], note: 'Future.delayed registers a timer in the event queue for 1 second later. The main code does not wait for it.' },
          { stack: ['main()'], micro: [], events: ['1s timer: print timer'], out: ['start', 'end'], note: "print('end') runs immediately. Output so far: start, end." },
          { stack: [], micro: [], events: ['1s timer: print timer'], out: ['start', 'end'], hot: ['events', 0], note: 'main() finished. Microtasks are empty, so the event loop waits until the 1-second timer is ready.' },
          { stack: [], micro: [], events: [], out: ['start', 'end', 'timer'], note: 'Timer callback runs. Final order: start, end, timer. A Future never blocks the code after it unless you await it.' },
        ],
      },
      await: {
        label: 'async / await',
        code: `Future<void> main() async {\n  print('1');\n  await Future.value('x');\n  print('2');\n}`,
        steps: [
          { stack: ['main()'], micro: [], events: [], out: [], note: 'Before main() starts.' },
          { stack: ['main()'], micro: [], events: [], out: ['1'], note: "main() runs synchronously until the first await: print('1') executes immediately." },
          { stack: [], micro: ['resume main() after await'], events: [], out: ['1'], hot: ['micro', 0], note: "Future.value('x') is already complete, but await still suspends main() for one microtask and schedules the continuation. main() returns a Future to its caller." },
          { stack: [], micro: ['resume main() after await'], events: [], out: ['1'], hot: ['micro', 0], note: 'Synchronous code is done; the event loop drains microtasks first.' },
          { stack: ['main()'], micro: [], events: [], out: ['1', '2'], note: "The microtask resumes main(); print('2') runs. Final order: 1, 2 — even awaiting an already-completed Future yields control." },
        ],
      },
      mixed: {
        label: 'Mixed order',
        code: `void main() async {\n  print('A');\n  Future.delayed(Duration.zero, () => print('timer'));\n  Future.microtask(() => print('micro'));\n  print('B');\n  await Future.value();\n  print('C');\n}`,
        steps: [
          { stack: ['main()'], micro: [], events: [], out: [], note: 'Before main() starts.' },
          { stack: ['main()'], micro: [], events: [], out: ['A'], note: "print('A') runs synchronously." },
          { stack: ['main()'], micro: [], events: ['timer: print timer'], out: ['A'], hot: ['events', 0], note: 'A zero-duration timer is queued on the event queue.' },
          { stack: ['main()'], micro: ['micro: print micro'], events: ['timer: print timer'], out: ['A'], hot: ['micro', 0], note: 'Future.microtask adds a microtask.' },
          { stack: ['main()'], micro: ['micro: print micro'], events: ['timer: print timer'], out: ['A', 'B'], note: "print('B') runs synchronously." },
          { stack: [], micro: ['micro: print micro', 'resume main() after await'], events: ['timer: print timer'], out: ['A', 'B'], hot: ['micro', 1], note: "await Future.value() suspends main() and queues its continuation behind the existing 'micro' task." },
          { stack: [], micro: ['micro: print micro', 'resume main() after await'], events: ['timer: print timer'], out: ['A', 'B'], hot: ['micro', 0], note: 'main() finished its synchronous part. The event loop drains all microtasks in FIFO order before touching the timer.' },
          { stack: [], micro: ['resume main() after await'], events: ['timer: print timer'], out: ['A', 'B', 'micro'], note: "First microtask: prints 'micro'." },
          { stack: ['main()'], micro: [], events: ['timer: print timer'], out: ['A', 'B', 'micro', 'C'], note: "Second microtask resumes main(): prints 'C'. Still no timer yet." },
          { stack: [], micro: [], events: ['timer: print timer'], out: ['A', 'B', 'micro', 'C'], hot: ['events', 0], note: 'Microtasks are empty. Now the event queue timer runs.' },
          { stack: [], micro: [], events: [], out: ['A', 'B', 'micro', 'C', 'timer'], note: "Timer prints 'timer'. Final order: A, B, micro, C, timer." },
        ],
      },
    };
    let current = 'mixed', idx = 0, timer = null;
    root.innerHTML = `
<div class="lab">
  <div class="lab-row between">
    <div class="seg" id="elPresets">${Object.keys(presets).map(k => `<button type="button" data-preset="${k}" class="${k === current ? 'active' : ''}">${esc(presets[k].label)}</button>`).join('')}</div>
    <div class="lab-row"><button class="btn btn-primary" id="elNext" type="button">Next step →</button><button class="btn" id="elAuto" type="button">▶ Auto play</button><button class="btn" id="elReset" type="button">Reset</button></div>
  </div>
  <div class="lab-grid two">
    <div class="lab-col">
      <div class="el-queues">
        <div class="el-q"><h5>🧵 Call stack (sync)</h5><div class="q-items" id="elStack"></div></div>
        <div class="el-q"><h5>⚡ Microtask queue</h5><div class="q-items" id="elMicro"></div></div>
        <div class="el-q"><h5>⏰ Event queue</h5><div class="q-items" id="elEvents"></div></div>
      </div>
      <div class="code-mini" id="elCode" style="white-space:pre-wrap"></div>
      <div class="lab-callout" id="elNote"></div>
    </div>
    <div class="lab-col">
      <div class="console-label" style="border-radius:10px 10px 0 0"><span class="dot"></span>Output printed so far<span class="src" id="elStep"></span></div>
      <div class="layers-log" id="elOut" style="min-height:180px;border-radius:0 0 10px 10px"></div>
      <div class="lab-callout"><b>The rule:</b> run all synchronous code on the stack → drain the entire <b>microtask</b> queue (including new microtasks added while draining) → take one <b>event</b> (timer, I/O, tap), run it → repeat. That is why an <code>await</code> on a completed Future still comes after synchronous code, and why a <code>Future.delayed(Duration.zero)</code> runs after every microtask.</div>
    </div>
  </div>
</div>`;
    const $ = s => root.querySelector(s);
    function paintQueue(el, arr, hotType, hotIdx, type) {
      if (!arr || !arr.length) { el.innerHTML = '<div class="q-empty">empty</div>'; return; }
      el.innerHTML = arr.map((item, i) => `<span class="el-chip ${type}${hotType === type && hotIdx === i ? ' active' : ''}">${esc(item)}</span>`).join('');
    }
    function render() {
      const p = presets[current], st = p.steps[idx];
      paintQueue($('#elStack'), st.stack, st.hot && st.hot[0], st.hot && st.hot[1], 'stack');
      paintQueue($('#elMicro'), st.micro, st.hot && st.hot[0], st.hot && st.hot[1], 'micro');
      paintQueue($('#elEvents'), st.events, st.hot && st.hot[0], st.hot && st.hot[1], 'timer');
      $('#elOut').textContent = st.out && st.out.length ? st.out.join('\n') : '(nothing printed yet)';
      $('#elCode').innerHTML = S.hl(p.code);
      $('#elNote').innerHTML = `<b>Step ${idx + 1} / ${p.steps.length}:</b> ${esc(st.note)}`;
      $('#elStep').textContent = `step ${idx + 1}/${p.steps.length}`;
      $('#elNext').disabled = idx >= p.steps.length - 1;
      $('#elNext').textContent = idx >= p.steps.length - 1 ? 'Done ✓' : 'Next step →';
    }
    function stopAuto() { if (timer) { clearInterval(timer); timer = null; $('#elAuto').textContent = '▶ Auto play'; } }
    function setPreset(k) {
      stopAuto(); current = k; idx = 0;
      root.querySelectorAll('#elPresets button').forEach(b => b.classList.toggle('active', b.dataset.preset === k));
      render();
    }
    root.querySelectorAll('#elPresets button').forEach(b => b.addEventListener('click', () => setPreset(b.dataset.preset)));
    $('#elNext').addEventListener('click', () => {
      const p = presets[current];
      if (idx < p.steps.length - 1) { idx++; render(); }
    });
    $('#elReset').addEventListener('click', () => { stopAuto(); idx = 0; render(); });
    $('#elAuto').addEventListener('click', () => {
      if (timer) { stopAuto(); return; }
      const p = presets[current];
      if (idx >= p.steps.length - 1) idx = 0;
      $('#elAuto').textContent = '⏸ Pause';
      timer = setInterval(() => {
        if (idx >= p.steps.length - 1) { stopAuto(); return; }
        idx++; render();
      }, 900);
    });
    render();
  };
})();
