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
