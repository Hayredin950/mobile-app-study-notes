/* ==========================================================================
   FlutterStudy site runtime — part 1: shared helpers, book page wiring
   ========================================================================== */
(function () {
  'use strict';

  const DATA = window.STUDY_DATA || { books: [], blocks: [], demos: [] };
  const BOOKS = DATA.books || [];
  const BLOCKS = DATA.blocks || [];
  const DEMOS = DATA.demos || [];

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const IN_BOOK = /\/books\//.test(location.pathname);
  const BASE = IN_BOOK ? '../' : '';

  const bookMap = {}, blockMap = {};
  BOOKS.forEach(b => { bookMap[b.id] = b; });
  BLOCKS.forEach(b => { blockMap[b.id] = b; });

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // ---------------- storage ----------------
  const store = {
    prefix: 'flutterstudy:',
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(this.prefix + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, val) {
      try { localStorage.setItem(this.prefix + key, JSON.stringify(val)); return true; }
      catch (e) { return false; }
    },
    del(key) { try { localStorage.removeItem(this.prefix + key); } catch (e) {} },
  };

  // ---------------- toast ----------------
  let toastWrap = null;
  function toast(msg, kind, ms) {
    if (!toastWrap) {
      toastWrap = document.createElement('div');
      toastWrap.setAttribute('aria-live', 'polite');
      toastWrap.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:500;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;width:max-content;max-width:92vw;';
      document.body.appendChild(toastWrap);
    }
    const el = document.createElement('div');
    el.className = 'toast';
    const bg = kind === 'bad' ? '#b42318' : kind === 'good' ? '#1f7a4d' : '#10233b';
    el.style.cssText = `background:${bg};color:#fff;padding:10px 16px;border-radius:10px;font-size:14.5px;font-weight:600;box-shadow:0 10px 26px rgba(10,24,44,.28);opacity:0;transform:translateY(8px);transition:all .22s ease;max-width:92vw;text-align:center;`;
    el.textContent = msg;
    toastWrap.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'none'; });
    setTimeout(() => {
      el.style.opacity = '0'; el.style.transform = 'translateY(8px)';
      setTimeout(() => el.remove(), 260);
    }, ms || 2400);
  }

  // ---------------- Dart highlighter ----------------
  const HL_RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")|\b(void|final|const|var|late|class|extends|implements|with|mixin|enum|if|else|for|while|do|switch|case|default|break|continue|return|import|export|part|library|show|hide|as|is|super|this|new|try|catch|finally|throw|rethrow|async|await|yield|true|false|null|static|abstract|factory|required|covariant|operator|get|set|on|typedef|@override)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Z][A-Za-z0-9_]*)\b/g;
  function hl(code) {
    code = String(code == null ? '' : code);
    let out = '', last = 0, m;
    HL_RE.lastIndex = 0;
    while ((m = HL_RE.exec(code))) {
      out += esc(code.slice(last, m.index));
      if (m[1]) out += '<span class="t-c">' + esc(m[1]) + '</span>';
      else if (m[2]) out += '<span class="t-st">' + esc(m[2]) + '</span>';
      else if (m[3]) {
        const w = m[3];
        if (w === 'true' || w === 'false' || w === 'null') out += '<span class="t-kc">' + w + '</span>';
        else if (w === 'void' || w === 'int' || w === 'double' || w === 'String' || w === 'bool') out += '<span class="t-kt">' + w + '</span>';
        else out += '<span class="t-kw">' + w + '</span>';
      }
      else if (m[4]) out += '<span class="t-num">' + m[4] + '</span>';
      else if (m[5]) out += '<span class="t-cls">' + m[5] + '</span>';
      last = HL_RE.lastIndex;
    }
    out += esc(code.slice(last));
    return out;
  }

  // ---------------- DartLite output ----------------
  function outHtml(result) {
    let lines = [];
    if (result == null) lines = [];
    else if (typeof result === 'string') lines = result.split('\n').map(t => ({ type: 'out', text: t }));
    else if (Array.isArray(result)) {
      lines = result.map(x => typeof x === 'string' ? { type: 'out', text: x } : x);
    } else {
      lines = (result.lines || []).slice();
      if (result.error && !lines.some(l => l.type === 'err')) lines.push({ type: 'err', text: result.error });
    }
    if (!lines.length) return '<span class="dim">(no output — the program finished without printing anything)</span>';
    return lines.map(l => {
      const cls = l.type === 'err' ? 'err' : l.type === 'warn' ? 'warn' : l.type === 'note' ? 'note-line' : 'out-line';
      return `<span class="${cls}">${esc(l.text)}</span>`;
    }).join('\n');
  }

  function fmtError(e) {
    if (!e) return 'Unknown error';
    if (e && e.message) return e.message;
    return String(e);
  }

  async function runDart(code, opts) {
    if (!window.DartLite || !DartLite.run) {
      return { ok: false, lines: [{ type: 'err', text: 'The Dart simulator did not load.' }], error: 'DartLite missing' };
    }
    let src = String(code == null ? '' : code).trim();
    if (!src) return { ok: false, lines: [{ type: 'err', text: 'Nothing to run — the code box is empty.' }], error: 'empty' };
    let res;
    try { res = await DartLite.run(src, opts || {}); }
    catch (e) { res = { ok: false, lines: [], error: fmtError(e) }; }
    // snippets with bare statements and declarations may need a main wrapper
    if (!res.ok && /syntax error|Expected/i.test(res.error || '') && !/\bmain\s*\(/.test(src) && !/\bclass\s+\w+/.test(src)) {
      try {
        const res2 = await DartLite.run('void main() {\n' + src + '\n}', opts || {});
        if (res2.ok || res2.lines.length) res = res2;
      } catch (e) { /* keep first error */ }
    }
    if (!Array.isArray(res.lines)) res.lines = [];
    if (res.error && !res.lines.some(l => l.type === 'err')) res.lines.push({ type: 'err', text: res.error });
    return res;
  }

  function phone(inner, opts) {
    opts = opts || {};
    const extra = opts.small === false ? '' : ' small';
    return `<div class="phone-frame${extra}"><div class="pf-notch"></div><div class="pf-status"><span>9:41</span><span>▮▮▮ 100%</span></div><div class="pf-screen">${inner}</div></div>`;
  }

  function bookUrl(bookId, anchor) {
    return BASE + 'books/' + bookId + '.html' + (anchor ? '#' + anchor : '');
  }
  function demoUrl(key) { return BASE + 'sim.html?demo=' + encodeURIComponent(key); }
  function simUrl(blockId) { return BASE + 'sim.html?block=' + encodeURIComponent(blockId); }
  function goDemo(key) { location.href = demoUrl(key); }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => copyFallback(text));
    }
    return Promise.resolve(copyFallback(text));
  }
  function copyFallback(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    if (!ok) throw new Error('copy failed');
  }

  const DEMO_BY_KEY = {};
  DEMOS.forEach(d => { DEMO_BY_KEY[d.key] = d; });

  const Site = window.Site = {
    esc, hl, outHtml, runDart, phone, toast, store, copyText,
    bookUrl, demoUrl, simUrl, goDemo,
    books: BOOKS, blocks: BLOCKS, demos: DEMOS,
    bookMap, blockMap, demoMap: DEMO_BY_KEY,
    base: BASE, inBook: IN_BOOK,
    $, $$,
    kindLabel(kind) {
      return ({ console: 'Dart program', fragment: 'Dart snippet', flutter: 'Flutter / widgets',
        shell: 'Terminal', yaml: 'YAML', diagram: 'Diagram / output', other: 'Code' })[kind] || kind || 'Code';
    },
    bookShort(id) { const b = bookMap[id]; return b ? b.short : id; },
    bookTitle(id) { const b = bookMap[id]; return b ? b.title : id; },
    bookIcon(id) { const b = bookMap[id]; return b ? b.icon : '📘'; },
    bookAccent(id) { const b = bookMap[id]; return b ? b.accent : '#2f6db3'; },
  };

  window.DEMOS = window.DEMOS || {};

  // ==========================================================================
  // Book page
  // ==========================================================================
  function initBookPage() {
    const body = document.getElementById('book-body');
    const side = document.getElementById('bookSide');
    const scrim = document.getElementById('sideScrim');
    const toggle = $('.toc-toggle');

    // mobile TOC
    function closeSide() {
      if (side) side.classList.remove('open');
      if (scrim) scrim.classList.remove('show');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    }
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.addEventListener('click', () => {
        const open = side.classList.toggle('open');
        if (scrim) scrim.classList.toggle('show', open);
        toggle.setAttribute('aria-expanded', String(open));
      });
    }
    if (scrim) scrim.addEventListener('click', closeSide);
    if (side) side.addEventListener('click', e => { if (e.target.closest('a')) closeSide(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSide(); });

    // progress bar + to-top
    const bar = document.getElementById('readBar');
    const toTop = document.getElementById('toTop');
    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const h = document.documentElement;
        const max = Math.max(1, h.scrollHeight - h.clientHeight);
        const pct = Math.min(100, Math.max(0, (h.scrollTop || window.scrollY) / max * 100));
        if (bar) bar.style.width = pct + '%';
        if (toTop) toTop.classList.toggle('show', (window.scrollY || h.scrollTop) > 700);
        spy();
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // TOC scrollspy
    const tocLinks = $$('.side-toc a[href^="#"]');
    const targets = [];
    tocLinks.forEach(a => {
      const id = decodeURIComponent(a.getAttribute('href').slice(1));
      const el = document.getElementById(id);
      if (el) targets.push({ a, el });
    });
    let lastActive = null;
    function spy() {
      if (!targets.length) return;
      const y = (window.scrollY || document.documentElement.scrollTop) + 130;
      let cur = targets[0];
      for (const t of targets) {
        if (t.el.getBoundingClientRect().top + (window.scrollY || 0) <= y) cur = t;
        else break;
      }
      // keep order by document position
      let best = null, bestTop = -Infinity;
      for (const t of targets) {
        const top = t.el.getBoundingClientRect().top;
        if (top <= 140 && top > bestTop) { bestTop = top; best = t; }
      }
      cur = best || cur;
      if (cur && cur.a !== lastActive) {
        if (lastActive) lastActive.classList.remove('active');
        cur.a.classList.add('active');
        lastActive = cur.a;
      }
    }
    spy();
    onScroll();

    // task lists persist
    const boxes = $$('.book-content input[type="checkbox"]');
    boxes.forEach((cb, i) => {
      const key = 'task:' + (document.body.dataset.book || '00') + ':' + i;
      const saved = store.get(key, cb.checked);
      cb.disabled = false;
      cb.checked = !!saved;
      cb.dataset.taskIdx = String(i);
      const li = cb.closest('li');
      if (li) li.classList.toggle('done', cb.checked);
      cb.addEventListener('change', () => {
        store.set(key, cb.checked);
        if (li) li.classList.toggle('done', cb.checked);
        updateTaskCount();
      });
    });
    function updateTaskCount() {
      const total = boxes.length;
      if (!total) return;
      let done = boxes.filter(c => c.checked).length;
      let badge = document.getElementById('taskBadge');
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'taskBadge';
        badge.style.cssText = 'position:fixed;left:18px;bottom:18px;z-index:65;background:#fff;border:1px solid var(--line);border-radius:999px;padding:7px 13px;font-size:13px;font-weight:700;color:var(--navy);box-shadow:var(--shadow-md);';
        document.body.appendChild(badge);
      }
      badge.textContent = '✓ ' + done + ' / ' + total + ' checklist items';
      badge.hidden = false;
    }
    updateTaskCount();

    // code card copy
    $$('.code-card .btn-copy').forEach(btn => {
      btn.addEventListener('click', async () => {
        const card = btn.closest('.code-card');
        const code = card ? $('pre.code code', card) : null;
        if (!code) return;
        try {
          await copyText(code.textContent);
          const old = btn.textContent;
          btn.textContent = 'Copied ✓';
          toast('Code copied to clipboard', 'good', 1400);
          setTimeout(() => { btn.textContent = old; }, 1300);
        } catch (e) { toast('Could not copy — select the code manually', 'bad'); }
      });
    });

    // code card run
    $$('.code-card .btn-run[data-run]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-run');
        const block = blockMap[id];
        const card = document.getElementById(id) || btn.closest('.code-card');
        if (!block || !card) return;
        let out = $('.cc-output', card);
        if (!out) {
          out = document.createElement('div');
          out.className = 'cc-output';
          out.setAttribute('data-output', id);
          out.innerHTML = '<div class="cc-output-head"><span class="dot"></span><span>Simulated output</span><span class="cc-output-src">JavaScript Dart-subset simulator</span></div><div class="cc-output-body"></div>';
          card.appendChild(out);
        }
        out.hidden = false;
        const outBody = $('.cc-output-body', out);
        if (btn.classList.contains('running')) return;
        btn.classList.add('running');
        const oldLabel = btn.innerHTML;
        btn.innerHTML = '<span class="play">◌</span> Running…';
        outBody.innerHTML = '<span class="dim">Running Dart in the browser…</span>';
        const res = await runDart(block.code);
        outBody.innerHTML = outHtml(res);
        outBody.scrollTop = 0;
        btn.classList.remove('running');
        btn.innerHTML = '<span class="play">▶</span> Run again';
        if (res.ok) {
          btn.dataset.oldLabel = oldLabel;
        } else {
          const note = document.createElement('span');
          note.className = 'warn';
          note.textContent = '\n\nTip: this snippet is not a complete program, so the simulator shows the error you would see. Open the simulation for the guided version.';
          outBody.appendChild(note);
        }
        // keep the output visible without jumping the whole page if card is huge
        if (!inView(out)) out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });

    // clicking a code card perma link copies deep link
    $$('.code-card .cc-perma').forEach(a => {
      a.addEventListener('click', e => {
        e.preventDefault();
        const id = a.closest('.code-card')?.id;
        if (!id) return;
        const url = location.href.split('#')[0] + '#' + id;
        copyText(url).then(() => toast('Link to this example copied', 'good', 1500)).catch(() => {});
        if (history.replaceState) history.replaceState(null, '', '#' + id);
      });
    });

    // if arriving at a block anchor, briefly flash it
    if (location.hash && /^#b\d\d-\d{4}$/.test(location.hash)) {
      const card = document.getElementById(location.hash.slice(1));
      if (card) {
        setTimeout(() => {
          card.scrollIntoView({ block: 'start' });
          card.style.transition = 'box-shadow .3s ease';
          card.style.boxShadow = '0 0 0 3px #7cb7ff, 0 12px 28px rgba(12,28,50,.16)';
          setTimeout(() => { card.style.boxShadow = ''; }, 2200);
        }, 80);
      }
    }
  }

  function inView(el) {
    const r = el.getBoundingClientRect();
    return r.top >= 70 && r.bottom <= (window.innerHeight || document.documentElement.clientHeight);
  }

  // ---------------- mobile top-bar menu ----------------
  function initTopbar() {
    const bar = document.getElementById('topbar');
    const toggle = bar ? bar.querySelector('.nav-toggle') : null;
    const nav = bar ? bar.querySelector('#topnav') : null;
    if (!bar || !toggle || !nav) return;
    function setOpen(open) {
      bar.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    toggle.addEventListener('click', e => {
      e.stopPropagation();
      setOpen(!bar.classList.contains('nav-open'));
    });
    nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('click', e => {
      if (bar.classList.contains('nav-open') && !bar.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && bar.classList.contains('nav-open')) { setOpen(false); toggle.focus(); }
    });
    window.addEventListener('resize', () => { if (window.innerWidth > 1020) setOpen(false); });
  }

  window.addEventListener('DOMContentLoaded', () => {
    initTopbar();
    if (document.body.classList.contains('book-page')) initBookPage();
  });
})();
/* ==========================================================================
   FlutterStudy site runtime — part 2: library, search, simulation page
   ========================================================================== */
(function () {
  'use strict';
  const S = window.Site;
  if (!S) return;
  const { esc, hl, outHtml, runDart, phone, toast, bookUrl, simUrl, demoUrl } = S;
  const $ = S.$, $$ = S.$$;
  const DATA = window.STUDY_DATA || { books: [], blocks: [], demos: [] };
  const BOOKS = DATA.books || [], BLOCKS = DATA.blocks || [], DEMOS = DATA.demos || [];
  const bookMap = S.bookMap, blockMap = S.blockMap, demoMap = S.demoMap;

  function debounce(fn, ms) {
    let t; return function () { const args = arguments; clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
  }
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function markTokens(text, tokens) {
    let out = esc(text);
    const toks = (tokens || []).filter(Boolean).sort((a, b) => b.length - a.length);
    if (!toks.length) return out;
    for (const t of toks) {
      const re = new RegExp(escRe(esc(t)), 'gi');
      out = out.replace(re, m => '\u0001' + m + '\u0002');
    }
    return out.replace(/\u0001/g, '<mark>').replace(/\u0002/g, '</mark>');
  }
  function snippetAround(text, tokens, radius) {
    const lower = text.toLowerCase();
    let idx = -1;
    for (const t of tokens) { const i = lower.indexOf(t.toLowerCase()); if (i >= 0 && (idx < 0 || i < idx)) idx = i; }
    if (idx < 0) return text.slice(0, radius * 2);
    const start = Math.max(0, idx - radius);
    const end = Math.min(text.length, idx + radius);
    return (start > 0 ? '… ' : '') + text.slice(start, end) + (end < text.length ? ' …' : '');
  }

  // ==========================================================================
  // Library
  // ==========================================================================
  function initLibrary() {
    const results = document.getElementById('libResults');
    if (!results) return;
    const queryEl = document.getElementById('libQuery');
    const countEl = document.getElementById('libCount');
    const moreBtn = document.getElementById('libMore');
    const bookChips = $$('#libBookChips .chip');
    const kindChips = $$('#libKindChips .chip');
    const filterWrap = document.getElementById('libFilters');
    const filterToggle = document.getElementById('libFilterToggle');
    const filterCount = document.getElementById('libFilterCount');
    const state = { q: '', book: 'all', kind: 'all', shown: 24 };

    // initial active chips
    bookChips.forEach(c => c.classList.toggle('active', c.dataset.libBook === 'all'));
    kindChips.forEach(c => c.classList.toggle('active', c.dataset.libKind === 'all'));

    function paintFilterCount() {
      const n = (state.book !== 'all' ? 1 : 0) + (state.kind !== 'all' ? 1 : 0);
      if (filterCount) filterCount.textContent = n ? ` · ${n} active` : '';
      if (filterToggle) filterToggle.classList.toggle('has-active', n > 0);
    }
    if (filterToggle && filterWrap) {
      filterToggle.addEventListener('click', () => {
        const open = filterWrap.classList.toggle('open');
        filterToggle.setAttribute('aria-expanded', String(open));
      });
    }

    function filtered() {
      const toks = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      return BLOCKS.filter(b => {
        if (state.book !== 'all' && b.book !== state.book) return false;
        if (state.kind !== 'all' && b.kind !== state.kind) return false;
        if (!toks.length) return true;
        const hay = (b.code + ' ' + b.section + ' ' + b.id + ' ' + S.bookShort(b.book) + ' ' + (b.lang || '')).toLowerCase();
        return toks.every(t => hay.indexOf(t) >= 0);
      });
    }

    function cardHtml(b) {
      const accent = S.bookAccent(b.book);
      const demo = b.demo ? demoMap[b.demo] : null;
      const runnable = b.kind === 'console' || b.kind === 'fragment';
      const preview = b.kind === 'flutter';
      return `<article class="lib-card" data-lib-block="${b.id}">
  <div class="lib-card-head">
    <span class="pill info">${esc(S.kindLabel(b.kind))}</span>
    <a class="lib-book-tag" style="background:${accent}" href="${bookUrl(b.book, b.id)}">${b.book} · ${esc(S.bookShort(b.book))}</a>
    <span class="lib-sec">${esc(b.section || 'Section')}</span>
    ${demo ? `<a class="pill violet" href="${demoUrl(demo.key)}">✨ ${esc(demo.title)}</a>` : ''}
  </div>
  <pre><code>${hl(b.code)}</code></pre>
  <div class="lib-card-actions">
    <a class="btn btn-primary" href="${bookUrl(b.book, b.id)}">Open in book</a>
    <a class="btn" href="${simUrl(b.id)}">${runnable ? '▶ Run &amp; edit' : preview ? '📱 Preview UI' : b.kind === 'diagram' ? '✦ Step through' : b.kind === 'shell' ? '✦ Open terminal' : b.kind === 'yaml' ? '✦ Annotated YAML' : '✦ Open simulation'}</a>
    ${demo ? `<a class="btn" href="${demoUrl(demo.key)}">✨ Guided lab</a>` : ''}
    <button class="btn btn-copy-lib" type="button" data-copy="${b.id}">Copy code</button>
  </div>
</article>`;
    }

    function render() {
      const list = filtered();
      const view = list.slice(0, state.shown);
      countEl.textContent = list.length
        ? `Showing ${view.length} of ${list.length} code example${list.length === 1 ? '' : 's'}${state.q ? ' matching “' + state.q.trim() + '”' : ''}`
        : 'No code examples match those filters.';
      if (!list.length) {
        results.innerHTML = '<div class="empty-state"><h3>Nothing here matches</h3><p>Try a different keyword, another book, or the “All types” filter.</p></div>';
      } else {
        results.innerHTML = view.map(cardHtml).join('');
      }
      moreBtn.hidden = view.length >= list.length;
      moreBtn.textContent = `Show more (${list.length - view.length} remaining)`;
    }

    queryEl.addEventListener('input', debounce(() => {
      state.q = queryEl.value; state.shown = 24; render();
    }, 140));
    bookChips.forEach(c => c.addEventListener('click', () => {
      state.book = c.dataset.libBook;
      bookChips.forEach(x => x.classList.toggle('active', x === c));
      state.shown = 24; paintFilterCount(); render();
    }));
    kindChips.forEach(c => c.addEventListener('click', () => {
      state.kind = c.dataset.libKind;
      kindChips.forEach(x => x.classList.toggle('active', x === c));
      state.shown = 24; paintFilterCount(); render();
    }));
    moreBtn.addEventListener('click', () => { state.shown += 24; render(); });
    paintFilterCount();
    results.addEventListener('click', async e => {
      const btn = e.target.closest('.btn-copy-lib');
      if (!btn) return;
      const b = blockMap[btn.dataset.copy];
      if (!b) return;
      try {
        await S.copyText(b.code);
        const old = btn.textContent; btn.textContent = 'Copied ✓'; toast('Code copied', 'good', 1300);
        setTimeout(() => { btn.textContent = old; }, 1200);
      } catch (err) { toast('Could not copy', 'bad'); }
    });
    render();
  }

  // ==========================================================================
  // Search page
  // ==========================================================================
  function initSearch() {
    const form = document.getElementById('searchForm');
    if (!form) return;
    const input = document.getElementById('searchInput');
    const filters = document.getElementById('searchFilters');
    const filterToggle = document.getElementById('searchFilterToggle');
    const filterCurrent = document.getElementById('searchFilterCurrent');
    const meta = document.getElementById('searchMeta');
    const resultsEl = document.getElementById('searchResults');
    const NOTES = window.STUDY_NOTES || [];
    const params = new URLSearchParams(location.search);
    let q = params.get('q') || '';
    let type = params.get('type') || 'all';
    input.value = q;

    const TYPE_LABEL = { all: 'Everything', notes: 'Book text', code: 'Code examples', demos: 'Simulations' };
    if (filterToggle && filters) {
      filterToggle.addEventListener('click', () => {
        const open = filters.classList.toggle('open');
        filterToggle.setAttribute('aria-expanded', String(open));
      });
    }
    function setType(t) {
      type = t;
      $$('.chip', filters).forEach(c => c.classList.toggle('active', c.dataset.sf === type));
      if (filterCurrent) filterCurrent.textContent = ' · ' + (TYPE_LABEL[type] || 'Everything');
      render();
    }
    $$('.chip', filters).forEach(c => c.addEventListener('click', () => setType(c.dataset.sf)));

    function score(text, tokens, weight) {
      const low = text.toLowerCase();
      let s = 0;
      for (const t of tokens) if (low.indexOf(t) >= 0) s += weight;
      return s;
    }

    function render() {
      const raw = q.trim();
      if (!raw) {
        filters.hidden = true;
        filters.classList.remove('open');
        if (filterToggle) { filterToggle.hidden = true; filterToggle.setAttribute('aria-expanded', 'false'); }
        if (filterCurrent) filterCurrent.textContent = '';
        meta.textContent = '';
        resultsEl.innerHTML = `<div class="empty-state"><h3>Search across every book, code example and simulation</h3><p>Type a topic, a widget name, an error message or a phrase from the notes. Try “ValueKey”, “RenderFlex”, “watch vs read”, “FutureBuilder” or “FormatException”.</p></div>`;
        return;
      }
      filters.hidden = false;
      if (filterToggle) filterToggle.hidden = false;
      if (filterCurrent) filterCurrent.textContent = ' · ' + (TYPE_LABEL[type] || 'Everything');
      const tokens = raw.toLowerCase().split(/\s+/).filter(Boolean);
      const phrase = raw.toLowerCase();
      const hits = [];

      if (type === 'all' || type === 'notes') {
        for (const n of NOTES) {
          const hay = (n.t + ' ' + n.x).toLowerCase();
          if (!tokens.every(t => hay.indexOf(t) >= 0)) continue;
          let sc = score(n.t, tokens, 6) + score(n.x, tokens, 1) + (hay.indexOf(phrase) >= 0 ? 5 : 0);
          if (sc > 0) hits.push({ type: 'notes', score: sc, n });
        }
      }
      if (type === 'all' || type === 'code') {
        for (const b of BLOCKS) {
          const hay = (b.code + ' ' + b.section + ' ' + b.id + ' ' + (b.h2 || '') + ' ' + (b.h3 || '')).toLowerCase();
          if (!tokens.every(t => hay.indexOf(t) >= 0)) continue;
          let sc = score(b.code, tokens, 2.2) + score(b.section || '', tokens, 3) + (hay.indexOf(phrase) >= 0 ? 4 : 0);
          if (sc > 0) hits.push({ type: 'code', score: sc, b });
        }
      }
      if (type === 'all' || type === 'demos') {
        for (const d of DEMOS) {
          const hay = (d.title + ' ' + d.blurb + ' ' + (d.tags || []).join(' ') + ' ' + d.key).toLowerCase();
          if (!tokens.every(t => hay.indexOf(t) >= 0)) continue;
          let sc = score(d.title, tokens, 5) + score(d.blurb, tokens, 1.5) + score((d.tags || []).join(' '), tokens, 2.5) + (hay.indexOf(phrase) >= 0 ? 3 : 0);
          if (sc > 0) hits.push({ type: 'demos', score: sc, d });
        }
      }
      hits.sort((a, b) => b.score - a.score);
      const total = hits.length;
      const show = hits.slice(0, 80);
      const label = { all: 'everything', notes: 'book text', code: 'code examples', demos: 'simulations' }[type];
      meta.textContent = total
        ? `${total} result${total === 1 ? '' : 's'} for “${raw}” in ${label}${total > show.length ? ' — showing the top ' + show.length : ''}`
        : `No results for “${raw}” in ${label}. Try fewer or shorter words.`;

      if (!total) {
        resultsEl.innerHTML = `<div class="empty-state"><h3>No matches</h3><p>Check the spelling, try a shorter keyword, or switch the filter to <b>Everything</b>.</p></div>`;
        return;
      }
      resultsEl.innerHTML = show.map(h => {
        if (h.type === 'notes') {
          const n = h.n, bk = bookMap[n.b];
          return `<article class="sr-card">
  <div class="sr-head"><span class="sr-book" style="background:${S.bookAccent(n.b)}">${n.b} · ${esc(S.bookShort(n.b))}</span><span>Book text</span></div>
  <h3><a href="${bookUrl(n.b, n.id)}">${markTokens(n.t || 'Section', tokens)}</a></h3>
  <p class="sr-snippet">${markTokens(snippetAround(n.x || '', tokens, 170), tokens)}</p>
  <div class="sr-actions"><a class="btn btn-primary" href="${bookUrl(n.b, n.id)}">Read in ${esc(S.bookShort(n.b))} →</a></div>
</article>`;
        }
        if (h.type === 'code') {
          const b = h.b;
          return `<article class="sr-card">
  <div class="sr-head"><span class="sr-book" style="background:${S.bookAccent(b.book)}">${b.book} · ${esc(S.bookShort(b.book))}</span><span class="pill info">${esc(S.kindLabel(b.kind))}</span><span>Code example · ${b.id}</span></div>
  <h3><a href="${bookUrl(b.book, b.id)}">${markTokens(b.section || 'Code example', tokens)}</a></h3>
  <pre class="sr-code"><code>${markTokens(b.code, tokens)}</code></pre>
  <div class="sr-actions"><a class="btn btn-primary" href="${bookUrl(b.book, b.id)}">Open in book</a><a class="btn" href="${simUrl(b.id)}">Open simulation</a>${b.demo ? `<a class="btn" href="${demoUrl(b.demo)}">✨ ${esc(demoMap[b.demo] ? demoMap[b.demo].title : b.demo)}</a>` : ''}</div>
</article>`;
        }
        const d = h.d;
        return `<article class="sr-card">
  <div class="sr-head"><span class="sr-book" style="background:${S.bookAccent(d.book)}">${d.book} · ${esc(S.bookShort(d.book))}</span><span>Interactive simulation</span></div>
  <h3><a href="${demoUrl(d.key)}">${d.icon || '✦'} ${markTokens(d.title, tokens)}</a></h3>
  <p class="sr-snippet">${markTokens(d.blurb, tokens)}</p>
  <div class="sr-actions"><a class="btn btn-primary" href="${demoUrl(d.key)}">Open simulation →</a></div>
</article>`;
      }).join('');
    }

    form.addEventListener('submit', e => {
      e.preventDefault();
      q = input.value;
      const u = new URL(location.href);
      if (q.trim()) u.searchParams.set('q', q.trim()); else u.searchParams.delete('q');
      if (type !== 'all') u.searchParams.set('type', type); else u.searchParams.delete('type');
      history.replaceState(null, '', u.pathname + u.search);
      render();
      resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    input.addEventListener('input', debounce(() => {
      q = input.value;
      const u = new URL(location.href);
      if (q.trim()) u.searchParams.set('q', q.trim()); else u.searchParams.delete('q');
      history.replaceState(null, '', u.pathname + u.search);
      render();
    }, 150));
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !/input|textarea|select/i.test((e.target.tagName || ''))) {
        e.preventDefault(); input.focus(); input.select();
      }
    });
    setType(type === 'all' || type === 'notes' || type === 'code' || type === 'demos' ? type : 'all');
  }

  // ==========================================================================
  // Simulation page
  // ==========================================================================
  function demoCardsHtml(list, withBook) {
    return list.map(d => {
      const bk = bookMap[d.book] || {};
      return `<a class="demo-card" href="${demoUrl(d.key)}" style="--accent:${S.bookAccent(d.book)}">
  <div class="dc-icon">${d.icon || '✦'}</div>
  <div class="dc-body">
    ${withBook ? `<div class="dc-kicker">Book ${d.book} · ${esc(bk.short || '')}</div>` : ''}
    <h3>${esc(d.title)}</h3>
    <p>${esc(d.blurb)}</p>
    <div class="dc-tags">${(d.tags || []).map(t => `<span>${esc(t)}</span>`).join('')}</div>
  </div>
  <span class="dc-go">Open →</span>
</a>`;
    }).join('');
  }

  function renderDemo(root, key) {
    const d = demoMap[key];
    const bk = bookMap[d.book] || {};
    const linked = BLOCKS.filter(b => b.demo === key);
    document.title = d.title + ' · Simulation · FlutterStudy';
    const linkedHtml = linked.length
      ? `<div class="lab-row">${linked.slice(0, 12).map(b => `<a class="pill violet" href="${bookUrl(b.book, b.id)}" title="${esc(b.section)}">${b.id} · ${esc(b.section).slice(0, 42)}</a>`).join('')}${linked.length > 12 ? `<span class="pill">+${linked.length - 12} more</span>` : ''}</div>`
      : '';
    root.innerHTML = `
<header class="sim-head">
  <div>
    <div class="sim-crumbs"><a href="${S.base}index.html">Hub</a><span class="sep">/</span><a href="${S.base}demos.html">Simulations</a><span class="sep">/</span><span>Book ${d.book} · ${esc(bk.short || '')}</span></div>
    <div class="sim-title"><div class="sim-icon" style="background:${S.bookAccent(d.book)}22">${d.icon || '✦'}</div><h1>${esc(d.title)}</h1></div>
    <p class="sim-sub">${esc(d.blurb)}</p>
  </div>
  <div class="sim-head-actions">
    <a class="btn" href="${S.base}demos.html">← All simulations</a>
    <a class="btn btn-primary" href="${bookUrl(d.book)}">Read Book ${d.book} · ${esc(bk.short || '')}</a>
  </div>
</header>
<div class="sim-layout single">
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Interactive lab</span><span class="tag">${(d.tags || []).map(esc).join(' · ')}</span></div>
    <div class="sim-pane-body"><div class="sim-demo-wrap" id="demoLab"></div></div>
  </section>
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Where this comes from in the notes</span><span class="tag">${linked.length} linked code example${linked.length === 1 ? '' : 's'}</span></div>
    <div class="sim-pane-body">
      <p class="demo-note">This lab makes one idea from <b>Book ${d.book} — ${esc(bk.title || bk.short || '')}</b> tangible. The same code patterns appear in the book at:</p>
      ${linkedHtml || `<p class="demo-note"><a class="btn btn-primary" href="${bookUrl(d.book)}">Open Book ${d.book} →</a></p>`}
      <div class="lab-callout" style="margin-top:14px"><b>How to use it:</b> change one control at a time, predict what will happen, then press the button. When the output surprises you, read the explanation next to it — that is the exam-ready mental model.</div>
    </div>
  </section>
</div>`;
    const host = root.querySelector('#demoLab');
    const fn = window.DEMOS && window.DEMOS[key];
    if (typeof fn === 'function') {
      try {
        fn(host, { key, demo: d, root, site: S });
      } catch (e) {
        host.innerHTML = `<div class="error-box"><span class="e-title">Simulation error</span>${esc(e && e.stack || e)}</div>`;
      }
    } else {
      host.innerHTML = `<div class="empty-state"><h3>This simulation is not loaded</h3><p>The lab script for <code>${esc(key)}</code> did not register. Reload the page to try again.</p></div>`;
    }
  }

  // ---------------- explanations for automatic block sims ----------------
  function pickRules(code, rules) {
    const out = [];
    for (const [re, text] of rules) if (re.test(code) && out.indexOf(text) < 0) out.push(text);
    return out;
  }

  function explainBlock(b, runRes) {
    const c = b.code;
    let why = [], fail = [];
    if (b.kind === 'flutter') {
      why = pickRules(c, [
        [/StatefulWidget|\bState\s*</, 'A <b>StatefulWidget</b> is an immutable description; its separate <b>State</b> object persists across rebuilds. <code>setState()</code> marks the element dirty and schedules <code>build()</code> again.'],
        [/StatelessWidget/, 'A <b>StatelessWidget</b> has no mutable state of its own — its <code>build()</code> output depends only on the final fields passed to its constructor.'],
        [/FutureBuilder/, '<b>FutureBuilder</b> subscribes to a Future and calls <code>builder</code> first with <code>ConnectionState.waiting</code>, then again with <code>done</code> + data or error.'],
        [/ListView\.builder|GridView\.builder/, '<code>ListView.builder</code> / <code>GridView.builder</code> call <code>itemBuilder</code> lazily only for visible items, so hundreds of rows cost only the visible widgets.'],
        [/ValueKey|UniqueKey|\bkey:/, '<b>Keys</b> give elements an identity. When a list is reordered, Flutter matches keys and moves the existing Element + State with the right item instead of reusing state by position.'],
        [/Provider|watch\s*<|read\s*<|Consumer|ChangeNotifier/, '<b>Provider</b> exposes a <code>ChangeNotifier</code> to descendants. <code>context.watch&lt;T&gt;()</code> subscribes the calling widget to rebuilds; <code>context.read&lt;T&gt;()</code> reads once without subscribing (use it in callbacks).'],
        [/\bRow\s*\(|\bColumn\s*\(/, '<b>Row</b> lays children out horizontally and <b>Column</b> vertically. <code>mainAxisAlignment</code> distributes free space along that axis; <code>crossAxisAlignment</code> aligns children on the perpendicular axis.'],
        [/Expanded|Flexible/, '<b>Expanded</b> forces a child to fill the remaining main-axis space; <b>Flexible</b> lets it take at most its natural size unless space is tight.'],
        [/Container|BoxDecoration/, '<b>Container</b> is a convenience widget: padding, margin, constraints, colour or a <code>BoxDecoration</code> (border, radius, shadow, gradient).'],
        [/TextField|TextFormField|\bForm\b/, '<code>TextFormField</code> owns validation state and registers with the nearest <code>Form</code>; <code>FormState.validate()</code> runs every field validator and shows <code>errorText</code> for failures.'],
        [/Scaffold/, '<b>Scaffold</b> provides the standard Material page skeleton: app bar, body, floating action button, drawer and bottom navigation.'],
        [/Navigator|MaterialPageRoute|Navigator\.push|Navigator\.pop/, '<b>Navigator</b> keeps a stack of routes. <code>push</code> adds a route on top, <code>pop</code> removes it and can hand a result back to the caller.'],
        [/\bStack\s*\(|Positioned/, '<b>Stack</b> overlays children on top of each other; <b>Positioned</b> pins a child to an edge or offset inside the Stack.'],
        [/SafeArea/, '<b>SafeArea</b> pads its child away from notches, status bars and home indicators using the device padding.'],
        [/SingleChildScrollView/, '<b>SingleChildScrollView</b> gives its child unbounded main-axis height, so a Column inside it can be taller than the viewport and scroll.'],
        [/RichText|TextSpan/, '<b>RichText</b> renders a tree of <code>TextSpan</code>s, each with its own style, so one paragraph can mix weights, colours and inline widgets.'],
      ]);
      fail = pickRules(c, [
        [/color\s*:[\s\S]{0,220}decoration\s*:|decoration\s*:[\s\S]{0,220}color\s*:/, '<b>Container assertion:</b> supplying both <code>color</code> and <code>decoration</code> throws <code>Cannot provide both a color and a decoration.</code> Put the colour inside <code>BoxDecoration(color: …)</code> instead.'],
        [/\bRow\s*\(/, '<b>Row overflow:</b> children that exceed the available width throw <code>A RenderFlex overflowed by N pixels on the right</code> (yellow-and-black stripes). Wrap in <code>Expanded</code>/<code>Flexible</code>, use <code>Wrap</code> or scroll horizontally.'],
        [/\bColumn\s*\(/, '<b>Unbounded height:</b> a Column in an unbounded-height parent (e.g. inside <code>ListView</code>) throws <code>Vertical viewport was given unbounded height</code>. Give it bounded height, <code>shrinkWrap: true</code>, or <code>Expanded</code>.'],
        [/ValueKey|UniqueKey|\bkey:/, '<b>Key errors:</b> two siblings with the same <code>ValueKey</code> throw <code>Duplicate keys found.</code> Siblings in a list also need keys when they carry state.'],
        [/setState/, '<b>setState lifecycle:</b> <code>setState() called after dispose()</code> throws once the State is unmounted; guard async callbacks with <code>if (!mounted) return;</code>. Never call <code>setState</code> during <code>build()</code>.'],
        [/FutureBuilder/, '<b>FutureBuilder pitfalls:</b> creating the Future inside <code>build()</code> restarts it on every rebuild; always handle <code>snapshot.hasError</code> or errors surface as unhandled exceptions.'],
        [/Provider|watch\s*<|read\s*<|Consumer/, '<b>Provider errors:</b> <code>ProviderNotFoundException: Could not find the correct Provider&lt;T&gt; above this Widget</code> means the provider is missing or above the wrong subtree. Calling <code>watch</code> outside <code>build</code> throws <code>Tried to listen to a value exposed with provider, from outside of the widget tree.</code>'],
        [/TextField|TextFormField|\bForm\b/, '<b>Forms:</b> a <code>Form</code> without a <code>GlobalKey&lt;FormState&gt;</code> cannot be validated from outside; forgetting <code>autovalidateMode</code> leaves errors hidden until <code>validate()</code> is called.'],
        [/Navigator/, '<b>Routes:</b> pushing a route name that is not registered throws <code>Could not find a generator for route RouteSettings("/Name", null)</code>.'],
        [/Image\.(network|asset)/, '<b>Images:</b> a missing asset throws <code>Unable to load asset</code>; a failed network image throws <code>NetworkImageLoadException</code> unless you pass <code>errorBuilder</code> or <code>frameBuilder</code>.'],
      ]);
      if (!why.length) why.push('Flutter UI is <b>declarative</b>: <code>build()</code> returns a tree of immutable widget descriptions. When state changes, Flutter builds a new tree, diffs it against the previous one, and updates only the elements that changed.');
      if (!fail.length) fail.push('Common failures in Flutter UI code: a <code>RenderFlex overflowed</code> error from Row/Column, <code>RenderBox was not laid out</code> from a child with no constraints, missing keys in lists, and async callbacks touching state after <code>dispose()</code>.');
    } else if (b.kind === 'console' || b.kind === 'fragment') {
      why = pickRules(c, [
        [/\basync\b|\bawait\b|Future\./, '<b>async / await:</b> an async function runs synchronously until its first <code>await</code>, returns a <code>Future</code>, and resumes later on the event loop. Code after an <code>await</code> does not run before the synchronous code that follows the call.'],
        [/\btry\b|\bcatch\b|throw\s/, '<b>try / catch:</b> <code>throw</code> raises an exception object; <code>try/catch</code> intercepts it and stops the error from escaping. <code>finally</code> always runs.'],
        [/setState|ChangeNotifier|notifyListeners/, '<b>State objects:</b> methods mutate fields on a single instance; <code>notifyListeners()</code> tells subscribed widgets (via Provider) to rebuild.'],
        [/\.map\(|\.where\(|\.fold\(|\.reduce\(|\.toList\(/, '<b>Collections:</b> <code>map</code> transforms every element, <code>where</code> filters, <code>fold</code> combines with a starting value and <code>toList()</code> materialises a lazy iterable (otherwise it prints as <code>MappedListIterable…</code>).'],
        [/\bclass\s+\w+/, '<b>Classes:</b> constructing an instance runs field initialisers and the constructor; methods are dispatched on the runtime type, and <code>toString()</code> controls how the object is printed.'],
        [/switch\b|case\s/, '<b>switch:</b> Dart 3 switch statements need <code>break</code> (or return) to stop; switch expressions return a value from each arm.'],
        [/for\s*\(|while\s*\(/, '<b>Loops:</b> the loop condition is checked before/after each iteration exactly as written; the printed order shows the iteration order.'],
        [/\?\?|\?\.|!\.|!\s*;|\bis\b|\bas\b/, '<b>Null safety / types:</b> <code>?</code> marks a nullable type, <code>??</code> supplies a default, <code>!</code> asserts a value is non-null, and <code>is</code>/<code>as</code> test or cast the runtime type.'],
      ]);
      if (!why.length) why.push('Dart executes statements in <code>main()</code> top to bottom. <code>print()</code> writes each value followed by a newline; the in-browser Dart subset simulator runs the same statements and prints the same output lines.');
      const sawRunError = runRes && !runRes.ok;
      fail = pickRules(c, [
        [/int\.parse|double\.parse|jsonDecode/, '<b>Parsing:</b> bad text throws <code>FormatException</code> (e.g. <code>int.parse(\'abc\')</code>). Validate first or use <code>int.tryParse</code>.'],
        [/firstWhere|\.single\b|\.first\b|\.last\b/, '<b>Searching:</b> <code>firstWhere</code> without <code>orElse</code>, or <code>single</code> when there are zero/many matches, throws <code>StateError</code> (<code>No element</code> / <code>Too many elements</code>).'],
        [/late\b/, '<b>late fields:</b> reading a <code>late</code> variable before it is assigned throws <code>LateInitializationError</code>.'],
        [/\bas\s+[A-Z]/, '<b>Casts:</b> <code>as</code> throws <code>TypeError: type \'…\' is not a subtype of type \'…\'</code> when the runtime type does not match.'],
        [/!\.|\)!|!;|!\s*[,)]/, '<b>Null check operator:</b> using <code>!</code> on a null value throws <code>Null check operator used on a null value</code>. Prefer <code>?.</code> / <code>??</code> or an explicit check.'],
        [/\/\/|\/~\//, '<b>Integer division:</b> <code>~/ 0</code> throws <code>IntegerDivisionByZeroException</code>; double division by zero gives <code>Infinity</code> or <code>NaN</code>.'],
        [/\.add\(|\.\[|\bList\b/, '<b>Lists:</b> indexing outside <code>0..length-1</code> throws <code>RangeError</code>; fixed-length lists reject <code>add</code> with <code>UnsupportedError</code>.'],
        [/\bawait\b|Future\.error|throw\s/, '<b>Async errors:</b> an exception inside an async function becomes a failed Future. If nothing awaits or catches it, it surfaces as an unhandled error and the test fails.'],
      ]);
      if (!fail.length) fail.push('If this snippet throws, Dart stops at that line with an uncaught error; the simulator prints the error line underneath the output so you can see exactly where execution stopped.');
      if (sawRunError) fail.unshift('The run above stopped with an error: that is the real behaviour for this snippet with the values given. Read the error line first — it names the exception and the cause.');
    } else if (b.kind === 'diagram') {
      why = ['This block shows the <b>expected shape of an answer</b> — a diagram, tree or printed output. Read it in order: indentation and arrows show nesting or data flow, and labels name each step.'];
      fail = ['This is not runnable code, so there is nothing to compile — the exam mistake to avoid is drawing boxes without the arrows/labels that show the relationship, or memorising the picture without being able to explain the order.'];
    } else if (b.kind === 'shell') {
      why = ['These commands run in a terminal from your project folder. <code>flutter create</code> generates a runnable project, <code>flutter pub get</code> downloads packages listed in <code>pubspec.yaml</code>, and <code>flutter run</code> builds and installs the app on the selected device.'];
      fail = ['Running commands in the wrong directory, forgetting <code>flutter pub get</code> after editing dependencies, or having no device/emulator available all produce errors such as <code>flutter: command not found</code>, <code>No pubspec.yaml file found</code> or <code>No supported devices connected</code>.'];
    } else if (b.kind === 'yaml') {
      why = ['<code>pubspec.yaml</code> is the project manifest: the app name, version, SDK constraint, and both regular (<code>dependencies</code>) and development (<code>dev_dependencies</code>) packages. Indentation (spaces, never tabs) defines the hierarchy.'];
      fail = ['YAML is indentation-sensitive: one wrong space under <code>dependencies</code> gives an <code>Error on line … mapping values are not allowed here</code>. A package name or version constraint that does not exist gives <code>version solving failed</code>; after editing, run <code>flutter pub get</code>.'];
    } else {
      why = ['Plain text / output block: read it exactly as the expected result or structure shown in the notes.'];
      fail = ['Because this block is not executable, use it as a reference when answering written questions; the common mistake is copying a fragment without its surrounding explanation.'];
    }
    return { why, fail };
  }

  function htmlList(items) {
    return '<ul>' + items.map(i => `<li>${i}</li>`).join('') + '</ul>';
  }

  function blockHeader(b) {
    const bk = bookMap[b.book] || {};
    return `<header class="sim-head">
  <div>
    <div class="sim-crumbs"><a href="${S.base}index.html">Hub</a><span class="sep">/</span><a href="${bookUrl(b.book)}">Book ${b.book} · ${esc(bk.short || '')}</a><span class="sep">/</span><span>${esc(b.section || 'Code example')}</span></div>
    <div class="sim-title"><div class="sim-icon" style="background:${S.bookAccent(b.book)}22">${bk.icon || '✦'}</div><h1>${esc(S.kindLabel(b.kind))} · <span style="font-family:var(--mono);font-size:.72em;color:var(--muted)">${b.id}</span></h1></div>
    <p class="sim-sub">${esc(b.section || '')} — from <a href="${bookUrl(b.book, b.id)}">Book ${b.book}, ${esc(bk.title || bk.short || '')}</a>${b.demo && demoMap[b.demo] ? ` · Guided lab: <a href="${demoUrl(b.demo)}"><b>${esc(demoMap[b.demo].title)}</b></a>` : ''}</p>
  </div>
  <div class="sim-head-actions">
    <a class="btn btn-primary" href="${bookUrl(b.book, b.id)}">← Back to this example in the book</a>
    ${b.demo && demoMap[b.demo] ? `<a class="btn" href="${demoUrl(b.demo)}">✨ Open guided lab</a>` : ''}
  </div>
</header>`;
  }

  function renderBlockSim(root, id) {
    const b = blockMap[id];
    if (!b) return renderSimIndex(root, 'That code block was not found.');
    document.title = `${S.kindLabel(b.kind)} ${b.id} · Simulation · FlutterStudy`;
    const bk = bookMap[b.book] || {};
    const kind = b.kind;

    if (kind === 'flutter') {
      root.innerHTML = `${blockHeader(b)}
<div class="sim-layout">
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Code from the notes</span><button class="btn" id="editFlutterBtn" type="button" style="font-size:12.5px;padding:4px 9px">Edit &amp; preview</button></div>
    <div class="sim-pane-body" id="flutterCodePane">
      <pre class="code-mini" style="margin:0"><code>${hl(b.code)}</code></pre>
    </div>
    <div class="sim-pane-body" id="flutterEditorWrap" hidden>
      <div class="editor"><textarea id="flutterEditor" spellcheck="false" style="min-height:240px">${esc(b.code)}</textarea></div>
      <div class="editor-bar" style="border-radius:0 0 12px 12px"><button class="btn btn-run" id="flutterRenderBtn" type="button">▶ Re-render preview</button><span class="hint">Runs WidgetMock in the browser</span></div>
    </div>
    <div class="sim-pane-body" style="border-top:1px solid var(--line-soft)">
      <div class="lab-callout"><b>What you are looking at:</b> WidgetMock parses the Flutter constructors in this snippet, evaluates their arguments, and lays them out in a phone-sized preview. When the snippet has callbacks (onPressed, onTap, onChanged, setState…), the preview is <b>interactive</b>: click / tap the controls or type in fields and the mock runs those callbacks and re-renders. Widgets or logic it cannot faithfully evaluate appear as labelled placeholders instead of being faked.</div>
    </div>
  </section>
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Live widget preview</span><span class="tag" id="flutterModeTag">WidgetMock</span></div>
    <div class="sim-pane-body" style="background:var(--paper)">
      <div id="flutterPreview" class="wm-preview-host" style="display:flex;justify-content:center"></div>
      <div id="flutterLive" class="wm-live-strip" aria-live="polite" hidden></div>
      <div id="flutterWarn" style="margin-top:12px"></div>
    </div>
  </section>
</div>
<div class="sim-layout single" style="margin-top:18px">
  <section class="sim-pane"><div class="sim-pane-head"><span class="grow">Why it behaves this way</span></div><div class="sim-pane-body" id="whyPane"></div></section>
  <section class="sim-pane"><div class="sim-pane-head"><span class="grow">What can fail</span></div><div class="sim-pane-body" id="failPane"></div></section>
</div>`;

      const preview = document.getElementById('flutterPreview');
      const warn = document.getElementById('flutterWarn');
      const live = document.getElementById('flutterLive');
      const modeTag = document.getElementById('flutterModeTag');
      let simState = null; // { renderer } for the currently mounted preview

      function captureFocus() {
        const a = document.activeElement;
        if (a && a.matches && a.matches('input[data-wm-field]') && preview.contains(a)) {
          return { field: a.getAttribute('data-wm-field'), start: a.selectionStart, end: a.selectionEnd };
        }
        return null;
      }
      function restoreFocus(f) {
        if (!f || f.field == null) return;
        const el = preview.querySelector(`input[data-wm-field="${f.field}"]`);
        if (!el) return;
        try {
          el.focus({ preventScroll: true });
          if (f.start != null && el.type !== 'checkbox') el.setSelectionRange(f.start, f.end);
        } catch (e) { /* ignore */ }
      }
      function renderLive(r) {
        const items = [];
        if (r && r.prints) for (const p of r.prints) items.push({ kind: 'print', text: 'print → ' + p });
        if (r && r.effects) for (const e of r.effects) items.push({ kind: 'effect', text: e });
        if (!items.length) { live.hidden = true; live.innerHTML = ''; return; }
        live.hidden = false;
        live.innerHTML = `<span class="lbl">Live output</span>` + items.map(i => `<span class="wm-live-chip ${i.kind}">${esc(i.text)}</span>`).join('');
      }
      function renderNotes(r) {
        const notes = [];
        if (r && !r.ok) notes.push(`<div class="lab-callout warn"><b>Preview note:</b> ${esc(r.reason || 'This snippet is not a complete widget tree.')}</div>`);
        if (r && r.errors && r.errors.length) notes.push(`<div class="lab-callout bad"><b>Runtime errors in the code:</b> ${esc(r.errors.slice(0, 4).join(' · '))}</div>`);
        if (r && r.warnings && r.warnings.length) notes.push(`<div class="lab-callout warn"><b>Warnings:</b> ${esc(r.warnings.slice(0, 4).join(' · '))}</div>`);
        if ((r && r.ok && /wm-placeholder/.test(r.html || ''))) notes.push('<div class="lab-callout"><b>Dashed boxes</b> are parts of the tree the mock cannot draw faithfully (for example a custom widget class or a layout that only makes sense at runtime). The note inside explains what it is.</div>');
        if (r && r.ok) {
          if (r.interactive) notes.push('<div class="lab-callout good"><b>Interactive preview:</b> tap / click the highlighted controls (FAB, buttons, tabs, switches, tiles) or type into a text field. Callbacks such as <code>setState()</code> run in a tiny in-browser interpreter, so the phone re-renders live. <code>print()</code>, SnackBars and Navigator calls show up in the <b>Live output</b> strip above.</div>');
          else notes.push('<div class="lab-callout"><b>Static preview:</b> this snippet has no state-changing callbacks (or only empty <code>() {}</code> placeholders), so its controls do not react to taps — it is showing layout and styling only. Use <b>Edit &amp; preview</b> to add a callback, or open a guided demo below for the interactive version.</div>');
        }
        if (b.demo && demoMap[b.demo]) {
          notes.push(`<div class="lab-callout violet"><b>Interactive guided lab:</b> <a href="${demoUrl(b.demo)}"><b>Run the ${esc(demoMap[b.demo].title)} lab →</b></a> — it walks through this exact concept with step controls and a live Flutter-style simulation.</div>`);
          notes.push(`<div class="lab-callout"><b>More interactive practice:</b> <a href="${S.base}labs.html">browse the class project labs →</a></div>`);
        } else {
          notes.push(`<div class="lab-callout"><b>More interactive practice:</b> <a href="${S.base}demos.html">browse the ${DEMOS.length} guided demos →</a> · <a href="${S.base}labs.html">class project labs →</a></div>`);
        }
        warn.innerHTML = notes.join('');
      }
      function showResult(r, opts) {
        opts = opts || {};
        if (opts.fresh) simState = (r && r.ok && r.renderer) ? { renderer: r.renderer } : null;
        if (!r) return r;
        const focus = opts.focus !== undefined ? opts.focus : captureFocus();
        const oldBody = preview.querySelector('.pf-body');
        const oldScroll = oldBody ? oldBody.scrollTop : 0;
        const oldLists = [...preview.querySelectorAll('.wm-listview')].map(el => el.scrollTop);
        if (r.ok && /phone-frame/.test(r.html || '')) preview.innerHTML = r.html;
        else preview.innerHTML = phone(`<div class="pf-body pf-safe-top-pad">${(r.html) || '<div class="wm-placeholder"><div class="ph-tag">Preview failed</div></div>'}</div>`);
        const newBody = preview.querySelector('.pf-body');
        if (newBody && oldScroll) newBody.scrollTop = oldScroll;
        [...preview.querySelectorAll('.wm-listview')].forEach((el, i) => { if (oldLists[i]) el.scrollTop = oldLists[i]; });
        // keyboard support for non-native clickable elements (GestureDetector, ListTile…)
        preview.querySelectorAll('[data-wm-act], [data-wm-act2], [data-wm-act3]').forEach(el => {
          if (!/^(BUTTON|INPUT|A)$/.test(el.tagName) && !el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); }
        });
        if (opts.focus === undefined) restoreFocus(focus);
        // mode tag
        modeTag.textContent = r.ok ? (r.interactive ? 'Interactive — tap the controls' : 'Static preview') : 'Preview unavailable';
        modeTag.className = 'tag' + (r.ok && r.interactive ? ' tag-live' : '');
        renderLive(r);
        renderNotes(r);
        return r;
      }
      function fireAttr(el, attr) {
        if (!simState || !el) return;
        const idx = el.getAttribute(attr);
        if (idx == null) return;
        const rr = simState.renderer;
        const f = captureFocus();
        let res = null;
        try { res = rr.invokeInteraction(Number(idx)); }
        catch (e) { res = { ok: false, effects: ['Callback error: ' + (e && e.message || e)], prints: [], warnings: rr.warnings || [], errors: rr.errors || [] }; }
        if (!res) return;
        if (res.ok && res.html) showResult(res, { focus: f });
        else { renderLive(res); renderNotes(Object.assign({ ok: false, interactive: false, html: '' }, res, { warnings: rr.warnings || [], errors: rr.errors || [] })); }
      }
      function renderWidget(code, opts) {
        opts = opts || {};
        if (!window.WidgetMock) {
          preview.innerHTML = `<div class="error-box">WidgetMock did not load.</div>`;
          return null;
        }
        let r;
        try { r = WidgetMock.render(code); }
        catch (e) { r = { ok: false, html: '', reason: e && e.message || String(e), warnings: [], errors: [], prints: [], effects: [] }; }
        showResult(r, { fresh: true, focus: opts.focus !== undefined ? opts.focus : null });
        return r;
      }

      // delegated interaction handling — attached once per page
      let tapTimer = null, tapTarget = null, pressTimer = null, longFired = false;
      preview.addEventListener('pointerdown', (e) => {
        const el = e.target.closest && e.target.closest('[data-wm-act3]');
        if (!el || !simState) return;
        longFired = false;
        clearTimeout(pressTimer);
        pressTimer = setTimeout(() => { longFired = true; fireAttr(el, 'data-wm-act3'); }, 480);
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => preview.addEventListener(ev, () => clearTimeout(pressTimer)));
      preview.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('[data-wm-act3]')) e.preventDefault(); });
      preview.addEventListener('click', (e) => {
        if (!simState) return;
        const el = e.target.closest && e.target.closest('[data-wm-act], [data-wm-act2]');
        if (!el || !preview.contains(el)) return;
        if (el.classList.contains('disabled')) return;
        if (longFired) { longFired = false; e.preventDefault(); return; }
        const hasDouble = el.hasAttribute('data-wm-act2');
        if (hasDouble) {
          if (tapTimer && tapTarget === el) {
            clearTimeout(tapTimer); tapTimer = null; tapTarget = null;
            if (el.getAttribute('data-wm-act2') != null) fireAttr(el, 'data-wm-act2');
            return;
          }
          if (el.getAttribute('data-wm-act') != null) {
            tapTarget = el;
            tapTimer = setTimeout(() => { tapTimer = null; tapTarget = null; if (el.isConnected) fireAttr(el, 'data-wm-act'); }, 260);
          }
          return;
        }
        fireAttr(el, 'data-wm-act');
      });
      preview.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const el = e.target.closest && e.target.closest('[data-wm-act], [data-wm-act2]');
        if (!el || /^(BUTTON|INPUT|A)$/.test(el.tagName)) return;
        e.preventDefault();
        if (el.getAttribute('data-wm-act') != null) fireAttr(el, 'data-wm-act');
        else if (el.getAttribute('data-wm-act2') != null) fireAttr(el, 'data-wm-act2');
      });
      preview.addEventListener('input', (e) => {
        const inp = e.target.closest && e.target.closest('input[data-wm-input]');
        if (!inp || !simState) return;
        const rr = simState.renderer;
        const idx = Number(inp.getAttribute('data-wm-input'));
        const f = { field: String(idx), start: inp.selectionStart, end: inp.selectionEnd };
        let res = null;
        try { res = rr.invokeField(idx, inp.value); }
        catch (err) { res = { ok: false, effects: ['Input callback error: ' + (err && err.message || err)], prints: [], warnings: rr.warnings || [], errors: rr.errors || [] }; }
        if (res && res.ok && res.html) showResult(res, { focus: f });
        else if (res) { renderLive(res); }
      });

      const r = renderWidget(b.code);
      const ex = explainBlock(b, null);
      document.getElementById('whyPane').innerHTML = htmlList(ex.why);
      document.getElementById('failPane').innerHTML = htmlList(ex.fail);
      const editBtn = document.getElementById('editFlutterBtn');
      const editWrap = document.getElementById('flutterEditorWrap');
      const codePane = document.getElementById('flutterCodePane');
      editBtn.addEventListener('click', () => {
        const showEdit = editWrap.hidden;
        editWrap.hidden = !showEdit;
        codePane.hidden = showEdit;
        editBtn.textContent = showEdit ? 'Hide editor' : 'Edit & preview';
      });
      document.getElementById('flutterRenderBtn').addEventListener('click', () => {
        const code = document.getElementById('flutterEditor').value;
        renderWidget(code);
        toast('Preview re-rendered', 'good', 1200);
      });
      return;
    }

    if (kind === 'console' || kind === 'fragment') {
      root.innerHTML = `${blockHeader(b)}
<div class="sim-layout">
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Code from the notes — editable</span><span class="tag">DartLite simulator</span></div>
    <div class="sim-pane-body" style="padding:0">
      <div class="editor"><div class="editor-gutter" id="dlGutter">1</div><textarea id="dlEditor" spellcheck="false" aria-label="Editable Dart code">${esc(b.code)}</textarea></div>
      <div class="editor-bar">
        <button class="btn btn-run" id="dlRun" type="button"><span class="play">▶</span> Run in browser</button>
        <button class="btn" id="dlReset" type="button">Reset to notes</button>
        <span class="hint">Edit the code, then Run again</span>
      </div>
    </div>
  </section>
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Output</span><span class="tag" id="dlStatus">ready</span></div>
    <div class="console" id="dlOut" aria-live="polite"></div>
  </section>
</div>
<div class="sim-layout single" style="margin-top:18px">
  <section class="sim-pane"><div class="sim-pane-head"><span class="grow">Why it behaves this way</span></div><div class="sim-pane-body" id="whyPane"></div></section>
  <section class="sim-pane"><div class="sim-pane-head"><span class="grow">What can fail</span></div><div class="sim-pane-body" id="failPane"></div></section>
</div>`;
      const editor = document.getElementById('dlEditor');
      const gutter = document.getElementById('dlGutter');
      const out = document.getElementById('dlOut');
      const status = document.getElementById('dlStatus');
      const runBtn = document.getElementById('dlRun');
      function syncGutter() {
        const n = Math.max(1, editor.value.split('\n').length);
        gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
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
        }
      });
      syncGutter();
      let lastRes = null;
      async function runNow() {
        runBtn.classList.add('running');
        status.textContent = 'running…';
        out.innerHTML = '<span class="dim">Running Dart in the browser…</span>';
        const res = await runDart(editor.value);
        lastRes = res;
        out.innerHTML = outHtml(res);
        status.textContent = res.ok ? 'finished ✓' : 'stopped with an error';
        runBtn.classList.remove('running');
        paintExplain();
        return res;
      }
      function paintExplain() {
        const ex = explainBlock(Object.assign({}, b, { code: editor.value }), lastRes);
        document.getElementById('whyPane').innerHTML = htmlList(ex.why);
        document.getElementById('failPane').innerHTML = htmlList(ex.fail);
      }
      document.getElementById('dlReset').addEventListener('click', () => {
        editor.value = b.code; syncGutter(); runNow();
      });
      runBtn.addEventListener('click', runNow);
      paintExplain();
      runNow();
      return;
    }

    if (kind === 'shell') {
      const lines = b.code.split('\n');
      const cmds = [];
      for (const ln of lines) {
        const t = ln.trim();
        if (!t || t.startsWith('#')) {
          if (t.startsWith('#') && cmds.length && !cmds[cmds.length - 1].note) cmds[cmds.length - 1].note = t.replace(/^#\s?/, '');
          continue;
        }
        cmds.push({ cmd: t.replace(/^\$\s*/, ''), note: '' });
      }
      root.innerHTML = `${blockHeader(b)}
<div class="sim-layout">
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Commands from the notes</span><span class="tag">Terminal</span></div>
    <div class="sim-pane-body">
      <pre class="code-mini" style="margin:0 0 12px"><code>${hl(b.code)}</code></pre>
      <div class="lab-row"><button class="btn btn-primary" id="shellRun" type="button">▶ Run all commands</button><button class="btn" id="shellClear" type="button">Clear</button></div>
      <p class="lab-hint" style="margin-top:8px">Commands run one at a time; click a command chip below the terminal to replay just that step.</p>
    </div>
  </section>
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Simulated terminal</span><span class="tag">flutter CLI</span></div>
    <div class="sim-pane-body">
      <div class="term"><div class="term-bar"><i></i><i></i><i></i><span>bash — flutter_project</span></div><div class="term-body" id="shellOut"><span class="cmt">$ # press “Run all commands” to simulate this session</span>\n</div></div>
      <div class="term-cmds" id="shellChips"></div>
    </div>
  </section>
</div>
<div class="sim-layout single" style="margin-top:18px">
  <section class="sim-pane"><div class="sim-pane-head"><span class="grow">Why it behaves this way</span></div><div class="sim-pane-body" id="whyPane"></div></section>
  <section class="sim-pane"><div class="sim-pane-head"><span class="grow">What can fail</span></div><div class="sim-pane-body" id="failPane"></div></section>
</div>`;
      const ex = explainBlock(b, null);
      document.getElementById('whyPane').innerHTML = htmlList(ex.why);
      document.getElementById('failPane').innerHTML = htmlList(ex.fail);
      const out = document.getElementById('shellOut');
      const chips = document.getElementById('shellChips');
      let timers = [];
      function clearTimers() { timers.forEach(clearTimeout); timers = []; }
      function fakeOutput(cmd) {
        const c = cmd.toLowerCase();
        if (/flutter\s+--version|flutter\s+doctor/.test(c)) return '<span class="ok">[✓]</span> Flutter 3.x (stable channel)\n<span class="ok">[✓]</span> Dart 3.x\n<span class="ok">[✓]</span> Android toolchain — ready\n<span class="ok">[✓]</span> Chrome — ready\n<span class="ok">[✓]</span> VS Code / Android Studio — ready';
        if (/flutter\s+create/.test(c)) return '<span class="dim">Creating project…</span>\n<span class="ok">Wrote 74 files.</span>\nAll done! Run <span class="cmd">flutter run</span> to launch.';
        if (/flutter\s+pub\s+get|flutter\s+packages\s+get/.test(c)) return '<span class="dim">Resolving dependencies…</span>\n<span class="ok">Got dependencies!</span>';
        if (/flutter\s+pub\s+add|flutter\s+packages\s+add/.test(c)) { const pkg = (cmd.match(/add\s+([^\s]+)/) || [])[1] || 'package'; return `<span class="dim">Resolving dependencies…</span>\n<span class="ok">+ ${esc(pkg)} added to dependencies in pubspec.yaml</span>\n<span class="ok">Got dependencies!</span>`; }
        if (/flutter\s+run|flutter\s+devices/.test(c)) return '2 devices connected:\n  • Chrome (web) · chrome\n  • sdk gphone64 x86 64 (mobile) · android\n<span class="dim">Launching lib/main.dart on Chrome…</span>\n<span class="ok">A Dart VM Service is available. Hot reload is ready.</span>';
        if (/flutter\s+build/.test(c)) return '<span class="dim">Building release bundle…</span>\n<span class="ok">✓ Built build/app/outputs/flutter-apk/app-release.apk</span>';
        if (/flutter\s+test/.test(c)) return '<span class="ok">00:02 +12: All tests passed!</span>';
        if (/flutter\s+clean/.test(c)) return '<span class="ok">Deleting build/ … .dart_tool/ … done.</span>';
        if (/^cd\s/.test(c)) return '<span class="dim">(working directory changed)</span>';
        return '<span class="dim">(simulated) command completed with exit code 0</span>';
      }
      function appendCmd(cmd, delay) {
        const t = setTimeout(() => {
          const p = document.createElement('span');
          p.innerHTML = `<span class="cmd">$ ${esc(cmd)}</span>\n`;
          out.appendChild(p);
          const o = setTimeout(() => {
            const r = document.createElement('span');
            r.innerHTML = fakeOutput(cmd) + '\n';
            out.appendChild(r);
            out.scrollTop = out.scrollHeight;
          }, 260);
          timers.push(o);
          out.scrollTop = out.scrollHeight;
        }, delay);
        timers.push(t);
      }
      chips.innerHTML = cmds.map((c, i) => `<button class="term-cmd" type="button" data-ci="${i}">${esc(c.cmd)}</button>`).join('');
      chips.addEventListener('click', e => {
        const btn = e.target.closest('[data-ci]');
        if (!btn) return;
        clearTimers();
        appendCmd(cmds[+btn.dataset.ci].cmd, 0);
      });
      document.getElementById('shellRun').addEventListener('click', () => {
        clearTimers();
        out.innerHTML = '';
        cmds.forEach((c, i) => {
          if (c.note) {
            const t = setTimeout(() => {
              const n = document.createElement('span');
              n.className = 'cmt'; n.innerHTML = `# ${esc(c.note)}\n`;
              out.appendChild(n); out.scrollTop = out.scrollHeight;
            }, i * 620);
            timers.push(t);
          }
          appendCmd(c.cmd, i * 620);
        });
      });
      document.getElementById('shellClear').addEventListener('click', () => { clearTimers(); out.innerHTML = ''; });
      return;
    }

    if (kind === 'yaml') {
      const lines = b.code.split('\n');
      const keyInfo = {
        name: 'The Dart package name (lowercase_with_underscores). Imports use <code>package:name/…</code>; do not change it casually after other code imports it.',
        description: 'Free-text description shown on pub.dev and used by tooling.',
        publish_to: 'Set to <code>none</code> for private apps so <code>flutter pub publish</code> refuses to publish them.',
        version: 'Your app version in <code>major.minor.patch+build</code> form, e.g. <code>1.0.0+1</code>.',
        environment: 'SDK version constraints. <code>sdk: \'&gt;=3.0.0 &lt;4.0.0\'</code> says which Dart versions can resolve this project.',
        dependencies: 'Packages your app needs at runtime. <code>flutter</code> is the Flutter SDK itself; everything after it is a package name with an optional version constraint.',
        dev_dependencies: 'Packages only needed while developing/testing (<code>flutter_test</code>, <code>flutter_lints</code>). They are not bundled into the release app.',
        flutter: 'Flutter-specific configuration. <code>uses-material-design: true</code> enables the Material icon font and widgets.',
        assets: 'Bundled files (images, fonts, JSON) copied into the app; reference them in code as <code>assets/…</code>.',
        fonts: 'Custom font families and their weight/style variants.',
      };
      const rows = lines.map((ln, i) => {
        const m = /^(\s*)([\w.-]+)\s*:/.exec(ln);
        const key = m ? m[2] : null;
        const note = key && keyInfo[key] ? keyInfo[key] : '';
        return `<div class="kv" style="align-items:flex-start;padding:7px 9px;border-radius:8px;background:${i % 2 ? 'var(--paper)' : '#fff'};border:1px solid var(--line-soft)">
  <span class="n" style="font-family:var(--mono);font-size:11.5px;color:var(--faint);min-width:22px;padding-top:2px">${i + 1}</span>
  <code style="font-family:var(--mono);font-size:12.8px;color:var(--navy);min-width:160px;white-space:pre-wrap">${esc(ln || ' ')}</code>
  <span style="flex:1;min-width:160px;font-size:13.5px;color:var(--muted);line-height:1.4">${note || '<span style="opacity:.55">—</span>'}</span>
</div>`;
      }).join('');
      root.innerHTML = `${blockHeader(b)}
<div class="sim-layout">
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">YAML from the notes</span><span class="tag">pubspec.yaml</span></div>
    <div class="sim-pane-body"><pre class="code-mini" style="margin:0"><code>${hl(b.code)}</code></pre>
      <div class="lab-callout" style="margin-top:12px"><b>Rules of YAML:</b> use spaces (2 per level), never tabs; each key ends with <code>:</code>; list items start with <code>- </code> at the correct indent. Anything after <code>#</code> is a comment.</div>
    </div>
  </section>
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Line-by-line meaning</span><span class="tag">${lines.length} lines</span></div>
    <div class="sim-pane-body" style="max-height:560px;overflow:auto">${rows}</div>
  </section>
</div>
<div class="sim-layout single" style="margin-top:18px">
  <section class="sim-pane"><div class="sim-pane-head"><span class="grow">Why it behaves this way</span></div><div class="sim-pane-body" id="whyPane"></div></section>
  <section class="sim-pane"><div class="sim-pane-head"><span class="grow">What can fail</span></div><div class="sim-pane-body" id="failPane"></div></section>
</div>`;
      const ex = explainBlock(b, null);
      document.getElementById('whyPane').innerHTML = htmlList(ex.why);
      document.getElementById('failPane').innerHTML = htmlList(ex.fail);
      return;
    }

    // diagram / output / other — step-through reveal
    const lines = b.code.replace(/\s+$/, '').split('\n');
    root.innerHTML = `${blockHeader(b)}
<div class="sim-layout">
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Expected output / diagram from the notes</span><span class="tag" id="dgCount">${lines.length} lines</span></div>
    <div class="sim-pane-body">
      <div class="lab-row" style="margin-bottom:10px">
        <button class="btn btn-primary" id="dgStep" type="button">▶ Reveal line by line</button>
        <button class="btn" id="dgAll" type="button">Show all</button>
        <button class="btn" id="dgReset" type="button">Hide</button>
      </div>
      <div class="lp-canvas" style="display:block;margin:0;min-height:180px;overflow:auto;background:#0f1f34;border-color:#1c3350">
        <pre id="dgPre" style="margin:0;font-family:var(--mono);font-size:12.8px;line-height:1.45;color:#c7d5e6;white-space:pre;min-height:160px"></pre>
      </div>
      <p class="lab-hint" style="margin-top:10px" id="dgHint">Reveal the block one line at a time to study how the structure is built up.</p>
    </div>
  </section>
  <section class="sim-pane">
    <div class="sim-pane-head"><span class="grow">Why it behaves this way</span></div>
    <div class="sim-pane-body" id="whyPane"></div>
  </section>
</div>
<div class="sim-layout single" style="margin-top:18px">
  <section class="sim-pane"><div class="sim-pane-head"><span class="grow">What can fail / exam traps</span></div><div class="sim-pane-body" id="failPane"></div></section>
</div>`;
    const ex = explainBlock(b, null);
    document.getElementById('whyPane').innerHTML = htmlList(ex.why);
    document.getElementById('failPane').innerHTML = htmlList(ex.fail);
    const pre = document.getElementById('dgPre');
    let shown = 0, timer = null;
    function paint() {
      pre.innerHTML = esc(lines.slice(0, shown).join('\n'));
      const hint = document.getElementById('dgHint');
      hint.textContent = shown >= lines.length ? `All ${lines.length} lines shown. ${S.kindLabel(kind)} blocks like this are reference answers — reproduce the structure and labels.` : `Showing ${shown} of ${lines.length} lines — press “Reveal line by line” to continue.`;
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    document.getElementById('dgAll').addEventListener('click', () => { stop(); shown = lines.length; paint(); });
    document.getElementById('dgReset').addEventListener('click', () => { stop(); shown = 0; paint(); });
    document.getElementById('dgStep').addEventListener('click', () => {
      stop();
      if (shown >= lines.length) shown = 0;
      timer = setInterval(() => {
        shown++;
        paint();
        if (shown >= lines.length) stop();
      }, Math.max(45, Math.min(180, Math.round(2600 / Math.max(8, lines.length)))));
    });
    paint();
  }

  function renderBookDemos(root, bookId) {
    const bk = bookMap[bookId];
    if (!bk) return renderSimIndex(root, 'Unknown book.');
    document.title = `Simulations in Book ${bookId} · FlutterStudy`;
    const ds = DEMOS.filter(d => d.book === bookId);
    const bs = BLOCKS.filter(b => b.book === bookId);
    root.innerHTML = `<header class="sim-head">
  <div>
    <div class="sim-crumbs"><a href="${S.base}index.html">Hub</a><span class="sep">/</span><a href="${S.base}demos.html">Simulations</a><span class="sep">/</span><span>Book ${bookId}</span></div>
    <div class="sim-title"><div class="sim-icon">${bk.icon || '✦'}</div><h1>Simulations in Book ${bookId} — ${esc(bk.short)}</h1></div>
    <p class="sim-sub">${esc(bk.blurb)} Every code example also has its own automatic simulation: console snippets run live, Flutter snippets get a phone preview, diagrams step through line by line.</p>
  </div>
  <div class="sim-head-actions"><a class="btn btn-primary" href="${bookUrl(bookId)}">Read Book ${bookId} →</a></div>
</header>
<section class="sim-pane" style="margin-bottom:18px">
  <div class="sim-pane-head"><span class="grow">Guided interactive labs</span><span class="tag">${ds.length} labs</span></div>
  <div class="sim-pane-body"><div class="demo-grid">${demoCardsHtml(ds, false) || '<p class="demo-note">No guided labs in this book — every example still has its own simulation below.</p>'}</div></div>
</section>
<section class="sim-pane">
  <div class="sim-pane-head"><span class="grow">All ${bs.length} code examples in this book</span><span class="tag">click to simulate</span></div>
  <div class="sim-pane-body">
    <div class="lab-row">${bs.slice(0, 120).map(b => `<a class="pill ${b.demo ? 'violet' : 'info'}" href="${simUrl(b.id)}" title="${esc(b.section || '')}">${b.id} · ${esc(S.kindLabel(b.kind))}${b.demo ? ' ✨' : ''}</a>`).join('')}</div>
  </div>
</section>`;
  }

  function renderSimIndex(root, message) {
    document.title = 'Interactive Simulations · FlutterStudy';
    root.innerHTML = `<header class="sim-head">
  <div>
    <div class="sim-crumbs"><a href="${S.base}index.html">Hub</a><span class="sep">/</span><span>Simulations</span></div>
    <div class="sim-title"><div class="sim-icon">✦</div><h1>${message ? esc(message) : 'Pick a simulation to start'}</h1></div>
    <p class="sim-sub">${DEMOS.length} guided labs, plus an automatic simulation for all ${BLOCKS.length} code examples in the notes. Pick a lab below, or open any code block in a book and press its simulation button.</p>
  </div>
  <div class="sim-head-actions"><a class="btn btn-primary" href="${S.base}demos.html">All simulations</a><a class="btn" href="${S.base}library.html">Code library</a></div>
</header>
<div class="demo-grid">${demoCardsHtml(DEMOS, true)}</div>`;
  }

  function initSim() {
    const root = document.getElementById('simRoot');
    if (!root) return;
    const params = new URLSearchParams(location.search);
    const demoKey = params.get('demo');
    const blockId = params.get('block');
    const bookId = params.get('book');
    if (demoKey && demoMap[demoKey]) return renderDemo(root, demoKey);
    if (blockId && blockMap[blockId]) return renderBlockSim(root, blockId);
    if (bookId) return renderBookDemos(root, bookId);
    return renderSimIndex(root);
  }

  window.addEventListener('DOMContentLoaded', () => {
    initLibrary();
    initSearch();
    initSim();
  });
})();
