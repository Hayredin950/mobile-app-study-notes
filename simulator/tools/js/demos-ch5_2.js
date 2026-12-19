/* ==========================================================================
   Interactive demos — Book 5 (part 2): navigation, forms, FutureBuilder
   ========================================================================== */
(function () {
  'use strict';
  const DEMOS = window.DEMOS;

  // -------------------------------------------------------------- routes-lab
  DEMOS['routes-lab'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    let mode = 'anon';            // anon | result | named
    let stack = [];
    let picked = null;
    let snack = '';
    let error = '';
    let logEntries = [];
    let aboutRegistered = true;
    let safeCast = true;
    let pushCount = 0;

    const modes = [
      { key: 'anon', label: 'Anonymous MaterialPageRoute' },
      { key: 'result', label: 'Return a result' },
      { key: 'named', label: 'Named routes & arguments' },
    ];

    root.innerHTML = `
<div class="lab">
  <div class="seg" id="rlModes">${modes.map(m => `<button type="button" data-rl-mode="${m.key}" class="${m.key === mode ? 'active' : ''}">${m.label}</button>`).join('')}</div>
  <div class="lab-grid two" style="margin-top:12px">
    <div class="lab-col">
      <div id="rlOpts"></div>
      <div class="lab-callout" id="rlNote"></div>
      <div class="tree-diagram">
        <div style="font-weight:700;color:var(--navy);font-size:13.5px;margin-bottom:7px">Navigator stack <span style="font-weight:500;color:var(--muted)">(top of stack = visible screen)</span></div>
        <div class="nav-stack" id="rlStack"></div>
        <p class="lab-hint" style="margin:8px 0 0" id="rlStackHint"></p>
      </div>
      <pre class="code-mini" id="rlCode" style="max-height:330px"></pre>
    </div>
    <div class="lab-col">
      <div id="rlPhone"></div>
      <div id="rlError"></div>
      <div class="log-list" id="rlLog"></div>
    </div>
  </div>
</div>`;
    const $ = s => root.querySelector(s);

    function log(html, cls) {
      logEntries.push({ html, cls: cls || '' });
      if (logEntries.length > 7) logEntries.shift();
    }
    function homeEntry() { return { name: '/', page: 'HomePage' }; }
    function resetForMode(keepLog) {
      stack = [homeEntry()]; picked = null; snack = ''; error = ''; pushCount = 0;
      if (!keepLog) logEntries = [];
      if (mode === 'anon') log('MaterialApp mounted with <code>home: HomePage()</code>. The Navigator stack has one route: HomePage.', 'good');
      else if (mode === 'result') log('HomePage is on top. Its button awaits <code>Navigator.push&lt;String&gt;(…)</code> and shows a SnackBar with the returned value.', 'good');
      else log("MaterialApp mounted with <code>initialRoute: '/'</code>. routes map: '/', '/about', '/profile'.", 'good');
    }

    function currentOptsHtml() {
      if (mode !== 'named') {
        return `<div class="lab-row"><span class="pill info">Mode: ${mode === 'anon' ? 'anonymous routes' : 'returning a result'}</span><span class="pill">stack depth ${stack.length}</span></div>`;
      }
      return `<div class="lab-row" style="gap:14px">
          <label class="switch"><input type="checkbox" id="rlAboutReg" ${aboutRegistered ? 'checked' : ''}><span class="track"></span>Register <code>'/about'</code> in <code>routes</code></label>
          <label class="switch"><input type="checkbox" id="rlSafeCast" ${safeCast ? 'checked' : ''}><span class="track"></span>Read args with <code>as String?</code> (safe)</label>
        </div>
        <div class="lab-row"><span class="pill info">routes: '/'${aboutRegistered ? ", '/about'" : ''}, '/profile'</span><span class="pill ${aboutRegistered ? 'good' : 'warn'}">/about ${aboutRegistered ? 'registered' : 'MISSING'}</span></div>`;
    }

    function noteHtml() {
      if (mode === 'anon') return '<b>Anonymous route:</b> <code>Navigator.push</code> takes a <code>MaterialPageRoute</code> whose builder returns the page widget. It is pushed on top of the stack; <code>Navigator.pop(context)</code> removes the top route and reveals the one underneath.';
      if (mode === 'result') return '<b>Returning a result:</b> the caller <code>await</code>s <code>Navigator.push&lt;String&gt;</code>. The pushed page calls <code>Navigator.pop(context, \'Red\')</code> — the value becomes the result of the awaited Future. Without a second argument the result is <code>null</code>.';
      return '<b>Named routes:</b> <code>routes</code> maps a name to a page builder; <code>pushNamed(context, \'/about\')</code> looks the name up (exact, case-sensitive). <code>pushReplacementNamed</code> replaces the top route so back cannot return to it. Arguments travel in <code>RouteSettings</code> and are read with <code>ModalRoute.of(context)!.settings.arguments</code>.';
    }

    function codeHtml() {
      if (mode === 'anon') {
        return `// HomePage
ElevatedButton(
  onPressed: () {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const DetailsPage()),
    );
  },
  child: const Text('Open details'),
);

// DetailsPage
ElevatedButton(
  onPressed: () => Navigator.pop(context),
  child: const Text('Back'),
);`;
      }
      if (mode === 'result') {
        return `// Caller (HomePage)
onPressed: () async {
  final result = await Navigator.push<String>(
    context,
    MaterialPageRoute(builder: (_) => const PickColorPage()),
  );
  if (result != null) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('You picked $result')),
    );
  }
},

// Picker page — sends a value back to the caller
Navigator.pop(context, 'Red');`;
      }
      const castLine = safeCast
        ? "final args = ModalRoute.of(context)!.settings.arguments as String?;"
        : "final args = ModalRoute.of(context)!.settings.arguments as String; // ✗ throws when null";
      return `MaterialApp(
  initialRoute: '/',
  routes: {
    '/': (context) => const HomePage(),${aboutRegistered ? "\n    '/about': (context) => const AboutPage()," : ''}
    '/profile': (context) => const ProfilePage(),
  },
)

// Send arguments
Navigator.pushNamed(context, '/about', arguments: 'John Doe');

// Receive in AboutPage.build
${castLine}
Text('Hello, \${args ?? 'guest'}');`;
    }

    function phoneHtml() {
      const top = stack[stack.length - 1];
      let appbar = '', body = '';
      const backBtn = (canPop) => canPop ? `<span class="pf-back" data-rl="pop" role="button" tabindex="0" style="cursor:pointer" title="Navigator.pop(context)">←</span>` : '';

      if (top.page === 'HomePage') {
        appbar = `<div class="pf-appbar">Home</div>`;
        if (mode === 'anon') {
          body = `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:11px;height:100%;text-align:center">
            <div style="font-size:38px">🏠</div><b style="font-size:19px;color:#10233b">HomePage</b>
            <p style="font-size:12.5px;color:#6b7a8c;margin:0;max-width:210px">The root route. Press the button to push a MaterialPageRoute on top.</p>
            <button type="button" class="btn btn-primary" data-rl="push-details">Open details →</button>
          </div>`;
        } else if (mode === 'result') {
          body = `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;height:100%;text-align:center;padding:0 10px">
            <div style="font-size:38px">🎨</div><b style="font-size:18px;color:#10233b">HomePage</b>
            ${picked ? `<div class="lab-callout good" style="font-size:12.5px;margin:0;padding:8px 11px"><b>Result received:</b> “${esc(picked)}”</div>` : '<p style="font-size:12.5px;color:#6b7a8c;margin:0;max-width:215px">No colour picked yet. Press the button to await a result from PickColorPage.</p>'}
            <button type="button" class="btn btn-primary" data-rl="push-picker">Pick a colour →</button>
            ${snack ? `<div style="background:#10233b;color:#fff;padding:8px 12px;border-radius:8px;font-size:12px;width:100%;text-align:left;box-shadow:0 4px 12px rgba(16,35,59,.25)">${esc(snack)}</div>` : ''}
          </div>`;
        } else {
          body = `<div style="display:flex;flex-direction:column;gap:7px">
            <div style="font-size:12.5px;color:#6b7a8c;margin-bottom:1px">HomePage · buttons calling <code>Navigator</code>:</div>
            <button type="button" class="btn btn-primary" data-rl="push-about-arg" style="justify-content:flex-start;font-size:12.5px;padding:8px 10px;text-align:left">pushNamed('/about', arguments: 'John Doe')</button>
            <button type="button" class="btn" data-rl="push-about-noarg" style="justify-content:flex-start;font-size:12.5px;padding:8px 10px;text-align:left">pushNamed('/about') — no arguments</button>
            <button type="button" class="btn" data-rl="push-profile" style="justify-content:flex-start;font-size:12.5px;padding:8px 10px;text-align:left">pushNamed('/profile')</button>
            <button type="button" class="btn" data-rl="replace-profile" style="justify-content:flex-start;font-size:12.5px;padding:8px 10px;text-align:left">pushReplacementNamed('/profile')</button>
            <button type="button" class="btn" data-rl="push-typo" style="justify-content:flex-start;font-size:12.5px;padding:8px 10px;text-align:left;color:#b42318;border-color:#f2c9c4">pushNamed('/About') — typo, capital A</button>
          </div>`;
        }
      } else if (top.page === 'DetailsPage') {
        appbar = `<div class="pf-appbar">${backBtn(true)} Details</div>`;
        body = `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:11px;height:100%;text-align:center">
          <div style="font-size:38px">📄</div><b style="font-size:18px;color:#10233b">DetailsPage</b>
          <p style="font-size:12.5px;color:#6b7a8c;margin:0;max-width:205px">Pushed on top of HomePage with <code>MaterialPageRoute</code>. HomePage is still underneath, keeping its state.</p>
          <button type="button" class="btn btn-primary" data-rl="pop">← Navigator.pop(context)</button>
        </div>`;
      } else if (top.page === 'PickColorPage') {
        appbar = `<div class="pf-appbar">${backBtn(true)} Pick a colour</div>`;
        body = `<div style="display:flex;flex-direction:column;gap:10px">
          <p style="font-size:12.5px;color:#6b7a8c;margin:0">Tapping a colour calls <code>Navigator.pop(context, colour)</code> — it closes this page and returns the value to the awaiting push on HomePage.</p>
          ${[['Red', '#d9534f'], ['Green', '#2e9d61'], ['Blue', '#2f6db3']].map(([c, hex]) => `<button type="button" class="btn" data-rl="pick" data-color="${c}" style="justify-content:flex-start;gap:9px"><span style="width:18px;height:18px;border-radius:50%;background:${hex};display:inline-block"></span>pop(context, '${c}')</button>`).join('')}
        </div>`;
      } else if (top.page === 'AboutPage') {
        const safe = top.arg != null ? `'${esc(String(top.arg))}'` : 'null';
        appbar = `<div class="pf-appbar">${backBtn(stack.length > 1)} About</div>`;
        body = `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;height:100%;text-align:center;padding:0 10px">
          <div style="font-size:36px">ℹ️</div>
          <b style="font-size:20px;color:#10233b">Hello, ${top.arg != null ? esc(String(top.arg)) : 'guest'}</b>
          <div style="font-size:11.5px;color:#6b7a8c;font-family:var(--mono);line-height:1.55;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;text-align:left">
            route: '${esc(top.name)}'<br>
            arguments: ${safe}<br>
            cast: ${safeCast ? 'as String? → fallback “guest”' : 'as String → throws if null'}
          </div>
          ${stack.length > 1 ? '' : '<span class="pill">This route replaced Home — back has nowhere to go.</span>'}
        </div>`;
      } else if (top.page === 'ProfilePage') {
        appbar = `<div class="pf-appbar">${backBtn(stack.length > 1)} Profile</div>`;
        body = `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;height:100%;text-align:center;padding:0 12px">
          <div style="width:62px;height:62px;border-radius:50%;background:#dbeafe;display:grid;place-items:center;font-size:28px">👤</div>
          <b style="font-size:19px;color:#10233b">ProfilePage</b>
          ${stack.length > 1
            ? '<p style="font-size:12.5px;color:#6b7a8c;margin:0;max-width:210px">Pushed with <code>pushNamed(\'/profile\')</code>. HomePage is below in the stack.</p>'
            : '<p style="font-size:12.5px;color:#6b7a8c;margin:0;max-width:220px">Opened with <code>pushReplacementNamed</code>: HomePage was <b>removed</b> from the stack. Pressing back (pop) on the root route does nothing.</p>'}
          <button type="button" class="btn" data-rl="pop">← Navigator.pop(context)</button>
        </div>`;
      }
      return S.phone(`<div style="display:flex;flex-direction:column;height:100%">${appbar}<div class="pf-body" style="display:flex;flex-direction:column">${body}</div></div>`);
    }

    function stackHtml() {
      const rev = stack.slice().reverse();
      if (!rev.length) return '<div class="q-empty">empty stack</div>';
      return rev.map((r, i) => `<div class="nav-entry${i === 0 ? ' top' : ''}">
        <span class="ne-pos">${i === 0 ? 'TOP' : (rev.length - 1 - i)}</span>
        <span class="ne-name">${esc(r.name)}</span>
        <span class="ne-arg">${esc(r.page)}${r.arg != null ? ' · args: ' + esc(String(r.arg)) : ''}${i === 0 ? ' · visible' : ''}</span>
      </div>`).join('');
    }

    function paint() {
      root.querySelectorAll('#rlModes button').forEach(b => b.classList.toggle('active', b.dataset.rlMode === mode));
      $('#rlOpts').innerHTML = currentOptsHtml();
      $('#rlNote').innerHTML = noteHtml();
      $('#rlStack').innerHTML = stackHtml();
      $('#rlStackHint').textContent = `Stack depth ${stack.length}. push() adds a route on top; pop() removes the top route.`;
      $('#rlCode').innerHTML = S.hl(codeHtml());
      $('#rlPhone').innerHTML = phoneHtml();
      $('#rlError').innerHTML = error ? `<div class="error-box"><span class="e-title">Route error</span>${esc(error).replace(/\n/g, '<br>')}</div>` : '';
      $('#rlLog').innerHTML = logEntries.map((l, i) => `<div class="log-item${l.cls ? ' ' + l.cls : ''}"><span class="n">${i + 1}</span><span>${l.html}</span></div>`).join('');
    }

    function routeMissing(name) {
      return `Could not find a generator for route RouteSettings("${name}", null) in the _WidgetsAppState.\n\nMake sure your routes map contains an entry for "${name}", or provide an onGenerateRoute callback that returns a route for it.\n\nRoute names are case-sensitive and must match exactly.`;
    }

    function handleAction(act, el) {
      error = '';
      if (act === 'push-details') {
        stack.push({ name: '(anonymous route)', page: 'DetailsPage' });
        log('Navigator.push(context, MaterialPageRoute(builder: (_) => DetailsPage())) → DetailsPage pushed on top. HomePage stays below with its state.', 'good');
      } else if (act === 'push-picker') {
        stack.push({ name: '(anonymous route)', page: 'PickColorPage' });
        log('await Navigator.push<String>(…PickColorPage) → PickColorPage pushed. HomePage is waiting for the Future to complete.', 'good');
      } else if (act === 'pick') {
        const colour = el.dataset.color;
        if (stack.length > 1) stack.pop();
        picked = colour; snack = `You picked ${colour}`;
        log(`Navigator.pop(context, '${colour}') → PickColorPage removed; the awaited push completes with <b>'${colour}'</b>. SnackBar: “You picked ${colour}”.`, 'good');
      } else if (act === 'pop') {
        if (stack.length <= 1) {
          log('Navigator.pop(context) was called on the <b>root route</b> — nothing underneath, so nothing happens (the screen stays).', 'warn');
        } else {
          const gone = stack.pop();
          log(`Navigator.pop(context) → ${gone.page} removed from the stack; ${stack[stack.length - 1].page} is visible again.`, 'good');
        }
      } else if (act === 'push-about-arg') {
        if (!aboutRegistered) {
          error = routeMissing('/about');
          log("pushNamed('/about', arguments: 'John Doe') → <b>no route generator</b>: '/about' is not in the routes map.", 'bad');
        } else {
          stack.push({ name: '/about', page: 'AboutPage', arg: 'John Doe' });
          log("Navigator.pushNamed(context, '/about', arguments: 'John Doe') → routes['/about'] builds AboutPage; arguments = 'John Doe'.", 'good');
        }
      } else if (act === 'push-about-noarg') {
        if (!aboutRegistered) {
          error = routeMissing('/about');
          log("pushNamed('/about') → <b>no route generator</b>: '/about' is not registered.", 'bad');
        } else if (safeCast) {
          stack.push({ name: '/about', page: 'AboutPage', arg: null });
          log("pushNamed('/about') with no arguments → AboutPage reads <code>arguments as String?</code> → null → greeting falls back to “guest”.", 'good');
        } else {
          error = `type 'Null' is not a subtype of type 'String' in type cast\n\nAboutPage.build threw while reading:\n  final args = ModalRoute.of(context)!.settings.arguments as String;\n\nNo arguments were passed, so settings.arguments is null. Use "as String?" and a fallback (args ?? 'guest'), or pass arguments on every push.`;
          log("pushNamed('/about') with no arguments → AboutPage cast <code>null as String</code> → <b>TypeError</b>.", 'bad');
        }
      } else if (act === 'push-profile') {
        stack.push({ name: '/profile', page: 'ProfilePage' });
        log("Navigator.pushNamed(context, '/profile') → routes['/profile'] builds ProfilePage and stacks it on top of HomePage.", 'good');
      } else if (act === 'replace-profile') {
        const removed = stack.map(r => r.page).join(', ');
        stack = [{ name: '/profile', page: 'ProfilePage' }];
        log(`Navigator.pushReplacementNamed(context, '/profile') → ProfilePage replaces the top route (${removed} is gone). Stack depth is now 1 — pop has nowhere to go.`, 'warn');
      } else if (act === 'push-typo') {
        error = routeMissing('/About');
        log("pushNamed('/About') → <b>no route generator</b>: route names are case-sensitive; only '/about' exists.", 'bad');
      }
      paint();
    }

    root.addEventListener('click', e => {
      const modeBtn = e.target.closest('[data-rl-mode]');
      if (modeBtn) {
        mode = modeBtn.dataset.rlMode;
        resetForMode(false); paint(); return;
      }
      const btn = e.target.closest('[data-rl]');
      if (btn) handleAction(btn.dataset.rl, btn);
    });
    root.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-rl="pop"]')) {
        e.preventDefault(); handleAction('pop', e.target);
      }
    });
    root.addEventListener('change', e => {
      if (e.target.id === 'rlAboutReg') {
        aboutRegistered = e.target.checked;
        log(aboutRegistered ? "Added <code>'/about'</code> to <code>routes</code>." : "Removed <code>'/about'</code> from <code>routes</code> — pushes to it will now fail.", aboutRegistered ? 'good' : 'warn');
        error = ''; paint();
      } else if (e.target.id === 'rlSafeCast') {
        safeCast = e.target.checked;
        log(safeCast ? 'AboutPage now reads args with <code>as String?</code> + guest fallback.' : 'AboutPage now casts <code>arguments as String</code> — try the no-arguments button.', safeCast ? 'good' : 'warn');
        error = ''; paint();
      }
    });

    resetForMode(false);
    paint();
  };

  // --------------------------------------------------------------- forms-lab
  DEMOS['forms-lab'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const modes = [
      ['disabled', 'disabled'],
      ['onUserInteraction', 'onUserInteraction'],
      ['always', 'always'],
      ['onUnfocus', 'onUnfocus'],
    ];
    let autovalidate = 'onUserInteraction';
    let forgetSave = false;
    let removeKey = false;
    let touched = { item: false, qty: false };
    let shownErrors = { item: null, qty: null };
    let saved = { item: null, qty: null };
    let snack = '';
    let resultHtml = '';
    let logEntries = [];

    root.innerHTML = `
<div class="lab">
  <div class="lab-grid two">
    <div class="lab-col">
      <label class="control">autovalidateMode on the Form
        <select id="flAuto" class="select-input">
          <option value="disabled">AutovalidateMode.disabled (default)</option>
          <option value="onUserInteraction" selected>AutovalidateMode.onUserInteraction</option>
          <option value="always">AutovalidateMode.always</option>
          <option value="onUnfocus">AutovalidateMode.onUnfocus</option>
        </select>
      </label>
      <div class="control">Quick fill
        <div class="lab-row">
          <button type="button" class="btn" data-fl-fill="valid">Coffee, 2 (valid)</button>
          <button type="button" class="btn" data-fl-fill="abc">Coffee, abc (not a number)</button>
          <button type="button" class="btn" data-fl-fill="zero">Coffee, 0 (too few)</button>
          <button type="button" class="btn" data-fl-fill="empty">Clear both fields</button>
        </div>
      </div>
      <div class="lab-row">
        <label class="switch danger"><input type="checkbox" id="flForgetSave"><span class="track"></span>Forget <code>save()</code> after validate</label>
      </div>
      <div class="lab-row">
        <label class="switch danger"><input type="checkbox" id="flRemoveKey"><span class="track"></span>Remove <code>key: _formKey</code> from the Form</label>
      </div>
      <div class="lab-callout" id="flNote"></div>
      <div class="lab-row">
        <span class="pill info">_item = <b id="flSavedItem">null</b></span>
        <span class="pill info">_quantity = <b id="flSavedQty">null</b></span>
        <button type="button" class="btn" data-fl="reset">_formKey.currentState!.reset()</button>
      </div>
      <div class="log-list" id="flLog"></div>
    </div>
    <div class="lab-col">
      <div id="flPhone"></div>
      <div id="flResult"></div>
    </div>
  </div>
  <div class="lab-grid two" style="margin-top:14px">
    <div class="lab-col">
      <div class="sim-pane-head" style="border:1px solid var(--line);border-bottom:none;border-radius:12px 12px 0 0"><span class="grow">Validator trace</span><span class="tag">what validate() returns</span></div>
      <div class="tree-diagram" id="flTrace" style="border-radius:0 0 12px 12px"></div>
    </div>
    <div class="lab-col">
      <pre class="code-mini" id="flCode" style="max-height:460px"></pre>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    $('#flPhone').innerHTML = S.phone(`<div class="pf-appbar">Form Demo</div>
<div class="pf-body">
  <div class="form-mock">
    <div class="ff" id="flItemWrap">
      <label for="flItem">Item</label>
      <input type="text" id="flItem" placeholder="Coffee" autocomplete="off">
      <div class="ferr empty" id="flItemErr" role="alert"></div>
    </div>
    <div class="ff" id="flQtyWrap">
      <label for="flQty">Quantity</label>
      <input type="text" id="flQty" placeholder="2" inputmode="numeric" autocomplete="off">
      <div class="ferr empty" id="flQtyErr" role="alert"></div>
    </div>
    <button type="button" class="btn btn-primary" id="flSubmit" style="justify-content:center;margin-top:4px">Order</button>
    <div id="flSnack"></div>
    <div class="lab-hint" style="font-size:11.5px;margin-top:2px">validate() → save() → show SnackBar with “Your order: quantity x item”.</div>
  </div>
</div>`);
    const itemInput = $('#flItem'), qtyInput = $('#flQty');
    const itemWrap = $('#flItemWrap'), qtyWrap = $('#flQtyWrap');
    const itemErrEl = $('#flItemErr'), qtyErrEl = $('#flQtyErr');

    function log(html, cls) {
      logEntries.push({ html, cls: cls || '' });
      if (logEntries.length > 7) logEntries.shift();
    }
    function validateItem(v) {
      return (v == null || v.trim().length === 0) ? 'Item required' : null;
    }
    function parseIntStrict(v) {
      const t = String(v == null ? '' : v).trim();
      return /^[+-]?\d+$/.test(t) ? parseInt(t, 10) : null;
    }
    function validateQty(v) {
      if (v == null || String(v).trim().length === 0) return 'Quantity required';
      const n = parseIntStrict(v);
      if (n == null) return 'Enter a number';
      if (n <= 0) return 'At least order one item';
      return null;
    }
    function values() { return { item: itemInput.value, qty: qtyInput.value }; }
    function runValidators() { const v = values(); return { item: validateItem(v.item), qty: validateQty(v.qty) }; }

    function paintField(field) {
      const err = shownErrors[field];
      const wrap = field === 'item' ? itemWrap : qtyWrap;
      const errEl = field === 'item' ? itemErrEl : qtyErrEl;
      const val = (field === 'item' ? itemInput.value : qtyInput.value).trim();
      wrap.classList.toggle('invalid', !!err);
      wrap.classList.toggle('valid', !err && touched[field] && val.length > 0);
      if (err) { errEl.textContent = err; errEl.classList.remove('empty'); }
      else { errEl.textContent = ''; errEl.classList.add('empty'); }
    }

    function traceHtml() {
      const v = values();
      const itemMsg = shownErrors.item, qtyMsg = shownErrors.qty;
      const fmt = (raw) => raw === '' ? '(empty)' : `'${esc(raw)}'`;
      return `<div class="tn ${itemMsg ? '' : 'watching'}"><span class="nm">_validateItem(${fmt(v.item)})</span><span style="margin-left:auto;font-family:var(--mono);font-size:12px;color:${itemMsg ? '#b42318' : '#1f7a4d'}">returns ${itemMsg ? "'" + esc(itemMsg) + "'" : 'null'}</span></div>
      <div class="tn ${qtyMsg ? '' : 'watching'}" style="margin-top:6px"><span class="nm">_validateQuantity(${fmt(v.qty)})</span><span style="margin-left:auto;font-family:var(--mono);font-size:12px;color:${qtyMsg ? '#b42318' : '#1f7a4d'}">returns ${qtyMsg ? "'" + esc(qtyMsg) + "'" : 'null'}</span></div>
      <div class="lab-hint" style="margin-top:9px">A validator returns <b>null when valid</b> and a <b>non-empty String</b> (shown under the field) when invalid. Anything else — including <code>''</code> — is treated as invalid.</div>`;
    }

    function codeHtml() {
      const lines = [
        'class _OrderFormState extends State<OrderForm> {',
        '  final _formKey = GlobalKey<FormState>();',
        '  String? _item;',
        '  int? _quantity;',
        '',
        '  String? _validateItem(String? value) {',
        '    if (value == null || value.trim().isEmpty) return \'Item required\';',
        '    return null;',
        '  }',
        '',
        '  String? _validateQuantity(String? value) {',
        '    if (value == null || value.isEmpty) return \'Quantity required\';',
        '    final n = int.tryParse(value);',
        '    if (n == null) return \'Enter a number\';',
        '    if (n <= 0) return \'At least order one item\';',
        '    return null;',
        '  }',
        '',
        '  void _submitOrder() {',
        '    if (_formKey.currentState!.validate()) {',
      ];
      if (!forgetSave) lines.push('      _formKey.currentState!.save();   // runs every onSaved');
      else lines.push('      // ⚠ save() omitted: onSaved never runs, _item/_quantity stay stale');
      lines.push(
        '      ScaffoldMessenger.of(context).showSnackBar(',
        "        SnackBar(content: Text('Your order: $_quantity x $_item')),",
        '      );',
        '    }',
        '  }',
        '',
        '  @override',
        '  Widget build(BuildContext context) => Scaffold(',
        '    body: Form(',
        removeKey ? '      // ⚠ no key: _formKey is never attached to this Form' : '      key: _formKey,',
        `      autovalidateMode: AutovalidateMode.${autovalidate},`,
        '      child: Column(children: [',
        '        TextFormField(decoration: InputDecoration(labelText: \'Item\'),',
        '          validator: _validateItem, onSaved: (v) => _item = v),',
        '        TextFormField(decoration: InputDecoration(labelText: \'Quantity\'),',
        '          validator: _validateQuantity,',
        '          onSaved: (v) => _quantity = int.tryParse(v ?? \'\')),',
        '        ElevatedButton(onPressed: _submitOrder, child: const Text(\'Order\')),',
        '      ]),',
        '    ),',
        '  );',
        '}'
      );
      return lines.join('\n');
    }

    function noteHtml() {
      if (removeKey) return '<b style="color:#b42318">Form key removed.</b> <code>Form(key: null)</code> means <code>_formKey.currentState</code> is <code>null</code>. Pressing Order runs <code>_formKey.currentState!.validate()</code> → the <code>!</code> null-check throws <b>Null check operator used on a null value</b>. The GlobalKey must be passed to <code>Form(key: _formKey)</code>.';
      if (forgetSave) return '<b style="color:#b42318">save() omitted.</b> <code>validate()</code> only runs validators — it does <b>not</b> call <code>onSaved</code>. After a valid form the SnackBar reads the fields _item and _quantity that onSaved never updated (still <code>null</code> at first), so it prints “Your order: nullx null”. Call <code>save()</code> too, or read controllers.';
      if (autovalidate === 'disabled') return '<b>disabled:</b> validators run only when <code>validate()</code> is called (pressing Order). Typing does not clear or show errors until you submit.';
      if (autovalidate === 'always') return '<b>always:</b> validates after every change <b>and on the first build</b> — both “required” errors show immediately before the user has typed anything.';
      if (autovalidate === 'onUnfocus') return '<b>onUnfocus:</b> a field validates when it loses focus (tab out or tap elsewhere).';
      return '<b>onUserInteraction:</b> a field validates after the user edits it, then re-validates as they type. Before a field is touched, no error is shown.';
    }

    function paint() {
      paintField('item'); paintField('qty');
      $('#flSnack').innerHTML = snack ? `<div class="form-result ${snack.indexOf('null') >= 0 ? 'bad' : 'ok'}" style="margin-top:4px">${esc(snack)}</div>` : '';
      $('#flResult').innerHTML = resultHtml;
      $('#flNote').innerHTML = noteHtml();
      $('#flSavedItem').textContent = String(saved.item);
      $('#flSavedQty').textContent = String(saved.qty);
      $('#flTrace').innerHTML = traceHtml();
      $('#flCode').innerHTML = S.hl(codeHtml());
      $('#flLog').innerHTML = logEntries.map((l, i) => `<div class="log-item${l.cls ? ' ' + l.cls : ''}"><span class="n">${i + 1}</span><span>${l.html}</span></div>`).join('');
      $('#flAuto').value = autovalidate;
      $('#flForgetSave').checked = forgetSave;
      $('#flRemoveKey').checked = removeKey;
    }

    function handleFieldEdit(field) {
      touched[field] = true;
      if (autovalidate === 'always' || autovalidate === 'onUserInteraction') {
        const v = values();
        shownErrors[field] = field === 'item' ? validateItem(v.item) : validateQty(v.qty);
      }
      resultHtml = ''; snack = '';
      paint();
    }

    function handleBlur(field) {
      touched[field] = true;
      if (autovalidate === 'onUnfocus' || autovalidate === 'always') {
        const v = values();
        shownErrors[field] = field === 'item' ? validateItem(v.item) : validateQty(v.qty);
        paint();
      }
    }

    function applyModeReset(announce) {
      shownErrors = { item: null, qty: null };
      resultHtml = ''; snack = '';
      if (autovalidate === 'always') {
        shownErrors = runValidators();
        resultHtml = '<div class="lab-callout warn" style="margin-top:10px"><b>autovalidateMode: always</b> runs during the very first build — the empty form already shows both errors before the user types anything.</div>';
      }
      if (announce) log(`autovalidateMode set to <code>AutovalidateMode.${autovalidate}</code>.`, 'info');
    }

    function submit() {
      if (removeKey) {
        resultHtml = `<div class="error-box"><span class="e-title">Null check operator used on a null value</span>_formKey.currentState!.validate()\n\n_formKey.currentState is null: the GlobalKey was never attached to a Form (Form has no key, or the Form is not built yet).\n\n#0  _OrderFormState._submitOrder (package:my_app/order_form.dart:24:5)</div><div class="lab-callout bad" style="margin-top:10px"><b>Why:</b> <code>_formKey.currentState!</code> asserts that a FormState exists. Without <code>Form(key: _formKey)</code> above the fields, no FormState is registered with the key, so the null-check operator throws.</div>`;
        log('Pressed Order → <code>_formKey.currentState!</code> threw <b>Null check operator used on a null value</b> (key not attached).', 'bad');
        paint(); return;
      }
      touched = { item: true, qty: true };
      const errs = runValidators();
      shownErrors = errs;
      const ok = !errs.item && !errs.qty;
      if (!ok) {
        snack = '';
        resultHtml = `<div class="lab-callout bad" style="margin-top:10px"><b>validate() returned false.</b> One or more validators returned a String, so the Form does not call save() and the SnackBar is not shown. Errors appear under each invalid field.<br><span style="font-family:var(--mono);font-size:12px">item → ${errs.item ? "'" + esc(errs.item) + "'" : 'null'} · quantity → ${errs.qty ? "'" + esc(errs.qty) + "'" : 'null'}</span></div>`;
        log('Pressed Order → <code>validate()</code> returned <b>false</b>: item ' + (errs.item ? `“${esc(errs.item)}”` : 'ok') + ', quantity ' + (errs.qty ? `“${esc(errs.qty)}”` : 'ok') + '. No save(), no SnackBar.', 'warn');
        paint(); return;
      }
      if (!forgetSave) {
        const v = values();
        saved = { item: v.item, qty: parseIntStrict(v.qty) };
        snack = `Your order: ${saved.qty}x ${saved.item}`;
        resultHtml = `<div class="lab-callout good" style="margin-top:10px"><b>validate() returned true → save() ran.</b> Each field's <code>onSaved</code> stored its value: <code>_item = '${esc(saved.item)}'</code>, <code>_quantity = ${saved.qty}</code>. The SnackBar now reads those fields.</div>`;
        log(`Pressed Order → validate() true → save() ran onSaved → SnackBar “${esc(snack)}”.`, 'good');
      } else {
        const v = values();
        const shownQty = saved.qty == null ? 'null' : String(saved.qty);
        const shownItem = saved.item == null ? 'null' : saved.item;
        snack = `Your order: ${shownQty}x ${shownItem}`;
        resultHtml = `<div class="lab-callout bad" style="margin-top:10px"><b>validate() returned true, but save() was never called.</b> onSaved did not run, so <code>_item</code> and <code>_quantity</code> still hold their old values (${saved.item == null ? '<code>null</code>' : `'${esc(saved.item)}'`}, ${saved.qty == null ? '<code>null</code>' : saved.qty}) — not the typed “${esc(v.item)}”, “${esc(v.qty)}”. The SnackBar prints “${esc(snack)}”.</div>`;
        log(`Pressed Order → validate() true, but <code>save()</code> omitted → onSaved never ran → SnackBar “${esc(snack)}”.`, 'bad');
      }
      paint();
    }

    function resetForm() {
      if (removeKey) {
        resultHtml = `<div class="error-box"><span class="e-title">Null check operator used on a null value</span>_formKey.currentState!.reset()\n\n_formKey.currentState is null because the Form has no key.</div>`;
        log('Pressed reset() → <code>_formKey.currentState!</code> threw <b>Null check operator used on a null value</b>.', 'bad');
        paint(); return;
      }
      itemInput.value = ''; qtyInput.value = '';
      touched = { item: false, qty: false };
      shownErrors = { item: null, qty: null };
      saved = { item: null, qty: null };
      snack = ''; resultHtml = '';
      log('<code>_formKey.currentState!.reset()</code> → fields return to their initial values, errors clear. onSaved is not called; your own _item/_quantity fields are unchanged until the next save().', 'good');
      paint();
    }

    function fill(kind) {
      const map = { valid: ['Coffee', '2'], abc: ['Coffee', 'abc'], zero: ['Coffee', '0'], empty: ['', ''] };
      const [it, qt] = map[kind] || ['', ''];
      itemInput.value = it; qtyInput.value = qt;
      touched = { item: it.length > 0, qty: qt.length > 0 };
      resultHtml = ''; snack = '';
      if (autovalidate === 'always' || autovalidate === 'onUserInteraction') shownErrors = runValidators();
      else if (autovalidate === 'onUnfocus') shownErrors = { item: null, qty: null };
      log(`Typed Item = ${it ? `'${esc(it)}'` : '(empty)'}, Quantity = ${qt ? `'${esc(qt)}'` : '(empty)'} (input event).`, 'info');
      paint();
    }

    itemInput.addEventListener('input', () => handleFieldEdit('item'));
    qtyInput.addEventListener('input', () => handleFieldEdit('qty'));
    itemInput.addEventListener('blur', () => handleBlur('item'));
    qtyInput.addEventListener('blur', () => handleBlur('qty'));
    $('#flSubmit').addEventListener('click', submit);

    root.addEventListener('change', e => {
      if (e.target.id === 'flAuto') {
        autovalidate = e.target.value;
        applyModeReset(true); paint();
      } else if (e.target.id === 'flForgetSave') {
        forgetSave = e.target.checked;
        resultHtml = ''; snack = '';
        log(forgetSave ? 'Code change: removed <code>save()</code> from <code>_submitOrder()</code>.' : 'Code change: restored <code>_formKey.currentState!.save()</code>.', forgetSave ? 'warn' : 'good');
        paint();
      } else if (e.target.id === 'flRemoveKey') {
        removeKey = e.target.checked;
        resultHtml = ''; snack = '';
        log(removeKey ? 'Code change: removed <code>key: _formKey</code> from <code>Form(...)</code>.' : 'Code change: restored <code>key: _formKey</code> on <code>Form(...)</code>.', removeKey ? 'warn' : 'good');
        paint();
      }
    });
    root.addEventListener('click', e => {
      const fillBtn = e.target.closest('[data-fl-fill]');
      if (fillBtn) { fill(fillBtn.dataset.flFill); return; }
      if (e.target.closest('[data-fl="reset"]')) resetForm();
    });

    log('OrderForm mounted. Empty fields, autovalidateMode = onUserInteraction. Type in a field or press Order to validate.', 'good');
    paint();
  };

  // -------------------------------------------------------- futurebuilder-lab
  DEMOS['futurebuilder-lab'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const lists = {
      success: [{ name: 'Latte', price: 4.0 }, { name: 'Cappuccino', price: 3.5 }, { name: 'Espresso', price: 2.5 }],
      empty: [],
    };
    const errorText = 'Exception: Network down (timeout after 1s)';
    let scenario = 'success';   // success | empty | error
    let bugMode = false;        // future created in build()
    let phase = 'waiting';      // waiting | done | error
    let builds = 0;
    let futures = 0;
    let futureId = 0;
    let logEntries = [];
    let timer = null;
    let rebuilds = 0;

    root.innerHTML = `
<div class="lab">
  <style>@keyframes fbSpin { to { transform: rotate(360deg); } }</style>
  <div class="lab-row between">
    <div class="seg" id="fbScenario">
      <button type="button" data-fb-sc="success" class="active">Success (list of coffees)</button>
      <button type="button" data-fb-sc="empty">Success (empty list)</button>
      <button type="button" data-fb-sc="error">Failure (network error)</button>
    </div>
    <div class="lab-row">
      <button type="button" class="btn btn-primary" data-fb="start">▶ Start load (1 s)</button>
      <button type="button" class="btn" data-fb="deliver">Deliver data now</button>
      <button type="button" class="btn" data-fb="fail">Fail now</button>
    </div>
  </div>
  <div class="lab-row" style="margin-top:6px">
    <label class="switch danger"><input type="checkbox" id="fbBug"><span class="track"></span>Bug: create the Future inside <code>build()</code> (<code>future: _loadCoffees()</code>)</label>
    <button type="button" class="btn" data-fb="rebuild">Trigger unrelated rebuild (setState)</button>
    <span class="pill" id="fbStats">builds 0 · futures 0</span>
  </div>
  <div class="lab-grid two" style="margin-top:12px">
    <div class="lab-col">
      <div id="fbPhone"></div>
    </div>
    <div class="lab-col">
      <div class="tree-diagram" id="fbSnapshot"></div>
      <div class="lab-callout" id="fbNote"></div>
      <pre class="code-mini" id="fbCode" style="max-height:330px"></pre>
    </div>
  </div>
  <div class="lab-grid two" style="margin-top:14px">
    <div class="lab-col">
      <div class="sim-pane-head" style="border:1px solid var(--line);border-bottom:none;border-radius:12px 12px 0 0"><span class="grow">FutureBuilder builder() calls</span><span class="tag">log</span></div>
      <div class="log-list" id="fbLog" style="border:1px solid var(--line);border-top:none;border-radius:0 0 12px 12px;padding:10px;max-height:280px;overflow:auto"></div>
    </div>
    <div class="lab-col">
      <div class="lab-callout" style="margin:0">
        <b>The three branches in the builder:</b>
        <div style="margin-top:7px;font-family:var(--mono);font-size:12.2px;line-height:1.6">
          1. <code>snapshot.connectionState == ConnectionState.waiting</code> → spinner<br>
          2. <code>snapshot.hasError</code> → error text with <code>snapshot.error</code><br>
          3. otherwise <code>snapshot.data ?? []</code> → the list
        </div>
      </div>
      <div class="lab-callout"><b>Why the bug matters:</b> every rebuild of the parent calls <code>build()</code>. If <code>future: _loadCoffees()</code> is written there, a brand-new request starts on every rebuild (even a keyboard popup) — the spinner flashes and data is refetched. Store the Future once in <code>initState</code> (or a provider) and pass <b>the same Future instance</b>.</div>
    </div>
  </div>
</div>`;
    const $ = s => root.querySelector(s);

    function log(html, cls) {
      logEntries.push({ html, cls: cls || '' });
      if (logEntries.length > 14) logEntries.shift();
    }
    function currentData() { return scenario === 'empty' ? lists.empty : lists.success; }

    function completeNow(mode) {
      if (timer) { clearTimeout(timer); timer = null; }
      const myId = futureId;
      if (mode === 'error') {
        phase = 'error';
        log(`Future #${myId} completed with <b>error</b>: ${esc(errorText)} → FutureBuilder calls setState → builder runs again.`, 'warn');
      } else {
        phase = 'done';
        const data = currentData();
        log(data.length
          ? `Future #${myId} completed with <b>data</b>: [${data.map(d => d.name).join(', ')}] → builder runs again with ConnectionState.done.`
          : `Future #${myId} completed with <b>empty data</b> [] → builder runs again; list is empty (not loading).`, 'good');
      }
      callBuilder();
    }

    function callBuilder() {
      builds++;
      if (phase === 'waiting') {
        log(`builder() call #${builds}: connectionState = <b>waiting</b>, hasData = false → returns CircularProgressIndicator().`, 'active');
      } else if (phase === 'error') {
        log(`builder() call #${builds}: connectionState = <b>done</b>, hasError = true → returns Text('Error: ${esc(errorText)}').`, 'bad');
      } else {
        const data = currentData();
        log(`builder() call #${builds}: connectionState = <b>done</b>, hasData = true → renders ${data.length} ListTile(s)${data.length ? '' : ' (empty state)'}.`, 'good');
      }
    }

    function startLoad(reason) {
      if (timer) { clearTimeout(timer); timer = null; }
      futures++;
      futureId = futures;
      phase = 'waiting';
      log(`<b>${reason}</b> → creates Future #${futureId}: <code>_loadCoffees()</code> (1 s). No data yet.`, 'info');
      callBuilder();
      const myId = futureId;
      timer = setTimeout(() => {
        timer = null;
        if (myId !== futureId) return;
        completeNow(scenario === 'error' ? 'error' : 'data');
        paint();
      }, 1000);
      paint();
    }

    function codeHtml() {
      const futureLine = bugMode
        ? '      future: _loadCoffees(),   // ⚠ BUG: new Future on every build'
        : '      future: _future,          // ✓ same Future instance created in initState';
      return `class _CoffeeListState extends State<CoffeeList> {
${bugMode ? '  // ⚠ BUG: no stored future field' : '  late final Future<List<Coffee>> _future;\n\n  @override\n  void initState() {\n    super.initState();\n    _future = _loadCoffees();     // created ONCE\n  }'}
  Future<List<Coffee>> _loadCoffees() async {
    await Future.delayed(const Duration(seconds: 1));
    ${scenario === 'error' ? "throw Exception('Network down (timeout after 1s)');" : 'return coffees;'}
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<Coffee>>(
${futureLine}
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return Center(child: Text('Error: \${snapshot.error}'));
        }
        final coffees = snapshot.data ?? [];
        return ListView.builder(...);
      },
    );
  }
}`;
    }

    function phoneHtml() {
      let appbar = `<div class="pf-appbar">Coffees</div>`;
      let body;
      if (phase === 'waiting') {
        body = `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:13px;height:100%;text-align:center">
          <div style="width:36px;height:36px;border:4px solid #d7e0ec;border-top-color:#2f6db3;border-radius:50%;animation:fbSpin .8s linear infinite"></div>
          <b style="font-size:15px;color:#10233b">Loading coffees…</b>
          <span style="font-size:11.5px;color:#6b7a8c;font-family:var(--mono);max-width:210px">ConnectionState.waiting<br>hasData = false</span>
        </div>`;
      } else if (phase === 'error') {
        body = `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;height:100%;text-align:center;padding:0 10px">
          <div style="font-size:36px">⚠️</div>
          <b style="font-size:15px;color:#b42318">Error: ${esc(errorText)}</b>
          <span style="font-size:11.5px;color:#6b7a8c;font-family:var(--mono)">connectionState.done<br>snapshot.hasError == true</span>
          <div class="lab-callout bad" style="font-size:11.5px;padding:7px 9px;margin:0;text-align:left">The error branch caught the failed Future. Without a <code>hasError</code> check the error would surface as an unhandled exception.</div>
        </div>`;
      } else {
        const data = currentData();
        body = data.length
          ? `<div style="display:flex;flex-direction:column;gap:0;background:#fff;border-radius:10px;overflow:hidden;border:1px solid #e8edf4">${data.map((d, i) => `<div class="wm-listitem" style="border-bottom:${i === data.length - 1 ? 'none' : '1px solid #edf0f5'}"><span class="lead">${i + 1}</span><div style="flex:1"><div class="tit">${esc(d.name)}</div><div class="sub">\$${d.price.toFixed(2)}</div></div></div>`).join('')}</div>
            <div style="margin-top:10px;font-size:11.5px;color:#6b7a8c;font-family:var(--mono)">connectionState.done · hasData = true<br>snapshot.data.length = ${data.length}</div>`
          : `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;height:100%;text-align:center">
              <div style="font-size:34px">📭</div><b style="font-size:15px;color:#10233b">No coffees found</b>
              <span style="font-size:11.5px;color:#6b7a8c;max-width:210px">Done with an <b>empty list</b> — not the same as waiting. <code>snapshot.data ?? []</code> is simply empty.</span>
            </div>`;
      }
      return S.phone(`${appbar}<div class="pf-body" style="display:flex;flex-direction:column">${body}</div>`);
    }

    function snapshotHtml() {
      const rows = [
        ['connectionState', phase === 'waiting' ? 'ConnectionState.waiting' : 'ConnectionState.done'],
        ['hasData', phase === 'done' ? 'true' : 'false'],
        ['hasError', phase === 'error' ? 'true' : 'false'],
        ['data / error', phase === 'done' ? (currentData().length ? `[${currentData().map(d => d.name).join(', ')}]` : '[]') : phase === 'error' ? esc(errorText) : 'null'],
        ['builder() calls', String(builds)],
        ['Futures created', String(futures)],
      ];
      return `<div style="font-weight:700;color:var(--navy);font-size:13.5px;margin-bottom:8px">snapshot handed to builder()</div>` +
        rows.map(([k, v], i) => `<div style="display:flex;gap:10px;padding:6px 8px;border-radius:7px;font-size:12.8px;background:${i % 2 ? 'var(--paper)' : '#fff'};border:1px solid var(--line-soft)"><span style="font-family:var(--mono);color:var(--muted);min-width:128px">${k}</span><span style="font-family:var(--mono);color:var(--navy);font-weight:600;word-break:break-word">${v}</span></div>`).join('');
    }

    function paint() {
      root.querySelectorAll('#fbScenario button').forEach(b => b.classList.toggle('active', b.dataset.fbSc === scenario));
      $('#fbBug').checked = bugMode;
      $('#fbStats').textContent = `builds ${builds} · futures ${futures}`;
      $('#fbPhone').innerHTML = phoneHtml();
      $('#fbSnapshot').innerHTML = snapshotHtml();
      $('#fbCode').innerHTML = S.hl(codeHtml());
      $('#fbLog').innerHTML = logEntries.map((l, i) => `<div class="log-item${l.cls ? ' ' + l.cls : ''}"><span class="n">${i + 1}</span><span>${l.html}</span></div>`).join('');
      const note = $('#fbNote');
      if (bugMode) {
        note.className = 'lab-callout bad';
        note.innerHTML = '<b>Buggy version:</b> <code>future: _loadCoffees()</code> creates a <b>new Future on every build()</b>. Press “Trigger unrelated rebuild” — FutureBuilder sees a different Future instance, cancels its subscription and starts waiting all over again (spinner + refetch).';
      } else {
        note.className = 'lab-callout good';
        note.innerHTML = '<b>Correct version:</b> <code>_future</code> is created once in <code>initState</code> and the same instance is passed on every build. Press “Trigger unrelated rebuild” — builder runs again but with the <b>same completed snapshot</b>; no spinner, no new request.';
      }
    }

    root.addEventListener('click', e => {
      const scBtn = e.target.closest('[data-fb-sc]');
      if (scBtn) {
        const next = scBtn.dataset.fbSc;
        if (next === scenario) return;
        scenario = next;
        startLoad(`Scenario changed to ${next === 'error' ? 'network failure' : next === 'empty' ? 'empty result' : 'successful list'}`);
        return;
      }
      const btn = e.target.closest('[data-fb]');
      if (!btn) return;
      const act = btn.dataset.fb;
      if (act === 'start') {
        startLoad('Pressed Start load');
      } else if (act === 'deliver') {
        if (phase !== 'waiting') { log('Future is already complete — nothing to deliver. Press “Start load” to begin a new one.', 'info'); paint(); return; }
        completeNow('data'); paint();
      } else if (act === 'fail') {
        if (phase !== 'waiting') { log('Future is already complete — press “Start load” first.', 'info'); paint(); return; }
        completeNow('error'); paint();
      } else if (act === 'rebuild') {
        rebuilds++;
        if (bugMode) {
          startLoad(`Unrelated parent setState #${rebuilds} → build() ran again`);
        } else {
          log(`Unrelated parent setState #${rebuilds} → FutureBuilder rebuilds, but <code>_future</code> is the <b>same instance</b>. ${phase === 'waiting' ? 'Still waiting on the existing Future.' : phase === 'error' ? 'Builder runs again with the same error snapshot.' : 'Builder runs again with done + data — no refetch, no spinner.'}`, 'good');
          callBuilder(); paint();
        }
      }
    });
    root.addEventListener('change', e => {
      if (e.target.id === 'fbBug') {
        bugMode = e.target.checked;
        startLoad(bugMode ? 'Switched to BUGGY code (future created in build()) and hot reloaded' : 'Switched to CORRECT code (_future stored in initState) and hot reloaded');
      }
    });

    log('Open the screen: FutureBuilder gets the Future and calls builder() #1 with ConnectionState.waiting. A 1-second timer is running.', 'info');
    startLoad('Initial build');
  };
})();
