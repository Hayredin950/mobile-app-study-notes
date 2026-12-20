/* ==========================================================================
   Interactive demos — Book 1: widgets, keys, lifecycle, hot reload
   ========================================================================== */
(function () {
  'use strict';
  const DEMOS = window.DEMOS;

  // ---------------------------------------------------------- hello-widget
  DEMOS['hello-widget'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    root.innerHTML = `
<div class="lab">
  <div class="lab-grid two">
    <div class="lab-col">
      <label class="control">Greeting text
        <input type="text" id="hwText" value="Hello, Flutter!" maxlength="42">
      </label>
      <label class="control">Padding: <span class="val" id="hwPadVal">24</span> px
        <input type="range" id="hwPad" min="0" max="48" step="4" value="24">
      </label>
      <div class="lab-row">
        <label class="switch"><input type="checkbox" id="hwCenter" checked><span class="track"></span>Wrap in Center</label>
        <label class="switch"><input type="checkbox" id="hwButton" checked><span class="track"></span>Include ElevatedButton</label>
      </div>
      <div class="lab-row">
        <button class="btn" id="hwRebuild" type="button">▶ Call setState() / rebuild</button>
        <span class="pill info">build() calls: <b id="hwCount">1</b></span>
      </div>
      <div class="log-list" id="hwLog"></div>
      <div class="lab-callout"><b>Declarative UI:</b> you never edit the Text widget on screen. Changing an input changes a value and calls <code>build()</code>, which returns a brand-new widget description. Flutter compares old vs new and patches the screen — the phone itself stays put, so state below it survives.</div>
    </div>
    <div class="lab-col">
      <div id="hwPhone" style="display:flex;justify-content:center"></div>
      <pre class="code-mini" id="hwCode" style="max-height:230px"></pre>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    let builds = 0;
    function dartStr(s) {
      return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\$/g, '\\$');
    }
    function makeCode() {
      const text = $('#hwText').value || 'Hello, Flutter!';
      const pad = Number($('#hwPad').value);
      const center = $('#hwCenter').checked;
      const btn = $('#hwButton').checked;
      const col = `Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text('${dartStr(text)}', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
          SizedBox(height: 10),
          Text('Rebuild #${builds + 1}'),
          ${btn ? "ElevatedButton(onPressed: () {}, child: const Text('Tap me'))," : ''}
        ],
      )`;
      const padded = `Padding(
        padding: EdgeInsets.all(${pad}),
        child: ${col},
      )`;
      const body = center ? `Center(
        child: ${padded},
      )` : padded;
      return `MaterialApp(
  home: Scaffold(
    appBar: AppBar(title: const Text('Hello App')),
    body: ${body},
  ),
)`;
    }
    function inPhone(html) {
      if (/phone-frame/.test(html)) return html;
      return S.phone(`<div class="pf-body pf-safe-top-pad">${html}</div>`);
    }
    function logLine(text) {
      const div = document.createElement('div');
      div.className = 'log-item';
      div.innerHTML = `<span class="n">${builds}</span><span>${text}</span>`;
      const log = $('#hwLog');
      log.insertBefore(div, log.firstChild);
      while (log.children.length > 4) log.removeChild(log.lastChild);
    }
    function rerender(reason) {
      builds++;
      $('#hwCount').textContent = String(builds);
      const code = makeCode();
      $('#hwCode').innerHTML = S.hl(code);
      let r;
      try { r = window.WidgetMock ? WidgetMock.render(code) : null; } catch (e) { r = null; }
      if (r && r.html) $('#hwPhone').innerHTML = inPhone(r.html);
      else $('#hwPhone').innerHTML = S.phone('<div class="pf-body"><div class="wm-placeholder"><div class="ph-tag">Preview</div><div>WidgetMock is unavailable.</div></div></div>');
      $('#hwPadVal').textContent = String($('#hwPad').value);
      logLine(`build() → new Text('${esc($('#hwText').value)}') description + Padding(${$('#hwPad').value}). Flutter diffs old vs new tree; existing Elements stay and RenderObjects update.`);
    }
    $('#hwText').addEventListener('input', () => rerender('text'));
    $('#hwPad').addEventListener('input', rerender);
    $('#hwCenter').addEventListener('change', rerender);
    $('#hwButton').addEventListener('change', rerender);
    $('#hwRebuild').addEventListener('click', () => rerender('manual'));
    rerender('initial');
  };

  // -------------------------------------------------------------- keys-lab
  DEMOS['keys-lab'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const initialNames = ['Alice', 'Ben', 'Cara'];
    const initialNotes = { Alice: 'Order coffee', Ben: 'Call mum', Cara: 'Buy milk' };
    let names = initialNames.slice();
    let byPos = names.map(n => initialNotes[n]);
    let byName = Object.assign({}, initialNotes);
    let useKeys = false;
    let dupKeys = false;
    let moves = 0;

    root.innerHTML = `
<div class="lab">
  <div class="lab-row between">
    <div class="lab-row">
      <label class="switch"><input type="checkbox" id="klKeys"><span class="track"></span>Use ValueKey(name)</label>
      <label class="switch danger"><input type="checkbox" id="klDup"><span class="track"></span>Duplicate all keys (break it)</label>
    </div>
    <div class="lab-row">
      <button class="btn btn-primary" id="klShuffle" type="button">⇅ Reorder rows</button>
      <button class="btn" id="klReset" type="button">Reset</button>
    </div>
  </div>
  <div class="lab-grid two">
    <div>
      <div class="keylist" id="klList"></div>
      <div class="lab-hint" style="margin-top:8px">Type in each person's field, then press <b>Reorder rows</b>. Watch whether the typed note stays with the person or stays with the slot.</div>
    </div>
    <div class="lab-col">
      <div class="lab-callout" id="klNote"></div>
      <div class="lab-callout" id="klState" style="font-size:13.5px"></div>
      <div id="klError"></div>
      <div class="log-list" id="klLog"></div>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    function logLine(html) {
      const div = document.createElement('div');
      div.className = 'log-item';
      div.innerHTML = `<span class="n">${$('#klLog').children.length + 1}</span><span>${html}</span>`;
      $('#klLog').appendChild(div);
    }
    function currentValue(i) { return useKeys ? (byName[names[i]] || '') : (byPos[i] || ''); }
    function render(movedIdx) {
      const list = $('#klList');
      list.innerHTML = names.map((name, i) => {
        const badge = useKeys
          ? (dupKeys ? `ValueKey('same')` : `ValueKey('${name}')`)
          : 'no key';
        return `<div class="keyrow${movedIdx && movedIdx.indexOf(i) >= 0 ? ' moved' : ''}" data-row="${i}">
  <div class="k-avatar">${esc(name[0])}</div>
  <div class="k-name">${esc(name)}</div>
  <input type="text" data-note="${i}" value="${esc(currentValue(i))}" aria-label="${esc(name)}'s note">
  <span class="k-key${useKeys ? '' : ' none'}">${esc(badge)}</span>
  <div class="k-move"><button type="button" data-move="${i}:up" title="Move up" aria-label="Move ${esc(name)} up">▲</button><button type="button" data-move="${i}:down" title="Move down" aria-label="Move ${esc(name)} down">▼</button></div>
</div>`;
      }).join('');
      const stateLine = useKeys
        ? Object.keys(byName).map(n => `${n} → “${esc(byName[n] || '')}”`).join('<br>')
        : byPos.map((v, i) => `slot ${i} → “${esc(v || '')}”`).join('<br>');
      $('#klState').innerHTML = `<b>${useKeys ? 'State is stored by key' : 'State is stored by position (slot)'}:</b><br><span class="mono" style="font-size:12.6px">${stateLine}</span>`;
      const note = $('#klNote');
      if (!useKeys) {
        note.className = 'lab-callout bad';
        note.innerHTML = '<b>Keys are OFF.</b> After a reorder, Flutter matches children by position (index). Element 0 stays in slot 0 and its State (the text controller) stays with the slot — so the typed note jumps to whoever moved into that slot.';
      } else if (dupKeys) {
        note.className = 'lab-callout bad';
        note.innerHTML = '<b>Every row has the same ValueKey.</b> Keys must be unique among siblings — Flutter throws “Duplicate keys found” and the list cannot be built.';
      } else {
        note.className = 'lab-callout good';
        note.innerHTML = '<b>Keys are ON with ValueKey(name).</b> Flutter matches each child to its old Element by key, so the Element + State (typed note) move with the person across reorders.';
      }
      $('#klError').innerHTML = (useKeys && dupKeys)
        ? `<div class="error-box"><span class="e-title">FlutterError — Duplicate keys found</span>Duplicate keys found. If multiple keyed nodes exist as siblings, each key must be unique.\n\nKey: [&lt;'same'&gt;]\nThe offending widget is: Column</div>`
        : '';
      $('#klKeys').checked = useKeys;
      $('#klDup').checked = dupKeys;
      $('#klDup').disabled = !useKeys;
    }
    $('#klList').addEventListener('input', e => {
      const inp = e.target.closest('input[data-note]');
      if (!inp) return;
      const i = Number(inp.dataset.note);
      if (useKeys) byName[names[i]] = inp.value; else byPos[i] = inp.value;
      render();
      const newInp = root.querySelector(`input[data-note="${i}"]`);
      if (newInp) { newInp.focus(); newInp.setSelectionRange(newInp.value.length, newInp.value.length); }
    });
    $('#klList').addEventListener('click', e => {
      const btn = e.target.closest('[data-move]');
      if (!btn) return;
      const parts = btn.dataset.move.split(':');
      const i = Number(parts[0]), dir = parts[1];
      const j = dir === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= names.length) return;
      const tmp = names[i]; names[i] = names[j]; names[j] = tmp;
      moves++;
      render([i, j]);
      logLine(`Reordered rows ${i + 1} ↔ ${j + 1}. ${useKeys ? 'With unique keys, each State moved with its person — the notes followed the names.' : 'Without keys, State stayed in its slot — the notes are now attached to the wrong people.'}`);
      setTimeout(() => root.querySelectorAll('.keyrow.moved').forEach(r => r.classList.remove('moved')), 650);
    });
    $('#klKeys').addEventListener('change', e => {
      const next = e.target.checked;
      // convert the existing state to the newly selected storage model
      if (next) {
        byName = {};
        names.forEach((n, i) => { byName[n] = byPos[i]; });
      } else {
        byPos = names.map((n) => byName[n] || '');
      }
      useKeys = next;
      if (!useKeys) dupKeys = false;
      render();
      logLine(!next ? 'Keys removed — children are now matched by position only.' : 'ValueKey(name) added — children now have stable identity across rebuilds.');
    });
    $('#klDup').addEventListener('change', e => { dupKeys = e.target.checked; render(); });
    $('#klShuffle').addEventListener('click', () => {
      const old = names.slice();
      let tries = 0;
      do {
        for (let i = names.length - 1; i > 0; i--) {
          const k = Math.floor(Math.random() * (i + 1));
          [names[i], names[k]] = [names[k], names[i]];
        }
        tries++;
      } while (names.every((n, i) => n === old[i]) && tries < 10);
      render(names.map((n, i) => n !== old[i] ? i : -1).filter(i => i >= 0));
      logLine(`Reordered to ${names.join(' → ')}. ${useKeys && !dupKeys ? 'Each note followed its person because of ValueKey(name).' : useKeys && dupKeys ? 'Same key on every row: “Duplicate keys found.”' : 'No keys: each typed note stayed in its original slot.'}`);
      setTimeout(() => root.querySelectorAll('.keyrow.moved').forEach(r => r.classList.remove('moved')), 650);
    });
    $('#klReset').addEventListener('click', () => {
      names = initialNames.slice(); byPos = names.map(n => initialNotes[n]);
      byName = Object.assign({}, initialNotes); useKeys = false; dupKeys = false; moves = 0;
      $('#klLog').innerHTML = ''; render();
      logLine('Reset: keys OFF, rows in original order.');
    });
    render();
    logLine('Ready. Keys are OFF — try typing a note, then reordering.');
  };

  // -------------------------------------------------------- lifecycle-lab
  DEMOS['lifecycle-lab'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const steps = ['createState()', 'initState()', 'didChangeDependencies()', 'build()', 'didUpdateWidget()', 'setState()', 'deactivate()', 'dispose()'];
    root.innerHTML = `
<div class="lab">
  <div class="lab-grid two">
    <div class="lab-col">
      <div class="lc-steps" id="lcSteps">${steps.map(s => `<span class="lc-step" data-step="${s}">${esc(s)}</span>`).join('')}</div>
      <div class="lab-row">
        <button class="btn btn-primary" id="lcMount" type="button">▶ Insert into tree (mount)</button>
        <button class="btn" id="lcUpdate" type="button">Parent rebuilds</button>
        <button class="btn" id="lcSet" type="button">setState(+1)</button>
        <button class="btn" id="lcRemove" type="button">Remove (dispose)</button>
        <button class="btn" id="lcBad" type="button">setState after dispose</button>
        <button class="btn" id="lcReset" type="button">Reset</button>
      </div>
      <div id="lcError"></div>
      <div class="log-list" id="lcLog"></div>
    </div>
    <div class="lab-col">
      <div id="lcPhone"></div>
      <div class="lab-callout" id="lcNote"><b>Mount order:</b> createState → initState → didChangeDependencies → build. The State object lives until the widget is removed from the tree and dispose() runs.</div>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    let mounted = false, count = 0, timers = [];
    const ran = new Set();
    function paintChips(last, fail) {
      root.querySelectorAll('.lc-step').forEach(ch => {
        const s = ch.dataset.step;
        ch.classList.toggle('done', ran.has(s));
        ch.classList.toggle('current', s === last);
        ch.classList.toggle('fail', s === fail);
      });
    }
    function paintPhone(label) {
      $('#lcPhone').innerHTML = S.phone(`<div class="pf-body" style="background:#fff;display:flex;align-items:center;justify-content:center"><div class="hr-phone-ui"><div class="hr-title">Lifecycle Counter</div><div class="hr-big">${count}</div><div class="hr-label">${esc(label)}</div></div></div>`);
    }
    function log(html, cls) {
      const div = document.createElement('div');
      div.className = 'log-item' + (cls ? ' ' + cls : '');
      div.innerHTML = `<span class="n">${$('#lcLog').children.length + 1}</span><span>${html}</span>`;
      $('#lcLog').appendChild(div);
      $('#lcLog').scrollTop = $('#lcLog').scrollHeight;
    }
    function reset() {
      timers.forEach(clearTimeout); timers = [];
      mounted = false; count = 0; ran.clear();
      $('#lcLog').innerHTML = ''; $('#lcError').innerHTML = '';
      $('#lcNote').className = 'lab-callout';
      $('#lcNote').innerHTML = '<b>Mount order:</b> createState → initState → didChangeDependencies → build. The State object lives until the widget is removed from the tree and dispose() runs.';
      paintChips(null); paintPhone('Not mounted — press “Insert into tree”');
    }
    $('#lcMount').addEventListener('click', () => {
      if (mounted) { $('#lcNote').className = 'lab-callout warn'; $('#lcNote').innerHTML = 'Already mounted — the State object exists. Use “Parent rebuilds” to call didUpdateWidget, or remove it first.'; return; }
      mounted = true; count = 0; ran.clear(); $('#lcError').innerHTML = '';
      const seq = ['createState()', 'initState()', 'didChangeDependencies()', 'build()'];
      log('<span class="pill info">Insert into tree</span> Flutter creates the Element and State, then runs the mount sequence.');
      paintPhone('Mounting…');
      seq.forEach((cb, i) => {
        const t = setTimeout(() => {
          ran.add(cb);
          paintChips(cb);
          log(`<span class="pill">${esc(cb)}</span>` + (cb === 'initState()'
            ? ' Runs once. Set fields here; do not use inherited widgets or await long work here.'
            : cb === 'didChangeDependencies()' ? ' Safe place to read inherited widgets (Theme, Provider).' : cb === 'build()' ? ' Returns the widget description for count = 0.' : ' Flutter allocates the State object.'));
          paintPhone(cb === 'build()' ? 'Mounted — count is 0' : 'Mounting…');
          if (i === seq.length - 1) {
            $('#lcNote').className = 'lab-callout good';
            $('#lcNote').innerHTML = '<b>Mounted.</b> initState runs once; didChangeDependencies can run more than once if an inherited widget changes; build() runs now and on every rebuild. mounted is true from initState until dispose.';
          }
        }, 130 + i * 430);
        timers.push(t);
      });
    });
    $('#lcUpdate').addEventListener('click', () => {
      if (!mounted) { $('#lcNote').className = 'lab-callout warn'; $('#lcNote').innerHTML = 'Nothing to update — the widget is not in the tree. Press “Insert into tree” first.'; return; }
      ran.add('didUpdateWidget()');
      log('<span class="pill info">Parent rebuilds</span> The parent builds a new Counter widget and updates this Element.');
      paintChips('didUpdateWidget()');
      log('<span class="pill">didUpdateWidget(oldWidget)</span> Compare <code>oldWidget</code> with <code>widget</code> if a field changed; then…');
      const t = setTimeout(() => {
        ran.add('build()'); paintChips('build()');
        log('<span class="pill">build()</span> Returns a fresh description. Count is unchanged because State was kept.');
        paintPhone('Rebuilt from parent — count kept');
        $('#lcNote').className = 'lab-callout';
        $('#lcNote').innerHTML = '<b>didUpdateWidget(oldWidget)</b> is called when the parent rebuilds and supplies a new widget instance. The State object is the same one, so <code>count</code> is preserved.';
      }, 380); timers.push(t);
    });
    $('#lcSet').addEventListener('click', () => {
      if (!mounted) {
        $('#lcError').innerHTML = `<div class="error-box"><span class="e-title">FlutterError</span>setState() called after dispose(): _CounterState#123 (lifecycle state: defunct, not mounted)</div>`;
        paintChips(null, 'setState()');
        $('#lcNote').className = 'lab-callout bad';
        $('#lcNote').innerHTML = '<b>Illegal setState.</b> The State has been disposed, so mounted is false. Guard async work with <code>if (!mounted) return;</code> before calling setState.';
        return;
      }
      $('#lcError').innerHTML = '';
      count++;
      ran.add('setState()'); ran.add('build()');
      log('<span class="pill info">setState()</span> Marks the Element dirty and schedules a rebuild. count → ' + count);
      paintChips('setState()');
      const t = setTimeout(() => {
        paintChips('build()');
        log('<span class="pill">build()</span> Returns Text("' + count + '").');
        paintPhone('After setState — rebuilt');
        $('#lcNote').className = 'lab-callout';
        $('#lcNote').innerHTML = '<b>setState():</b> mutate state, then call setState so Flutter knows to call build() again. The callback must be synchronous; never call setState during build(), and check mounted after an await.';
      }, 260); timers.push(t);
    });
    $('#lcRemove').addEventListener('click', () => {
      if (!mounted) { $('#lcNote').className = 'lab-callout warn'; $('#lcNote').innerHTML = 'Already removed — there is no live Element to dispose.'; return; }
      const seq = ['deactivate()', 'dispose()'];
      log('<span class="pill info">Remove from tree</span> The parent stops including this widget.');
      seq.forEach((cb, i) => {
        const t = setTimeout(() => {
          ran.add(cb); paintChips(cb);
          log(`<span class="pill">${esc(cb)}</span>` + (cb === 'deactivate()' ? ' Element is removed from the tree; it could be reinserted in the same frame (GlobalKey).' : ' Permanent teardown: cancel timers, streams and controllers. State is now defunct.'));
          if (i === seq.length - 1) {
            mounted = false;
            paintPhone('Disposed — no longer in tree');
            $('#lcNote').className = 'lab-callout';
            $('#lcNote').innerHTML = '<b>Disposed.</b> mounted is now false forever. Any later setState() throws; release resources in dispose(). To bring the page back, a new State is created and count resets to 0.';
          }
        }, 120 + i * 400); timers.push(t);
      });
    });
    $('#lcBad').addEventListener('click', () => {
      if (mounted) {
        $('#lcNote').className = 'lab-callout warn';
        $('#lcNote').innerHTML = 'The widget is still mounted, so setState() is legal right now. Press <b>Remove (dispose)</b> first, then try “setState after dispose” to reproduce the classic async-callback crash.';
        return;
      }
      ran.add('setState()');
      paintChips('setState()', 'setState()');
      $('#lcError').innerHTML = `<div class="error-box"><span class="e-title">FlutterError — setState() called after dispose()</span>setState() called after dispose(): _CounterState#123 (lifecycle state: defunct, not mounted)\n\nThis error happens if you call setState() on a State object for a widget that no longer appears in the widget tree (e.g. a Future completed after the user navigated away).</div>`;
      log('<span class="pill bad">Error</span> setState() called after dispose() — lifecycle state: defunct, not mounted.');
      $('#lcNote').className = 'lab-callout bad';
      $('#lcNote').innerHTML = '<b>Why it fails:</b> an async callback (Future/timer/stream) finished after the page was removed. Fix: check <code>if (!mounted) return;</code> after every <code>await</code>, cancel subscriptions/timers in <code>dispose()</code>, or use a <code>StreamSubscription</code> you cancel.';
    });
    $('#lcReset').addEventListener('click', reset);
    reset();
  };

  // ------------------------------------------------------- hot-reload-lab
  DEMOS['hot-reload-lab'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    root.innerHTML = `
<div class="lab">
  <div class="lab-grid two">
    <div class="lab-col">
      <label class="control">Title text (used inside build())
        <input type="text" id="hrTitle" value="Counter Demo" maxlength="28">
      </label>
      <label class="control">Initial counter value (field initialiser / initState)
        <input type="number" id="hrInit" value="0" min="0" max="20" step="1">
      </label>
      <label class="control">Accent colour (used inside build())
        <select id="hrColor">
          <option value="#2f6db3">Blue</option>
          <option value="#0e7c86">Teal</option>
          <option value="#6a4c93">Plum</option>
          <option value="#b3245b">Magenta</option>
        </select>
      </label>
      <div class="lab-row" id="hrPendingWrap"><span class="pill" id="hrPending">No pending edits</span></div>
      <div class="lab-row">
        <button class="btn btn-primary" id="hrReload" type="button">⚡ Hot Reload</button>
        <button class="btn" id="hrRestart" type="button">♻ Hot Restart</button>
        <button class="btn" id="hrFull" type="button">🔨 Full Rebuild</button>
        <button class="btn" id="hrReset" type="button">Reset</button>
      </div>
      <div class="lab-row">
        <button class="btn" id="hrTap" type="button">▶ Tap “+1” in the app</button>
        <span class="pill info" id="hrStatus">state = 0</span>
      </div>
      <div class="log-list" id="hrLog"></div>
      <div class="lab-callout" id="hrNote"><b>Hot Reload</b> injects new code into the running VM and rebuilds widgets while preserving State. <b>Hot Restart</b> destroys the isolate and runs main() again — all state is lost, but initState/field initialisers run with the new code.</div>
    </div>
    <div class="lab-col">
      <div id="hrPhone"></div>
      <div class="lab-callout warn" id="hrWarn" hidden></div>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    let count = 0;
    let applied = { title: 'Counter Demo', init: 0, color: '#2f6db3' };
    let stateInitSource = 0; // value used when the State object was created
    function draft() { return { title: $('#hrTitle').value || ' ', init: Number($('#hrInit').value) || 0, color: $('#hrColor').value }; }
    function dirty() { const d = draft(); return d.title !== applied.title || d.init !== applied.init || d.color !== applied.color; }
    function log(html) {
      const div = document.createElement('div');
      div.className = 'log-item';
      div.innerHTML = `<span class="n">${$('#hrLog').children.length + 1}</span><span>${html}</span>`;
      $('#hrLog').appendChild(div);
      $('#hrLog').scrollTop = $('#hrLog').scrollHeight;
    }
    function paintPhone(label) {
      $('#hrPhone').innerHTML = S.phone(`<div class="pf-body" style="background:#fff;display:flex;align-items:center;justify-content:center"><div class="hr-phone-ui" style="width:100%"><div class="hr-title" style="background:${applied.color}">${esc(applied.title)}</div><div class="hr-big">${count}</div><div class="hr-label">${esc(label || 'Live app on the phone')}</div></div></div>`);
      $('#hrStatus').textContent = 'state = ' + count;
      const d = draft(), isDirty = dirty();
      const pill = $('#hrPending');
      if (isDirty) {
        const changes = [];
        if (d.title !== applied.title) changes.push('title');
        if (d.color !== applied.color) changes.push('colour (build)');
        if (d.init !== applied.init) changes.push('initial value (initState/field)');
        pill.textContent = 'Pending code edit: ' + changes.join(', ');
        pill.className = 'pill warn';
      } else {
        pill.textContent = 'No pending edits — code on disk matches the running app';
        pill.className = 'pill good';
      }
      const warn = $('#hrWarn');
      if (applied.init !== stateInitSource) {
        warn.hidden = false;
        warn.innerHTML = `<b>State already exists!</b> The code now says the initial counter is <b>${applied.init}</b>, but Hot Reload did not re-run the field initialiser/initState. The live State was created with <b>${stateInitSource}</b> and is still ${count}. Press <b>Hot Restart</b> to run the new initialiser.`;
      } else {
        warn.hidden = true; warn.textContent = '';
      }
    }
    function onEdit() { paintPhone(); }
    $('#hrTitle').addEventListener('input', onEdit);
    $('#hrInit').addEventListener('input', onEdit);
    $('#hrColor').addEventListener('change', onEdit);

    $('#hrReload').addEventListener('click', () => {
      const d = draft();
      const hadInitChange = d.init !== applied.init || d.init !== stateInitSource;
      applied.title = d.title; applied.color = d.color;
      // Hot Reload does NOT change stateInitSource and does not reset count.
      // Note: applied.init is what the new code says, but stateInitSource is what the live state used.
      applied.init = applied.init; // leave the value used by the running state
      log(`<span class="pill info">⚡ Hot Reload</span> Injected updated build() code — title is now “${esc(d.title)}”, colour is ${d.color}. State object was kept: count stays <b>${count}</b>. Field initialisers / initState were <b>not</b> re-run.`);
      // Keep applied.init reflecting the old state value, but remember the code draft's init.
      const codeInit = d.init;
      const oldInit = stateInitSource;
      // If user changed init, show mismatch warning by temporarily tracking code initial value:
      applied.init = codeInit; // record new code value, stateInitSource still old
      paintPhone('After Hot Reload — state preserved');
      if (hadInitChange || oldInit !== codeInit) {
        $('#hrNote').className = 'lab-callout warn';
        $('#hrNote').innerHTML = '<b>Hot Reload kept the old State.</b> Changes inside <code>build()</code> (title, colour) appear immediately, but the field/initState initial value only applies to new State objects. That is why the counter still reflects the old initialiser — use Hot Restart for initState/field changes.';
      } else {
        $('#hrNote').className = 'lab-callout good';
        $('#hrNote').innerHTML = '<b>Hot Reload succeeded:</b> new build() code is live, the State object (and its count) survived, and the app kept its place. This is why Flutter rebuilds are fast: state is separate from widget descriptions.';
      }
    });
    function restart(kind, full) {
      const d = draft();
      applied = { title: d.title, init: d.init, color: d.color };
      stateInitSource = d.init;
      count = 0;
      if (kind === 'restart') {
        log(`<span class="pill warn">♻ Hot Restart</span> Killed the Dart isolate → main() → runApp(). New code compiled: title “${esc(applied.title)}”, initial value ${applied.init}. State was recreated: count = ${applied.init}.`);
      } else {
        log(`<span class="pill warn">🔨 Full Rebuild</span> Recompiled the whole app and reinstalled it. Slower than Hot Reload; state is lost: count = ${applied.init}.`);
      }
      count = applied.init;
      paintPhone(kind === 'restart' ? 'After Hot Restart — fresh state' : 'After Full Rebuild — fresh state');
      $('#hrNote').className = 'lab-callout';
      $('#hrNote').innerHTML = '<b>State was rebuilt from scratch.</b> main() and runApp() ran again, a new State object was created, and field initialisers/initState ran with the new values. Use this after changing initState, field initialisers or top-level constants.';
    }
    $('#hrRestart').addEventListener('click', () => restart('restart', false));
    $('#hrFull').addEventListener('click', () => restart('full', true));
    $('#hrTap').addEventListener('click', () => {
      count++;
      log(`<span class="pill">setState()</span> count → ${count}; build() returns Text('${count}').`);
      paintPhone('State changed — build() ran again');
    });
    $('#hrReset').addEventListener('click', () => {
      $('#hrTitle').value = 'Counter Demo'; $('#hrInit').value = '0'; $('#hrColor').value = '#2f6db3';
      applied = { title: 'Counter Demo', init: 0, color: '#2f6db3' };
      stateInitSource = 0; count = 0;
      $('#hrLog').innerHTML = '';
      paintPhone();
      log('App started: count = 0, title “Counter Demo”. Edit the code on the left, then choose Hot Reload, Hot Restart or Full Rebuild.');
    });
    paintPhone();
    log('App started: count = 0, title “Counter Demo”. Try: tap +1 a couple of times, change the title, then press Hot Reload.');
  };
})();
