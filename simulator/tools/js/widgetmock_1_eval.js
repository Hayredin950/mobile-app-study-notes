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
