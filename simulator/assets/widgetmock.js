/* ==========================================================================
   WidgetMock — part 1: Flutter widget-tree evaluator (teaching mock)
   Parses Dart/Flutter snippets with DartLite's parser, evaluates the widget
   expression (literals, constructors, simple state, lambdas) into a small
   widget descriptor tree, and renders it as HTML phone UI in part 2.
   Not a Flutter engine: anything it cannot evaluate becomes a labelled
   placeholder instead of crashing.
   ========================================================================== */
(function (root) {
  'use strict';
  const P = root.__DartLiteParser || {};
  const WM = root.WidgetMock = root.WidgetMock || {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  WM.esc = esc;

  const COLORS = {
    blue: '#2196f3', red: '#f44336', green: '#4caf50', amber: '#ffc107', orange: '#ff9800',
    purple: '#9c27b0', grey: '#9e9e9e', gray: '#9e9e9e', black: '#000000', white: '#ffffff',
    teal: '#009688', indigo: '#3f51b5', pink: '#e91e63', cyan: '#00bcd4', lime: '#cddc39',
    deepOrange: '#ff5722', deepPurple: '#673ab7', brown: '#795548', blueGrey: '#607d8b',
    yellow: '#ffeb3b', lightBlue: '#03a9f4', lightGreen: '#8bc34a', transparent: 'transparent',
  };
  const COLOR_NAMES = {};
  for (const k of Object.keys(COLORS)) COLOR_NAMES[k.toLowerCase().replace(/[^a-z]/g, '')] = COLORS[k];

  function shade(hex, factor) {
    const m = /^#([0-9a-f]{6})$/i.exec(hex);
    if (!m) return hex;
    let n = parseInt(m[1], 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const mix = (c) => Math.round(factor >= 0 ? c + (255 - c) * factor : c * (1 + factor));
    r = mix(r); g = mix(g); b = mix(b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  WM.resolveColor = function (v) {
    if (!v) return null;
    if (typeof v === 'string') return v;
    if (v.__color) return v.__color;
    if (v.__sym) {
      const s = String(v.__sym);
      const m = /^Colors\.([A-Za-z]+?)(?:\.shade(\d+)|\.withOpacity\(.*\))?$/.exec(s);
      if (m) {
        const base = COLORS[m[1]] || (m[1] === 'grey' ? '#9e9e9e' : null);
        if (!base) return null;
        if (m[2]) { const f = (Number(m[2]) - 500) / 500; return shade(base, f * 0.8); }
        return base;
      }
      const key = s.replace(/[^a-z]/gi, '').toLowerCase();
      if (COLOR_NAMES[key]) return COLOR_NAMES[key];
    }
    return null;
  };

  const ALIGN = {
    'Alignment.center': ['center', 'center'], 'Alignment.topLeft': ['flex-start', 'flex-start'],
    'Alignment.topCenter': ['flex-start', 'center'], 'Alignment.topRight': ['flex-start', 'flex-end'],
    'Alignment.centerLeft': ['center', 'flex-start'], 'Alignment.centerRight': ['center', 'flex-end'],
    'Alignment.bottomLeft': ['flex-end', 'flex-start'], 'Alignment.bottomCenter': ['flex-end', 'center'],
    'Alignment.bottomRight': ['flex-end', 'flex-end'],
  };
  const MAIN_ALIGN = { start: 'flex-start', center: 'center', end: 'flex-end', spaceBetween: 'space-between', spaceAround: 'space-around', spaceEvenly: 'space-evenly' };
  const CROSS_ALIGN = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch', baseline: 'baseline' };
  const TEXT_ALIGN = { left: 'left', center: 'center', right: 'right', justify: 'justify', start: 'start', end: 'end' };
  const FONT_WEIGHT = { normal: 400, bold: 700, w100: 100, w200: 200, w300: 300, w400: 400, w500: 500, w600: 600, w700: 700, w800: 800, w900: 900 };
  const ICONS = {
    add: '＋', home: '⌂', settings: '⚙', search: '⌕', favorite: '♥', favorite_border: '♡', star: '★',
    menu: '☰', arrow_back: '←', arrow_forward: '→', shopping_cart: '🛒', delete: '🗑', edit: '✎',
    check: '✓', close: '✕', person: '👤', email: '✉', lock: '🔒', phone: '☎', notifications: '🔔',
    share: '↗', more_vert: '⋮', refresh: '↻', thumb_up: '👍', play_arrow: '▶', info: 'ℹ', warning: '⚠',
    error: '⚠', location_on: '📍', date_range: '📅', send: '➤', logout: '⇥', cloud_upload: '☁',
    remove: '－', clear: '✕', visibility: '👁', account_circle: '👤', bookmark: '🔖', camera_alt: '📷',
  };
  function iconChar(name) {
    const n = String(name || '').replace(/^Icons\./, '');
    return ICONS[n] || '◆';
  }
  WM.iconChar = iconChar;

  function sym(name) { return { __sym: String(name) }; }
  function num(n) { return Number(n); }
  function isSym(v) { return v && typeof v === 'object' && v.__sym; }

  // Parse a widget expression from raw source with balanced parentheses
  function extractWidgetExpr(src) {
    const re = /\b([A-Z][A-Za-z0-9_.]*)\s*(?:<[^<>()]*>)?\s*\(/g;
    let best = null, m;
    while ((m = re.exec(src))) {
      const name = m[1];
      if (/^(Color|Colors|EdgeInsets|BorderRadius|TextStyle|BoxDecoration|BoxShadow|Border|IconData|Duration|DateTime|Future|List|Map|Set|Key|ValueKey|GlobalKey|FontWeight|MainAxisAlignment)$/.test(name)) continue;
      const start = m.index;
      let i = m.index + m[0].length - 1;
      let depth = 0; let inStr = null; let end = -1;
      for (; i < src.length; i++) {
        const c = src[i];
        if (inStr) {
          if (c === '\\') { i++; continue; }
          if (c === inStr) inStr = null;
          continue;
        }
        if (c === "'" || c === '"') { inStr = c; continue; }
        if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
        if (c === '(') depth++;
        else if (c === ')') { depth--; if (depth === 0) { end = i + 1; break; } }
      }
      if (end < 0) continue;
      const text = src.slice(start, end);
      if (!best || text.length > best.length) best = text;
    }
    return best;
  }
  WM.extractWidgetExpr = extractWidgetExpr;

  // ---------------------------------------------------------------------
  // Renderer class (evaluation lives here; HTML rendering in part 2)
  // ---------------------------------------------------------------------
  class Renderer {
    constructor(opts) {
      opts = opts || {};
      this.opts = opts;
      this.warnings = [];
      this.errors = [];
      this.classes = {};
      this.program = null;
      this.textStyle = {};
    }
    warn(msg) { if (!this.warnings.includes(msg)) this.warnings.push(msg); }
    error(msg) { if (!this.errors.includes(msg)) this.errors.push(msg); }
    parse(src) {
      if (!P.parseDart) throw new Error('DartLite parser is not loaded');
      return P.parseDart(src);
    }

    run(code) {
      code = String(code || '');
      let ast = null;
      try { ast = this.parse(code); }
      catch (e0) {
        // a bare expression or last statement without a trailing semicolon
        try { ast = this.parse(code.replace(/\s*$/, '') + ';'); }
        catch (e1) { /* try the widget extractor below */ }
      }
      if (!ast) {
        const ex = extractWidgetExpr(code);
        if (ex) {
          try { const e = P.parseDartExpr(ex); ast = { type: 'Program', items: [{ type: 'ExprStmt', expr: e }] }; }
          catch (e2) { /* ignore */ }
        }
        if (!ast) return this.failure('This snippet could not be parsed as a complete widget: ' + (e && e.message ? e.message : e));
      }
      this.program = ast;
      for (const it of ast.items || []) {
        if (it.kind === 'class' || it.kind === 'mixin' || it.kind === 'mixinclass') this.classes[it.name] = it;
      }
      let value = null;
      // 1) runApp(...) anywhere in the program
      const runAppCall = this.findRunApp(ast);
      if (runAppCall) {
        try {
          const args = this.evalArgs(runAppCall.args, new Map(), {});
          value = args.pos[0];
          if (value && value.__w === 'runApp') value = value.pos[0];
        } catch (e) { this.warn('runApp() could not be evaluated: ' + e.message); }
      }
      // 2) build() methods of widget classes
      if (!this.usable(value)) {
        const builds = [];
        for (const name of Object.keys(this.classes)) {
          const cls = this.classes[name];
          if (cls.kind === 'mixin') continue;
          const mem = (cls.members || []).find(m => m.kind === 'method' && m.name === 'build' && m.body);
          if (mem) builds.push({ name, cls, mem, score: this.scoreNode(mem.body) + (name.endsWith('State') ? 2 : 0) });
        }
        builds.sort((a, b) => b.score - a.score);
        for (const b of builds) {
          try {
            const v = this.evalBuild(b.cls, b.mem);
            if (this.usable(v)) { value = v; break; }
          } catch (e) { this.warn(`build() of ${b.name} could not be fully evaluated: ${e.message}`); }
        }
      }
      // 3) top-level widget expressions / variables
      if (!this.usable(value)) {
        const cands = [];
        for (const it of ast.items || []) {
          if (it.type === 'ExprStmt' && it.expr && it.expr.type === 'Call') cands.push({ node: it.expr, score: this.scoreNode(it.expr), kind: 'expr' });
          if (it.type === 'VarDecl') for (const d of it.decls) if (d.init && (d.init.type === 'Call' || d.init.type === 'ListLit')) cands.push({ node: d.init, score: this.scoreNode(d.init), kind: 'var', name: d.name });
          if (it.kind === 'function' && it.name !== 'main') {
            for (const st of (it.body && it.body.stmts) || []) {
              if (st.type === 'Return' && st.expr) cands.push({ node: st.expr, score: this.scoreNode(st.expr) - 5, kind: 'expr' });
            }
          }
        }
        cands.sort((a, b) => b.score - a.score);
        for (const c of cands) {
          try {
            const v = this.ev(c.node, new Map(), {});
            if (this.usable(v)) { value = v; break; }
          } catch (e) { /* try next */ }
        }
      }
      // 4) raw extraction fallback
      if (!this.usable(value)) {
        const ex = extractWidgetExpr(code);
        if (ex) {
          try {
            const e = P.parseDartExpr(ex);
            const v = this.ev(e, new Map(), {});
            if (this.usable(v)) value = v;
          } catch (e) { /* ignore */ }
        }
      }
      if (!this.usable(value)) {
        return this.failure('No complete top-level widget found in this snippet. It may be a single property or a partial fragment — read the note below the preview.');
      }
      const html = this.renderRoot(value);
      return { ok: true, html, warnings: this.warnings, errors: this.errors, value };
    }

    failure(reason) {
      const note = reason || 'Could not render a preview for this snippet.';
      return {
        ok: false, warnings: this.warnings, errors: this.errors, reason: note,
        html: `<div class="wm-root"><div class="wm-placeholder"><div class="ph-tag">Flutter widget preview</div><div>${esc(note)}</div></div></div>`,
      };
    }

    usable(v) {
      if (!v) return false;
      if (v.__w) return true;
      if (Array.isArray(v) && v.some(x => x && x.__w)) return true;
      return false;
    }

    findRunApp(node) {
      if (!node || typeof node !== 'object') return null;
      if (node.type === 'Call' && node.callee && node.callee.type === 'Ident' && node.callee.name === 'runApp') return node;
      for (const k of Object.keys(node)) {
        const v = node[k];
        if (Array.isArray(v)) { for (const x of v) { const r = this.findRunApp(x); if (r) return r; } }
        else if (v && typeof v === 'object' && v.type) { const r = this.findRunApp(v); if (r) return r; }
      }
      return null;
    }

    scoreNode(node) {
      if (!node || typeof node !== 'object') return 0;
      let s = 0;
      if (node.type === 'Call') {
        const n = this.calleeName(node.callee);
        if (n && /^[A-Z]/.test(n)) s += 3;
        if (/^(Scaffold|MaterialApp|Container|Column|Row|Text|ListView|Stack|AppBar|Card|ElevatedButton)$/.test(n)) s += 2;
      }
      for (const k of Object.keys(node)) {
        const v = node[k];
        if (Array.isArray(v)) for (const x of v) s += this.scoreNode(x);
        else if (v && typeof v === 'object' && (v.type || v.kind)) s += this.scoreNode(v);
      }
      return s;
    }

    calleeName(callee) {
      if (!callee) return '';
      if (callee.type === 'Ident') return callee.name;
      if (callee.type === 'Member') {
        const base = this.calleeName(callee.obj);
        return base ? base + '.' + callee.name : callee.name;
      }
      return '';
    }

    // ---------------- class instantiation / build ----------------
    stateClassFor(widgetName) {
      for (const name of Object.keys(this.classes)) {
        const c = this.classes[name];
        if (c.superName === 'State') {
          const gen = (c.superArgs && c.superArgs[0]) || '';
          if (gen === widgetName || name === '_' + widgetName + 'State' || name === widgetName + 'State' || name.toLowerCase().includes(widgetName.toLowerCase().replace(/^_/, ''))) return c;
        }
      }
      return null;
    }
    fieldDefaults(cls, env) {
      for (const mem of cls.members || []) {
        if (mem.kind === 'field') {
          for (const f of mem.fields) {
            if (env.has(f.name)) continue;
            if (f.init) {
              try { env.set(f.name, this.ev(f.init, env, {})); }
              catch (e) { env.set(f.name, sym(f.name)); }
            } else env.set(f.name, sym(f.name));
          }
        }
      }
    }
    evalBuild(cls, mem) {
      const env = new Map();
      this.fieldDefaults(cls, env);
      // constructor parameters -> this.field (from first ctor)
      const ctor = (cls.members || []).find(m => m.kind === 'ctor');
      if (ctor) for (const p of ctor.params || []) if (p.thisField && !env.has(p.name)) env.set(p.name, sym(p.name));
      // State classes: provide `widget` and initialise fields
      const widgetProps = {};
      if (/State$/.test(cls.name)) {
        const wname = cls.name.replace(/^_/, '').replace(/State$/, '');
        const wcls = this.classes[wname] || this.classes['_' + wname];
        if (wcls) {
          const wenv = new Map();
          this.fieldDefaults(wcls, wenv);
          for (const [k, v] of wenv) widgetProps[k] = v;
        }
      }
      const scope = { widgetProps, thisProps: env };
      return this.evalFunctionBody(mem.body, mem.params || [], { pos: [sym('context')], named: {} }, env, scope);
    }
    instantiateCustom(className, args, scope) {
      const cls = this.classes[className];
      if (!cls) return null;
      // StatefulWidget -> evaluate its State class instead
      const isStateful = cls.superName === 'StatefulWidget';
      let target = cls, widgetProps = {};
      if (isStateful) {
        target = this.stateClassFor(className);
        if (!target) return { __w: 'Placeholder', text: `${className} → State class not found` };
      }
      const env = new Map();
      this.fieldDefaults(target, env);
      if (isStateful) {
        // fields of the widget class become widget.props
        const wenv = new Map();
        this.fieldDefaults(cls, wenv);
        const ctor = (cls.members || []).find(m => m.kind === 'ctor');
        this.bindCtorFields(ctor, args, wenv, scope);
        widgetProps = Object.fromEntries(wenv);
        // state class own fields defaults were set; re-run for state fields with init referencing widget
        for (const mem of target.members || []) {
          if (mem.kind === 'field') for (const f of mem.fields) {
            if (f.init) { try { env.set(f.name, this.ev(f.init, env, Object.assign({}, scope, { widgetProps }))); } catch (e) { /* keep null */ } }
          }
        }
      } else {
        const ctorMembers = (cls.members || []).filter(m => m.kind === 'ctor');
        let ctor = ctorMembers.find(m => !m.name);
        if (!ctor && ctorMembers.length) ctor = ctorMembers[0];
        if (ctor) this.bindCtorFields(ctor, args, env, scope);
        for (const mem of cls.members || []) {
          if (mem.kind === 'field') for (const f of mem.fields) {
            if (f.init && !env.has(f.name)) { try { env.set(f.name, this.ev(f.init, env, scope)); } catch (e) { /* ignore */ } }
          }
        }
      }
      const build = (target.members || []).find(m => m.kind === 'method' && m.name === 'build' && m.body);
      if (!build) return { __w: 'Placeholder', text: `${className}: no build() method` };
      const sc = Object.assign({}, scope, { widgetProps, thisProps: env });
      // instance methods (e.g. _increment) resolved lazily through scope lookup
      sc.methods = {};
      for (const m of target.members || []) if (m.kind === 'method') sc.methods[m.name] = m;
      return this.evalFunctionBody(build.body, build.params || [], { pos: [sym('context')], named: {} }, env, sc);
    }
    bindCtorFields(ctor, args, env, scope) {
      if (!ctor) return;
      let pi = 0;
      const named = (args && args.named) || {};
      const pos = (args && args.pos) || [];
      for (const p of ctor.params || []) {
        let val;
        if (p.mode === 'named') val = Object.prototype.hasOwnProperty.call(named, p.name) ? named[p.name] : (p.default ? this.ev(p.default, env, scope) : sym(p.name));
        else val = pi < pos.length ? pos[pi++] : (p.default ? this.ev(p.default, env, scope) : null);
        env.set(p.name, val);
        if (p.thisField) env.set(p.name, val);
      }
      if (ctor.body && ctor.body.stmts) {
        for (const st of ctor.body.stmts) {
          if (st.type === 'ExprStmt' && st.expr && st.expr.type === 'Assign' && st.expr.target.type === 'Ident') {
            try { env.set(st.expr.target.name, this.ev(st.expr.value, env, scope)); } catch (e) { /* ignore */ }
          }
        }
      }
    }
    evalFunctionBody(body, params, args, env, scope) {
      if (!body) return sym('null');
      if (body.type === 'Block') {
        for (const st of body.stmts || []) {
          if (st.type === 'VarDecl') {
            for (const d of st.decls) if (d.init) { try { env.set(d.name, this.ev(d.init, env, scope)); } catch (e) { env.set(d.name, sym(d.name)); } }
          } else if (st.type === 'Return') {
            return st.expr ? this.ev(st.expr, env, scope) : sym('null');
          }
        }
        return sym('null');
      }
      return this.ev(body, env, scope);
    }

    // ---------------- expressions ----------------
    ev(node, env, scope) {
      if (!node) return null;
      scope = scope || {};
      switch (node.type) {
        case 'Num': return node.value;
        case 'Bool': return node.value;
        case 'Null': return null;
        case 'Str': return this.evStr(node, env, scope);
        case 'Paren': return this.ev(node.expr, env, scope);
        case 'ListLit': {
          const arr = [];
          for (const el of node.elems || []) {
            if (el.kind === 'expr') arr.push(this.ev(el.expr, env, scope));
            else if (el.kind === 'spread') {
              const v = this.ev(el.expr, env, scope);
              if (Array.isArray(v)) arr.push(...v);
            } else if (el.kind === 'if') {
              const c = this.ev(el.cond, env, scope);
              if (c === true) arr.push(this.collectElem(el.then, env, scope));
              else if (el.alt) arr.push(this.collectElem(el.alt, env, scope));
            } else if (el.kind === 'forin') {
              const it = this.ev(el.iterable, env, scope);
              const list = Array.isArray(it) ? it : [];
              for (const item of list) {
                const ienv = new Map(env); ienv.set(el.name, item);
                arr.push(this.collectElem(el.body, ienv, scope));
              }
            } else if (el.kind === 'for') {
              const fenv = new Map(env);
              if (el.init) this.execMini(el.init, fenv, scope);
              let guard = 0;
              while (guard++ < 100) {
                if (el.cond && this.ev(el.cond, fenv, scope) !== true) break;
                arr.push(this.collectElem(el.body, fenv, scope));
                for (const u of el.updates || []) this.ev(u, fenv, scope);
              }
            }
          }
          return arr.flat();
        }
        case 'SetLit': return (node.elems || []).map(el => this.collectElem(el, env, scope)).flat();
        case 'MapLit': {
          const obj = {};
          for (const e of node.entries || []) {
            if (e.kind === 'expr' || e.key) { try { obj[String(this.ev(e.key, env, scope))] = this.ev(e.value, env, scope); } catch (x) { /* ignore */ } }
          }
          return obj;
        }
        case 'Ident': {
          const n = node.name;
          if (n === 'context' || n === 'this') return sym(n);
          if (scope.thisProps && scope.thisProps.has(n)) return scope.thisProps.get(n);
          if (env.has(n)) return env.get(n);
          if (n === 'widget' && scope.widgetProps) return { __widget: scope.widgetProps };
          if (scope.methods && scope.methods[n]) return { __method: scope.methods[n], parentEnv: env, scope };
          return sym(n);
        }
        case 'This': return sym('this');
        case 'Member': {
          const obj = this.ev(node.obj, env, scope);
          if (obj && obj.__widget) {
            const v = obj.__widget[node.name];
            return v === undefined ? sym(node.name) : v;
          }
          if (obj && obj.__method && node.name === 'call') return obj;
          if (obj && obj.__sym) {
            const base = obj.__sym.replace(/^this\./, '');
            if (base === 'widget' || base === 'this' || base === 'context' || base === 'snapshot' || base === 'Theme' || base === 'ThemeData') return sym(node.name);
            if (base === 'Colors') return this.colorSym(node.name, null);
            if (base === 'Icons') return { __icon: node.name };
            if (base === 'MainAxisAlignment') return sym('MainAxisAlignment.' + node.name);
            if (base === 'CrossAxisAlignment') return sym('CrossAxisAlignment.' + node.name);
            if (base === 'TextAlign') return sym('TextAlign.' + node.name);
            if (base === 'Alignment') return sym('Alignment.' + node.name);
            if (base === 'FontWeight') return sym('FontWeight.' + node.name);
            if (base === 'FontStyle') return sym('FontStyle.' + node.name);
            if (base === 'MainAxisSize') return sym('MainAxisSize.' + node.name);
            if (base === 'Axis') return sym('Axis.' + node.name);
            if (base === 'BoxFit') return sym('BoxFit.' + node.name);
            if (base === 'BoxShape') return sym('BoxShape.' + node.name);
            if (base === 'EdgeInsets' && node.name === 'zero') return { __insets: [0, 0, 0, 0] };
            if (base === 'BorderRadius' && node.name === 'zero') return { __radius: [0, 0, 0, 0] };
            if (base === 'TextDecoration') return sym('TextDecoration.' + node.name);
            if (base === 'Theme') return sym('Theme.' + node.name);
            if (base === 'Colors') return this.colorSym(node.name, null);
            if (base === 'IconData') return { __icon: node.name };
            return sym(base + '.' + node.name);
          }
          if (obj && typeof obj === 'object' && !Array.isArray(obj) && !obj.__w) {
            if (node.name in obj) return obj[node.name];
          }
          return sym(node.name);
        }
        case 'Index': {
          const obj = this.ev(node.obj, env, scope);
          const idx = this.ev(node.index, env, scope);
          if (Array.isArray(obj)) return obj[Number(idx)] !== undefined ? obj[Number(idx)] : sym('null');
          if (typeof obj === 'string') return obj[Number(idx)] || '';
          if (obj && obj.__sym && /^Colors\./.test(obj.__sym)) {
            const m = /^Colors\.([A-Za-z]+)/.exec(obj.__sym);
            if (m) {
              const base = COLORS[m[1]] || COLORS.grey;
              const sh = Number(idx);
              return { __color: shade(base, ((sh || 500) - 500) / 500 * 0.8) };
            }
          }
          return sym('item');
        }
        case 'Call': {
          const name = this.calleeName(node.callee);
          const args = this.evalArgs(node.args, env, scope);
          return this.evalCallByName(name, args, env, scope, node.callee);
        }
        case 'Lambda': return { __lambda: node, env, scope };
        case 'Cond': {
          const c = this.ev(node.cond, env, scope);
          return this.ev(c === true ? node.then : node.alt, env, scope);
        }
        case 'Unary': {
          const v = this.ev(node.arg, env, scope);
          if (node.op === '-') return -Number(v || 0);
          if (node.op === '!') return !(v === true);
          if (node.op === '--' || node.op === '++') {
            const nv = Number(v || 0) + (node.op === '++' ? 1 : -1);
            if (node.arg.type === 'Ident') env.set(node.arg.name, nv);
            return nv;
          }
          return v;
        }
        case 'Binary': {
          const l = this.ev(node.left, env, scope);
          if (node.op === '&&') return l === true ? this.ev(node.right, env, scope) === true : false;
          if (node.op === '||') return l === true ? true : this.ev(node.right, env, scope) === true;
          if (node.op === '??') return (l === null || (isSym(l) && l.__sym === 'null') || l === undefined) ? this.ev(node.right, env, scope) : l;
          const r = this.ev(node.right, env, scope);
          switch (node.op) {
            case '+': if (typeof l === 'string' || typeof r === 'string') return this.toText(l) + this.toText(r); if (Array.isArray(l)) return l.concat(Array.isArray(r) ? r : [r]); return Number(l) + Number(r);
            case '-': return Number(l) - Number(r);
            case '*': return Number(l) * Number(r);
            case '/': return Number(l) / Number(r);
            case '~/': return Math.trunc(Number(l) / Number(r));
            case '%': return Number(l) % Number(r);
            case '==': return this.same(l, r);
            case '!=': return !this.same(l, r);
            case '<': return Number(l) < Number(r);
            case '>': return Number(l) > Number(r);
            case '<=': return Number(l) <= Number(r);
            case '>=': return Number(l) >= Number(r);
            default: return sym('result');
          }
        }
        case 'Assign': {
          const v = this.ev(node.value, env, scope);
          if (node.target.type === 'Ident') {
            if (node.op === '=') env.set(node.target.name, v);
            else {
              const old = env.has(node.target.name) ? env.get(node.target.name) : 0;
              env.set(node.target.name, this.binSimple(node.op.slice(0, -1), old, v));
            }
            return v;
          }
          if (node.target.type === 'Member' && node.target.obj.type === 'Ident' && node.target.obj.name === 'this' && scope.thisProps) {
            scope.thisProps.set(node.target.name, v); return v;
          }
          return v;
        }
        case 'Postfix': {
          const old = this.ev(node.arg, env, scope);
          const nv = Number(old || 0) + (node.op === '++' ? 1 : -1);
          if (node.arg.type === 'Ident') env.set(node.arg.name, nv);
          return old;
        }
        case 'Is': return true;
        case 'As': return this.ev(node.expr, env, scope);
        case 'NonNull': return this.ev(node.expr, env, scope);
        default: return sym('');
      }
    }
    same(a, b) {
      if (a === b) return true;
      if (a == null || b == null) return a === b;
      if (typeof a !== 'object' && typeof b !== 'object') return a === b;
      try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; }
    }
    binSimple(op, a, b) {
      switch (op) { case '+': return (typeof a === 'string' || typeof b === 'string') ? this.toText(a) + this.toText(b) : Number(a) + Number(b); case '-': return Number(a) - Number(b); case '*': return Number(a) * Number(b); default: return b; }
    }
    colorSym(name, shadeLevel) {
      const base = COLORS[name] || (name === 'grey' ? '#9e9e9e' : null);
      return { __sym: 'Colors.' + name };
    }
    collectElem(el, env, scope) { return el.kind === 'expr' ? this.ev(el.expr, env, scope) : []; }
    execMini(st, env, scope) {
      if (st.type === 'VarDecl') for (const d of st.decls) if (d.init) env.set(d.name, this.ev(d.init, env, scope));
      else if (st.type === 'ExprStmt') this.ev(st.expr, env, scope);
    }
    evArgs(argNodes, env, scope) {
      const pos = [], named = {};
      for (const a of argNodes || []) {
        let v;
        try { v = this.ev(a.value, env, scope); } catch (e) { v = sym('…'); }
        if (a.name) named[a.name] = v; else pos.push(v);
      }
      return { pos, named };
    }
    evalArgs(argNodes, env, scope) { return this.evArgs(argNodes || [], env, scope); }

    evStr(node, env, scope) {
      let out = '';
      for (const part of node.parts || []) {
        const raw = part.raw || '';
        if (part.rawString) { out += raw; continue; }
        let i = 0;
        while (i < raw.length) {
          const c = raw[i];
          if (c === '\\') {
            const nx = raw[i + 1]; i += 2;
            out += nx === 'n' ? '\n' : nx === 't' ? '\t' : nx === '$' ? '$' : (nx || '');
            continue;
          }
          if (c === '$') {
            if (raw[i + 1] === '{') {
              let depth = 0, j = i + 1;
              for (; j < raw.length; j++) { if (raw[j] === '{') depth++; else if (raw[j] === '}') { depth--; if (depth === 0) break; } }
              const exprSrc = raw.slice(i + 2, j).trim();
              out += this.evalInterp(exprSrc, env, scope);
              i = j + 1; continue;
            }
            const m = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(raw.slice(i + 1));
            if (m) {
              const v = env.has(m[0]) ? env.get(m[0]) : (scope.thisProps && scope.thisProps.has(m[0]) ? scope.thisProps.get(m[0]) : sym(m[0]));
              out += this.toText(v);
              i += 1 + m[0].length; continue;
            }
          }
          out += c; i++;
        }
      }
      return out;
    }
    evalInterp(src, env, scope) {
      try {
        const e = P.parseDartExpr(src);
        return this.toText(this.ev(e, env, scope));
      } catch (err) {
        // common patterns: widget.title, items.length, controller.text, value.toStringAsFixed(2)
        const m = /^([A-Za-z_$][\w$]*)(?:\.([A-Za-z_$][\w$]*))?(?:\.([A-Za-z_$][\w$]*))?(\(.*\))?$/.exec(src);
        if (m) {
          let v;
          if (scope.thisProps && scope.thisProps.has(m[1])) v = scope.thisProps.get(m[1]);
          else if (env.has(m[1])) v = env.get(m[1]);
          if (v !== undefined) {
            if (m[2] === 'length' && (Array.isArray(v) || typeof v === 'string')) return String(v.length);
            if (m[2] === 'length') return '3';
            if (m[2]) return `${m[1]}.${m[2]}`;
            return this.toText(v);
          }
          if (m[1] === 'widget' && m[2]) return `‹${m[2]}›`;
        }
        return '‹' + src.replace(/^widget\./, '') + '›';
      }
    }
    toText(v) {
      if (v === null || v === undefined) return '';
      if (typeof v === 'string') return v;
      if (typeof v === 'number' || typeof v === 'boolean') return String(v);
      if (Array.isArray(v)) return v.map(x => this.toText(x)).join(', ');
      if (v.__sym) return v.__sym === 'null' ? '' : v.__sym.replace(/^widget\./, '');
      if (v.__widget) return '‹widget›';
      return '';
    }

    // ---------------- value constructors / helpers ----------------
    evalCallByName(name, args, env, scope, callee) {
      const n = args.named, p = args.pos;
      switch (name) {
        case 'EdgeInsets.all': { const v = Number(p[0] || 0); return { __insets: [v, v, v, v] }; }
        case 'EdgeInsets.symmetric': { const v = Number(n.vertical || 0), h = Number(n.horizontal || 0); return { __insets: [v, h, v, h] }; }
        case 'EdgeInsets.only': return { __insets: [Number(n.top || 0), Number(n.right || 0), Number(n.bottom || 0), Number(n.left || 0)] };
        case 'EdgeInsets.fromLTRB': return { __insets: [Number(p[1] || 0), Number(p[2] || 0), Number(p[3] || 0), Number(p[0] || 0)] };
        case 'EdgeInsets.zero': return { __insets: [0, 0, 0, 0] };
        case 'TextStyle': return { __style: true, fontSize: n.fontSize, fontWeight: n.fontWeight, color: n.color, fontStyle: n.fontStyle, letterSpacing: n.letterSpacing, decoration: n.decoration, height: n.height };
        case 'BoxDecoration': return { __decoration: true, color: n.color, borderRadius: n.borderRadius, border: n.border, boxShadow: n.boxShadow, gradient: n.gradient, shape: n.shape };
        case 'BoxShadow': return { __shadow: true, color: n.color, blurRadius: Number(n.blurRadius || 0), spreadRadius: Number(n.spreadRadius || 0), offset: n.offset };
        case 'Offset': return { __offset: [Number(p[0] || 0), Number(p[1] || 0)] };
        case 'Border.all': return { __border: true, color: n.color, width: Number(n.width || 1) };
        case 'BorderRadius.circular': return { __radius: [Number(p[0] || 0), Number(p[0] || 0), Number(p[0] || 0), Number(p[0] || 0)] };
        case 'BorderRadius.all': { const v = (p[0] && p[0].__radius ? p[0].__radius[0] : Number(p[0] || 0)); return { __radius: [v, v, v, v] }; }
        case 'BorderRadius.only': return { __radius: [(n.topLeft && n.topLeft.__r) || 0, (n.topRight && n.topRight.__r) || 0, (n.bottomRight && n.bottomRight.__r) || 0, (n.bottomLeft && n.bottomLeft.__r) || 0] };
        case 'Radius.circular': return { __r: Number(p[0] || 0) };
        case 'LinearGradient': return { __gradient: true, colors: (n.colors || p[0] || []) };
        case 'Color': return { __color: '#' + (Number(p[0] || 0) >>> 0).toString(16).padStart(8, '0').slice(2) };
        case 'TextSpan': return { __w: 'TextSpan', pos: p, named: n };
        case 'InputDecoration': return { __inputDec: true, labelText: n.labelText, hintText: n.hintText, errorText: n.errorText, prefixIcon: n.prefixIcon, helperText: n.helperText };
        case 'IconData': return { __icon: p[0] || 'star' };
        case 'Duration': return { __duration: true, ms: Number(n.milliseconds || n.seconds * 1000 || 0) };
        case 'JsonEncoder': case 'JsonDecoder': return sym(name);
        case 'Future.delayed': return { __future: true, value: p[1] };
        case 'Future.value': return { __future: true, value: p[0] };
        case 'Theme.of': return sym('ThemeData');
        case 'MediaQuery.of': return { __media: true };
        case 'Provider.of': return sym('Provider');
        case 'Navigator.of': case 'Navigator.push': case 'Navigator.pop': return sym('Navigator');
        case 'ScaffoldMessenger.of': return sym('ScaffoldMessenger');
        case 'setState': if (p[0] && p[0].__lambda) return this.callLambda(p[0], []); return null;
        case 'debugPrint': case 'print': return null;
        case 'List.generate': {
          const len = Number(p[0] || 0), fn = p[1];
          const out = [];
          for (let i = 0; i < Math.min(len, 50); i++) out.push(fn && fn.__lambda ? this.callLambda(fn, [i]) : i);
          return out;
        }
        case 'Image.asset': return { __w: 'Image', named: { asset: p[0], imageName: p[0], name: p[0] }, pos: p };
        case 'Image.network': return { __w: 'Image', named: { network: p[0], imageName: p[0], name: p[0], width: n.width, height: n.height }, pos: p };
      }
      // named constructors of widget-like classes (e.g. Text.rich, FilledButton.tonal, FilledButton.icon)
      if (this.classes[name]) return this.instantiateCustom(name, args, scope);
      const base = name.split('.')[0];
      if (this.classes[base] && base !== 'Image') {
        // e.g. MyWidget.named(...)
        return this.instantiateCustom(base, args, scope);
      }
      if (name === 'Provider' || name === 'ChangeNotifierProvider' || name === 'MultiProvider' || name === 'Consumer' || name === 'ConsumerWidget' || name === 'StatefulBuilder' || name === 'LayoutBuilder' || name === 'InheritedWidget') {
        return { __w: name, pos: p, named: n };
      }
      return { __w: name, pos: p, named: n };
    }

    callLambda(fn, argVals) {
      const node = fn.__lambda;
      const env = new Map(fn.env || []);
      let i = 0;
      for (const p of node.params || []) {
        if (p.mode === 'named') env.set(p.name, fn.scope && fn.scope.named);
        else env.set(p.name, i < argVals.length ? argVals[i++] : null);
      }
      if (node.body && node.body.type === 'Block') {
        for (const st of node.body.stmts || []) {
          if (st.type === 'Return') return st.expr ? this.ev(st.expr, env, fn.scope) : null;
          if (st.type === 'VarDecl') for (const d of st.decls) if (d.init) env.set(d.name, this.ev(d.init, env, fn.scope));
        }
        return null;
      }
      return this.ev(node.body, env, fn.scope);
    }
  }

  WM.Renderer = Renderer;
  WM.colors = COLORS;
  WM.maps = { ALIGN, MAIN_ALIGN, CROSS_ALIGN, TEXT_ALIGN, FONT_WEIGHT };
})(typeof window !== 'undefined' ? window : globalThis);
/* ==========================================================================
   WidgetMock — part 2: HTML phone renderer for evaluated widget trees
   ========================================================================== */
(function (root) {
  'use strict';
  const WM = root.WidgetMock;
  if (!WM) return;
  const esc = WM.esc;
  const proto = WM.Renderer.prototype;
  const ALIGN = WM.maps.ALIGN, MAIN_ALIGN = WM.maps.MAIN_ALIGN, CROSS_ALIGN = WM.maps.CROSS_ALIGN,
        TEXT_ALIGN = WM.maps.TEXT_ALIGN, FONT_WEIGHT = WM.maps.FONT_WEIGHT;

  function px(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function arr(v) { return Array.isArray(v) ? v : (v == null ? [] : [v]); }
  function symName(v) { return v && typeof v === 'object' && v.__sym ? String(v.__sym) : (typeof v === 'string' ? v : ''); }
  function isNullSym(v) { return v == null || (v && v.__sym === 'null'); }

  function insetsCss(v) {
    if (!v || !v.__insets) return '';
    const a = v.__insets;
    return `${px(a[0])}px ${px(a[1])}px ${px(a[2])}px ${px(a[3])}px`;
  }
  function radiusCss(v) {
    if (!v || !v.__radius) return '';
    const a = v.__radius;
    return `${px(a[0])}px ${px(a[1])}px ${px(a[2])}px ${px(a[3])}px`;
  }
  function colorCss(v) {
    const c = WM.resolveColor(v);
    return c || '';
  }
  function alignPair(v) {
    const s = symName(v);
    return ALIGN[s] || null;
  }
  function textStyleCss(st) {
    if (!st || !st.__style) return '';
    const out = [];
    if (st.fontSize != null) out.push(`font-size:${px(st.fontSize)}px`);
    const fw = symName(st.fontWeight);
    if (fw && FONT_WEIGHT[fw.split('.').pop()]) out.push(`font-weight:${FONT_WEIGHT[fw.split('.').pop()]}`);
    const c = colorCss(st.color);
    if (c) out.push(`color:${c}`);
    const fs = symName(st.fontStyle);
    if (fs.endsWith('italic')) out.push('font-style:italic');
    if (st.letterSpacing != null) out.push(`letter-spacing:${px(st.letterSpacing)}px`);
    if (st.height != null) out.push(`line-height:${Number(st.height) * 1.2}`);
    if (st.decoration && /underline|lineThrough/.test(symName(st.decoration))) out.push('text-decoration:underline');
    return out.join(';');
  }
  function stringOf(v) {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (v.__sym) return v.__sym === 'null' ? '' : v.__sym.replace(/^widget\./, '');
    if (v.__color || v.__sym === 'Colors') return '';
    return '';
  }

  // Widget display name for placeholders
  function describeArgs(w) {
    const parts = [];
    for (const k of Object.keys(w.named || {})) {
      const v = w.named[k];
      if (v == null) continue;
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') parts.push(`${k}: ${v}`);
      else if (v.__sym) parts.push(`${k}: ${v.__sym}`);
      else if (Array.isArray(v)) parts.push(`${k}: [${v.length}]`);
      else if (v.__lambda) parts.push(`${k}: (…) => …`);
      else if (v.__w) parts.push(`${k}: ${v.__w}(…)`);
    }
    return parts.join(', ');
  }

  // ---------- text spans (RichText / TextSpan) ----------
  proto.renderSpan = function (span) {
    if (span == null) return '';
    if (typeof span === 'string' || typeof span === 'number') return esc(String(span));
    if (Array.isArray(span)) return span.map(s => this.renderSpan(s)).join('');
    if (!span.__w) return esc(this.toText(span));
    const n = span.named || {}, p = span.pos || [];
    if (span.__w === 'TextSpan') {
      const text = n.text != null ? n.text : p[0];
      const style = textStyleCss(n.style);
      let html = text != null && !(text && text.__w) ? esc(this.toText(text)) : '';
      if (html && (symName(n.style && n.style.fontWeight) || '').match(/bold|w[6-9]00$/)) html = `<b>${html}</b>`;
      if (style) html = `<span style="${style}">${html}</span>`;
      const kids = arr(n.children).map(c => this.renderSpan(c)).join('');
      return html + kids;
    }
    if (span.__w === 'WidgetSpan') return this.renderNode(n.child);
    if (span.__w === 'Text') return this.renderNode(span);
    return this.renderNode(span);
  };

  // ---------- icons ----------
  proto.iconName = function (v) {
    if (!v) return '';
    if (typeof v === 'string') return v;
    if (v.__icon) return v.__icon;
    if (Array.isArray(v) && v.length) return `0x${Number(v[0]).toString(16)}`;
    if (v.__w === 'Icon') {
      const n = v.named || {};
      return this.iconName(n.icon != null ? n.icon : (v.pos || [])[0]);
    }
    return '';
  };
  proto.renderIconChar = function (v) {
    const name = this.iconName(v);
    if (!name) return '';
    return WM.iconChar(name);
  };
  proto.iconHtml = function (iconVal, colorVal, sizeVal) {
    const ch = this.renderIconChar(iconVal);
    const c = colorCss(colorVal) || '#44566e';
    const sz = sizeVal != null ? px(sizeVal) : 22;
    return `<span class="wm-icon" style="color:${c};font-size:${sz}px">${esc(ch || '◆')}</span>`;
  };

  // ---------- root ----------
  proto.renderRoot = function (value) {
    let v = value;
    let inner;
    // unwrap MaterialApp
    let appTitle = null;
    if (v && v.__w === 'MaterialApp') {
      const n = v.named || {}, p = v.pos || [];
      appTitle = n.title || null;
      v = n.home != null ? n.home : (p[0] != null ? p[0] : (n.child != null ? n.child : null));
    }
    const rootIsScaffold = v && (v.__w === 'Scaffold' || (Array.isArray(v) && v.some(x => x && x.__w === 'Scaffold')));
    if (rootIsScaffold) inner = this.renderNode(v);
    else {
      const bg = '#f4f7fb';
      inner = `<div class="pf-body wm-root" style="background:${bg}">${appTitle ? `<div class="wm-apptitle">${esc(this.toText(appTitle))}</div>` : ''}${this.renderNode(v)}</div>`;
    }
    if (this.opts && this.opts.phone === false) return inner;
    return `<div class="phone-frame small"><div class="pf-notch"></div><div class="pf-status"><span>9:41</span><span>▮▮▮ 100%</span></div><div class="pf-screen">${inner}</div></div>`;
  };

  // ---------- node dispatch ----------
  proto.renderNode = function (w) {
    if (w == null) return '';
    if (Array.isArray(w)) return w.map(x => this.renderNode(x)).join('');
    if (typeof w === 'string' || typeof w === 'number' || typeof w === 'boolean') return `<span class="wm-text">${esc(String(w))}</span>`;
    if (w.__sym) {
      const s = w.__sym;
      if (s === 'null' || s === 'true' || s === 'false') return '';
      return `<span class="wm-text">${esc(s)}</span>`;
    }
    if (!w.__w) return '';
    const name = w.__w;
    const n = w.named || {};
    const p = w.pos || [];
    const kids = () => arr(n.children).map(c => this.renderNode(c)).join('');
    const kid = (k) => (k != null ? this.renderNode(k) : '');

    switch (name) {
      case 'Placeholder':
        return `<div class="wm-placeholder"><div class="ph-tag">${esc(w.temple || 'Not rendered in mock')}</div><div>${esc(w.text || '')}</div></div>`;

      case 'Scaffold': {
        const appbar = n.appBar != null ? this.renderNode(n.appBar) : '';
        const body = n.body != null ? this.renderNode(n.body) : '';
        const fab = n.floatingActionButton != null ? this.renderNode(n.floatingActionButton) : '';
        const bottom = n.bottomNavigationBar != null ? this.renderNode(n.bottomNavigationBar)
          : (n.bottomSheet != null ? this.renderNode(n.bottomSheet) : '');
        const bg = colorCss(n.backgroundColor);
        const drawer = n.drawer != null ? `<div class="wm-drawer-hint">☰ drawer available</div>` : '';
        return `<div class="wm-scaffold" style="display:flex;flex-direction:column;min-height:100%;height:100%;${bg ? `background:${bg};` : ''}">${appbar}<div class="pf-body wm-root">${drawer}${body}</div>${fab}${bottom}</div>`;
      }

      case 'AppBar': {
        const bg = colorCss(n.backgroundColor) || '#2f6db3';
        const fg = colorCss(n.foregroundColor) || '#fff';
        const title = n.title != null ? this.renderNode(n.title) : '';
        const leading = n.leading != null ? this.renderNode(n.leading)
          : (n.automaticallyImplyLeading === false ? '' : `<span class="pf-back">←</span>`);
        const actions = arr(n.actions).map(a => {
          if (a && a.__w === 'IconButton') return `<span class="pf-action">${this.iconHtml((a.named || {}).icon, null, 20)}</span>`;
          if (a && a.__w === 'Icon') return `<span class="pf-action">${this.iconHtml((a.named || {}).icon, null, 20)}</span>`;
          return `<span class="pf-action">${this.renderNode(a)}</span>`;
        }).join('');
        return `<div class="pf-appbar" style="background:${bg};color:${fg}">${leading}<span class="pf-title">${title}</span>${actions}</div>`;
      }

      case 'BottomNavigationBar': {
        const items = arr(n.items);
        const cur = n.currentIndex != null ? Number(n.currentIndex) : 0;
        return `<div class="pf-bottom">${items.map((it, i) => {
          const nm = (it && it.named) || {};
          const ch = this.renderIconChar(nm.icon) || '•';
          return `<span class="${i === cur ? 'on' : ''}"><i>${esc(ch)}</i>${esc(this.toText(nm.label))}</span>`;
        }).join('')}</div>`;
      }
      case 'NavigationBar': {
        const items = arr(n.destinations).length ? arr(n.destinations) : arr(n.children);
        const cur = n.selectedIndex != null ? Number(n.selectedIndex) : 0;
        return `<div class="pf-bottom">${items.map((it, i) => {
          const nm = (it && it.named) || {};
          const ch = this.renderIconChar(nm.icon) || '•';
          return `<span class="${i === cur ? 'on' : ''}"><i>${esc(ch)}</i>${esc(this.toText(nm.label))}</span>`;
        }).join('')}</div>`;
      }
      case 'BottomNavigationBarItem': case 'NavigationDestination': {
        const ch = this.renderIconChar(n.icon) || '•';
        return `<span><i>${esc(ch)}</i>${esc(this.toText(n.label))}</span>`;
      }

      case 'FloatingActionButton': {
        const icon = n.child != null ? n.child : p[0];
        let ch = '';
        if (icon && icon.__w === 'Icon') ch = this.renderIconChar(icon);
        else if (icon && icon.__w === 'Text') ch = this.toText(icon.pos && icon.pos[0]);
        else ch = this.renderIconChar(icon) || '＋';
        return `<button class="pf-fab" type="button" title="${esc(n.tooltip || 'FloatingActionButton')}">${esc(ch)}</button>`;
      }

      case 'Text': case 'Text.rich': {
        let data = p[0];
        let inner;
        if (name === 'Text.rich' || (data && data.__w === 'TextSpan')) inner = this.renderSpan(data);
        else inner = esc(this.toText(data));
        const st = textStyleCss(n.style);
        const css = [];
        const ta = TEXT_ALIGN[symName(n.textAlign)];
        if (ta) css.push(`text-align:${ta}`);
        if (n.maxLines != null) {
          css.push(`display:-webkit-box;-webkit-line-clamp:${Number(n.maxLines)};-webkit-box-orient:vertical;overflow:hidden`);
        }
        if (n.overflow && /ellipsis/.test(symName(n.overflow))) css.push('text-overflow:ellipsis;overflow:hidden;white-space:nowrap');
        return `<span class="wm-text" style="${st}${st && css.length ? ';' : ''}${css.join(';')}">${inner}</span>`;
      }
      case 'RichText': {
        const span = n.text != null ? n.text : p[0];
        return `<div class="wm-richtext">${this.renderSpan(span)}</div>`;
      }

      case 'Container': case 'AnimatedContainer': {
        const deco = n.decoration;
        if (n.color != null && deco != null) {
          const col = colorCss(n.color);
          const dcol = deco.color != null ? colorCss(deco.color) : null;
          // Flutter asserts when both color and decoration are given (decoration.color counts too)
          return `<div class="wm-placeholder" style="border-color:#e0a800;background:#fff8e6;color:#6b4a00"><div class="ph-tag" style="color:#8a5a00">⚠ Assertion failed</div><div>Cannot provide both a color and a decoration.</div><div>color: ${esc(col || String(n.color && n.color.__sym || 'given'))} &nbsp;·&nbsp; decoration: ${esc(dcol || 'BoxDecoration(…)')}</div><div style="font-family:var(--sans)">Pick one: put <b>color</b> inside <b>BoxDecoration(color: …)</b>, or drop the decoration.</div></div>`;
        }
        const css = [];
        const wv = n.width != null ? Number(n.width) : (n.constraints && n.constraints.named ? Number(n.constraints.named.maxWidth) : NaN);
        const hv = n.height != null ? Number(n.height) : (n.constraints && n.constraints.named ? Number(n.constraints.named.maxHeight) : NaN);
        if (wv != null && isFinite(wv) && wv > 0 && wv < 5000) css.push(`width:${wv}px;max-width:100%`);
        if (hv != null && isFinite(hv) && hv > 0 && hv < 5000) css.push(`height:${hv}px`);
        const pad = insetsCss(n.padding);
        if (pad) css.push(`padding:${pad}`);
        const mar = insetsCss(n.margin);
        if (mar) css.push(`margin:${mar}`);
        if (deco) {
          const dc = colorCss(deco.color);
          if (dc) css.push(`background:${dc}`);
          const r = radiusCss(deco.borderRadius);
          if (r) css.push(`border-radius:${r}`);
          if (deco.border && deco.border.__border) {
            css.push(`border:${dc ? 1 : 1.5}px solid ${colorCss(deco.border.color) || '#94a3b8'}`);
          }
          const shadows = arr(deco.boxShadow).filter(s => s && s.__shadow);
          if (shadows.length) {
            const parts = shadows.map(s => {
              const off = s.offset && s.offset.__offset ? s.offset.__offset : [0, 2];
              const c = colorCss(s.color) || 'rgba(0,0,0,.25)';
              return `${px(off[0])}px ${px(off[1])}px ${px(s.blurRadius)}px ${px(s.spreadRadius)}px ${c}`;
            });
            css.push(`box-shadow:${parts.join(',')}`);
          }
          const grad = deco.gradient;
          if (grad && grad.__gradient) {
            const cols = arr(grad.colors).map(c => colorCss(c)).filter(Boolean);
            if (cols.length) css.push(`background:linear-gradient(135deg, ${cols.join(', ')})`);
          }
          const shape = symName(deco.shape);
          if (shape.endsWith('circle')) css.push('border-radius:50%');
        } else {
          const bg = colorCss(n.color);
          if (bg) css.push(`background:${bg}`);
        }
        if (n.alignment != null) {
          const pair = alignPair(n.alignment);
          css.push('display:flex');
          if (pair) css.push(`align-items:${pair[0] === 'center' ? 'center' : pair[0] === 'flex-start' ? 'flex-start' : pair[0] === 'flex-end' ? 'flex-end' : 'center'};justify-content:${pair[1] === 'center' ? 'center' : pair[1] === 'flex-start' ? 'flex-start' : pair[1] === 'flex-end' ? 'flex-end' : 'center'}`);
          if (n.alignment.__sym && n.alignment.__sym.endsWith('Alignment.center')) css.push('justify-content:center');
        }
        if (n.transform != null) { /* skip transforms in mock */ }
        const child = n.child != null ? this.renderNode(n.child) : kids();
        return `<div class="wm-container" style="${css.join(';')}">${child}</div>`;
      }
      case 'DecoratedBox': {
        const deco = n.decoration || {};
        const css = [];
        const bg = colorCss(deco.color); if (bg) css.push(`background:${bg}`);
        const r = radiusCss(deco.borderRadius); if (r) css.push(`border-radius:${r}`);
        if (deco.border && deco.border.__border) css.push(`border:1.5px solid ${colorCss(deco.border.color) || '#94a3b8'}`);
        return `<div style="${css.join(';')}">${n.child != null ? this.renderNode(n.child) : ''}</div>`;
      }

      case 'Center': case 'Align': {
        let css = 'display:flex;align-items:center;justify-content:center;width:100%;';
        if (name === 'Center' && n.heightFactor != null) css += `height:${Number(n.heightFactor) * 100}%;`;
        const pair = n.alignment != null ? alignPair(n.alignment) : null;
        if (pair) {
          const am = { 'flex-start': 'flex-start', 'center': 'center', 'flex-end': 'flex-end' };
          css = `display:flex;width:100%;align-items:${pair[0]};justify-content:${pair[1]};${n.heightFactor != null ? `height:${Number(n.heightFactor) * 100}%;` : ''}`;
          if (symName(n.alignment).includes('Alignment.center')) css = 'display:flex;width:100%;align-items:center;justify-content:center;' + (n.heightFactor != null ? `height:${Number(n.heightFactor) * 100}%;` : '');
        }
        const inner = n.child != null ? this.renderNode(n.child) : kids();
        return `<div class="wm-center" style="${css}"><div style="max-width:100%">${inner}</div></div>`;
      }

      case 'Padding': {
        const pad = insetsCss(n.padding) || '0';
        return `<div class="wm-padding" style="padding:${pad}">${n.child != null ? this.renderNode(n.child) : kids()}</div>`;
      }
      case 'SizedBox': {
        const w = n.width != null ? Number(n.width) : null, h = n.height != null ? Number(n.height) : null;
        const css = [];
        if (w != null && isFinite(w)) css.push(`width:${w}px;max-width:100%`);
        if (h != null && isFinite(h)) css.push(`height:${h}px`);
        const c = n.child != null ? this.renderNode(n.child) : '';
        return `<div class="wm-sbox" style="${css.join(';')}">${c}</div>`;
      }
      case 'SafeArea': {
        return `<div class="wm-safearea"><div class="pf-safe-top">status bar — SafeArea padding</div><div class="wm-padding" style="padding:${insetsCss(n.minimum) || '0'}">${n.child != null ? this.renderNode(n.child) : kids()}</div><div class="pf-safe-bottom">home indicator — SafeArea padding</div></div>`;
      }
      case 'Expanded': case 'Flexible': {
        const flex = n.flex != null ? Number(n.flex) : 1;
        const cls = name === 'Expanded' ? 'wm-expanded' : 'wm-flexible';
        const fr = name === 'Flexible' && /loose/.test(symName(n.fit)) ? '0 1 auto' : `${flex} 1 0`;
        return `<div class="${cls}" style="flex:${fr};min-width:0">${n.child != null ? this.renderNode(n.child) : ''}</div>`;
      }
      case 'Spacer': return `<div class="wm-expanded" style="flex:1 1 0"></div>`;
      case 'Row': case 'Column': {
        const dir = name === 'Row' ? 'row' : 'column';
        const css = [`display:flex`, `flex-direction:${dir}`];
        const main = MAIN_ALIGN[symName(n.mainAxisAlignment).split('.').pop()];
        const cross = CROSS_ALIGN[symName(n.crossAxisAlignment).split('.').pop()];
        if (main) css.push(`justify-content:${main}`);
        if (cross) css.push(`align-items:${cross}`);
        else css.push(dir === 'row' ? 'align-items:center' : 'align-items:stretch');
        if (name === 'Row' && /min/.test(symName(n.mainAxisSize))) css.push('width:auto');
        if (n.spacing != null) css.push(`gap:${px(n.spacing)}px`);
        if (dir === 'row') css.push('width:100%');
        const childrenHtml = arr(n.children).map(c => this.renderNode(c)).join('');
        return `<div class="wm-${dir === 'row' ? 'row' : 'col'}" style="${css.join(';')}">${childrenHtml}</div>`;
      }
      case 'Wrap': {
        const css = ['display:flex', 'flex-wrap:wrap', 'gap:' + `${px(n.runSpacing != null ? n.runSpacing : 6)}px ${px(n.spacing != null ? n.spacing : 6)}px`];
        const pair = alignPair(n.alignment);
        if (pair) css.push(`justify-content:${pair[1]}`);
        return `<div style="${css.join(';')}">${kids()}</div>`;
      }

      case 'Stack': {
        const css = ['position:relative', 'width:100%'];
        if (n.alignment != null) {
          const pair = alignPair(n.alignment) || ['center', 'center'];
          css.push('display:flex', `align-items:${pair[0]}`, `justify-content:${pair[1]}`, 'min-height:110px');
        } else css.push('min-height:110px');
        const fit = symName(n.fit);
        if (fit.endsWith('expand')) css.push('min-height:160px');
        const items = arr(n.children).map(c => {
          if (c && c.__w === 'Positioned') {
            const cn = c.named || {};
            const posCss = ['position:absolute'];
            if (cn.top != null) posCss.push(`top:${px(cn.top)}px`);
            if (cn.left != null) posCss.push(`left:${px(cn.left)}px`);
            if (cn.right != null) posCss.push(`right:${px(cn.right)}px`);
            if (cn.bottom != null) posCss.push(`bottom:${px(cn.bottom)}px`);
            if (cn.width != null) posCss.push(`width:${px(cn.width)}px`);
            if (cn.height != null) posCss.push(`height:${px(cn.height)}px`);
            return `<div class="wm-pos" style="${posCss.join(';')}">${cn.child != null ? this.renderNode(cn.child) : ''}</div>`;
          }
          return this.renderNode(c);
        }).join('');
        return `<div class="wm-stack" style="${css.join(';')}">${items}</div>`;
      }
      case 'Positioned': {
        return n.child != null ? this.renderNode(n.child) : '';
      }

      case 'ListView': case 'GridView': case 'PageView': case 'SingleChildScrollView': {
        const scrollCls = name === 'SingleChildScrollView' ? 'wm-scroll' : 'wm-listview scroll';
        let items = '';
        if (n.children != null) {
          if (name === 'GridView') {
            items = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px">${arr(n.children).map(c => this.renderNode(c)).join('')}</div>`;
          } else items = arr(n.children).map(c => this.renderNode(c)).join('');
        } else if (n.child != null) items = this.renderNode(n.child);
        return `<div class="${scrollCls}" style="max-height:100%;overflow-y:auto">${items}</div>`;
      }
      case 'ListView.builder': case 'GridView.builder': case 'PageView.builder': {
        const fn = n.itemBuilder;
        let count = n.itemCount != null ? Number(n.itemCount) : 5;
        if (!isFinite(count)) count = 5;
        count = Math.max(0, Math.min(count, 24));
        const out = [];
        for (let i = 0; i < count; i++) {
          let v = null;
          if (fn && fn.__lambda) {
            try { v = this.callLambda(fn, [{ __sym: 'BuildContext' }, i]); } catch (e) { v = null; }
          }
          if (v == null) v = { __w: 'Placeholder', text: `item ${i} (builder not evaluated)` };
          if (name === 'GridView.builder') out.push(`<div style="background:#eef3f9;border:1px solid #d5e0ee;border-radius:8px;min-height:60px;padding:6px;font-size:12px">${this.renderNode(v)}</div>`);
          else out.push(this.renderNode(v));
        }
        let note = '';
        if (n.itemCount != null && Number(n.itemCount) > 24) note = `<div class="wm-tooltip">… showing first 24 of ${esc(String(n.itemCount))} items</div>`;
        if (name === 'GridView.builder') return `<div class="wm-listview" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px;overflow-y:auto">${out.join('')}</div>${note}`;
        return `<div class="wm-listview scroll" style="max-height:100%;overflow-y:auto">${out.join('')}</div>${note}`;
      }
      case 'ListTile': {
        const lead = n.leading != null ? this.renderNode(n.leading) : (n.dense || true ? '' : '');
        const title = n.title != null ? this.renderNode(n.title) : '';
        const sub = n.subtitle != null ? `<div class="sub">${this.renderNode(n.subtitle)}</div>` : '';
        const trailing = n.trailing != null ? this.renderNode(n.trailing) : '';
        return `<div class="wm-listitem">${lead}${lead ? '' : '<span class="lead">●</span>'}<div style="flex:1;min-width:0"><div class="tit">${title}</div>${sub}</div>${trailing}</div>`;
      }

      case 'Card': {
        const margin = n.margin != null ? insetsCss(n.margin) : '8px 0';
        const child = n.child != null ? this.renderNode(n.child) : kids();
        const bgc = colorCss(n.color);
        return `<div class="wm-card" style="margin:${margin};${bgc ? `background:${bgc};` : ''}${n.elevation === 0 ? 'box-shadow:none;border:1px solid #e2e8f0;' : ''}"><div style="padding:12px">${child}</div></div>`;
      }
      case 'Material': {
        const css = [];
        const bgc = colorCss(n.color); if (bgc) css.push(`background:${bgc}`);
        if (n.elevation != null && Number(n.elevation) > 0) css.push('box-shadow:0 2px 8px rgba(16,35,59,.14)');
        const br = n.borderRadius != null ? radiusCss(n.borderRadius) : '';
        if (br) css.push(`border-radius:${br};overflow:hidden`);
        return `<div style="${css.join(';')}">${n.child != null ? this.renderNode(n.child) : kids()}</div>`;
      }
      case 'InkWell': case 'GestureDetector': case 'InkResponse': {
        return `<div class="wm-gesture">${n.child != null ? this.renderNode(n.child) : kids()}</div>`;
      }

      case 'ElevatedButton': case 'FilledButton': case 'TextButton': case 'OutlinedButton':
      case 'ElevatedButton.icon': case 'FilledButton.icon': case 'FilledButton.tonal':
      case 'FilledButton.tonalIcon': case 'OutlinedButton.icon': case 'TextButton.icon': {
        const kind = /^Elevated/.test(name) ? 'elevated'
          : /^FilledButton\.tonal|^FilledButton\.tonalIcon/.test(name) ? 'filledtonal'
          : /^FilledButton/.test(name) ? 'elevated'
          : /^Outlined/.test(name) ? 'outlined' : 'text';
        let label = '';
        if (n.label != null) label = this.renderNode(n.label);
        else if (n.child != null) label = this.renderNode(n.child);
        else if (p[0] != null) label = this.renderNode(p[0]);
        let ic = '';
        if (n.icon != null) ic = this.iconHtml(n.icon && n.icon.named ? n.icon.named.icon : n.icon, null, 18);
        const disabled = isNullSym(n.onPressed) && Object.prototype.hasOwnProperty.call(n, 'onPressed');
        return `<button class="wm-btn ${kind}${disabled ? ' disabled' : ''}" type="button">${ic}${label}</button>`;
      }
      case 'IconButton': {
        if (isNullSym(n.onPressed) && Object.prototype.hasOwnProperty.call(n, 'onPressed')) return `<span class="wm-iconbtn" style="opacity:.4">${this.iconHtml(n.icon, null, 22)}</span>`;
        return `<button class="wm-iconbtn wm-gesture" type="button" style="border:none;background:transparent">${this.iconHtml(n.icon, null, 22)}</button>`;
      }
      case 'Icon': return this.iconHtml(n.icon != null ? n.icon : p[0], n.color, n.size);
      case 'Image': case 'Image.asset': case 'Image.network': case 'Image.file': {
        const nm = n.imageName || n.name || n.asset || n.network || p[0] || 'image';
        const css = [];
        if (n.width != null) css.push(`width:${px(n.width)}px;max-width:100%`);
        if (n.height != null) css.push(`height:${px(n.height)}px`);
        const src = n.network || (/^https?:/.test(String(nm)) ? nm : null);
        if (src && this.opts && this.opts.loadImages) {
          return `<img class="wm-image" src="${esc(src)}" alt="${esc(String(nm))}" style="${css.join(';')}">`;
        }
        return `<div class="wm-imgph" style="${css.join(';')}"><b>${esc(String(nm).split('/').pop())}</b><span>${n.network ? 'network image — not downloaded in this preview' : 'asset image placeholder'}</span></div>`;
      }
      case 'CircleAvatar': {
        const bg = colorCss(n.backgroundColor) || '#dbe8f7';
        const r = n.radius != null ? px(n.radius) : 20;
        const fg = colorCss(n.foregroundColor) || '#1f4e88';
        const inner = n.child != null ? this.renderNode(n.child) : esc(this.toText(n.backgroundImage || ''));
        return `<div style="width:${r * 2}px;height:${r * 2}px;border-radius:50%;background:${bg};color:${fg};display:inline-flex;align-items:center;justify-content:center;font-weight:700;overflow:hidden;flex-shrink:0">${inner || '👤'}</div>`;
      }

      case 'TextField': case 'TextFormField': {
        const dec = n.decoration || {};
        const label = dec.labelText != null ? this.toText(dec.labelText) : '';
        const hint = dec.hintText != null ? this.toText(dec.hintText) : '';
        const err = dec.errorText != null && !isNullSym(dec.errorText) ? this.toText(dec.errorText) : '';
        let val = '';
        if (n.controller && n.controller.__sym) val = n.controller.__sym === 'null' ? '' : '';
        if (n.initialValue != null) val = this.toText(n.initialValue);
        const ob = n.obscureText === true;
        return `<div class="wm-input">${label ? `<span class="lbl">${esc(label)}</span>` : ''}<input type="${ob ? 'password' : 'text'}" placeholder="${esc(hint || (ob ? '••••••••' : ''))}" value="${esc(ob ? (val ? '••••••' : '') : val)}" style="${err ? 'border-color:#d9534f;background:#fffafa' : ''}">${err ? `<span style="font-size:11.5px;color:#b42318">⚠ ${esc(err)}</span>` : ''}</div>`;
      }
      case 'Form': {
        const inner = n.child != null ? this.renderNode(n.child) : kids();
        return `<div class="wm-form" style="display:flex;flex-direction:column;gap:10px">${inner}${n.key == null ? '<div class="wm-tooltip">Form without a GlobalKey&lt;FormState&gt; — validate() cannot reach it</div>' : ''}</div>`;
      }

      case 'Checkbox': case 'Switch': case 'Radio': {
        const v = n.value === true;
        if (name === 'Switch') return `<span class="wm-switch${v ? ' on' : ''}"><span class="sw"></span></span>`;
        if (name === 'Checkbox') return `<input type="checkbox" ${v ? 'checked' : ''} style="width:18px;height:18px;accent-color:#2f6db3">`;
        return `<input type="radio" ${v ? 'checked' : ''} style="accent-color:#2f6db3">`;
      }
      case 'CheckboxListTile': case 'SwitchListTile': {
        const v = n.value === true;
        const ctrl = name === 'SwitchListTile' ? `<span class="wm-switch${v ? ' on' : ''}"><span class="sw"></span></span>` : `<input type="checkbox" ${v ? 'checked' : ''} style="width:18px;height:18px;accent-color:#2f6db3">`;
        return `<div class="wm-listitem"><div style="flex:1"><div class="tit">${this.renderNode(n.title)}</div>${n.subtitle != null ? `<div class="sub">${this.renderNode(n.subtitle)}</div>` : ''}</div>${ctrl}</div>`;
      }
      case 'Slider': {
        const v = Math.max(0, Math.min(1, Number(n.value) || 0));
        return `<div class="wm-slider"><i style="width:${Math.round(v * 100)}%"></i></div>`;
      }
      case 'LinearProgressIndicator': case 'CircularProgressIndicator': {
        if (name === 'LinearProgressIndicator') {
          const v = n.value != null ? Math.round(Number(n.value) * 100) : 45;
          return `<div class="wm-progress"><i style="width:${v}%"></i></div>`;
        }
        return `<div style="width:26px;height:26px;border-radius:50%;border:3px solid #cfe0f5;border-top-color:#2f6db3;display:inline-block"></div>`;
      }
      case 'Divider': return `<div class="wm-divider" style="height:${n.thickness != null ? px(n.thickness) : 1}px"></div>`;
      case 'Chip': case 'ActionChip': case 'FilterChip': case 'ChoiceChip': case 'InputChip': {
        return `<span class="wm-chip">${esc(this.textOf(n.label))}</span>`;
      }
      case 'Opacity': {
        const o = n.opacity != null ? Math.max(0, Math.min(1, Number(n.opacity))) : 1;
        return `<div style="opacity:${o}">${n.child != null ? this.renderNode(n.child) : kids()}</div>`;
      }
      case 'ClipRRect': {
        const r = radiusCss(n.borderRadius) || '12px';
        return `<div style="border-radius:${r};overflow:hidden">${n.child != null ? this.renderNode(n.child) : kids()}</div>`;
      }
      case 'AspectRatio': {
        const a = Number(n.aspectRatio) || 1.5;
        return `<div style="width:100%;aspect-ratio:${a};position:relative">${n.child != null ? this.renderNode(n.child) : ''}</div>`;
      }
      case 'FittedBox': return `<div style="max-width:100%;overflow:hidden">${n.child != null ? this.renderNode(n.child) : ''}</div>`;
      case 'ConstrainedBox': case 'LimitedBox': case 'IntrinsicHeight': case 'IntrinsicWidth': {
        const cs = n.constraints && n.constraints.named ? n.constraints.named : {};
        const css = [];
        const map = { maxWidth: 'max-width', minWidth: 'min-width', maxHeight: 'max-height', minHeight: 'min-height' };
        for (const k of Object.keys(map)) if (cs[k] != null && isFinite(Number(cs[k])) && Number(cs[k]) < 6000) css.push(`${map[k]}:${px(cs[k])}px`);
        return `<div style="${css.join(';')}">${n.child != null ? this.renderNode(n.child) : kids()}</div>`;
      }
      case 'LayoutBuilder': {
        const fn = n.builder;
        if (fn && fn.__lambda) {
          try {
            const v = this.callLambda(fn, [{ __sym: 'BuildContext' }, { __constraints: true, maxWidth: 268, maxHeight: 480 }]);
            if (v && v.__w) return this.renderNode(v);
          } catch (e) { /* fall through */ }
        }
        return `<div class="wm-placeholder"><div class="ph-tag">LayoutBuilder</div><div>Builder needs a live layout pass — open the layout lab to see it respond.</div></div>`;
      }
      case 'Builder': case 'StatefulBuilder': {
        const fn = n.builder;
        if (fn && fn.__lambda) {
          try {
            const setSt = { __lambda: true, params: [], body: { type: 'Block', stmts: [] }, env: new Map(), scope: {} };
            const v = this.callLambda(fn, [{ __sym: 'BuildContext' }, setSt]);
            if (v && (v.__w || Array.isArray(v))) return this.renderNode(v);
          } catch (e) { /* fall through */ }
        }
        return `<div class="wm-placeholder"><div class="ph-tag">${esc(name)}</div><div>Builder callback could not be evaluated — check the surrounding code.</div></div>`;
      }
      case 'FutureBuilder': {
        const fut = n.future;
        const fn = n.builder;
        if (fn && fn.__lambda) {
          let snap;
          if (fut && fut.__future) snap = { __snapshot: true, connectionState: { __sym: 'ConnectionState.done' }, hasData: fut.value != null, data: fut.value, error: null, hasError: !!fut.error };
          else snap = { __snapshot: true, connectionState: { __sym: 'ConnectionState.waiting' }, hasData: false, data: null, error: null, hasError: false };
          try {
            const v = this.callLambda(fn, [{ __sym: 'BuildContext' }, snap]);
            if (v && v.__w) return this.renderNode(v);
          } catch (e) { /* fall through */ }
        }
        return `<div class="wm-placeholder"><div class="ph-tag">FutureBuilder</div><div>FutureBuilder needs a running Future — open the FutureBuilder lab to drive waiting → data → error.</div></div>`;
      }
      case 'SnackBar': {
        return `<div class="wm-snackbar">${n.content != null ? this.renderNode(n.content) : esc(this.textOf(p[0]))}</div>`;
      }
      case 'Theme': case 'MaterialApp': case 'Directionality': case 'MediaQuery': case 'DefaultTextStyle': {
        const c = n.child != null ? n.child : (n.home != null ? n.home : kids());
        return this.renderNode(c);
      }
      case 'Provider': case 'ChangeNotifierProvider': case 'MultiProvider': case 'Consumer': case 'ConsumerWidget': case 'Selector': {
        const fn = n.builder;
        if (fn && fn.__lambda) {
          try {
            const v = this.callLambda(fn, [{ __sym: 'BuildContext' }, { __sym: 'Provider' }]);
            if (v && v.__w) return `<div class="wm-provider" data-widget="Provider">${this.renderNode(v)}</div>`;
          } catch (e) { /* fall through */ }
        }
        const c = n.child != null ? this.renderNode(n.child) : kids();
        return `<div class="wm-provider" data-widget="Provider">${c || '<div class="wm-placeholder"><div class="ph-tag">Provider</div><div>Provided values appear at runtime — open the Provider lab for a live widget tree.</div></div>'}</div>`;
      }
      case 'TextSpan': case 'WidgetSpan': return this.renderSpan(w);

      default: {
        // generic fallbacks: named.child → children → first positional widget → placeholder
        if (n.child != null && n.child.__w) {
          const more = describeArgs(w);
          return `<div class="wm-generic" data-widget="${esc(name)}" title="${esc(more)}">${this.renderNode(n.child)}</div>`;
        }
        if (n.children != null) return `<div class="wm-generic" data-widget="${esc(name)}">${kids()}</div>`;
        if (p[0] && p[0].__w) {
          const label = `<div class="wm-tooltip">${esc(name)}(…)</div>`;
          return label + this.renderNode(p[0]);
        }
        const args = describeArgs(w);
        return `<div class="wm-placeholder"><div class="ph-tag">${esc(name)}</div><div>Not simulated visually${args ? ' — ' + esc(args) : ''}.</div></div>`;
      }
    }
  };

  proto.textOf = function (v) {
    if (v == null) return '';
    if (v.__w === 'Text') return this.toText((v.pos || [])[0]);
    if (typeof v === 'string' || typeof v === 'number') return String(v);
    if (v.__sym) return v.__sym;
    return '';
  };

  // public convenience API
  WM.render = function (code, opts) {
    const r = new WM.Renderer(opts);
    const res = r.run(code);
    return Object.assign({}, res, { phone: res.html });
  };
  WM.renderSource = function (code, opts) {
    return WM.render(code, opts);
  };
  WM.WIDGETS = ['Scaffold', 'MaterialApp', 'AppBar', 'Text', 'Container', 'Row', 'Column', 'Center', 'Padding', 'Expanded', 'Stack', 'Positioned', 'ListView', 'ListTile', 'Card', 'ElevatedButton', 'FilledButton', 'OutlinedButton', 'TextButton', 'FloatingActionButton', 'Icon', 'TextField', 'TextFormField', 'Form', 'Image', 'RichText', 'SafeArea', 'FutureBuilder', 'CheckboxListTile', 'SwitchListTile', 'Slider', 'BottomNavigationBar'];
})(typeof window !== 'undefined' ? window : globalThis);
