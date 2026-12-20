/* ==========================================================================
   FlutterStudy — course labs runtime
   Interactive simulations of the class projects in SemI2026/, resource/,
   coffee/ and test/practice. Each lab renders its own phone UI and handles
   its own state; this file also wires lab filters and source-file tabs.
   ========================================================================== */
(function () {
  'use strict';
  const S = window.Site;
  if (!S) return;
  const { esc } = S;
  const $$ = S.$$;

  // ------------------------------------------------------------------ helpers
  function phone(inner) { return S.phone('<div class="lp-root">' + inner + '</div>'); }

  function outMsg(out, html, kind) {
    if (!out) return;
    out.innerHTML = `<span class="lab-out-lbl">Phone output</span><span class="lab-out-msg${kind ? ' ' + kind : ''}">${html}</span>`;
  }
  function outText(out, text, kind) { outMsg(out, esc(text), kind); }

  function snackbar(text, opts) {
    opts = opts || {};
    return `<div class="lab-snackbar" role="status"><span class="ls-text">${text}</span>${opts.undo ? '<button class="ls-undo" type="button" data-undo>UNDO</button>' : ''}</div>`;
  }

  // Material-ish inline icons
  const ICON = {
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3 2 12h3v9h5v-6h4v6h5v-9h3z"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10 2a8 8 0 1 0 4.9 14.3l5.4 5.4 1.4-1.4-5.4-5.4A8 8 0 0 0 10 2zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12z"/></svg>',
    person: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z"/></svg>',
    listAlt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5h18v2H3zm0 6h18v2H3zm0 6h12v2H3z"/></svg>',
    checkCircle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.2 14.3-4-4 1.4-1.4 2.6 2.6 5.8-5.8 1.4 1.4z"/></svg>',
    pending: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.6 4 2.4-.8 1.4L11 13V6h2z"/></svg>',
    moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 9.5 13.1A8.5 8.5 0 0 1 8.9 2.5 10 10 0 0 0 12 2z"/></svg>',
    clean: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16 2 8 10l2 2 8-8zM7 11l-5 5 3 3 5-5z"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z"/></svg>'
  };

  // ==========================================================================
  // 1. commonw — completed Common Widgets app
  // ==========================================================================
  function labCommonw(host, out) {
    const items = [
      { title: 'Food', icon: '🍔' },
      { title: 'Music', icon: '🎵' },
      { title: 'Flight', icon: '✈' }
    ];
    let menuOpen = false, snack = null, timer = null;
    function hideSnackSoon() {
      clearTimeout(timer);
      if (snack) timer = setTimeout(() => { snack = null; draw(); }, 2600);
    }
    function draw() {
      host.innerHTML = phone(`
        <div class="pf-appbar lp-appbar-amber">
          <button class="lp-icon-btn" type="button" data-noop="menu IconButton">☰</button>
          <div class="lp-title">Common Widget</div>
          <div class="lp-appbar-actions">
            <button class="lp-icon-btn" type="button" data-noop="more_vert IconButton">⋮</button>
            <button class="lp-icon-btn" type="button" data-noop="bookmark_add_outlined IconButton">🔖</button>
          </div>
        </div>
        <div class="lp-body" style="padding:20px">
          <div class="lp-wrap"><b>Elective I:&nbsp;</b><span>Mobile Application Development</span></div>
          <div style="height:20px"></div>
          <div class="lp-container"><span>Within container</span></div>
          <div class="lp-divider"></div>
          <div class="lp-btn-row">
            <button class="lp-btn" type="button" data-noop="Register ElevatedButton">Register</button>
            <button class="lp-btn" type="button" data-noop="Cancel ElevatedButton">Cancel</button>
          </div>
          <div class="lp-divider"></div>
          <div class="lp-popup-area">
            <button class="lp-icon-btn lp-popup-btn" type="button" data-menu aria-label="Open popup menu">${ICON.listAlt}</button>
          </div>
          <div class="lp-divider"></div>
          <img class="lp-photo" src="assets/labs/photo1.jpg" alt="Class photo from assets/images/photo1.png">
          <div class="lp-divider"></div>
        </div>
        <button class="lp-fab cw-fab" type="button" data-noop="FloatingActionButton (add_outlined)">＋</button>
        <div class="lp-bottomappbar cw-bottom">
          <button class="lp-icon-btn" type="button" data-noop="play_arrow IconButton">▶</button>
          <span class="lp-static-ic" title="Icons.pause">⏸</span>
          <span class="lp-static-ic" title="Icons.stop">⏹</span>
          <span class="lp-static-ic" title="Icons.record_voice_over">🎙</span>
        </div>
        ${menuOpen ? `<div class="lp-menu-backdrop" data-menu-close></div>
        <div class="lp-menu cw-menu" role="menu">
          ${items.map(it => `<button type="button" role="menuitem" data-pick="${esc(it.title)}"><span>${it.icon}</span>${esc(it.title)}</button>`).join('')}
        </div>` : ''}
        <div class="lp-snack-slot">${snack ? snackbar(esc(snack)) : ''}</div>`);
    }
    draw();
    host.addEventListener('click', (e) => {
      if (e.target.closest('[data-menu-close]')) { menuOpen = false; draw(); return; }
      const t = e.target.closest('button');
      if (!t || !host.contains(t)) return;
      if (t.hasAttribute('data-menu')) {
        menuOpen = !menuOpen; draw(); return;
      }
      if (t.hasAttribute('data-menu-close')) { menuOpen = false; draw(); return; }
      if (t.dataset.pick) {
        menuOpen = false; snack = t.dataset.pick;
        outText(out, `ScaffoldMessenger.showSnackBar(SnackBar(content: Text("${snack}"))) — onSelected fired for ${t.dataset.pick}`, 'good');
        draw(); hideSnackSoon(); return;
      }
      if (t.dataset.noop) {
        outText(out, `${t.dataset.noop}: onPressed: () {} — an empty callback, so nothing happens. In the completed app these controls are placeholders.`);
      }
    });
  }

  // ==========================================================================
  // 2. taskmate — demo.dart to-do app
  // ==========================================================================
  function labTaskmate(host, out) {
    const CATS = ['Study', 'Work', 'Personal'];
    const st = {
      dark: false, tab: 0, filter: 0, menu: false, sheet: false, sheetCat: 'Study',
      snack: null, nextId: 5,
      tasks: [
        { id: 1, title: 'Finish Flutter lab', category: 'Study', done: false },
        { id: 2, title: 'Read chapter 4 notes', category: 'Study', done: true },
        { id: 3, title: 'Reply to emails', category: 'Work', done: false },
        { id: 4, title: 'Buy groceries', category: 'Personal', done: false }
      ]
    };
    let snackTimer = null, sheetDraft = '';
    const TITLES = ['My Tasks', 'Statistics', 'Settings'];

    function visible() {
      if (st.filter === 1) return st.tasks.filter(t => !t.done);
      if (st.filter === 2) return st.tasks.filter(t => t.done);
      return st.tasks;
    }
    function showSnack(text, undo) {
      st.snack = { text, undo: undo || null };
      clearTimeout(snackTimer);
      snackTimer = setTimeout(() => { st.snack = null; draw(); }, 5200);
    }
    function addTask(title, category) {
      st.tasks.unshift({ id: st.nextId++, title, category, done: false });
      outText(out, `setState(() => _tasks.insert(0, Task("${title}", "${category}")))`, 'good');
    }
    function deleteTask(task, viaSwipe) {
      const pos = st.tasks.indexOf(task);
      if (pos < 0) return;
      st.tasks.splice(pos, 1);
      showSnack(`"${task.title}" deleted`, { task, pos });
      outText(out, `Dismissible onDismissed (${viaSwipe ? 'swipe endToStart' : 'delete button'}) → _tasks.remove(task); SnackBar with UNDO action`, 'good');
      draw();
    }
    function clearCompleted() {
      const n = st.tasks.filter(t => t.done).length;
      st.tasks = st.tasks.filter(t => !t.done);
      showSnack('Completed tasks cleared', null);
      outText(out, `_clearCompleted(): removeWhere((t) => t.done) removed ${n} task${n === 1 ? '' : 's'} → SnackBar("Completed tasks cleared")`, 'good');
      draw();
    }

    function tasksPage() {
      const list = visible();
      const body = list.length ? `<div class="tm-list">${list.map(t => `
        <div class="tm-card" data-task="${t.id}">
          <button class="tm-tick ${t.done ? 'on' : ''}" type="button" data-toggle="${t.id}" aria-label="Toggle ${esc(t.title)}">${t.done ? '✓' : ''}</button>
          <div class="tm-tile-main" data-toggle="${t.id}">
            <div class="tm-title ${t.done ? 'done' : ''}">${esc(t.title)}</div>
            <div class="tm-sub">${esc(t.category)}</div>
          </div>
          <button class="tm-del" type="button" data-del="${t.id}" aria-label="Delete ${esc(t.title)}" title="Swipe left (or tap) to delete">✕</button>
        </div>`).join('')}</div>` : `
        <div class="tm-empty">
          <div class="tm-empty-ic">${ICON.checkCircle}</div>
          <div class="tm-empty-t">Nothing here yet</div>
          <div class="tm-empty-s">Tap + to add a task</div>
        </div>`;
      return `
        <div class="tm-filter-row">
          ${['All', 'Active', 'Done'].map((lab, i) => `<button type="button" class="tm-chip ${st.filter === i ? 'on' : ''}" data-filter="${i}">${st.filter === i ? '✓ ' : ''}${lab}</button>`).join('')}
        </div>
        <div class="tm-page-body">${body}</div>`;
    }
    function statsPage() {
      const total = st.tasks.length;
      const done = st.tasks.filter(t => t.done).length;
      const left = total - done;
      const pct = total === 0 ? 0 : Math.round(done / total * 100);
      return `<div class="tm-stats">
        <div class="tm-stat-row">
          <div class="tm-stat"><div class="tm-stat-ic">${ICON.listAlt}</div><div class="tm-stat-v">${total}</div><div class="tm-stat-l">Total</div></div>
          <div class="tm-stat"><div class="tm-stat-ic">${ICON.checkCircle}</div><div class="tm-stat-v">${done}</div><div class="tm-stat-l">Done</div></div>
          <div class="tm-stat"><div class="tm-stat-ic">${ICON.pending}</div><div class="tm-stat-v">${left}</div><div class="tm-stat-l">Left</div></div>
        </div>
        <div class="tm-h">Progress</div>
        <div class="tm-progress"><span style="width:${pct}%"></span></div>
        <div class="tm-progress-txt">${pct}% completed</div>
        <div class="tm-h" style="margin-top:18px">By category</div>
        ${CATS.map(c => `<div class="tm-cat-row"><span class="tm-cat-ic">◈</span><span class="tm-cat-name">${c}</span><span class="tm-cat-n">${st.tasks.filter(t => t.category === c).length}</span></div>`).join('')}
      </div>`;
    }
    function settingsPage() {
      return `<div class="tm-settings">
        <div class="tm-set-row">
          <span class="tm-set-ic">${ICON.moon}</span>
          <span class="tm-set-t">Dark mode</span>
          <button type="button" class="tm-switch ${st.dark ? 'on' : ''}" role="switch" aria-checked="${st.dark}" data-dark aria-label="Dark mode"><span></span></button>
        </div>
        <button type="button" class="tm-set-row tm-set-btn" data-clear><span class="tm-set-ic">${ICON.clean}</span><span class="tm-set-t">Clear completed tasks</span></button>
        <div class="tm-div"></div>
        <div class="tm-set-row"><span class="tm-set-ic">${ICON.info}</span><span><span class="tm-set-t">TaskMate</span><span class="tm-set-sub">Demo app, version 1.0</span></span></div>
      </div>`;
    }
    function sheetHtml() {
      return `<div class="tm-sheet-backdrop" data-sheet-close></div>
      <div class="tm-sheet" role="dialog" aria-label="New task">
        <div class="tm-sheet-handle"></div>
        <div class="tm-sheet-title">New task</div>
        <input class="tm-sheet-input" type="text" data-sheet-input placeholder="What needs to be done?" aria-label="What needs to be done?" value="${esc(sheetDraft)}" autocomplete="off">
        <div class="tm-sheet-chips">
          ${CATS.map(c => `<button type="button" class="tm-chip ${st.sheetCat === c ? 'on' : ''}" data-sheet-cat="${c}">${st.sheetCat === c ? '✓ ' : ''}${c}</button>`).join('')}
        </div>
        <button type="button" class="tm-filled" data-sheet-add>Add task</button>
      </div>`;
    }

    function draw(opts) {
      opts = opts || {};
      const page = st.tab === 0 ? tasksPage() : st.tab === 1 ? statsPage() : settingsPage();
      host.innerHTML = phone(`
        <div class="tm-root ${st.dark ? 'tm-dark' : ''} ${st.tab === 0 ? 'tm-tab-tasks' : ''}">
          <div class="tm-appbar">
            <div class="tm-appbar-title">${TITLES[st.tab]}</div>
            ${st.tab === 0 ? `<button class="tm-appbar-btn" type="button" data-menu aria-label="More options">⋮</button>` : ''}
          </div>
          ${st.tab === 0 ? page : `<div class="tm-scroll">${page}</div>`}
          ${st.tab === 0 ? `<button type="button" class="tm-fab" data-fab><span class="tm-fab-ic">＋</span> Add task</button>` : ''}
          <div class="tm-nav" role="tablist">
            ${[['☑', 'Tasks'], ['▤', 'Stats'], ['⚙', 'Settings']].map((d, i) => `<button type="button" role="tab" aria-selected="${st.tab === i}" class="tm-nav-item ${st.tab === i ? 'on' : ''}" data-tab="${i}"><span class="tm-nav-pill">${d[0]}</span><span class="tm-nav-lbl">${d[1]}</span></button>`).join('')}
          </div>
          ${st.menu ? `<div class="tm-menu-backdrop" data-menu-close></div><div class="tm-menu" role="menu"><button type="button" role="menuitem" data-clear-menu>Clear completed</button></div>` : ''}
          ${st.sheet ? sheetHtml() : ''}
          <div class="lp-snack-slot tm-snack-slot">${st.snack ? snackbar(esc(st.snack.text), { undo: !!st.snack.undo }) : ''}</div>
        </div>`);
      if (st.sheet && opts.focusSheet) {
        const inp = host.querySelector('[data-sheet-input]');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      }
    }

    function submitSheet() {
      const text = sheetDraft.trim();
      if (!text) return; // source: if (text.isEmpty) return;
      const cat = st.sheetCat;
      addTask(text, cat);
      st.sheet = false; sheetDraft = ''; st.sheetCat = 'Study';
      draw();
    }

    draw();
    host.addEventListener('click', (e) => {
      if (e.target.closest('[data-menu-close]')) { st.menu = false; draw(); return; }
      if (e.target.closest('[data-sheet-close]')) { st.sheet = false; draw(); return; }
      const t = e.target.closest('button');
      if (!t || !host.contains(t)) return;
      if (t.hasAttribute('data-menu')) { st.menu = !st.menu; draw(); return; }
      if (t.hasAttribute('data-menu-close')) { st.menu = false; draw(); return; }
      if (t.hasAttribute('data-clear-menu')) { st.menu = false; clearCompleted(); return; }
      if (t.dataset.tab != null) {
        const i = Number(t.dataset.tab);
        if (st.tab !== i) { st.tab = i; outText(out, `setState(() => _tab = ${i})  // ${TITLES[i]} page`, 'good'); }
        draw(); return;
      }
      if (t.dataset.filter != null) {
        const i = Number(t.dataset.filter);
        st.filter = i;
        outText(out, `setState(() => _filter = ${i})  // _visibleTasks recomputed: ${visible().length} of ${st.tasks.length} shown`, 'good');
        draw(); return;
      }
      if (t.dataset.toggle != null) {
        const task = st.tasks.find(x => x.id === Number(t.dataset.toggle));
        if (task) {
          task.done = !task.done;
          outText(out, `setState(() => task.done = ${task.done})  // "${task.title}"`, 'good');
          draw();
        }
        return;
      }
      if (t.dataset.del != null) {
        const task = st.tasks.find(x => x.id === Number(t.dataset.del));
        if (task) deleteTask(task, false);
        return;
      }
      if (t.hasAttribute('data-undo')) {
        if (st.snack && st.snack.undo) {
          const { task, pos } = st.snack.undo;
          if (!st.tasks.includes(task)) st.tasks.splice(Math.min(pos, st.tasks.length), 0, task);
          outText(out, `SnackBarAction UNDO: setState(() => _tasks.insert(${pos}, task)) — "${task.title}" is back`, 'good');
          st.snack = null; clearTimeout(snackTimer);
          draw();
        }
        return;
      }
      if (t.hasAttribute('data-fab')) { st.sheet = true; sheetDraft = ''; st.sheetCat = 'Study'; outText(out, '_showAddSheet(): showModalBottomSheet(isScrollControlled: true)'); draw({ focusSheet: true }); return; }
      if (t.hasAttribute('data-sheet-close')) { st.sheet = false; draw(); return; }
      if (t.dataset.sheetCat) { st.sheetCat = t.dataset.sheetCat; draw({ focusSheet: true }); return; }
      if (t.hasAttribute('data-sheet-add')) { submitSheet(); return; }
      if (t.hasAttribute('data-dark')) {
        st.dark = !st.dark;
        outText(out, `onThemeChanged(${st.dark}) → TaskApp.setState(() => _isDark = ${st.dark}) → MaterialApp.themeMode = ThemeMode.${st.dark ? 'dark' : 'light'}`, 'good');
        draw(); return;
      }
      if (t.hasAttribute('data-clear')) { clearCompleted(); return; }
    });
    host.addEventListener('input', (e) => {
      if (e.target.matches && e.target.matches('[data-sheet-input]')) sheetDraft = e.target.value;
    });
    host.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-sheet-input]')) { e.preventDefault(); submitSheet(); }
    });
    // swipe-to-delete (endToStart) on task cards
    let sw = null;
    host.addEventListener('pointerdown', (e) => {
      const card = e.target.closest && e.target.closest('.tm-card');
      if (!card || e.target.closest('.tm-del')) return;
      sw = { card, id: Number(card.dataset.task), x: e.clientX, y: e.clientY, pid: e.pointerId };
    });
    host.addEventListener('pointerup', (e) => {
      if (!sw || e.pointerId !== sw.pid) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      const id = sw.id; sw = null;
      if (dx < -44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        const task = st.tasks.find(x => x.id === id);
        if (task) deleteTask(task, true);
      }
    });
    host.addEventListener('pointercancel', () => { sw = null; });
  }

  // ==========================================================================
  // 3. commonwidget-starter — the starter project (with its bugs)
  // ==========================================================================
  function labCommonStarter(host, out) {
    const items = [{ title: 'Food', icon: '🍔' }, { title: 'Music', icon: '🎵' }, { title: 'Flight', icon: '✈' }];
    let menuOpen = false, snack = null, timer = null;
    function draw() {
      host.innerHTML = phone(`
        <div class="pf-appbar lp-appbar-amber">
          <button class="lp-icon-btn" type="button" data-noop="menu IconButton">☰</button>
          <div class="lp-title">Common Widget</div>
          <div class="lp-appbar-actions">
            <button class="lp-icon-btn" type="button" data-noop="more_vert IconButton">⋮</button>
            <button class="lp-icon-btn" type="button" data-noop="bookmark_add_outlined IconButton">🔖</button>
          </div>
        </div>
        <div class="lp-body" style="padding:20px">
          <div class="lp-overflow-clip">
            <div class="lp-overflow-row"><b>Elective I:&nbsp;&nbsp;</b><span>Mobile Application Development</span></div>
            <div class="lp-overflow-stripe"></div>
          </div>
          <div class="lp-overflow-badge" data-overflow-badge>measuring…</div>
          <div style="height:20px"></div>
          <div class="lp-container"><span>Within container</span></div>
          <div class="lp-divider"></div>
          <div class="lp-btn-row">
            <button class="lp-btn" type="button" data-noop="Register ElevatedButton">Register</button>
            <button class="lp-btn" type="button" data-noop="Cancel ElevatedButton">Cancel</button>
          </div>
          <div class="lp-divider"></div>
          <div class="lp-popup-area">
            <button class="lp-icon-btn lp-popup-btn" type="button" data-menu aria-label="Open popup menu">${ICON.listAlt}</button>
          </div>
          <div class="lp-divider"></div>
          <div class="lp-img-error">
            <div class="lp-img-error-box">⚠</div>
            <div class="lp-img-error-msg"><b>Unable to load asset:</b><br>"assets/images/CS.jpg"</div>
          </div>
          <div class="lp-divider"></div>
        </div>
        <button class="lp-fab cw-fab" type="button" data-noop="FloatingActionButton (add_outlined)">＋</button>
        <div class="lp-bottomappbar cw-bottom">
          <button class="lp-icon-btn" type="button" data-noop="play_arrow IconButton">▶</button>
          <span class="lp-static-ic">⏸</span><span class="lp-static-ic">⏹</span><span class="lp-static-ic">🎙</span>
        </div>
        ${menuOpen ? `<div class="lp-menu-backdrop" data-menu-close></div>
        <div class="lp-menu cw-menu" role="menu">
          ${items.map(it => `<button type="button" role="menuitem" data-pick="${esc(it.title)}"><span>${it.icon}</span>${esc(it.title)}</button>`).join('')}
        </div>` : ''}
        <div class="lp-snack-slot">${snack ? snackbar(esc(snack)) : ''}</div>`);
      // measure the actual RenderFlex-style overflow at this preview width
      const row = host.querySelector('.lp-overflow-row');
      const badge = host.querySelector('[data-overflow-badge]');
      if (row && badge) {
        const ov = Math.round(row.scrollWidth - row.clientWidth);
        badge.textContent = ov > 0 ? `RenderFlex overflowed by ${ov} pixels on the right` : 'Row fits at this preview width';
        badge.classList.toggle('ok', ov <= 0);
      }
    }
    draw();
    host.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t || !host.contains(t)) return;
      if (t.hasAttribute('data-menu')) { menuOpen = !menuOpen; draw(); return; }
      if (t.hasAttribute('data-menu-close')) { menuOpen = false; draw(); return; }
      if (t.dataset.pick) {
        menuOpen = false; snack = t.dataset.pick;
        outText(out, `onSelected: (valueSelected) { ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text("$d"))); } → SnackBar("${snack}")`, 'good');
        draw(); clearTimeout(timer); timer = setTimeout(() => { snack = null; draw(); }, 2600); return;
      }
      if (t.dataset.noop) outText(out, `${t.dataset.noop}: onPressed: () {} — empty callback, nothing happens.`);
    });
  }

  // ==========================================================================
  // 4 & 5. forms
  // ==========================================================================
  function fieldHtml(name, label, hint, prefix) {
    return `<label class="lp-field" data-field="${name}">
      <span class="lp-field-label">${esc(label)}</span>
      <span class="lp-field-wrap">${prefix ? `<span class="lp-field-prefix">${prefix}</span>` : ''}<input type="text" data-f="${name}" placeholder="${esc(hint)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${esc(label)}"></span>
      <span class="lp-field-err" data-err="${name}" aria-live="polite"></span>
    </label>`;
  }
  function showFormSnack(host, text, ms) {
    const slot = host.querySelector('.lp-snack-slot');
    if (!slot) return;
    slot.innerHTML = snackbar(esc(text));
    clearTimeout(slot._t);
    if (ms !== 0) slot._t = setTimeout(() => { slot.innerHTML = ''; }, ms || 3200);
  }

  function labFormw(host, out) {
    const vals = { item: '', qty: '', email: '' };
    const touched = { item: false, qty: false, email: false };
    let submitted = false;
    const ORDER = { item: '', quantity: '', email: '' };

    function validateItem(v) { return v.trim() === '' ? 'Item required' : ''; }
    function validateCount(v) {
      const s = v.trim();
      if (s === '') return 'Quantity required';
      if (!/^[+-]?\d+$/.test(s)) return 'Enter a whole number';
      const n = parseInt(s, 10);
      if (n < 1) return 'Quantity must be greater than 0';
      return '';
    }
    function validateEmail(v) {
      const s = v.trim();
      if (s === '') return 'Email required';
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? '' : 'Enter a valid email (example: hayredin===@mail.com)';
    }
    const validators = { item: validateItem, qty: validateCount, email: validateEmail };

    host.innerHTML = phone(`
      <div class="pf-appbar lp-appbar-amber2"><div class="lp-title">Form Demo</div></div>
      <div class="lp-body lp-form-body">
        <div class="lp-form">
          ${fieldHtml('item', 'Item', 'coffee')}
          ${fieldHtml('qty', 'Quantity', '2')}
          ${fieldHtml('email', 'Email', 'hayredin@gmail.com', '✉')}
          <button class="lp-btn" type="button" data-submit>Submit</button>
        </div>
        <div class="lp-snack-slot"></div>
      </div>`);

    function paintField(name) {
      const wrap = host.querySelector(`[data-field="${name}"]`);
      if (!wrap) return;
      const msg = (touched[name] || submitted) ? validators[name](vals[name]) : '';
      wrap.classList.toggle('has-err', !!msg);
      wrap.querySelector('[data-err]').textContent = msg;
    }
    function paintAll() { ['item', 'qty', 'email'].forEach(paintField); }

    host.addEventListener('input', (e) => {
      const inp = e.target.closest('[data-f]');
      if (!inp) return;
      vals[inp.dataset.f] = inp.value;
      if (touched[inp.dataset.f] || submitted) paintField(inp.dataset.f);
    });
    host.addEventListener('focusout', (e) => {
      const inp = e.target.closest('[data-f]');
      if (!inp) return;
      touched[inp.dataset.f] = true;
      paintField(inp.dataset.f);
    });
    host.addEventListener('click', (e) => {
      if (e.target.closest('[data-submit]')) {
        submitted = true; paintAll();
        const errs = ['item', 'qty', 'email'].map(f => validators[f](vals[f])).filter(Boolean);
        if (errs.length) {
          outText(out, `_form.currentState.validate() → false (${errs.length} error${errs.length === 1 ? '' : 's'}): ${errs.join(' · ')} — validate() also saves nothing, so no SnackBar is shown.`, 'bad');
          return;
        }
        ORDER.item = vals.item.trim();
        ORDER.quantity = parseInt(vals.qty.trim(), 10);
        ORDER.email = vals.email.trim();
        const msg = `Ordered ${ORDER.quantity} x ${ORDER.item}, receipt to ${ORDER.email}`;
        showFormSnack(host, msg, 3600);
        outText(out, `_form.currentState.validate() → true; save() → Order(item: "${ORDER.item}", quantity: ${ORDER.quantity}, email: "${ORDER.email}"); SnackBar("${msg}")`, 'good');
        return;
      }
    });
    // quick-fill presets under the phone
    const presets = host.parentElement && host.parentElement.querySelector('[data-presets="formw"]');
    if (presets) {
      presets.addEventListener('click', (e) => {
        const b = e.target.closest('[data-preset]');
        if (!b) return;
        const p = JSON.parse(b.dataset.preset);
        Object.keys(p).forEach(k => { if (k === '__touch') return; vals[k] = p[k]; const inp = host.querySelector(`[data-f="${k}"]`); if (inp) inp.value = p[k]; });
        if (p.__touch === 'blur') ['item', 'qty', 'email'].forEach(k => { touched[k] = true; });
        else ['item', 'qty', 'email'].forEach(k => { if (k in p) touched[k] = true; });
        submitted = false;
        paintAll();
        outText(out, 'Preset filled. Press Submit to run _form.currentState.validate().');
      });
    }
    paintAll();
  }

  function labFormStarter(host, out) {
    const vals = { item: '', qty: '' };
    function errItem(v) { return v === '' ? 'Item required' : ''; }
    function errCount(v) {
      const n = v === '' ? 0 : (/^[+-]?\d+$/.test(v) ? parseInt(v, 10) : null);
      return n === 0 ? 'At least order one item' : '';
    }
    const validators = { item: errItem, qty: errCount };
    host.innerHTML = phone(`
      <div class="pf-appbar lp-appbar-amber2"><div class="lp-title">Form Demo</div></div>
      <div class="lp-body lp-form-body">
        <div class="lp-form lp-form-starter">
          ${fieldHtml('item', 'Item', 'Coffee')}
          ${fieldHtml('qty', 'Quantity', '2')}
        </div>
        <div class="lp-divider" style="margin:2px 0 12px"></div>
        <button class="lp-btn" type="button" data-submit>Order</button>
        <div class="lp-snack-slot"></div>
      </div>`);

    function paintField(name) {
      const wrap = host.querySelector(`[data-field="${name}"]`);
      if (!wrap) return;
      const msg = validators[name](vals[name]);
      wrap.classList.toggle('has-err', !!msg);
      wrap.querySelector('[data-err]').textContent = msg;
    }
    function paintAll() { ['item', 'qty'].forEach(paintField); }

    host.addEventListener('input', (e) => {
      const inp = e.target.closest('[data-f]');
      if (!inp) return;
      vals[inp.dataset.f] = inp.value;
      paintField(inp.dataset.f); // autovalidateMode: always → validates on every build
    });
    host.addEventListener('click', (e) => {
      if (!e.target.closest('[data-submit]')) return;
      const errs = ['item', 'qty'].map(f => validators[f](vals[f])).filter(Boolean);
      if (errs.length) {
        outText(out, `_form.currentState.validate() → false: ${errs.join(' · ')}. save() is skipped, so no SnackBar.`, 'bad');
        return;
      }
      // save(): item = value!; quantity = int.tryParse(value!)  (no trim, may be null)
      const item = vals.item;
      const qty = /^[+-]?\d+$/.test(vals.qty) ? parseInt(vals.qty, 10) : null;
      const msg = `Your order: \nItem: ${item}\nQuantity: ${qty}`;
      showFormSnack(host, msg, 4200);
      let bug = '';
      if (qty === null) bug = ' BUG: "abc" passed validation, so quantity saved as null.';
      else if (qty < 0) bug = ' BUG: a negative quantity passed validation.';
      outText(out, `validate() → true; save() → Order(item: "${item}", quantity: ${qty}); SnackBar shows "${msg.replace(/\n/g, '\\n')}".${bug}`, bug ? 'bad' : 'good');
    });
    const presets = host.parentElement && host.parentElement.querySelector('[data-presets="formwidget-starter"]');
    if (presets) {
      presets.addEventListener('click', (e) => {
        const b = e.target.closest('[data-preset]');
        if (!b) return;
        const p = JSON.parse(b.dataset.preset);
        Object.keys(p).forEach(k => { vals[k] = p[k]; const inp = host.querySelector(`[data-f="${k}"]`); if (inp) inp.value = p[k]; });
        paintAll();
        outText(out, 'Preset filled. Press Order to see what validate() and save() do.');
      });
    }
    paintAll(); // autovalidateMode.always → errors are visible before any typing
  }

  // ==========================================================================
  // 6. gesturedemo — GestureDetector playground
  // ==========================================================================
  function labGesture(host, out) {
    let snack = null, snackTimer = null;
    let pressTimer = null, longFired = false, tapTimer = null;
    let drag = null;
    let box = { dx: 0, dy: 0 };

    function setSnack(text, kind) {
      snack = text;
      draw();
      clearTimeout(snackTimer);
      snackTimer = setTimeout(() => { snack = null; draw(); }, 2800);
      outText(out, `ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text("${text}")))`, kind || 'good');
    }
    function draw() {
      host.innerHTML = phone(`
        <div class="pf-appbar"><div class="lp-title">Gesture Demo</div></div>
        <div class="lp-body gd-body">
          <div class="gd-box" data-gd-box style="transform:translate(${box.dx}px,${box.dy}px)">
            <span>Touch me</span>
          </div>
          <div class="gd-hint">tap · double-tap · long-press · drag</div>
        </div>
        <div class="lp-snack-slot">${snack ? snackbar(esc(snack)) : ''}</div>`);
    }
    draw();

    const boxEl = () => host.querySelector('[data-gd-box]');
    host.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('[data-gd-box]');
      if (!el) return;
      el.setPointerCapture && el.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, dx: 0, dy: 0, lastDx: 0, lastDy: 0 };
      longFired = false;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        if (drag && !drag.moved) { longFired = true; setSnack('Container long pressed'); }
      }, 500);
      e.preventDefault();
    });
    host.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
      drag.dx = e.clientX - drag.sx; drag.dy = e.clientY - drag.sy;
      drag.lastDx = dx; drag.lastDy = dy;
      if (!drag.moved && Math.hypot(drag.dx, drag.dy) > 9) { drag.moved = true; clearTimeout(pressTimer); }
      if (drag.moved) {
        const bx = Math.max(-60, Math.min(60, drag.dx * 0.5)), by = Math.max(-60, Math.min(60, drag.dy * 0.5));
        box = { dx: bx, dy: by };
        const el = boxEl(); if (el) el.style.transform = `translate(${bx}px,${by}px)`;
        box = { dx: 0, dy: 0 };
      }
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      clearTimeout(pressTimer);
      box = { dx: 0, dy: 0 }; draw();
      if (longFired) { longFired = false; return; }
      if (d.moved) {
        if (Math.abs(d.dx) >= Math.abs(d.dy) * 1.15) {
          const msg = d.lastDx > 0 ? 'Dragging to the right →' : '← Dragging to the left';
          setSnack(msg);
        } else {
          const fx = (n) => n.toFixed(1);
          setSnack(`Panning: ${fx(d.lastDx)}, ${fx(d.lastDy)}`);
        }
        return;
      }
      // a tap: wait briefly to see if a double-tap follows
      if (tapTimer) {
        clearTimeout(tapTimer); tapTimer = null;
        setSnack('Container double tapped');
      } else {
        tapTimer = setTimeout(() => { tapTimer = null; setSnack('Container tapped'); }, 280);
      }
    }
    host.addEventListener('pointerup', endDrag);
    host.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) { drag = null; clearTimeout(pressTimer); box = { dx: 0, dy: 0 }; draw(); } });
  }

  // ==========================================================================
  // 7. drag_demo.dart — horizontal drag box
  // ==========================================================================
  function labDrag(host, out) {
    let x = 0, direction = 'Drag the box left or right', dragging = false;
    let drag = null, trackW = 0;
    const BOX = 64; // visual box size in the preview; source uses static const double box = 80
    function draw() {
      host.innerHTML = phone(`
        <div class="pf-appbar"><div class="lp-title">Horizontal Drag</div></div>
        <div class="lp-body" style="padding:16px">
          <div class="ld-dir">${esc(direction)}</div>
          <div class="ld-pos">Position: ${Math.round(x)}</div>
          <div class="ld-track" data-ld-track>
            <div class="ld-box" data-ld-box style="left:${x}px; width:${BOX}px; height:${BOX}px">⇄</div>
          </div>
          <div class="ld-legend">onHorizontalDragUpdate · onHorizontalDragEnd · clamp(0.0, c.maxWidth - box)</div>
        </div>`);
      const track = host.querySelector('[data-ld-track]');
      trackW = track ? track.clientWidth : 0;
      if (x > Math.max(0, trackW - BOX)) { x = Math.max(0, trackW - BOX); }
      const b = host.querySelector('[data-ld-box]'); if (b) b.style.left = x + 'px';
    }
    // lay out once to measure the track, then clamp the position
    draw();
    host.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-ld-box]');
      if (!b) return;
      const track = host.querySelector('[data-ld-track]');
      trackW = track ? track.clientWidth : 0;
      const rect = b.getBoundingClientRect();
      drag = { id: e.pointerId, startClientX: e.clientX, startX: x, grabOffset: e.clientX - rect.left };
      dragging = true;
      b.setPointerCapture && b.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    host.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.startClientX;
      const next = Math.max(0, Math.min(drag.startX + dx, trackW - BOX));
      const delta = next - x;
      if (delta === 0) return;
      x = next;
      if (delta > 0) direction = 'Dragging to the right →';
      else if (delta < 0) direction = '← Dragging to the left';
      const b = host.querySelector('[data-ld-box]'); if (b) b.style.left = x + 'px';
      const d = host.querySelector('.ld-dir'); if (d) d.textContent = direction;
      const p = host.querySelector('.ld-pos'); if (p) p.textContent = 'Position: ' + Math.round(x);
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = Math.abs(e.clientX - drag.startClientX) > 1;
      drag = null; dragging = false;
      if (moved) {
        direction = 'Released. Drag again';
        outText(out, `onHorizontalDragEnd → setState(() => _direction = 'Released. Drag again'); _x = ${x.toFixed(1)} (clamped to 0 … c.maxWidth - box)`, 'good');
        draw();
      }
    }
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', end);
    // keep layout sane if the viewport changes
    window.addEventListener('resize', () => {
      if (host.isConnected && trackW) {
        const t = host.querySelector('[data-ld-track]');
        if (t && t.clientWidth !== trackW) { trackW = t.clientWidth; x = Math.max(0, Math.min(x, trackW - BOX)); draw(); }
      }
    });
  }

  // ==========================================================================
  // 8. navi — bottom navigation, drawer and the missing '/about' route
  // ==========================================================================
  function labNavi(host, out) {
    const TABS = [
      { title: 'Homepage', label: 'Home', icon: ICON.home, color: '#f32179' },
      { title: 'Search Page', label: 'Search', icon: ICON.search, color: '#f321ec' },
      { title: 'Profile Page', label: 'Profile', icon: ICON.person, color: '#21f379' }
    ];
    let tab = 0, drawer = false, aboutFixed = false, aboutRoute = null, aboutPushed = false;

    function aboutStage() {
      if (!aboutPushed) return `<div class="nv-about-idle">Press the button to call <code>Navigator.pushNamed(context, '/about')</code>.</div>`;
      if (!aboutFixed) {
        return `<div class="error-box nv-route-err"><span class="e-title">FlutterError (pushed route not found)</span>Could not find a generator for route RouteSettings("/about", null) in the _WidgetsAppState. Make sure your root app widget has provided this route in the route table (e.g. routes) or onGenerateRoute.</div>`;
      }
      return `<div class="nv-about-mini">
        <div class="nv-about-bar"><button class="lp-icon-btn" type="button" data-about-pop aria-label="Back">←</button><b>About Page</b></div>
        <div class="nv-about-mid"><button class="lp-btn" type="button" data-about-pop>I am John Doe and my id is 123</button></div>
        <div class="nv-about-note">route: <code>Aboutpage(title: 'John Doe', id: 123)</code></div>
      </div>`;
    }
    function draw() {
      const t = TABS[tab];
      host.innerHTML = phone(`
        <div class="lp-root nv-root">
          <div class="pf-appbar lp-appbar-cyan">
            <button class="lp-icon-btn" type="button" data-drawer-open aria-label="Open navigation drawer">☰</button>
            <div class="lp-title">${t.title}</div>
          </div>
          <div class="lp-body nv-body">
            <div class="nv-bigicon" style="color:${t.color}">${t.icon}</div>
          </div>
          <div class="nv-bottom">
            ${TABS.map((x, i) => `<button type="button" class="nv-item ${tab === i ? 'on' : ''}" data-tab="${i}"><span class="nv-item-ic">${x.icon}</span><span>${x.label}</span></button>`).join('')}
          </div>
          ${drawer ? `<div class="nv-scrim" data-drawer-close></div>
          <aside class="nv-drawer" aria-label="Navigation Drawer">
            <div class="nv-drawer-head">Navigation Drawer</div>
            ${TABS.map((x, i) => `<button type="button" class="nv-drawer-item ${tab === i ? 'on' : ''}" data-drawer-tab="${i}">${x.label}</button>`).join('')}
          </aside>` : ''}
        </div>`) + `
        <div class="nv-about">
          <div class="nv-about-head">
            <b>Latent bug in the project: <code>Home</code> → <code>'/about'</code></b>
            <label class="switch nv-fix"><input type="checkbox" data-about-fix ${aboutFixed ? 'checked' : ''}><span class="track"></span><span>Register the <code>'/about'</code> route</span></label>
          </div>
          <div class="lab-row">
            <button class="btn btn-sm" type="button" data-about-push>Navigator.pushNamed(context, '/about')</button>
            <span class="lab-hint">${aboutFixed ? "Route registered: '/about': (context) => const Aboutpage(title: 'John Doe', id: 123)" : "main.dart has the '/about' entry commented out"}</span>
          </div>
          <div class="nv-about-stage" aria-live="polite">${aboutStage()}</div>
        </div>`;
    }
    draw();
    host.addEventListener('click', (e) => {
      if (e.target.closest('[data-drawer-close]')) { drawer = false; draw(); return; }
      const t = e.target.closest('button');
      if (!t || !host.contains(t)) return;
      if (t.hasAttribute('data-drawer-open')) { drawer = true; draw(); return; }
      if (t.hasAttribute('data-drawer-close')) { drawer = false; draw(); return; }
      if (t.dataset.tab != null) {
        tab = Number(t.dataset.tab);
        outText(out, `BottomNavigationBar.onTap(${tab}) → setState(() { _currentIndex = ${tab}; })  // ${TABS[tab].title}`, 'good');
        draw(); return;
      }
      if (t.dataset.drawerTab != null) {
        tab = Number(t.dataset.drawerTab); drawer = false;
        outText(out, `Drawer ListTile.onTap: setState(() { _currentIndex = ${tab}; }); Navigator.pop(context)  // closes drawer, shows ${TABS[tab].title}`, 'good');
        draw(); return;
      }
      if (t.hasAttribute('data-about-push')) {
        aboutPushed = true;
        if (aboutFixed) outText(out, `Navigator.pushNamed(context, '/about') → Aboutpage(title: 'John Doe', id: 123) pushed onto the Navigator stack`, 'good');
        else outText(out, `Navigator.pushNamed(context, '/about') → FlutterError: Could not find a generator for route RouteSettings("/about", null)`, 'bad');
        draw(); return;
      }
      if (t.hasAttribute('data-about-pop')) {
        aboutPushed = false;
        outText(out, `Navigator.pop(context) → Aboutpage removed; back on Home`, 'good');
        draw(); return;
      }
    });
    host.addEventListener('change', (e) => {
      if (e.target.matches && e.target.matches('[data-about-fix]')) {
        aboutFixed = e.target.checked;
        outText(out, aboutFixed ? "main.dart: uncomment '/about': (context) => const Aboutpage(title: 'John Doe', id: 123)  — route table now knows /about" : "main.dart: comment out '/about' again — pushNamed('/about') will fail", aboutFixed ? 'good' : '');
        draw();
      }
    });
  }

  // ==========================================================================
  // 9. coffee — Coffee Preferences
  // ==========================================================================
  function labCoffee(host, out) {
    let strength = 1, sugar = 0;
    function draw() {
      const beans = Array.from({ length: strength }, () => `<img class="cf-icon" src="assets/labs/coffee_bean.png" alt="">`).join('');
      const cubes = Array.from({ length: sugar }, () => `<img class="cf-icon" src="assets/labs/sugar_cube.png" alt="">`).join('');
      host.innerHTML = phone(`
        <div class="lp-root cf-root">
          <div class="pf-appbar lp-appbar-brown"><div class="lp-title" style="flex:1;text-align:center">My Coffee ☕</div></div>
          <div class="cf-banner">Coffee Preferences</div>
          <div class="cf-prefs">
            <div class="cf-row">
              <span class="cf-label">Strength</span>
              <span class="cf-icons">${beans}</span>
              <button type="button" class="cf-plus" data-strength aria-label="Increase strength">+</button>
            </div>
            <div class="cf-row" style="margin-top:12px">
              <span class="cf-label">suger</span>
              <span class="cf-icons">${cubes}</span>
              <button type="button" class="cf-plus" data-sugar aria-label="Increase sugar">+</button>
            </div>
          </div>
          <div class="cf-bg"><img src="assets/labs/coffee_bg.jpg" alt="Coffee background image"></div>
        </div>`);
    }
    draw();
    host.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.hasAttribute('data-strength')) {
        strength = strength < 5 ? strength + 1 : 1;
        outText(out, `increaseStrength(): setState(() { strength = strength < 5 ? strength + 1 : 1; }) → strength = ${strength}  // wraps 5 → 1`, 'good');
        draw();
      } else if (t.hasAttribute('data-sugar')) {
        sugar = sugar < 5 ? sugar + 1 : 0;
        outText(out, `increaseSugar(): setState(() { sugar = sugar < 5 ? sugar + 1 : 0; }) → sugar = ${sugar}  // wraps 5 → 0`, 'good');
        draw();
      }
    });
  }

  // ==========================================================================
  // 10. practice — theme colours with colorSchemeSeed
  // ==========================================================================
  function labPractice(host, out) {
    const SEEDS = {
      teal: { label: 'teal', primary: '#006A60', surface: '#F5FBF8', onSurface: '#171D1B', onSurfaceVariant: '#3F4946', secContainer: '#CDE8E3', onSecContainer: '#06201D' },
      indigo: { label: 'indigo', primary: '#4B5C92', surface: '#FAF8FF', onSurface: '#1A1B21', onSurfaceVariant: '#45464F', secContainer: '#DAE2FF', onSecContainer: '#101A3A' },
      pink: { label: 'pink', primary: '#8E4957', surface: '#FFF8F7', onSurface: '#22191B', onSurfaceVariant: '#524346', secContainer: '#FFD9DF', onSecContainer: '#3A0A16' },
      amber: { label: 'amber', primary: '#765A00', surface: '#FFF9EE', onSurface: '#1F1B10', onSurfaceVariant: '#4D4637', secContainer: '#FFE08B', onSecContainer: '#241A00' }
    };
    let seed = 'teal';
    function draw() {
      const p = SEEDS[seed];
      host.innerHTML = phone(`
        <div class="lp-root pr-root" style="background:${p.surface}; color:${p.onSurface}">
          <div class="pr-center">
            <div class="pr-avatar" style="background:${p.secContainer}; color:${p.onSecContainer}">HT</div>
            <div class="pr-col">
              <div class="pr-name">Hanna Tesfaye</div>
              <div class="pr-role" style="color:${p.onSurfaceVariant}"><b>Lecturer</b> · Room 214</div>
            </div>
          </div>
        </div>`) + `
        <div class="pr-seeds" role="group" aria-label="colorSchemeSeed">
          <span class="pr-seeds-lbl">colorSchemeSeed:</span>
          ${Object.keys(SEEDS).map(k => `<button type="button" class="pr-seed ${k === seed ? 'on' : ''}" data-seed="${k}"><span class="pr-dot" style="background:${SEEDS[k].primary}"></span>${SEEDS[k].label}</button>`).join('')}
        </div>`;
    }
    draw();
    host.addEventListener('click', (e) => {
      const t = e.target.closest('[data-seed]');
      if (!t) return;
      seed = t.dataset.seed;
      const p = SEEDS[seed];
      outText(out, `ThemeData(colorSchemeSeed: Colors.${p.label}) → colorScheme.secondaryContainer = ${p.secContainer}, onSecondaryContainer = ${p.onSecContainer}  // MT 'HT' circle updates`, 'good');
      draw();
    });
  }

  const LABS = {
    commonw: labCommonw,
    taskmate: labTaskmate,
    'commonwidget-starter': labCommonStarter,
    formw: labFormw,
    'formwidget-starter': labFormStarter,
    gesturedemo: labGesture,
    dragdemo: labDrag,
    navi: labNavi,
    coffee: labCoffee,
    practice: labPractice
  };

  // ==========================================================================
  // Page wiring: mount labs, filters, source tabs, copy buttons
  // ==========================================================================
  function initLabs() {
    const list = document.getElementById('labsList');
    if (!list) return;

    $$('.lab-render', list).forEach(host => {
      const id = host.dataset.labRender;
      const fn = LABS[id];
      const card = host.closest('.lab-card');
      const out = card ? card.querySelector('[data-out]') : null;
      if (typeof fn !== 'function') {
        host.innerHTML = `<div class="error-box">Lab "${esc(id)}" is not registered.</div>`;
        return;
      }
      try { fn(host, out); }
      catch (e) {
        host.innerHTML = `<div class="error-box"><span class="e-title">Lab error</span>${esc(e && e.stack || e)}</div>`;
      }
    });

    // group filter chips
    const chips = $$('#labGroupChips .chip');
    const countEl = document.getElementById('labCount');
    function applyFilter(group) {
      let shown = 0;
      $$('.lab-card', list).forEach(card => {
        const ok = group === 'all' || card.dataset.group === group;
        card.hidden = !ok;
        if (ok) shown++;
      });
      if (countEl) countEl.textContent = group === 'all'
        ? `Showing all ${shown} class labs`
        : `Showing ${shown} of ${$$('.lab-card', list).length} class labs`;
      try { history.replaceState(null, '', group === 'all' ? location.pathname + location.search : '#group-' + group); } catch (e) { /* file:// */ }
      chips.forEach(c => c.classList.toggle('active', c.dataset.labGroup === group));
    }
    chips.forEach(c => c.addEventListener('click', () => applyFilter(c.dataset.labGroup)));
    function openAncestors(details) {
      let p = details.parentElement;
      while (p && p !== document.body) {
        if (p.tagName === 'DETAILS') p.open = true;
        p = p.parentElement;
      }
    }
    function syncExpandBtn(panel) {
      const btn = panel ? panel.querySelector('[data-lc-expand]') : null;
      if (!btn) return;
      const lessons = $$('details.lc-lesson', panel);
      const allOpen = lessons.length > 0 && lessons.every(d => d.open);
      btn.textContent = allOpen ? 'Collapse all lessons' : 'Expand all lessons';
      btn.setAttribute('aria-expanded', String(allOpen));
    }
    // deep link: #lab-<id> selects and scrolls; #group-<g> filters;
    // #lab-<id>-concepts opens the guide; #lab-<id>-concept-<lesson> opens that lesson.
    function applyHash(initial) {
      const h = decodeURIComponent(location.hash || '');
      if (h.startsWith('#group-')) {
        const g = h.slice(7);
        if (chips.some(c => c.dataset.labGroup === g)) applyFilter(g);
        return;
      }
      if (h.startsWith('#lab-')) {
        const el = document.getElementById(h.slice(1));
        if (el) {
          const card = el.closest('.lab-card');
          if (card && card.hidden) applyFilter('all');
          if (el.tagName === 'DETAILS') {
            el.open = true;
            openAncestors(el);
          }
          if (el.classList.contains('lc-lesson')) {
            const panel = el.closest('.lab-concepts');
            if (panel) syncExpandBtn(panel);
          }
          const jump = () => el.scrollIntoView({ behavior: initial ? 'auto' : 'smooth', block: 'start' });
          if (initial) requestAnimationFrame(() => requestAnimationFrame(jump));
          else jump();
        }
      }
    }
    window.addEventListener('hashchange', () => applyHash(false));
    if (location.hash) applyHash(true);
    $$('details.lc-lesson', list).forEach(d => d.addEventListener('toggle', () => {
      const panel = d.closest('.lab-concepts');
      if (panel) syncExpandBtn(panel);
    }));

    // source file tabs, concept guides and copy buttons
    list.addEventListener('click', e => {
      const openConcepts = e.target.closest('[data-open-concepts]');
      if (openConcepts) {
        const card = openConcepts.closest('.lab-card');
        const det = card ? card.querySelector('.lab-concepts') : null;
        if (det) {
          e.preventDefault();
          det.open = true;
          det.scrollIntoView({ behavior: 'smooth', block: 'start' });
          try { history.replaceState(null, '', '#lab-' + card.dataset.lab + '-concepts'); } catch (err) { /* file:// */ }
        }
        return;
      }
      const expandBtn = e.target.closest('[data-lc-expand]');
      if (expandBtn) {
        const panel = expandBtn.closest('.lab-concepts');
        if (panel) {
          const lessons = $$('details.lc-lesson', panel);
          const allOpen = lessons.length > 0 && lessons.every(d => d.open);
          lessons.forEach(d => { d.open = !allOpen; });
          syncExpandBtn(panel);
        }
        return;
      }
      const lcCopy = e.target.closest('[data-lc-copy]');
      if (lcCopy) {
        const ex = lcCopy.closest('.lc-example');
        const code = ex ? ex.querySelector('.lc-code code') : null;
        if (!code) return;
        S.copyText(code.textContent).then(() => {
          const old = lcCopy.textContent; lcCopy.textContent = 'Copied ✓';
          setTimeout(() => { lcCopy.textContent = old; }, 1200);
        }).catch(() => S.toast('Could not copy — select the code manually', 'bad'));
        return;
      }
      const openSource = e.target.closest('[data-open-source]');
      if (openSource) {
        const card = openSource.closest('.lab-card');
        const det = card ? card.querySelector('.lab-source') : null;
        if (det) {
          e.preventDefault();
          det.open = true;
          det.scrollIntoView({ behavior: 'smooth', block: 'start' });
          try { history.replaceState(null, '', '#lab-' + card.dataset.lab + '-source'); } catch (err) { /* file:// */ }
        }
        return;
      }
      const tab = e.target.closest('[data-file-tab]');
      if (tab) {
        const wrap = tab.closest('.lab-files');
        $$('[data-file-tab]', wrap).forEach(b => {
          const on = b === tab;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', String(on));
        });
        $$('[data-file-panel]', wrap).forEach(p => {
          p.hidden = p.dataset.filePanel !== tab.dataset.fileTab;
        });
        return;
      }
      const copy = e.target.closest('[data-copy-file]');
      if (copy) {
        const wrap = copy.closest('.lab-files');
        const open = $$('[data-file-panel]', wrap).find(p => !p.hidden);
        const code = open ? open.querySelector('code') : null;
        if (!code) return;
        S.copyText(code.textContent).then(() => {
          const old = copy.textContent; copy.textContent = 'Copied ✓';
          setTimeout(() => { copy.textContent = old; }, 1200);
        }).catch(() => S.toast('Could not copy — select the code manually', 'bad'));
      }
    });
    list.addEventListener('keydown', e => {
      const tab = e.target.closest('[data-file-tab]');
      if (!tab) return;
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const tabs = $$('[data-file-tab]', tab.closest('.lab-files'));
      const i = tabs.indexOf(tab);
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      if (next) { next.focus(); next.click(); }
    });

    // open the first file tab in every source viewer
    $$('.lab-files', list).forEach(wrap => {
      const first = wrap.querySelector('[data-file-tab]');
      if (first) first.click();
    });
  }

  window.addEventListener('DOMContentLoaded', initLabs);
})();
