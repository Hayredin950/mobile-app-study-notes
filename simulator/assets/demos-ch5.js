/* ==========================================================================
   Interactive demos — Book 5 (part 1): state, Provider, Provider errors
   ========================================================================== */
(function () {
  'use strict';
  const DEMOS = window.DEMOS;

  // ---------------------------------------------------------- counter-state
  DEMOS['counter-state'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const catalog = [
      { name: 'Coffee', icon: '☕', price: 45 },
      { name: 'Tea', icon: '🍵', price: 30 },
      { name: 'Cake', icon: '🍰', price: 60 },
    ];
    let mode = 'private';
    let tab = 0;
    let privCount = 0;
    let qty = 0;
    let cart = [];
    let logs = [];
    let rebuilt = null;

    const modes = [
      { key: 'private', label: 'Private counter (ephemeral)' },
      { key: 'lifted', label: 'Lifted state (parent owns qty)' },
      { key: 'app', label: 'App state (ChangeNotifier)' },
    ];
    const notes = {
      private: '<b>Ephemeral state:</b> <code>_count</code> belongs to one widget and nothing else needs it. It lives in the <code>State</code> object and changes with <code>setState</code>. Calling <code>setState</code> rebuilds only CounterPage\'s element — not the whole app. Switch to the Profile tab: CounterPage leaves the tree, <code>dispose()</code> runs and the count is gone.',
      lifted: '<b>Lifting state up:</b> the quantity buttons and the total must agree, so the value cannot live in either child. Move it to their <b>closest common ancestor</b> (<code>_CartLineState</code>) and pass value + callbacks down. <code>setState</code> there rebuilds that subtree only; parent, siblings and the rest of the app stay untouched.',
      app: '<b>App state:</b> the cart is needed by several screens and must survive leaving a screen, so it lives <b>outside</b> the widget tree in a <code>ChangeNotifier</code> above <code>MaterialApp</code>. Any widget reads it with <code>watch</code> and changes it by calling a method that mutates then calls <code>notifyListeners()</code>. Switching tabs or pushing routes does not destroy it.',
    };

    const rootHtml = `
<div class="lab">
  <div class="seg" id="csModes">${modes.map(m => `<button type="button" data-cs-mode="${m.key}" class="${m.key === mode ? 'active' : ''}">${m.label}</button>`).join('')}</div>
  <div class="lab-grid two" style="margin-top:12px">
    <div class="lab-col">
      <div id="csControls"></div>
      <div class="tree-diagram" id="csTree"></div>
      <div class="lab-callout" id="csNote"></div>
    </div>
    <div class="lab-col">
      <div id="csPhone"></div>
      <div class="log-list" id="csLog"></div>
    </div>
  </div>
</div>`;
    root.innerHTML = rootHtml;
    const $ = s => root.querySelector(s);

    function bottomBar(items) {
      return `<div class="pf-bottom">${items.map(it => {
        const on = tab === it.tab;
        return `<button type="button" data-cs-tab="${it.tab}" style="flex:1;border:none;background:none;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:600;color:${on ? '#2f6db3' : '#6b7a8c'};cursor:pointer;padding:4px 0;font-family:inherit">
          <i style="font-style:normal;font-size:17px;position:relative">${it.icon}${it.badge ? `<span style="position:absolute;top:-4px;right:-11px;background:#d9534f;color:#fff;font-size:9px;font-weight:700;border-radius:999px;padding:0 4px;line-height:13px">${it.badge}</span>` : ''}</i><span>${it.label}</span>
        </button>`;
      }).join('')}</div>`;
    }

    function phoneHtml() {
      if (mode === 'private') {
        const body = tab === 0
          ? `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:11px;height:100%;text-align:center">
              <div style="font-size:11px;color:#6b7a8c;font-family:var(--mono)">_CounterPageState._count</div>
              <div style="font-size:58px;font-weight:800;color:#10233b;line-height:1">${privCount}</div>
              <button type="button" class="btn btn-primary" data-cs="inc">+1 · setState()</button>
              <div style="font-size:12px;color:#6b7a8c;max-width:205px;line-height:1.45">Tap +1 a couple of times, then open the Profile tab and come back. CounterPage is removed from the tree, so its State is disposed and a fresh count starts at 0.</div>
            </div>`
          : `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;height:100%;text-align:center;padding:0 12px">
              <div style="font-size:40px">👤</div>
              <b style="font-size:17px;color:#10233b">ProfilePage</b>
              <p style="font-size:13px;color:#6b7a8c;margin:0;line-height:1.5">CounterPage is no longer in <code>Mainscreen.body</code>. Its Element and State were disposed — nothing else needed its count, which is exactly what makes it <b>ephemeral</b>.</p>
              <button type="button" class="btn" data-cs-tab="0">← Back to Home tab</button>
            </div>`;
        return S.phone(`<div class="pf-appbar">Mainscreen · BottomNavigationBar</div><div class="pf-body no-pad" style="display:flex;flex-direction:column">${body}</div>${bottomBar([{ tab: 0, icon: '🏠', label: 'Home' }, { tab: 1, icon: '👤', label: 'Profile' }])}`);
      }
      if (mode === 'lifted') {
        return S.phone(`<div class="pf-appbar">CartLine — lifted state</div>
<div class="pf-body">
  <div style="font-weight:700;color:#10233b;font-size:15px">☕ Coffee · 3.50 ETB each</div>
  <div style="display:flex;align-items:center;justify-content:center;gap:16px;margin:22px 0 16px">
    <button type="button" class="btn" data-cs="dec" aria-label="Decrease quantity" style="width:42px;height:42px;border-radius:50%;padding:0;font-size:20px">−</button>
    <div style="font-size:42px;font-weight:800;color:#10233b;min-width:54px;text-align:center;font-family:var(--mono)">${qty}</div>
    <button type="button" class="btn btn-primary" data-cs="inc" aria-label="Increase quantity" style="width:42px;height:42px;border-radius:50%;padding:0;font-size:20px">+</button>
  </div>
  <div class="total-row">Total <span class="amt">${(qty * 3.5).toFixed(2)} ETB</span></div>
  <div class="lab-callout" style="font-size:12.5px;margin-top:12px"><b>One source of truth:</b> the middle <code>Text('$qty')</code> and the total <code>Text</code> both read the same <code>qty</code> field in <code>_CartLineState</code>. One <code>setState</code> rebuilds both together — they can never disagree.</div>
</div>`);
      }
      // app state
      let body;
      if (tab === 0) {
        body = `<div style="display:flex;flex-direction:column;gap:8px">
          <div class="lab-callout" style="font-size:12px;margin:0 0 2px">The <code>Cart</code> notifier sits <b>above MaterialApp</b>, so it survives tab switches and route pushes.</div>
          ${catalog.map((it, i) => `<div class="cart-item"><span style="font-size:19px">${it.icon}</span><span class="ci-name">${it.name}</span><span class="ci-qty">${it.price} ETB</span><button type="button" class="btn btn-primary" data-cs="add" data-i="${i}" style="font-size:12px;padding:4px 9px">add()</button></div>`).join('')}
          <div class="lab-callout" style="font-size:12px;margin-top:4px">Each <code>add()</code> calls <code>context.read&lt;Cart&gt;().add(item)</code>: mutate the list, then <code>notifyListeners()</code>. The badge in the app bar and the Cart tab update through <code>watch</code>.</div>
        </div>`;
      } else {
        const total = cart.reduce((sum, n) => sum + (catalog.find(c => c.name === n) || { price: 0 }).price, 0);
        body = cart.length
          ? `<div class="cart-items">${cart.map((n, i) => {
              const it = catalog.find(c => c.name === n) || { icon: '•', price: 0 };
              return `<div class="cart-item"><span style="font-size:17px">${it.icon}</span><span class="ci-name">${esc(n)}</span><span class="ci-qty">${it.price} ETB</span><button type="button" class="btn" data-cs="remove" data-i="${i}" style="font-size:11.5px;padding:3px 8px">remove</button></div>`;
            }).join('')}</div>
            <div class="total-row" style="margin-top:10px">Total <span class="amt">${total} ETB</span></div>
            <div class="lab-callout" style="font-size:12px;margin-top:12px">Switch to Shop and back: the items are still here because the notifier was never disposed.</div>`
          : `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;height:100%;text-align:center;color:#6b7a8c">
              <div style="font-size:36px">🛒</div><b style="color:#10233b">Cart is empty</b>
              <p style="font-size:13px;margin:0;max-width:200px">Open the Shop tab, add items, then come back. Compare with the private counter, which resets.</p>
              <button type="button" class="btn" data-cs-tab="0">Go to Shop</button>
            </div>`;
      }
      return S.phone(`<div class="pf-appbar">Cart · count ${cart.length}</div><div class="pf-body no-pad" style="display:flex;flex-direction:column"><div style="flex:1;overflow:auto;padding:12px">${body}</div>${bottomBar([{ tab: 0, icon: '🛍️', label: 'Shop', badge: cart.length }, { tab: 1, icon: '🛒', label: 'Cart' }])}</div>`);
    }

    function controlsHtml() {
      if (mode === 'private') {
        return `<div class="lab-row">
          <button type="button" class="btn btn-primary" data-cs="inc">+1 · setState() in _CounterPageState</button>
          <button type="button" class="btn" data-cs-tab="${tab === 0 ? 1 : 0}">${tab === 0 ? 'Go to Profile tab →' : '← Back to Home tab'}</button>
        </div>
        <div class="lab-callout" style="font-size:13.5px"><b>Try it:</b> press <b>+1</b> a few times, switch to the Profile tab, then come back. The number resets to 0 — the State was disposed while the tab was away.</div>`;
      }
      if (mode === 'lifted') {
        return `<div class="lab-row">
          <button type="button" class="btn" data-cs="dec">− Decrement qty</button>
          <button type="button" class="btn btn-primary" data-cs="inc">+ Increment qty</button>
          <button type="button" class="btn" data-cs="reset-lifted">Reset</button>
        </div>
        <div class="lab-row"><span class="pill info">qty = <b>${qty}</b></span><span class="pill good">total = ${(qty * 3.5).toFixed(2)} ETB</span></div>
        <div class="lab-callout" style="font-size:13.5px"><b>Try it:</b> change the quantity. Both <code>Text</code> widgets update from the same <code>setState</code> in <code>_CartLineState</code>; the tree shows the rebuild stops at CartLine's subtree.</div>`;
      }
      return `<div class="lab-row">
          <button type="button" class="btn btn-primary" data-cs="add" data-i="0">☕ Add Coffee</button>
          <button type="button" class="btn" data-cs="add" data-i="1">🍵 Add Tea</button>
          <button type="button" class="btn" data-cs="add" data-i="2">🍰 Add Cake</button>
          <button type="button" class="btn" data-cs="reset-app">Clear cart</button>
        </div>
        <div class="lab-row"><span class="pill info">Cart.count = <b>${cart.length}</b></span><span class="pill">stored above MaterialApp</span></div>
        <div class="lab-callout" style="font-size:13.5px"><b>Try it:</b> add items, switch to the Cart tab, switch back — the cart survives. <code>notifyListeners()</code> tells every <code>watch</code>-ing widget to rebuild; the rest of the tree is untouched.</div>`;
    }

    function treeHtml() {
      if (mode === 'private') {
        const counterNode = tab === 0
          ? `<div class="tn${rebuilt === 'priv' ? ' watching' : ''}"><span class="nm">CounterPage → _CounterPageState._count = ${privCount}</span>${rebuilt === 'priv' ? '<span class="rebuild-badge">setState → rebuild</span>' : ''}</div>`
          : `<div class="tn offstage"><span class="nm">ProfilePage</span><span style="font-size:11px;color:#6b7a8c">CounterPage State disposed</span></div>`;
        return `<div class="tn"><span class="nm">MaterialApp</span>
  <div class="tn-children">
    <div class="tn"><span class="nm">Mainscreen</span><span style="font-size:11px;color:#6b7a8c">_currentIndex = ${tab} (ephemeral)</span>
      <div class="tn-children">${counterNode}</div>
    </div>
  </div>
</div>
<p class="lab-hint" style="margin:8px 0 0">When you press +1, only the highlighted CounterPage element is marked dirty; Mainscreen and the rest of the tree do not rebuild.</p>`;
      }
      if (mode === 'lifted') {
        return `<div class="tn"><span class="nm">MaterialApp</span>
  <div class="tn-children">
    <div class="tn"><span class="nm">CartPage (unchanged — does not rebuild)</span>
      <div class="tn-children">
        <div class="tn${rebuilt === 'lifted' ? ' watching' : ''}"><span class="nm">CartLine (StatefulWidget)</span>
          <div class="tn-children">
            <div class="tn${rebuilt === 'lifted' ? ' watching' : ''}"><span class="nm">_CartLineState.qty = ${qty}</span>${rebuilt === 'lifted' ? '<span class="rebuild-badge">setState → rebuild</span>' : ''}
              <div class="tn-children">
                <div class="tn"><span class="nm">Row: IconButton(−) · Text('$qty') · IconButton(+)</span></div>
                <div class="tn"><span class="nm">Text('Total: ${(qty * 3.5).toFixed(2)} ETB')</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
<p class="lab-hint" style="margin:8px 0 0">CartLine is the closest common ancestor of the two buttons and the two texts. Its <code>setState</code> rebuilds the subtree marked in blue, and stops there.</p>`;
      }
      return `<div class="tn${rebuilt === 'app' ? ' watching' : ''}"><span class="nm">Cart (ChangeNotifier) — created once above MaterialApp</span><span class="rebuild-badge">listeners notified</span>
  <div class="tn-children">
    <div class="tn"><span class="nm">MaterialApp → Navigator</span>
      <div class="tn-children">
        <div class="tn"><span class="nm">Mainscreen · _currentIndex = ${tab}</span>
          <div class="tn-children">
            <div class="tn"><span class="nm">Home tab: CounterPage — private count would reset here</span></div>
            <div class="tn${rebuilt === 'app' ? ' watching' : ''}"><span class="nm">Shop / Cart screens: context.watch&lt;Cart&gt;() = ${cart.length}</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
<p class="lab-hint" style="margin:8px 0 0">The notifier is above the Navigator, so every screen can reach the same instance and its state survives screens being disposed.</p>`;
    }

    function paint() {
      $('#csPhone').innerHTML = phoneHtml();
      $('#csControls').innerHTML = controlsHtml();
      $('#csTree').innerHTML = treeHtml();
      $('#csNote').innerHTML = notes[mode];
      $('#csLog').innerHTML = logs.length
        ? logs.map((l, i) => `<div class="log-item${l.cls ? ' ' + l.cls : ''}"><span class="n">${i + 1}</span><span>${l.html}</span></div>`).join('')
        : '';
      root.querySelectorAll('#csModes button').forEach(b => b.classList.toggle('active', b.dataset.csMode === mode));
    }

    function log(html, cls) {
      logs.push({ html, cls: cls || '' });
      if (logs.length > 8) logs.shift();
    }
    function setMode(next) {
      mode = next; rebuilt = null; logs = [];
      if (mode === 'private') { tab = 0; privCount = 0; log('Opened CounterPage. <code>_count = 0</code>. Press +1, then leave the tab.', 'good'); }
      if (mode === 'lifted') { qty = 0; tab = 0; log('CartLine mounted. <code>qty = 0</code>, total = 0.00 ETB.', 'good'); }
      if (mode === 'app') { tab = 0; cart = []; log('App started. <code>ChangeNotifierProvider&lt;Cart&gt;</code> wraps <code>MaterialApp</code>; cart is empty.', 'good'); }
      paint();
    }

    root.addEventListener('click', e => {
      const modeBtn = e.target.closest('[data-cs-mode]');
      if (modeBtn) { setMode(modeBtn.dataset.csMode); return; }
      const tabBtn = e.target.closest('[data-cs-tab]');
      if (tabBtn) {
        const next = Number(tabBtn.dataset.csTab);
        if (next === tab) return;
        if (mode === 'private') {
          if (tab === 0) {
            log(`Mainscreen <code>setState(() =&gt; _currentIndex = 1)</code> → body swaps to ProfilePage. CounterPage leaves the tree, <code>dispose()</code> runs: <code>_count = ${privCount}</code> is discarded.`, 'warn');
            privCount = 0;
          } else {
            log('Body swaps back to CounterPage → new <code>_CounterPageState</code> → <code>initState()</code> → <code>_count = 0</code>. Ephemeral state does not survive.', 'warn');
          }
          tab = next; rebuilt = null; paint(); return;
        }
        if (mode === 'app') {
          log(next === 1
            ? `Mainscreen setState(_currentIndex = 1) → Shop leaves the tree. The <b>Cart notifier above MaterialApp stays alive</b> with ${cart.length} item(s).`
            : `Mainscreen setState(_currentIndex = 0) → Cart screen leaves the tree; cart still has ${cart.length} item(s).`, 'good');
          tab = next; rebuilt = null; paint(); return;
        }
      }
      const btn = e.target.closest('[data-cs]');
      if (!btn) return;
      const act = btn.dataset.cs;
      if (act === 'inc') {
        if (mode === 'private' || (mode === 'lifted')) {
          if (mode === 'private') { privCount++; log(`setState(() =&gt; _count++) in _CounterPageState → <code>_count = ${privCount}</code>. Only CounterPage rebuilds.`); rebuilt = 'priv'; }
          else { qty++; log(`setState(() =&gt; qty++) in _CartLineState → <code>qty = ${qty}</code>, both texts rebuild with total ${(qty * 3.5).toFixed(2)} ETB.`); rebuilt = 'lifted'; }
          paint();
        } else if (mode === 'app') {
          const it = catalog[Number(btn.dataset.i) || 0];
          cart.push(it.name);
          log(`AddButton onPressed: <code>context.read&lt;Cart&gt;().add('${it.name}')</code> → mutate list → <code>notifyListeners()</code>. Watchers rebuild: count = ${cart.length}. The button itself did not rebuild.`, 'good');
          rebuilt = 'app'; paint();
        }
      } else if (act === 'dec') {
        qty = Math.max(0, qty - 1);
        log(`setState(() =&gt; qty--) in _CartLineState → <code>qty = ${qty}</code>, total = ${(qty * 3.5).toFixed(2)} ETB.`);
        rebuilt = 'lifted'; paint();
      } else if (act === 'reset-lifted') {
        qty = 0; log('Reset: <code>qty = 0</code>.', 'good'); rebuilt = null; paint();
      } else if (act === 'add') {
        if (mode === 'app') {
          const it = catalog[Number(btn.dataset.i) || 0];
          cart.push(it.name);
          log(`add('${it.name}') → list mutated, <code>notifyListeners()</code> fires → widgets that <code>watch&lt;Cart&gt;()</code> rebuild (count = ${cart.length}).`, 'good');
          rebuilt = 'app'; paint();
        }
      } else if (act === 'remove') {
        if (mode === 'app') {
          const i = Number(btn.dataset.i);
          const name = cart[i];
          cart.splice(i, 1);
          log(`remove('${name}') → remove from list, <code>notifyListeners()</code> → count = ${cart.length}.`, 'good');
          rebuilt = 'app'; paint();
        }
      } else if (act === 'reset-app') {
        cart = []; log('Cart cleared and <code>notifyListeners()</code> called.', 'good'); rebuilt = null; paint();
      }
    });

    setMode('private');
  };

  // ------------------------------------------------------------ provider-lab
  DEMOS['provider-lab'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const catalog = [
      { name: 'Coffee', icon: '☕', price: 45 },
      { name: 'Tea', icon: '🍵', price: 30 },
      { name: 'Cake', icon: '🍰', price: 60 },
    ];
    let items = [];
    let notifyOn = true;
    let displayMode = 'watch';   // watch | read
    let watchInCallback = false; // rule-breaker
    let builds = { title: 1, list: 1, total: 1, addBtn: 1 };
    let badgeAtBuild = 0;
    let lastNotify = [];
    let runs = 0;
    let error = '';
    let logEntries = [];

    root.innerHTML = `
<div class="lab">
  <div class="prov-layout">
    <div class="lab-col">
      <div class="lab-row">
        <button type="button" class="btn btn-primary" data-pl="add" data-i="0">☕ Add Coffee</button>
        <button type="button" class="btn" data-pl="add" data-i="1">🍵 Add Tea</button>
        <button type="button" class="btn" data-pl="add" data-i="2">🍰 Add Cake</button>
        <button type="button" class="btn" data-pl="remove">Remove last</button>
        <button type="button" class="btn" data-pl="reset">Reset app</button>
      </div>
      <div class="lab-row">
        <label class="switch"><input type="checkbox" id="plNotify" checked><span class="track"></span>Call <b>notifyListeners()</b> in <code>add()</code></label>
      </div>
      <div class="control" style="margin-bottom:2px">How does the app-bar badge read the count?
        <div class="seg" id="plDisplay">
          <button type="button" data-pl-display="watch" class="active">context.watch&lt;Cart&gt;()</button>
          <button type="button" data-pl-display="read">context.read&lt;Cart&gt;() <span style="opacity:.75">(bug)</span></button>
        </div>
      </div>
      <div class="lab-row">
        <label class="switch danger"><input type="checkbox" id="plCbWatch"><span class="track"></span>Rule-breaker: use <code>watch</code> inside <code>onPressed</code></label>
      </div>
      <div id="plError"></div>
      <div class="tree-diagram" id="plTree"></div>
      <div class="lab-callout" id="plNote"></div>
      <div class="log-list" id="plLog"></div>
    </div>
    <div class="lab-col">
      <div id="plPhone"></div>
      <div class="lab-callout" style="font-size:13px"><b>Memory hook:</b> <b>watch</b> = subscribe to display (only inside <code>build</code>); <b>read</b> = grab once to act (inside <code>onPressed</code>, <code>initState</code>, async callbacks).</div>
      <div class="lab-callout" style="font-size:12.5px;font-family:var(--mono);background:#0f1f34;color:#cfe0f2;border-color:#1c3350">
        <div><span style="color:#7fd1ff">final</span> count = context.watch&lt;Cart&gt;().count; <span style="color:#8aa0b8">// in build() → rebuilds</span></div>
        <div>onPressed: () =&gt; context.read&lt;Cart&gt;().add('Coffee'); <span style="color:#8aa0b8">// callback → no rebuild</span></div>
      </div>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    const total = () => items.reduce((s, it) => s + it.price, 0);

    function log(html, cls) {
      logEntries.push({ html, cls: cls || '' });
      if (logEntries.length > 7) logEntries.shift();
    }

    function rebuild(reason) {
      runs++;
      lastNotify = [];
      if (displayMode === 'watch') { builds.title++; badgeAtBuild = items.length; lastNotify.push('TitleBadge'); }
      builds.list++; lastNotify.push('CartList (Consumer)');
      builds.total++; lastNotify.push('TotalText');
      // AddButton never subscribes: builds.addBtn stays the same
      log(`<b>notifyListeners()</b> fired (${reason}). Rebuilt: ${lastNotify.join(' · ')}. <b>AddButton did not rebuild</b> (it used read).`, 'good');
    }

    function addItem(i) {
      const it = catalog[i];
      if (!it) return;
      if (watchInCallback) {
        error = `Tried to use \`context.watch\` outside the build method.

This is likely a mistake caused by either:
* you used context.watch in a callback (like onPressed), or
* you used context.watch in initState.

Everything else is fine, but the widget cannot rebuild because there is no build to re-run. Use context.read<Cart>() to call methods instead.`;
        log('<b>Error thrown in onPressed:</b> <code>context.watch&lt;Cart&gt;()</code> asserted because it is outside <code>build()</code>.', 'bad');
        paint(); return;
      }
      error = '';
      items.push(it);
      if (notifyOn) {
        rebuild(`add('${it.name}')`);
        if (displayMode === 'read') {
          log('<b>TitleBadge is stale:</b> it called <code>context.read&lt;Cart&gt;()</code> in <code>build()</code>, so it never subscribed. It still shows ' + badgeAtBuild + ' while the real count is ' + items.length + '.', 'warn');
        }
        if (displayMode === 'watch') badgeAtBuild = items.length;
      } else {
        log(`add('${it.name}') mutated the list to ${items.length}, but <b>forgot notifyListeners()</b>. No widget is marked dirty — the screen keeps showing the old value. No exception is thrown.`, 'bad');
      }
      paint();
    }

    function treeHtml() {
      const watches = displayMode === 'watch';
      return `<div class="tn watching"><span class="nm">ChangeNotifierProvider&lt;Cart&gt;</span><span style="font-size:11px;color:#6b7a8c">create: (_) =&gt; Cart() · count = ${items.length}</span>
  <div class="tn-children">
    <div class="tn"><span class="nm">MaterialApp</span>
      <div class="tn-children">
        <div class="tn"><span class="nm">HomePage (StatelessWidget — no watch here)</span>
          <div class="tn-children">
            <div class="tn${lastNotify.indexOf('TitleBadge') >= 0 ? ' watching' : ''}"><span class="nm">TitleBadge — ${watches ? 'context.watch&lt;Cart&gt;().count' : 'context.read&lt;Cart&gt;().count (BUG)'}</span><span class="pill ${watches ? 'good' : 'bad'}" style="font-size:10px;padding:1px 6px">built ×${builds.title}</span>${lastNotify.indexOf('TitleBadge') >= 0 ? '<span class="rebuild-badge">rebuilt</span>' : ''}</div>
            <div class="tn${lastNotify.indexOf('CartList (Consumer)') >= 0 ? ' watching' : ''}"><span class="nm">CartList — Consumer&lt;Cart&gt;</span><span class="pill info" style="font-size:10px;padding:1px 6px">built ×${builds.list}</span>${lastNotify.indexOf('CartList (Consumer)') >= 0 ? '<span class="rebuild-badge">rebuilt</span>' : ''}</div>
            <div class="tn${lastNotify.indexOf('TotalText') >= 0 ? ' watching' : ''}"><span class="nm">TotalText — watch&lt;Cart&gt;().total</span><span class="pill info" style="font-size:10px;padding:1px 6px">built ×${builds.total}</span>${lastNotify.indexOf('TotalText') >= 0 ? '<span class="rebuild-badge">rebuilt</span>' : ''}</div>
            <div class="tn"><span class="nm">AddButton — onPressed: context.read&lt;Cart&gt;().add(…)</span><span class="pill good" style="font-size:10px;padding:1px 6px">built ×${builds.addBtn} — never rebuilds</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
<p class="lab-hint" style="margin:8px 0 0">Only widgets that called <code>watch</code> (or <code>Consumer</code>) are marked dirty by <code>notifyListeners()</code>. The button that calls <code>read</code> in <code>onPressed</code> is not rebuilt.</p>`;
    }

    function phoneHtml() {
      const shown = badgeAtBuild;
      const rows = items.map((it, i) => `<div class="cart-item"><span style="font-size:17px">${it.icon}</span><span class="ci-name">${it.name}</span><span class="ci-qty">${it.price} ETB</span></div>`).join('');
      const body = items.length
        ? `<div class="cart-items">${rows}</div><div class="total-row" style="margin-top:10px">Total <span class="amt">${total()} ETB</span></div>`
        : `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;height:100%;color:#6b7a8c;text-align:center"><div style="font-size:34px">🛒</div><b style="color:#10233b">Your cart is empty</b><span style="font-size:12.5px">Press ↑ Add Coffee / Add Tea / Add Cake</span></div>`;
      const stale = shown !== items.length && runs > 0;
      return S.phone(`<div class="pf-appbar">Cart (${shown})${stale ? ' <span style="font-size:10px;background:#b42318;border-radius:6px;padding:2px 6px;font-weight:700">STALE</span>' : ''}</div>
<div class="pf-body" style="display:flex;flex-direction:column">
  <div style="flex:1">${body}</div>
  <div style="font-size:11px;color:#6b7a8c;border-top:1px solid #e2e8f0;padding-top:7px;font-family:var(--mono)">real Cart.count = ${items.length} · badge shows ${shown}</div>
</div>`);
    }

    function paint() {
      $('#plPhone').innerHTML = phoneHtml();
      $('#plTree').innerHTML = treeHtml();
      $('#plError').innerHTML = error ? `<div class="error-box"><span class="e-title">Provider assertion — context.watch outside build</span>${esc(error).replace(/\n/g, '<br>')}</div>` : '';
      const note = $('#plNote');
      if (!notifyOn) {
        note.className = 'lab-callout bad';
        note.innerHTML = '<b>Silent bug:</b> the notifier mutates its list but never calls <code>notifyListeners()</code>. Nothing is marked dirty, so watchers never rebuild. There is no error — the UI just stays stale.';
      } else if (displayMode === 'read') {
        note.className = 'lab-callout warn';
        note.innerHTML = '<b>Wrong tool for display:</b> <code>read</code> returns the value once without subscribing. The badges built once and now show a stale count. Use <code>watch</code> in <code>build()</code> to display state, and <code>read</code> in callbacks to change it.';
      } else {
        note.className = 'lab-callout good';
        note.innerHTML = '<b>All good:</b> <code>watch</code> subscribes the badge/list/total in <code>build()</code>; <code>read</code> in the button callback calls <code>add()</code> without subscribing. <code>add()</code> mutates the list first, then calls <code>notifyListeners()</code> — only watchers rebuild.';
      }
      const logs = $('#plLog');
      logs.innerHTML = logEntries.map((l, i) => `<div class="log-item${l.cls ? ' ' + l.cls : ''}"><span class="n">${i + 1}</span><span>${l.html}</span></div>`).join('');
    }

    function resetAll(keepLog) {
      items = []; notifyOn = true; displayMode = 'watch'; watchInCallback = false;
      builds = { title: 1, list: 1, total: 1, addBtn: 1 }; badgeAtBuild = 0; lastNotify = []; runs = 0; error = '';
      if (!keepLog) logEntries = [];
      $('#plNotify').checked = true; $('#plCbWatch').checked = false;
      root.querySelectorAll('#plDisplay button').forEach(b => b.classList.toggle('active', b.dataset.plDisplay === 'watch'));
      log('App started. Every widget has built once (×1). Add an item to see which ones rebuild.', 'good');
      paint();
    }

    root.addEventListener('click', e => {
      const disp = e.target.closest('[data-pl-display]');
      if (disp) {
        const next = disp.dataset.plDisplay;
        if (next === displayMode) return;
        displayMode = next;
        builds.title = 1; badgeAtBuild = items.length; lastNotify = []; error = '';
        root.querySelectorAll('#plDisplay button').forEach(b => b.classList.toggle('active', b === disp));
        log(next === 'watch'
          ? 'Changed TitleBadge to <code>context.watch&lt;Cart&gt;()</code> and restarted the app — the badge now subscribes.'
          : 'Changed TitleBadge to <code>context.read&lt;Cart&gt;()</code> in <code>build()</code> — it shows the count once and never subscribes. Add an item to see it go stale.', next === 'watch' ? 'good' : 'warn');
        paint(); return;
      }
      const btn = e.target.closest('[data-pl]');
      if (!btn) return;
      const act = btn.dataset.pl;
      if (act === 'add') addItem(Number(btn.dataset.i) || 0);
      else if (act === 'remove') {
        error = '';
        if (!items.length) { log('Cart is already empty — nothing to remove.'); paint(); return; }
        const it = items.pop();
        if (notifyOn) {
          rebuild(`remove('${it.name}')`);
        } else {
          log(`remove('${it.name}') mutated the list to ${items.length} but did not call <code>notifyListeners()</code> — UI stays stale.`, 'bad');
        }
        paint();
      } else if (act === 'reset') {
        resetAll(true);
      }
    });
    root.querySelector('#plNotify').addEventListener('change', e => {
      notifyOn = e.target.checked;
      log(notifyOn ? 'Code changed: <code>add()</code> now calls <code>notifyListeners()</code>. (Hot reload keeps state.)' : 'Code changed: removed <code>notifyListeners()</code> from <code>add()</code>. Watch the UI stop updating.', notifyOn ? 'good' : 'warn');
      paint();
    });
    root.querySelector('#plCbWatch').addEventListener('change', e => {
      watchInCallback = e.target.checked;
      error = '';
      log(watchInCallback ? 'Code changed: <code>onPressed</code> now calls <code>context.watch&lt;Cart&gt;()</code>. Press an Add button to trigger the assertion.' : 'Code changed: <code>onPressed</code> goes back to <code>context.read&lt;Cart&gt;()</code>.', watchInCallback ? 'warn' : 'good');
      paint();
    });

    resetAll(false);
  };

  // --------------------------------------------------------- provider-errors
  DEMOS['provider-errors'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const scenarios = [
      {
        id: 'below',
        label: 'Provider below MaterialApp',
        title: 'Provider is below the Navigator — pushed route cannot find it',
        bugCode: `MaterialApp(
  home: ChangeNotifierProvider(
    create: (_) => Cart(),
    child: const HomePage(),
  ),
)

// Later, from HomePage:
Navigator.push(context, MaterialPageRoute(
  builder: (_) => const DetailsPage(),   // ✗ no Cart above this route
));`,
        fixCode: `ChangeNotifierProvider(
  create: (_) => Cart(),
  child: MaterialApp(
    home: const HomePage(),              // Navigator is UNDER the provider
  ),
)

// Pushing DetailsPage now works:
Navigator.push(context, MaterialPageRoute(
  builder: (_) => const DetailsPage(),   // ✓ finds Cart above MaterialApp
));`,
        fixLabel: 'Move ChangeNotifierProvider above MaterialApp',
        why: 'The provider must be an <b>ancestor</b> of every widget that reads it. Wrapping <code>home:</code> puts the provider <b>below</b> MaterialApp\'s Navigator, so the home page sees it but any <b>new route pushed on top</b> is a sibling branch and cannot find it.',
        action: 'Push DetailsPage on top of Home',
      },
      {
        id: 'missing',
        label: 'No provider at all',
        title: 'The widget asks for a Provider that is not above it',
        bugCode: `void main() {
  runApp(const MyApp());          // ✗ no ChangeNotifierProvider
}

class MyApp extends StatelessWidget {
  Widget build(BuildContext context) => const MaterialApp(
    home: CartBadge(),            // Consumer<Cart> / context.watch<Cart>()
  );
}`,
        fixCode: `void main() {
  runApp(
    ChangeNotifierProvider(
      create: (_) => Cart(),      // ✓ creates Cart once and disposes it
      child: const MyApp(),
    ),
  );
}

// Now CartBadge can call context.watch<Cart>() / Consumer<Cart>.`,
        fixLabel: 'Wrap MyApp in ChangeNotifierProvider<Cart>',
        why: 'Provider does not use a global singleton: it puts the notifier in the widget tree via <code>InheritedWidget</code>. A widget can only see providers that are <b>ancestors</b> of it. Without one, lookup fails at runtime with <i>Could not find the correct Provider&lt;Cart&gt;</i>.',
        action: 'Build CartBadge (context.watch<Cart>())',
      },
      {
        id: 'watchOutside',
        label: 'watch in onPressed',
        title: 'context.watch used in a callback (outside build)',
        bugCode: `ElevatedButton(
  onPressed: () {
    context.watch<Cart>().add('Coffee');   // ✗ watch in a callback
  },
  child: const Text('Add Coffee'),
)`,
        fixCode: `ElevatedButton(
  onPressed: () {
    context.read<Cart>().add('Coffee');    // ✓ read once and call a method
  },
  child: const Text('Add Coffee'),
)`,
        fixLabel: 'Use context.read<Cart>() in the callback',
        why: '<code>watch</code> means “rebuild <b>this widget</b> when the notifier changes”. An <code>onPressed</code> callback is not part of <code>build()</code> — there is nothing to rebuild — so Provider asserts. Callbacks should use <code>read</code> (or <code>Provider.of&lt;Cart&gt;(context, listen: false)</code>).',
        action: 'Tap Add Coffee (onPressed)',
      },
      {
        id: 'notify',
        label: 'Forgot notifyListeners()',
        title: 'State changes but the UI does not update — silent bug',
        bugCode: `class Cart extends ChangeNotifier {
  final List<String> _items = [];
  int get count => _items.length;

  void add(String item) {
    _items.add(item);
    // ✗ notifyListeners() missing — nobody is told
  }
}`,
        fixCode: `class Cart extends ChangeNotifier {
  final List<String> _items = [];
  int get count => _items.length;

  void add(String item) {
    _items.add(item);          // 1. mutate state
    notifyListeners();         // 2. tell every listener to rebuild
  }
}`,
        fixLabel: 'Add notifyListeners() after mutating',
        why: 'The cart object really changed, but <code>ChangeNotifier</code> only marks listening widgets dirty when <code>notifyListeners()</code> runs. Without it nothing rebuilds — and there is <b>no error message</b>, which makes it one of the hardest bugs to spot. Always mutate first, notify second.',
        action: "Call addItem('Coffee') and observe the badge",
      },
      {
        id: 'disposed',
        label: 'notify after dispose',
        title: 'Async callback calls notifyListeners() after the provider was disposed',
        bugCode: `class Cart extends ChangeNotifier {
  Future<void> addLater(String item) async {
    await Future.delayed(const Duration(seconds: 1));
    _items.add(item);
    notifyListeners();         // ✗ page already closed, provider disposed
  }
}`,
        fixCode: `class Cart extends ChangeNotifier {
  bool _disposed = false;

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }

  Future<void> addLater(String item) async {
    await Future.delayed(const Duration(seconds: 1));
    if (_disposed) return;     // ✓ bail out after the await
    _items.add(item);
    notifyListeners();
  }
}`,
        fixLabel: 'Guard the async callback with a disposed flag',
        why: 'When the provider is removed from the tree, Provider calls <code>dispose()</code> on the notifier. A <code>Future</code>/timer started earlier can still complete afterwards; calling <code>notifyListeners()</code> then throws <i>A ChangeNotifier was used after being disposed</i>. Cancel timers/subscriptions in <code>dispose()</code> or guard after every <code>await</code>.',
        action: 'Close the page, then let the delayed add complete',
      },
    ];

    let current = 0;
    let fixed = false;
    let result = null;   // { kind:'error'|'phone'|'info', html, error, note }
    let logEntries = [];

    root.innerHTML = `
<div class="lab">
  <div class="seg" id="peTabs">${scenarios.map((s, i) => `<button type="button" data-pe-tab="${i}" class="${i === 0 ? 'active' : ''}">${esc(s.label)}</button>`).join('')}</div>
  <div class="lab-grid two" style="margin-top:12px">
    <div class="lab-col">
      <div class="lab-callout" id="peTitle"></div>
      <div class="lab-row">
        <label class="switch"><input type="checkbox" id="peFix"><span class="track"></span><span id="peFixLabel"></span></label>
      </div>
      <div class="lab-row" id="peActions"></div>
      <pre class="code-mini" id="peCode" style="max-height:330px"></pre>
    </div>
    <div class="lab-col">
      <div id="peResult"></div>
      <div class="lab-callout" id="peWhy"></div>
      <div class="tree-diagram" id="peTree"></div>
      <div class="log-list" id="peLog"></div>
    </div>
  </div>
</div>`;
    const $ = s => root.querySelector(s);

    function log(html, cls) {
      logEntries.push({ html, cls: cls || '' });
      if (logEntries.length > 5) logEntries.shift();
    }

    function resetScenario() {
      current = 0; fixed = false; result = null; logEntries = [];
      $('#peFix').checked = false;
      paint();
    }

    function runScenario() {
      const sc = scenarios[current];
      if (sc.id === 'below') {
        if (!fixed) {
          result = { kind: 'error', error: `Error: Could not find the correct Provider<Cart> above this DetailsPage Widget\n\nThis happens because you used a BuildContext that does not include the provider\nof your choice. There are a few common scenarios:\n\n- You added a new provider in your main.dart and performed a hot-reload\n  (try performing a hot-restart).\n- The provider you are trying to read is in a different route.\n\nMake sure that DetailsPage is under your ChangeNotifierProvider<Cart>.`,
            note: 'HomePage worked because the provider wrapped it. Pushing DetailsPage created a new route at the Navigator level — that route has no Cart ancestor.' };
          log('Pushed <code>DetailsPage</code> → <b>ProviderNotFoundException</b> while building DetailsPage.', 'bad');
        } else {
          result = { kind: 'phone', html: phoneDetails(), note: 'DetailsPage built successfully and found the same Cart instance from above MaterialApp.' };
          log('Pushed <code>DetailsPage</code> → <code>context.watch&lt;Cart&gt;()</code> found the provider. Route sees Cart count = 2.', 'good');
        }
      } else if (sc.id === 'missing') {
        if (!fixed) {
          result = { kind: 'error', error: `Error: Could not find the correct Provider<Cart> above this Consumer<Cart> Widget\n\nThis happens because you used a BuildContext that does not include the provider\nof your choice. There are a few common scenarios:\n\n- You added a new provider in your main.dart and performed a hot-reload.\n- You used a BuildContext that is above the provider.`,
            note: 'There is no ChangeNotifierProvider<Cart> anywhere above CartBadge, so the lookup walks up to the root and finds nothing.' };
          log('Built <code>CartBadge</code> → <b>ProviderNotFoundException</b>: no Cart above it.', 'bad');
        } else {
          result = { kind: 'phone', html: phoneBadge(2), note: 'ChangeNotifierProvider wraps MyApp, so CartBadge can watch Cart and rebuild when it changes.' };
          log('Built <code>CartBadge</code> → found Cart above MaterialApp, shows Cart (2).', 'good');
        }
      } else if (sc.id === 'watchOutside') {
        if (!fixed) {
          result = { kind: 'error', error: `Tried to use \`context.watch\` outside the build method.\n\nThis is likely a mistake caused by either:\n* you used context.watch in a callback (like onPressed), or\n* you used context.watch in initState.\n\nEverything else is fine, but the widget cannot rebuild because there is\nnothing to rebuild. Use context.read instead.`,
            note: 'Reading state to call a method belongs in context.read — callbacks are not build() and must not subscribe.' };
          log('Tapped Add Coffee → assertion failed: <code>context.watch</code> called outside build.', 'bad');
        } else {
          result = { kind: 'phone', html: phoneBadge(2, 'Coffee added — count 1 → 2. The button used context.read and was not rebuilt.'), note: 'context.read<Cart>().add(...) mutates the notifier and calls notifyListeners(); watchers rebuild, the callback itself does not subscribe.' };
          log('Tapped Add Coffee → <code>context.read&lt;Cart&gt;().add(\'Coffee\')</code> succeeded: count 1 → 2. No assertion.', 'good');
        }
      } else if (sc.id === 'notify') {
        if (!fixed) {
          result = { kind: 'stale', html: `<div class="lab-callout bad" style="margin:0"><b>No exception was thrown.</b><br>The notifier now says <code>count = 1</code>, but the badge on screen still shows <b>0</b> — <code>watch</code> was never notified, so its widget was never marked dirty and <code>build()</code> never ran again.</div><div id="peStalePhone" style="margin-top:12px">${phoneBadge(0, 'Badge built once with 0 — stale because notifyListeners() was not called.')}</div>`, error: '', note: 'The data changed but nothing told Flutter to rebuild. Add notifyListeners() after mutating the list.' };
          log("Called <code>add('Coffee')</code> → list is ['Coffee'] (count 1), but <b>no notifyListeners()</b>: badge stays 0. Silent failure.", 'bad');
        } else {
          result = { kind: 'phone', html: phoneBadge(1, 'Badge rebuilt via notifyListeners() → now shows 1.'), note: 'notifyListeners() marked CartBadge dirty; on the next frame its build() ran and read count = 1.' };
          log("Called <code>add('Coffee')</code> → list mutated, <code>notifyListeners()</code> fired → CartBadge rebuilt with count 1.", 'good');
        }
      } else if (sc.id === 'disposed') {
        if (!fixed) {
          result = { kind: 'error', error: `A ChangeNotifier was used after being disposed.\n\nOnce you have called dispose() on a ChangeNotifier, it can no longer be used.\n\n#0      ChangeNotifier.debugAssertNotDisposed\n#1      ChangeNotifier.notifyListeners\n#2      Cart.addLater (package:my_app/cart.dart:9:5)`,
            note: 'The user closed the page; Provider disposed the Cart it created. One second later the pending Future resumed and called notifyListeners() on the dead notifier.' };
          log('Closed page → provider disposed Cart → delayed callback called <code>notifyListeners()</code> → <b>ChangeNotifier used after disposed</b>.', 'bad');
        } else {
          result = { kind: 'info', html: `<div class="lab-callout good" style="margin:0"><b>No crash.</b> The delayed callback resumed, saw the <code>_disposed</code> flag and returned early.<br>Nothing was added to a dead notifier and no listener was called. The cleanup is <code>dispose()</code> setting <code>_disposed = true</code>; cancel subscriptions/timers there too.</div>`, error: '', note: 'Guarding async continuations (and cancelling timers/streams in dispose()) prevents notifyListeners() from running after teardown.' };
          log('Closed page → provider disposed Cart → delayed callback saw <code>_disposed == true</code> and returned safely.', 'good');
        }
      }
      paint();
    }

    function phoneBadge(n, sub) {
      return S.phone(`<div class="pf-appbar">Shop · Cart (${n})</div>
<div class="pf-body" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center">
  <div style="font-size:44px">🛒</div>
  <b style="font-size:19px;color:#10233b">CartBadge shows ${n}</b>
  ${sub ? `<p style="margin:0;font-size:12.5px;color:#6b7a8c;line-height:1.45;max-width:210px">${sub}</p>` : ''}
  <button type="button" class="btn btn-primary" disabled style="opacity:.7">Add Coffee (onPressed)</button>
</div>`);
    }
    function phoneDetails() {
      return S.phone(`<div class="pf-appbar"><span class="pf-back">←</span> DetailsPage</div>
<div class="pf-body" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center">
  <div style="font-size:38px">✅</div>
  <b style="font-size:17px;color:#10233b">Provider found!</b>
  <div style="font-size:42px;font-weight:800;color:#10233b;line-height:1">2</div>
  <span style="font-size:13px;color:#6b7a8c">items in the same Cart —<br>the provider sits above MaterialApp, so this pushed route sees it.</span>
</div>`);
    }

    function treeHtml() {
      const sc = scenarios[current];
      if (sc.id === 'below') {
        return fixed
          ? `<div class="tn watching"><span class="nm">ChangeNotifierProvider&lt;Cart&gt; (creates Cart)</span><div class="tn-children"><div class="tn"><span class="nm">MaterialApp → Navigator</span><div class="tn-children"><div class="tn"><span class="nm">HomePage</span></div><div class="tn watching"><span class="nm">DetailsPage (pushed) ✓ finds Cart</span></div></div></div></div></div><p class="lab-hint" style="margin:8px 0 0">Both routes live under the provider, so both can watch Cart.</p>`
          : `<div class="tn"><span class="nm">MaterialApp → Navigator</span><div class="tn-children"><div class="tn"><span class="nm">HomePage</span><div class="tn-children"><div class="tn watching"><span class="nm">ChangeNotifierProvider&lt;Cart&gt;</span></div></div></div><div class="tn offstage"><span class="nm">DetailsPage (pushed) ✗ Cart not above it</span></div></div></div><p class="lab-hint" style="margin:8px 0 0">The provider is inside the HomePage route — the new DetailsPage route is a sibling, not a descendant.</p>`;
      }
      if (sc.id === 'missing') {
        return fixed
          ? `<div class="tn watching"><span class="nm">ChangeNotifierProvider&lt;Cart&gt; (added at root)</span><div class="tn-children"><div class="tn"><span class="nm">MyApp → MaterialApp → HomePage</span><div class="tn-children"><div class="tn watching"><span class="nm">CartBadge ✓ finds Cart</span></div></div></div></div></div>`
          : `<div class="tn"><span class="nm">MyApp → MaterialApp → HomePage</span><div class="tn-children"><div class="tn offstage"><span class="nm">CartBadge ✗ search walks up… nothing found</span></div></div></div><p class="lab-hint" style="margin:8px 0 0">No ancestor in the tree provides <code>Cart</code>.</p>`;
      }
      if (sc.id === 'watchOutside' || sc.id === 'notify') {
        return `<div class="tn watching"><span class="nm">ChangeNotifierProvider&lt;Cart&gt; · count = ${sc.id === 'notify' && !fixed ? 1 : fixed ? 2 : 2}</span><div class="tn-children"><div class="tn"><span class="nm">MaterialApp → HomePage</span><div class="tn-children"><div class="tn ${sc.id === 'watchOutside' && fixed ? 'watching' : ''}"><span class="nm">AddButton — onPressed: context.${(sc.id === 'watchOutside' && !fixed) ? 'watch' : 'read'}&lt;Cart&gt;()</span></div><div class="tn ${sc.id === 'watchOutside' ? '' : (fixed ? 'watching' : 'offstage')}"><span class="nm">CartBadge — context.watch&lt;Cart&gt;().count = ${sc.id === 'notify' ? (fixed ? 1 : 0) : 2}</span></div></div></div></div></div>`;
      }
      return `<div class="tn"><span class="nm">ChangeNotifierProvider&lt;Cart&gt;</span><div class="tn-children"><div class="tn"><span class="nm">MaterialApp → HomePage</span><div class="tn-children"><div class="tn"><span class="nm">Cart page on screen</span></div><div class="tn offstage"><span class="nm">After pop: page removed → provider disposes Cart</span></div></div></div></div></div><p class="lab-hint" style="margin:8px 0 0">Provider owns the notifier it created with <code>create:</code>, so when the provider leaves the tree it calls <code>Cart.dispose()</code>.</p>`;
    }

    function paint() {
      const sc = scenarios[current];
      $('#peTabs').innerHTML = scenarios.map((s, i) => `<button type="button" data-pe-tab="${i}" class="${i === current ? 'active' : ''}">${esc(s.label)}</button>`).join('');
      $('#peTitle').innerHTML = `<b>Scenario ${current + 1} · ${esc(sc.title)}</b>`;
      $('#peFixLabel').innerHTML = sc.fixLabel;
      $('#peFix').checked = fixed;
      $('#peActions').innerHTML = `<button type="button" class="btn btn-primary" id="peRun">▶ ${esc(sc.action)}</button>${result ? `<button type="button" class="btn" id="peClear">Clear output</button>` : ''}`;
      $('#peCode').innerHTML = S.hl(fixed ? sc.fixCode : sc.bugCode);
      $('#peWhy').innerHTML = `<b>Why it happens:</b> ${sc.why}`;

      const res = $('#peResult');
      if (!result) {
        res.innerHTML = `<div class="lab-callout" style="margin:0"><b>Try the buggy version first.</b> ${fixed ? 'The fix is applied — press the action to see the corrected result.' : 'Press the action button on the left to trigger the problem, read the real error, then switch on the fix.'}</div>`;
      } else if (result.kind === 'error') {
        res.innerHTML = `<div class="error-box"><span class="e-title">${current === 0 ? 'ProviderNotFoundException' : current === 1 ? 'ProviderNotFoundException' : current === 2 ? 'Assertion failed' : 'ChangeNotifier error'}</span>${esc(result.error).replace(/\n/g, '<br>')}</div>${result.note ? `<div class="lab-callout bad" style="margin-top:10px"><b>What happened:</b> ${esc(result.note)}</div>` : ''}`;
      } else if (result.kind === 'stale') {
        res.innerHTML = result.html;
      } else {
        res.innerHTML = result.html + (result.note ? `<div class="lab-callout good" style="margin-top:10px"><b>Result:</b> ${esc(result.note)}</div>` : '');
      }
      $('#peTree').innerHTML = treeHtml();
      $('#peLog').innerHTML = logEntries.map((l, i) => `<div class="log-item${l.cls ? ' ' + l.cls : ''}"><span class="n">${i + 1}</span><span>${l.html}</span></div>`).join('');
    }

    root.addEventListener('click', e => {
      const tab = e.target.closest('[data-pe-tab]');
      if (tab) {
        current = Number(tab.dataset.peTab); fixed = false; result = null; logEntries = [];
        paint(); return;
      }
      if (e.target.closest('#peRun')) { runScenario(); return; }
      if (e.target.closest('#peClear')) { result = null; paint(); return; }
    });
    root.addEventListener('change', e => {
      if (e.target.id === 'peFix') {
        fixed = e.target.checked;
        result = null; logEntries = [];
        log(fixed ? 'Fix applied to the code. Press the action to see the correct behaviour.' : 'Back to the buggy version. Press the action to reproduce the problem.', fixed ? 'good' : 'warn');
        paint();
      }
    });

    resetScenario();
    log('Pick a scenario above, run it with the buggy code, read the error, then flip the fix switch.', 'info');
    paint();
  };
})();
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
