/* ==========================================================================
   Interactive demos — shared registry + Book 1 architecture labs
   ========================================================================== */
window.DEMOS = window.DEMOS || {};

(function () {
  'use strict';
  const DEMOS = window.DEMOS;

  // ---------------------------------------------------------------- layers
  DEMOS.layers = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const layers = [
      { key: 'fw', name: 'Framework', tech: 'Dart · widgets, Material, Cupertino', cls: 'l-fw', icon: '🧩',
        desc: 'Everything you write in Dart lives here: widgets, layout, gestures, animation, Material and Cupertino components, plus the rendering pipeline that turns your widget tree into a layer tree. When you call setState(), it is the Framework that rebuilds and compares widgets.' },
      { key: 'eng', name: 'Engine', tech: 'C++ · Skia/Impeller, Dart VM, text', cls: 'l-eng', icon: '⚙️',
        desc: 'The engine is compiled C++ that ships with your app. It runs the Dart VM, does text layout, rasterises the layer tree into pixels with Skia or Impeller, and exposes platform channels. You rarely edit it — it is packaged by the Flutter SDK.' },
      { key: 'plat', name: 'Platform', tech: 'Android / iOS / web / desktop', cls: 'l-plat', icon: '📱',
        desc: 'The host operating system provides the window surface, input events (touches, keys), accessibility, lifecycle callbacks and native APIs. On mobile the engine hosts itself in an Activity/ViewController or embeds a FlutterView.' },
    ];
    root.innerHTML = `
<div class="lab">
  <div class="layers-vis">
    ${layers.map((l, i) => `<button class="layer ${l.cls}" type="button" data-layer="${l.key}" aria-expanded="false">
      <span class="l-top"><span>${l.icon}</span><span>${esc(l.name)}</span><span class="l-tech">${esc(l.tech)}</span></span>
      <span class="l-desc">${esc(l.desc)}</span>
    </button>`).join('')}
  </div>
  <div class="layer-path" aria-hidden="true">
    <div class="lp-col" data-path="fw"><span class="n">🧩</span>Your Dart code<br><small>widgets → layer tree</small></div>
    <div class="lp-col" data-path="eng"><span class="n">⚙️</span>Flutter engine<br><small>C++ rasteriser + Dart VM</small></div>
    <div class="lp-col" data-path="plat"><span class="n">📱</span>Device screen<br><small>pixels + input events</small></div>
  </div>
  <div class="lab-row">
    <button class="btn btn-primary" id="lyRun" type="button">▶ Render a frame</button>
    <button class="btn" id="lyReset" type="button">Reset</button>
    <span class="lab-hint">Tap a layer to read its job, or trace a tap through the stack.</span>
  </div>
  <div class="layers-log" id="lyLog">Ready. Press “Render a frame” to trace what happens when a user taps the button.</div>
</div>`;

    const log = root.querySelector('#lyLog');
    const runBtn = root.querySelector('#lyRun');
    let timers = [], running = false;

    root.querySelectorAll('.layer').forEach(btn => {
      btn.addEventListener('click', () => {
        const open = btn.classList.toggle('active');
        btn.setAttribute('aria-expanded', String(open));
      });
    });
    // open the Framework layer by default
    const fwLayer = root.querySelector('.layer[data-layer="fw"]');
    fwLayer.classList.add('active');
    fwLayer.setAttribute('aria-expanded', 'true');

    const steps = [
      { col: 'plat', text: 'Platform → input event: finger touches the screen at (x, y).' },
      { col: 'fw', text: 'Framework → hit-tests the widget tree, finds the button, fires onPressed → setState().' },
      { col: 'fw', text: 'Framework → rebuilds dirty widgets, diffs new vs old, updates the layer tree.' },
      { col: 'eng', text: 'Engine → lays out text, rasterises layers with Skia/Impeller into pixels.' },
      { col: 'plat', text: 'Platform ← presents the new frame on the display. 1 frame ≈ 16 ms budget for 60 fps.' },
    ];
    function addLine(text, i) {
      const div = document.createElement('div');
      div.textContent = `${i + 1}. ${text}`;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }
    runBtn.addEventListener('click', () => {
      if (running) return;
      running = true;
      timers.forEach(clearTimeout); timers = [];
      log.textContent = '';
      root.querySelectorAll('.lp-col').forEach(c => c.classList.remove('hot'));
      runBtn.disabled = true; runBtn.textContent = '▶ Rendering…';
      steps.forEach((st, i) => {
        const t = setTimeout(() => {
          addLine(st.text, i);
          const col = root.querySelector(`.lp-col[data-path="${st.col}"]`);
          if (col) {
            col.classList.add('hot');
            setTimeout(() => col.classList.remove('hot'), 500);
          }
          const layerBtn = root.querySelector(`.layer[data-layer="${st.col}"]`);
          if (layerBtn) {
            layerBtn.classList.add('is-active-frame');
            setTimeout(() => layerBtn.classList.remove('is-active-frame'), 650);
          }
          if (i === steps.length - 1) {
            running = false;
            runBtn.disabled = false;
            runBtn.innerHTML = '<span class="play">▶</span> Render again';
          }
        }, i * 620);
        timers.push(t);
      });
    });
    root.querySelector('#lyReset').addEventListener('click', () => {
      timers.forEach(clearTimeout); timers = [];
      running = false; runBtn.disabled = false; runBtn.innerHTML = '<span class="play">▶</span> Render a frame';
      root.querySelectorAll('.lp-col').forEach(c => c.classList.remove('hot'));
      log.textContent = 'Ready. Press “Render a frame” to trace what happens when a user taps the button.';
    });
  };

  // ---------------------------------------------------------- three-trees
  DEMOS['three-trees'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    root.innerHTML = `
<div class="lab">
  <div class="lab-row between">
    <div class="lab-row">
      <span class="pill info">Count = <b id="ttCount">0</b></span>
      <span class="pill" id="ttPhase">initial build</span>
    </div>
    <div class="lab-row">
      <button class="btn btn-primary" id="ttRebuild" type="button">▶ setState() → rebuild</button>
      <button class="btn" id="ttReset" type="button">Reset</button>
    </div>
  </div>
  <div class="lab-grid three">
    <div class="tree-col t-widget">
      <h4>Widget tree</h4>
      <div class="tc-sub">Immutable description. Thrown away and rebuilt on every build().</div>
      <div class="tree-nodes" id="ttWidget"></div>
    </div>
    <div class="tree-col t-element">
      <h4>Element tree</h4>
      <div class="tc-sub">Persistent identity. Reused when runtimeType and key match.</div>
      <div class="tree-nodes" id="ttElement"></div>
    </div>
    <div class="tree-col t-render">
      <h4>RenderObject tree</h4>
      <div class="tc-sub">Does layout (constraints → sizes) and painting. Updated in place.</div>
      <div class="tree-nodes" id="ttRender"></div>
    </div>
  </div>
  <div class="log-list" id="ttLog"></div>
  <div class="lab-callout" id="ttNote"><b>Mental model:</b> you edit <b>widgets</b> (cheap descriptions). Flutter keeps <b>elements</b> alive across rebuilds so State and context survive, and asks <b>RenderObjects</b> to re-layout/re-paint only what changed.</div>
</div>`;

    let count = 0, builds = 0;
    const log = root.querySelector('#ttLog');
    const widgetsHtml = (isNew) => [
      { t: 'MyApp', d: 0 }, { t: 'MaterialApp', d: 1 }, { t: 'HomePage', d: 2 },
      { t: 'Scaffold', d: 3 }, { t: `Text("Count: ${count}")`, d: 4, leaf: true },
    ].map(n => `<div class="tree-node depth${n.d} ${n.leaf ? 'leaf' : ''}${isNew ? ' new' : ''}" style="margin-left:${n.d * 12}px">${esc(n.t)}</div>`).join('');
    const elementsHtml = () => ['MyApp', 'MaterialApp', 'HomePage', 'Scaffold', 'Text'].map((t, i) =>
      `<div class="tree-node" style="margin-left:${i * 12}px" title="Element persists across rebuilds">${esc(t)} <span style="opacity:.6">· Element</span></div>`).join('');
    const renderHtml = () => [
      { t: 'RenderView', d: 0 }, { t: 'RenderFlex (Column)', d: 1 }, { t: 'RenderParagraph', d: 2 },
      { t: `"Count: ${count}"`, d: 3, leaf: true, changed: builds > 0 },
    ].map(n => `<div class="tree-node${n.leaf ? ' leaf' : ''}${n.changed ? ' changed' : ''}" style="margin-left:${n.d * 12}px">${esc(n.t)}</div>`).join('');

    function logLine(html) {
      const div = document.createElement('div');
      div.className = 'log-item';
      div.innerHTML = `<span class="n">${log.children.length + 1}</span><span>${html}</span>`;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }
    function paint(flash) {
      root.querySelector('#ttCount').textContent = String(count);
      root.querySelector('#ttWidget').innerHTML = widgetsHtml(flash);
      root.querySelector('#ttElement').innerHTML = elementsHtml();
      root.querySelector('#ttRender').innerHTML = renderHtml();
      root.querySelector('#ttPhase').textContent = builds === 0 ? 'initial build' : `rebuild #${builds}`;
    }
    paint(false);
    logLine('Initial build: Flutter creates one Element per Widget and mounts RenderObjects underneath.');

    root.querySelector('#ttRebuild').addEventListener('click', () => {
      count++; builds++;
      paint(true);
      logLine(`<code>setState()</code> → HomePage element marked dirty → <code>build()</code> returns a brand-new Widget tree. Widgets are marked <span class="pill warn">new</span>; Elements and RenderObjects stay alive.`);
      logLine(`Element compares <code>oldWidget.runtimeType == newWidget.runtimeType</code> (both Text) → updates the existing RenderParagraph to <b>"Count: ${count}"</b>. No Element is recreated.`);
      setTimeout(() => root.querySelectorAll('.tree-node.new, .tree-node.changed').forEach(n => n.classList.remove('new', 'changed')), 900);
    });
    root.querySelector('#ttReset').addEventListener('click', () => {
      count = 0; builds = 0; log.innerHTML = '';
      paint(false);
      logLine('Initial build: Flutter creates one Element per Widget and mounts RenderObjects underneath.');
    });
  };
})();
