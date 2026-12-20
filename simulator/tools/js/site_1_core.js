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
