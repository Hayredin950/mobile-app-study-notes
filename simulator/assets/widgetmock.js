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
  const NON_WIDGET_CALLS = /^(Color|Colors|EdgeInsets|BorderRadius|TextStyle|BoxDecoration|BoxShadow|Border|IconData|Duration|DateTime|Future|List|Map|Set|Key|ValueKey|GlobalKey|FontWeight|MainAxisAlignment|CrossAxisAlignment|TextAlign|TextOverflow|Alignment|Axis|BoxFit|Offset|Size|Rect|Radius|LinearGradient|Paint|PaintStyle|Curve|Curves|MainAxisSize)$/;
  WM.extractWidgetExpr = extractWidgetExpr;

  // Every top-level widget expression in a snippet of separate examples
  // (e.g. three teaching snippets in one code block with no semicolons).
  function extractWidgetExprs(src) {
    const re = /\b([A-Z][A-Za-z0-9_.]*)\s*(?:<[^<>()]*>)?\s*\(/g;
    const spans = [];
    let m;
    while ((m = re.exec(src))) {
      const name = m[1];
      if (NON_WIDGET_CALLS.test(name)) continue;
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
      spans.push({ start, end, name, text: src.slice(start, end) });
    }
    spans.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
    const top = [];
    for (const sp of spans) {
      if (top.some(t => sp.start >= t.start && sp.end <= t.end)) continue;
      top.push(sp);
    }
    top.sort((a, b) => a.start - b.start);
    return top;
  }
  WM.extractWidgetExprs = extractWidgetExprs;

  // Text inside the first call to `callee(...)`, e.g. the widget passed to
  // tester.pumpWidget(...) in a widget-test snippet.
  function extractCallArg(src, callee) {
    const re = new RegExp('\\b' + callee + '\\s*\\(', 'g');
    const m = re.exec(src);
    if (!m) return null;
    let i = m.index + m[0].length - 1;
    let depth = 0; let inStr = null; let start = i + 1; let end = -1;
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
      else if (c === ')') { depth--; if (depth === 0) { end = i; break; } }
    }
    return end > start ? src.slice(start, end) : null;
  }
  WM.extractCallArg = extractCallArg;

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
      // --- interactivity state ---
      this.interactions = [];   // callbacks registered while rendering (onPressed, onTap, onChanged…)
      this.inputs = {};         // field index → onChanged callback
      this.instanceCache = new Map(); // State objects kept alive across rebuilds
      this.passCounter = 0;     // stable instantiation order within one build pass
      this.rootSpec = null;     // how to re-evaluate the root widget on rebuild
      this.prints = [];         // print() output produced by callbacks
      this.effects = [];        // SnackBar / Navigator side effects produced by callbacks
      this.fieldValues = {};    // text typed into fields (kept across rebuilds)
      this.fieldErrors = {};    // validator messages shown under fields
      this.fieldSeq = 0;        // stable field index within one render pass
      this.building = false;    // true while a build() method is running
      this.source = '';
      this.multiExpr = null;    // separate example widgets stacked in one preview
    }
    warn(msg) { if (!this.warnings.includes(msg)) this.warnings.push(msg); }
    error(msg) { if (!this.errors.includes(msg)) this.errors.push(msg); }
    parse(src) {
      if (!P.parseDart) throw new Error('DartLite parser is not loaded');
      return P.parseDart(src);
    }

    run(code) {
      code = String(code || '');
      this.source = code;
      this.multiExpr = null;
      let ast = null;
      let parseErr = null;
      try { ast = this.parse(code); }
      catch (e0) {
        parseErr = e0;
        // a bare expression or last statement without a trailing semicolon
        try { ast = this.parse(code.replace(/\s*$/, '') + ';'); }
        catch (e1) { parseErr = e1; /* try the widget extractor below */ }
      }
      if (!ast) {
        // Teaching blocks often hold several standalone widget examples with no
        // semicolons between them. Parse each top-level widget so the preview
        // can stack every example instead of showing only the longest one.
        if (!/\b(class|mixin|enum|typedef|extends)\b/.test(code) && !/_{3,}/.test(code)) {
          const parts = extractWidgetExprs(code);
          if (parts.length > 1 && !parts.some(p => /^(MaterialApp|Scaffold|runApp)$/.test(p.name))) {
            const nodes = [];
            for (const p of parts) {
              try { const node = P.parseDartExpr(p.text); if (node) nodes.push(node); } catch (e2) { /* skip this example */ }
            }
            if (nodes.length) {
              ast = { type: 'Program', items: nodes.map(n => ({ type: 'ExprStmt', expr: n })) };
              if (nodes.length > 1) this.multiExpr = nodes;
            }
          }
        }
        if (!ast) {
          const ex = extractWidgetExpr(code);
          if (ex) {
            const attempts = [ex];
            // `child: ...` / `body: ...` is deliberately unfinished teaching code.
            // Keep the surrounding widget and show a placeholder where the dots are.
            if (/\.\.\./.test(ex)) attempts.push(ex.replace(/\.\.\./g, "Placeholder(temple: 'Code omitted', text: 'The notes use ... here for code you write.')"));
            for (const src of attempts) {
              try { const e = P.parseDartExpr(src); ast = { type: 'Program', items: [{ type: 'ExprStmt', expr: e }] }; break; }
              catch (e2) { /* try the next form */ }
            }
          }
          if (!ast) return this.failure('This snippet could not be parsed as a complete widget: ' + (parseErr && parseErr.message ? parseErr.message : parseErr));
        }
      }
      this.program = ast;
      for (const it of ast.items || []) {
        if (it.kind === 'class' || it.kind === 'mixin' || it.kind === 'mixinclass') this.classes[it.name] = it;
      }
      const value = this.resolveRoot();
      if (!this.usable(value)) {
        return this.failure('No complete top-level widget found in this snippet. It may be a single property or a partial fragment — read the note below the preview.');
      }
      this.interactions = []; this.inputs = {}; this.fieldSeq = 0;
      const html = this.renderRoot(value);
      return { ok: true, html, warnings: this.warnings, errors: this.errors, value, interactive: this.isInteractive() };
    }
    isInteractive() {
      return this.interactions.length > 0 || Object.keys(this.inputs).some(k => this.inputs[k] && this.inputs[k].fn);
    }

    // Find the root widget and remember how to rebuild it (for interactive callbacks).
    resolveRoot() {
      const ast = this.program;
      this.prints = []; this.effects = []; this.stateChanged = false;
      let value = null;
      // 1) runApp(...) anywhere in the program
      const runAppCall = this.findRunApp(ast);
      if (runAppCall) {
        this.rootSpec = { kind: 'runApp', call: runAppCall };
        this.instanceCache = new Map();
        try { value = this.evalRootSpec(); }
        catch (e) { value = null; this.warn('runApp() could not be evaluated: ' + e.message); }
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
          this.rootSpec = { kind: 'build', cls: b.cls, mem: b.mem };
          this.instanceCache = new Map();
          try {
            const v = this.evalRootSpec();
            if (this.usable(v)) { value = v; break; }
          } catch (e) { this.warn(`build() of ${b.name} could not be fully evaluated: ${e.message}`); }
        }
      }
      // 2a) widget tests: show the widget under test, not the test harness
      if (!this.usable(value) && /\bpumpWidget\s*\(/.test(String(this.source || ''))) {
        const inner = extractCallArg(String(this.source || ''), 'pumpWidget');
        if (inner) {
          try {
            const node = P.parseDartExpr(inner.trim().replace(/^const\s+/, ''));
            this.rootSpec = { kind: 'expr', node };
            this.instanceCache = new Map();
            const v = this.evalRootSpec();
            if (this.usable(v)) value = v;
          } catch (e) { /* keep trying other roots */ }
        }
      }
      // 2b) several separate example widgets in one snippet: stack every usable one
      if (!this.usable(value) && this.multiExpr && this.multiExpr.length > 1) {
        const nodes = [];
        for (const node of this.multiExpr) {
          try {
            this.passCounter = 0;
            const v = this.ev(node, new Map(), {});
            if (this.usable(v)) nodes.push(node);
          } catch (e) { /* skip this example */ }
        }
        if (nodes.length) {
          this.rootSpec = nodes.length > 1 ? { kind: 'multi', nodes } : { kind: 'expr', node: nodes[0] };
          this.instanceCache = new Map();
          try { value = this.evalRootSpec(); } catch (e) { value = null; }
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
        const usableNodes = [];
        for (const c of cands) {
          this.rootSpec = { kind: 'expr', node: c.node };
          this.instanceCache = new Map();
          try {
            const v = this.evalRootSpec();
            if (this.usable(v)) usableNodes.push(c.node);
          } catch (e) { /* try next */ }
        }
        if (usableNodes.length) {
          const nameOf = node => node && node.type === 'Call' ? this.calleeName(node.callee) : '';
          const hasBigRoot = usableNodes.some(node => /^(MaterialApp|Scaffold|runApp)$/.test(nameOf(node)));
          this.rootSpec = usableNodes.length > 1 && !hasBigRoot
            ? { kind: 'multi', nodes: usableNodes }
            : { kind: 'expr', node: usableNodes[0] };
          this.instanceCache = new Map();
          try { value = this.evalRootSpec(); } catch (e) { value = null; }
        }
      }
      // 4) raw extraction fallback
      if (!this.usable(value)) {
        const ex = extractWidgetExpr(String(this.source || ''));
        if (ex) {
          try {
            const e = P.parseDartExpr(ex);
            this.rootSpec = { kind: 'expr', node: e };
            const v = this.evalRootSpec();
            if (this.usable(v)) value = v;
          } catch (e) { /* ignore */ }
        }
      }
      return value;
    }

    // Resolve the visible page of a MaterialApp: home, a positional child, or
    // the route builder for initialRoute (default '/'). Many teaching snippets
    // declare only `routes: { '/': (context) => ... }`, with no home.
    appHomeWidget(v) {
      if (!v || v.__w !== 'MaterialApp') return v;
      const n = v.named || {}, p = v.pos || [];
      if (n.home != null) return n.home;
      if (p[0] != null) return p[0];
      if (n.child != null) return n.child;
      const routes = n.routes;
      let routeName = n.initialRoute != null ? String(n.initialRoute).replace(/^['"]|['"]$/g, '') : '/';
      if (routes && typeof routes === 'object') {
        let fn = routes[routeName] || routes['/'];
        if (!fn) for (const k of Object.keys(routes)) { fn = routes[k]; break; }
        if (fn && (fn.__lambda || fn.__method)) {
          try {
            const w = this.unwrapPageRoute(this.invokeCallable(fn, { pos: [sym('context')], named: {} }, new Map(), {}));
            if (w) return w;
          } catch (e) { /* fall through to the next source */ }
        } else if (fn && fn.__w) {
          return this.unwrapPageRoute(fn);
        }
      }
      const gen = n.onGenerateRoute;
      if (gen && (gen.__lambda || gen.__method)) {
        try {
          const settings = { __w: 'RouteSettings', named: { name: routeName }, pos: [] };
          const w = this.unwrapPageRoute(this.invokeCallable(gen, { pos: [settings], named: {} }, new Map(), {}));
          if (w) return w;
        } catch (e) { /* no route produced */ }
      }
      return null;
    }
    unwrapPageRoute(w) {
      if (w && /^(MaterialPageRoute|CupertinoPageRoute|PageRouteBuilder)$/.test(w.__w || '')) {
        const b = (w.named || {}).builder;
        if (b && (b.__lambda || b.__method)) {
          try { return this.invokeCallable(b, { pos: [sym('context')], named: {} }, new Map(), {}); }
          catch (e) { return null; }
        }
      }
      return w;
    }

    // Re-evaluate the root widget expression (used for first render and every rebuild).
    evalRootSpec() {
      const spec = this.rootSpec;
      this.passCounter = 0;
      if (!spec) return null;
      if (spec.kind === 'runApp') {
        const args = this.evalArgs(spec.call.args, new Map(), {});
        let v = args.pos[0];
        if (v && v.__w === 'runApp') v = v.pos[0];
        if (v && v.__w === 'MaterialApp') v = this.appHomeWidget(v) || v;
        return v;
      }
      if (spec.kind === 'build') return this.evalBuild(spec.cls, spec.mem);
      if (spec.kind === 'expr') return this.ev(spec.node, new Map(), {});
      if (spec.kind === 'multi') {
        const kids = [];
        for (const node of spec.nodes) {
          try {
            const v = this.ev(node, new Map(), {});
            if (this.usable(v)) kids.push(v);
          } catch (e) { /* skip this example */ }
        }
        if (!kids.length) return null;
        if (kids.length === 1) return kids[0];
        return { __w: 'Column', named: { children: kids } };
      }
      return null;
    }

    // --- variable helpers: state fields live in scope.thisProps and survive closures ---
    lookupVar(name, env, scope) {
      if (env && env.has(name)) return env.get(name);
      if (scope && scope.thisProps && scope.thisProps.has(name)) return scope.thisProps.get(name);
      return undefined;
    }
    assignVar(name, val, env, scope) {
      if (scope && scope.thisProps && scope.thisProps.has(name)) scope.thisProps.set(name, val);
      if (env) env.set(name, val);
      return val;
    }
    newLocalEnv(fnEnv, scope) {
      const env = new Map();
      if (fnEnv) for (const [k, v] of fnEnv) {
        if (scope && scope.thisProps && scope.thisProps.has(k)) continue; // read live state instead of a stale copy
        env.set(k, v);
      }
      return env;
    }

    // --- callbacks: lambdas and state methods ---
    invokeCallable(fn, args, env, scope) {
      if (!fn) return null;
      const pos = (args && args.pos) || [], named = (args && args.named) || {};
      if (fn.__lambda) return this.callLambda(fn, pos, named);
      if (fn.__method) return this.invokeMethod(fn.__method, pos, named, fn.scope || scope || {});
      return null;
    }
    bindParams(params, pos, named, env, scope) {
      let i = 0;
      for (const p of params || []) {
        let val;
        if (p.mode === 'named') {
          val = named && Object.prototype.hasOwnProperty.call(named, p.name) ? named[p.name] : (p.default ? this.ev(p.default, env, scope) : sym(p.name));
        } else {
          val = i < pos.length ? pos[i++] : (p.default ? this.ev(p.default, env, scope) : null);
        }
        env.set(p.name, val);
      }
    }
    invokeMethod(fn, pos, named, scope) {
      const env = new Map();
      scope = scope || {};
      this.bindParams(fn.params || [], pos || [], named || {}, env, scope);
      const body = fn.body;
      if (!body) return null;
      const wasBuilding = this.building;
      if (fn.name === 'build') this.building = true;
      try {
        if (body.type === 'Block') {
          const r = this.execBlock(body.stmts || [], env, scope);
          return r && r.__ret ? r.value : null;
        }
        return this.ev(body, env, scope);
      } finally {
        this.building = wasBuilding;
      }
    }
    callLambda(fn, argVals, namedArgs) {
      const node = fn.__lambda;
      const scope = fn.scope || {};
      const env = this.newLocalEnv(fn.env, scope);
      this.bindParams(node.params || [], argVals || [], namedArgs || {}, env, scope);
      const body = node.body;
      if (!body) return null;
      if (body.type === 'Block') {
        const r = this.execBlock(body.stmts || [], env, scope);
        return r && r.__ret ? r.value : null;
      }
      return this.ev(body, env, scope);
    }

    // --- tiny statement interpreter (if / for / while / return / assignments) ---
    execBlock(stmts, env, scope) {
      for (const st of stmts || []) {
        const r = this.execStmt(st, env, scope);
        if (r && (r.__ret || r.__break || r.__continue)) return r;
      }
      return undefined;
    }
    execStmt(st, env, scope) {
      if (!st) return undefined;
      switch (st.type) {
        case 'VarDecl':
          for (const d of st.decls) {
            let v = null;
            if (d.init) { try { v = this.ev(d.init, env, scope); } catch (e) { v = sym(d.name); } }
            env.set(d.name, v);
          }
          return undefined;
        case 'ExprStmt': this.ev(st.expr, env, scope); return undefined;
        case 'Return': return { __ret: true, value: st.expr ? this.ev(st.expr, env, scope) : null };
        case 'Block': return this.execBlock(st.stmts || [], env, scope);
        case 'If': {
          const c = this.ev(st.cond, env, scope);
          if (c === true) return this.execStmt(st.then, env, scope);
          if (st.alt) return this.execStmt(st.alt, env, scope);
          return undefined;
        }
        case 'For': {
          if (st.init) this.execStmt(st.init, env, scope);
          let guard = 0;
          while (guard++ < 500) {
            if (st.cond && this.ev(st.cond, env, scope) !== true) break;
            const r = this.execStmt(st.body, env, scope);
            if (r && r.__ret) return r;
            if (r && r.__break) break;
            for (const u of st.updates || []) this.ev(u, env, scope);
          }
          return undefined;
        }
        case 'ForIn': {
          const it = this.ev(st.iterable, env, scope);
          const list = Array.isArray(it) ? it : [];
          for (const item of list) {
            env.set(st.name, item);
            const r = this.execStmt(st.body, env, scope);
            if (r && r.__ret) return r;
            if (r && r.__break) break;
          }
          return undefined;
        }
        case 'While': case 'DoWhile': {
          let guard = 0;
          const checkFirst = st.type === 'While';
          do {
            if (checkFirst && this.ev(st.cond, env, scope) !== true) break;
            const r = this.execStmt(st.body, env, scope);
            if (r && r.__ret) return r;
            if (r && r.__break) break;
            if (!checkFirst && this.ev(st.cond, env, scope) !== true) break;
          } while (guard++ < 500);
          return undefined;
        }
        case 'Switch': {
          const disc = this.ev(st.disc, env, scope);
          let matched = false;
          for (const c of st.cases || []) {
            if (!matched && !c.isDefault) {
              let cv = null;
              try { cv = this.ev(c.pat, env, scope); } catch (e) { cv = null; }
              if (this.same(disc, cv)) matched = true;
            }
            if (!matched && c.isDefault) matched = true;
            if (matched) {
              const r = this.execBlock(c.stmts || [], env, scope);
              if (r && (r.__ret || r.__break)) return r.__ret ? r : undefined;
            }
          }
          return undefined;
        }
        case 'Try': {
          const r = this.execBlock(st.block && st.block.stmts || [], env, scope);
          if (r && r.__ret) return r;
          if (st.fin) { const f = this.execBlock(st.fin.stmts || [], env, scope); if (f && f.__ret) return f; }
          return undefined;
        }
        case 'Throw': {
          let msg = 'error';
          try { msg = this.toText(this.ev(st.expr, env, scope)); } catch (e) { /* ignore */ }
          this.effects.push('Exception: ' + msg);
          return { __ret: true, value: null };
        }
        case 'Break': return { __break: true };
        case 'Continue': return { __continue: true };
        case 'Seq': for (const e of st.exprs || []) this.ev(e, env, scope); return undefined;
        default: return undefined;
      }
    }

    // --- interaction registry ---
    isNoopCallable(fn) {
      if (!fn) return true;
      const body = fn.__method ? fn.__method.body : (fn.__lambda ? fn.__lambda.body : null);
      if (!body) return true;
      if (body.type === 'Block') return !(body.stmts || []).length;
      if (body.type === 'Null') return true;
      return false;
    }
    addInteraction(fn, args, label) {
      if (!fn || !(fn.__lambda || fn.__method) || this.isNoopCallable(fn)) return -1;
      this.interactions.push({ fn, args: args || [], label: label || '' });
      return this.interactions.length - 1;
    }
    addInput(idx, fn, meta) {
      this.inputs[idx] = Object.assign({ fn: fn || null }, meta || {});
      return idx;
    }
    invokeInteraction(idx) {
      const it = this.interactions[idx];
      if (!it) return null;
      this.prints = []; this.effects = [];
      try { this.invokeCallable(it.fn, { pos: it.args || [], named: {} }, new Map(), {}); }
      catch (e) { this.effects.push('Callback error: ' + (e && e.message || e)); }
      return this.rebuild();
    }
    invokeField(idx, value) {
      this.fieldValues[idx] = value;
      const inp = this.inputs[idx];
      if (!inp || !inp.fn) return null; // plain field: value kept for the next rebuild
      this.prints = []; this.effects = [];
      try { this.invokeCallable(inp.fn, { pos: [value], named: {} }, new Map(), {}); }
      catch (e) { this.effects.push('Callback error: ' + (e && e.message || e)); }
      return this.rebuild();
    }
    // Run every registered validator; return true when all pass (FormState.validate).
    validateFields() {
      let ok = true;
      for (const key of Object.keys(this.inputs)) {
        const inp = this.inputs[key];
        if (!inp || !inp.validator || !(inp.validator.__lambda || inp.validator.__method)) continue;
        const value = this.fieldValues[key] !== undefined ? this.fieldValues[key] : (inp.initial != null ? inp.initial : '');
        let err = null;
        try { err = this.invokeCallable(inp.validator, { pos: [value], named: {} }, new Map(), {}); }
        catch (e) { err = null; }
        if (err != null && !(err && err.__sym === 'null')) {
          const msg = this.toText(err) || 'Invalid value';
          this.fieldErrors[key] = msg;
          ok = false;
        } else delete this.fieldErrors[key];
      }
      return ok;
    }
    saveFields() {
      for (const key of Object.keys(this.inputs)) {
        const inp = this.inputs[key];
        if (!inp || !inp.onSaved || !(inp.onSaved.__lambda || inp.onSaved.__method)) continue;
        const value = this.fieldValues[key] !== undefined ? this.fieldValues[key] : (inp.initial != null ? inp.initial : '');
        try { this.invokeCallable(inp.onSaved, { pos: [value], named: {} }, new Map(), {}); }
        catch (e) { this.effects.push('onSaved error: ' + (e && e.message || e)); }
      }
    }
    resetFields() {
      for (const key of Object.keys(this.inputs)) {
        delete this.fieldValues[key];
        delete this.fieldErrors[key];
      }
    }
    rebuild() {
      if (!this.rootSpec) return { ok: false, html: null, warnings: this.warnings, errors: this.errors, prints: this.prints.slice(), effects: this.effects.slice() };
      let value = null;
      try { value = this.evalRootSpec(); }
      catch (e) { this.effects.push('Rebuild error: ' + (e && e.message || e)); }
      if (!this.usable(value)) return { ok: false, html: null, warnings: this.warnings, errors: this.errors, prints: this.prints.slice(), effects: this.effects.slice() };
      this.interactions = []; this.inputs = {}; this.fieldSeq = 0;
      let html = '';
      try { html = this.renderRoot(value); }
      catch (e) { this.effects.push('Render error: ' + (e && e.message || e)); return { ok: false, html: null, warnings: this.warnings, errors: this.errors, prints: this.prints.slice(), effects: this.effects.slice() }; }
      return { ok: true, html, warnings: this.warnings, errors: this.errors, value, interactive: this.isInteractive(), prints: this.prints.slice(), effects: this.effects.slice() };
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
    fieldDefaults(cls, env, scope) {
      scope = scope || {};
      for (const mem of cls.members || []) {
        if (mem.kind === 'field') {
          for (const f of mem.fields) {
            if (env.has(f.name)) continue;
            if (f.init) {
              try { env.set(f.name, this.ev(f.init, env, scope)); }
              catch (e) { env.set(f.name, sym(f.name)); }
            } else env.set(f.name, sym(f.name));
          }
        }
      }
    }
    // Render build() of a State class with a persistent instance (fields + initState + methods).
    instantiateStateClass(stateCls, widgetProps, key, buildMem) {
      let inst = this.instanceCache.get(key);
      if (!inst) {
        const env = new Map();
        const scope = { widgetProps: widgetProps || {}, thisProps: env, methods: {} };
        for (const m of stateCls.members || []) if (m.kind === 'method') scope.methods[m.name] = m;
        this.fieldDefaults(stateCls, env, scope);
        // constructor of the State class (rare) may take params
        inst = { env, scope, inited: false };
        this.instanceCache.set(key, inst);
      } else {
        inst.scope.widgetProps = widgetProps || {};
      }
      const scope = inst.scope;
      const build = buildMem || (stateCls.members || []).find(m => m.kind === 'method' && m.name === 'build' && m.body);
      if (!build) return { __w: 'Placeholder', text: `${stateCls.name}: no build() method` };
      if (!inst.inited) {
        inst.inited = true;
        const init = scope.methods['initState'];
        if (init) { try { this.invokeMethod(init, [], {}, scope); } catch (e) { this.warn('initState() error: ' + e.message); } }
      }
      return this.invokeMethod(build, [sym('context')], {}, scope);
    }
    evalBuild(cls, mem) {
      // build() of a class chosen directly as the root snippet
      if (/(^|_)State$/.test(cls.name) || cls.superName === 'State') {
        return this.instantiateStateClass(cls, {}, 'root:' + cls.name, mem);
      }
      const env = new Map();
      const scope = { widgetProps: {}, thisProps: env, methods: {} };
      for (const m of cls.members || []) if (m.kind === 'method') scope.methods[m.name] = m;
      this.fieldDefaults(cls, env, scope);
      const ctor = (cls.members || []).find(m => m.kind === 'ctor');
      if (ctor) for (const p of ctor.params || []) if (p.thisField && !env.has(p.name)) env.set(p.name, sym(p.name));
      return this.invokeMethod(mem, [sym('context')], {}, scope);
    }
    instantiateCustom(className, args, scope) {
      const cls = this.classes[className];
      if (!cls) return null;
      // StatefulWidget -> build its State class; the State instance is cached across rebuilds
      if (cls.superName === 'StatefulWidget') {
        const target = this.stateClassFor(className);
        if (!target) return { __w: 'Placeholder', text: `${className} → State class not found` };
        const wenv = new Map();
        this.fieldDefaults(cls, wenv, scope || {});
        const ctor = (cls.members || []).find(m => m.kind === 'ctor');
        this.bindCtorFields(ctor, args, wenv, scope);
        const widgetProps = Object.fromEntries(wenv);
        const key = 'state:' + className + '#' + (this.passCounter++);
        return this.instantiateStateClass(target, widgetProps, key);
      }
      // StatelessWidget / plain class with build(): evaluated fresh each pass
      const env = new Map();
      const build = (cls.members || []).find(m => m.kind === 'method' && m.name === 'build' && m.body);
      if (!build) return { __w: 'Placeholder', text: `${className}: no build() method` };
      const sc = { widgetProps: {}, thisProps: env, methods: {} };
      for (const m of cls.members || []) if (m.kind === 'method') sc.methods[m.name] = m;
      this.fieldDefaults(cls, env, sc);
      const ctorMembers = (cls.members || []).filter(m => m.kind === 'ctor');
      let ctor = ctorMembers.find(m => !m.name);
      if (!ctor && ctorMembers.length) ctor = ctorMembers[0];
      if (ctor) this.bindCtorFields(ctor, args, env, sc);
      return this.invokeMethod(build, [sym('context')], {}, sc);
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
              const list = Array.isArray(it) ? it : null;
              if (list) {
                for (const item of list) {
                  const ienv = new Map(env); ienv.set(el.name, item);
                  arr.push(this.collectElem(el.body, ienv, scope));
                }
              } else {
                // Iterable lives in app state, not this snippet: show what the
                // collection-for would build instead of silently rendering nothing.
                const iterName = el.iterable && el.iterable.type === 'Ident' ? el.iterable.name : '…';
                let label = `for (final ${el.name} in ${iterName})`;
                if (el.body && el.body.kind === 'expr' && el.body.expr && el.body.expr.type === 'Call') {
                  const cn = this.calleeName(el.body.expr.callee);
                  if (cn) label += ` ${cn}(…)`;
                }
                arr.push({ __w: 'Placeholder', temple: 'Collection-for', text: `${label} — "${iterName}" is runtime data, so the generated children cannot be shown here.` });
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
          if (scope.methods && scope.methods[n]) return { __method: scope.methods[n], scope };
          if (scope.locals && Object.prototype.hasOwnProperty.call(scope.locals, n)) return scope.locals[n];
          return sym(n);
        }
        case 'This': return sym('this');
        case 'Member': {
          // `this.field` / `widget.field` read straight from the live scope
          if (node.obj && ((node.obj.type === 'Ident' && node.obj.name === 'this') || node.obj.type === 'This')) {
            if (node.name === 'widget' && scope.widgetProps) return { __widget: scope.widgetProps };
            if (scope.thisProps && scope.thisProps.has(node.name)) return scope.thisProps.get(node.name);
            if (scope.methods && scope.methods[node.name]) return { __method: scope.methods[node.name], scope };
            return sym(node.name);
          }
          const obj = this.ev(node.obj, env, scope);
          if (obj && obj.__widget) {
            const v = obj.__widget[node.name];
            return v === undefined ? sym(node.name) : v;
          }
          if (obj && obj.__method && node.name === 'call') return obj;
          // plain object / widget descriptor used as a data record: Coffee.name, Order.quantity…
          if (obj && obj.__w && obj.named && Object.prototype.hasOwnProperty.call(obj.named, node.name)) return obj.named[node.name];
          if (obj && obj.__w === 'TextEditingController') {
            if (node.name === 'text' || node.name === 'value') return this.controllerText(obj);
            return sym(node.name);
          }
          if (obj && obj.__w === 'GlobalKey' && node.name === 'currentState') return { __formState: true };
          if (obj && obj.__formState) return sym(node.name);
          if (obj && Array.isArray(obj)) {
            if (node.name === 'length') return obj.length;
            if (node.name === 'isEmpty') return obj.length === 0;
            if (node.name === 'isNotEmpty') return obj.length > 0;
            if (node.name === 'first') return obj.length ? obj[0] : null;
            if (node.name === 'last') return obj.length ? obj[obj.length - 1] : null;
            if (node.name === 'reversed') return obj.slice().reverse();
          }
          if (typeof obj === 'string') {
            if (node.name === 'length') return obj.length;
            if (node.name === 'isEmpty') return obj.length === 0;
            if (node.name === 'isNotEmpty') return obj.length > 0;
          }
          if (obj && obj.__color && node.name === 'value') return obj;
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
          if (obj && obj.__instance) return obj.fields && obj.fields.has(node.name) ? obj.fields.get(node.name) : sym(node.name);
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
          const args = this.evalArgs(node.args, env, scope);
          const cal = node.callee;
          if (cal && cal.type === 'Ident') {
            // local function / state method / lambda variable: _increment(), onTap(), fn()
            let v = this.lookupVar(cal.name, env, scope);
            if (v === undefined && scope && scope.methods && scope.methods[cal.name]) v = { __method: scope.methods[cal.name], scope };
            if (v && (v.__method || v.__lambda)) return this.invokeCallable(v, args, env, scope);
            if (v && v.__classRef) return this.instantiateCustom(v.__classRef, args, scope);
          }
          if (cal && cal.type === 'Member') {
            // calls on values: list.add(x), controller.clear(), str.trim(), callback.call()
            let recv = null;
            try { recv = this.ev(cal.obj, env, scope); } catch (e) { recv = null; }
            if (recv && (recv.__method || recv.__lambda)) return this.invokeCallable(recv, args, env, scope);
            if (recv != null && (Array.isArray(recv) || typeof recv === 'string' || typeof recv === 'number' || recv.__w === 'TextEditingController' || recv.__formState || recv.__color || recv.__instance)) {
              const handled = this.callValueMethod(recv, cal.name, args, env, scope);
              if (handled !== undefined) return handled;
            }
          }
          const name = this.calleeName(cal);
          return this.evalCallByName(name, args, env, scope, cal);
        }
        case 'Lambda': return { __lambda: node, env, scope };
        case 'Cond': {
          const c = this.ev(node.cond, env, scope);
          return this.ev(c === true ? node.then : node.alt, env, scope);
        }
        case 'Unary': {
          if (node.op === '--' || node.op === '++') {
            const old = Number(this.lookupVar(node.arg.name, env, scope) || 0);
            const nv = old + (node.op === '++' ? 1 : -1);
            if (node.arg.type === 'Ident') this.assignVar(node.arg.name, nv, env, scope);
            else if (node.arg.type === 'Member') {
              const tgt = node.arg;
              if ((tgt.obj.type === 'Ident' && tgt.obj.name === 'this') || tgt.obj.type === 'This') this.assignVar(tgt.name, nv, env, scope);
              else { const o = this.ev(tgt.obj, env, scope); if (o && typeof o === 'object') o[tgt.name] = nv; }
            }
            return nv;
          }
          const v = this.ev(node.arg, env, scope);
          if (node.op === '-') return -Number(v || 0);
          if (node.op === '!') return !(v === true);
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
          const t = node.target;
          const apply = (old) => {
            if (node.op === '=') return v;
            const op = node.op.replace(/=$/, '');
            if (op === '??') return (old === null || old === undefined || (old && old.__sym === 'null')) ? v : old;
            return this.binSimple(op, old === undefined ? 0 : old, v);
          };
          if (t.type === 'Ident') {
            const old = this.lookupVar(t.name, env, scope);
            this.assignVar(t.name, apply(old), env, scope);
            return v;
          }
          if (t.type === 'Member') {
            if ((t.obj.type === 'Ident' && t.obj.name === 'this') || t.obj.type === 'This') {
              this.assignVar(t.name, apply(this.lookupVar(t.name, env, scope)), env, scope);
              return v;
            }
            const obj = this.ev(t.obj, env, scope);
            if (obj && obj.__w === 'TextEditingController') {
              const val = apply(this.controllerText(obj));
              obj.__text = val;
              if (obj.__fieldIdx != null) this.fieldValues[obj.__fieldIdx] = val;
              return val;
            }
            if (obj && obj.__widget) { obj.__widget[t.name] = v; return v; }
            if (obj && typeof obj === 'object') {
              obj[t.name] = apply(obj[t.name]);
              return obj[t.name];
            }
            return v;
          }
          if (t.type === 'Index') {
            const obj = this.ev(t.obj, env, scope);
            const idx = this.ev(t.index, env, scope);
            const old = obj && typeof obj === 'object' ? obj[idx] : undefined;
            const val = apply(old);
            if (obj && typeof obj === 'object') obj[idx] = val;
            return val;
          }
          return v;
        }
        case 'Postfix': {
          const t = node.arg;
          if (t.type === 'Ident') {
            const old = this.lookupVar(t.name, env, scope);
            const n = Number(old || 0);
            this.assignVar(t.name, n + (node.op === '++' ? 1 : -1), env, scope);
            return old;
          }
          if (t.type === 'Member') {
            if ((t.obj.type === 'Ident' && t.obj.name === 'this') || t.obj.type === 'This') {
              const old = this.lookupVar(t.name, env, scope);
              this.assignVar(t.name, Number(old || 0) + (node.op === '++' ? 1 : -1), env, scope);
              return old;
            }
            const obj = this.ev(t.obj, env, scope);
            if (obj && typeof obj === 'object') {
              const old = obj[t.name];
              obj[t.name] = Number(old || 0) + (node.op === '++' ? 1 : -1);
              return old;
            }
          }
          const old = this.ev(t, env, scope);
          return old;
        }
        case 'Is': return true;
        case 'As': return this.ev(node.expr, env, scope);
        case 'NonNull': return this.ev(node.expr, env, scope);
        case 'Await': return this.ev(node.expr || node.arg, env, scope);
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
    controllerText(c) {
      if (!c) return '';
      if (c.__fieldIdx != null && this.fieldValues[c.__fieldIdx] !== undefined) return this.fieldValues[c.__fieldIdx];
      if (c.__text !== undefined) return c.__text;
      const t = c.named && c.named.text;
      return t != null ? this.toText(t) : '';
    }
    nodeText(v) {
      if (v == null) return '';
      if (v.__w === 'Text') return this.toText((v.pos || [])[0]);
      if (v.__w === 'TextSpan') return this.toText((v.pos || [])[0]);
      if (Array.isArray(v)) return v.map(x => this.nodeText(x)).join('');
      return this.toText(v);
    }
    routeExists(route) {
      const r = String(route == null ? '' : route).replace(/^['"]|['"]$/g, '');
      if (!r || r === '/') return true;
      const esc = r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp("['\"]" + esc + "['\"]\\s*:").test(String(this.source || ''));
    }
    widgetNameOf(v) {
      if (!v) return '';
      if (Array.isArray(v)) { for (const x of v) { const n = this.widgetNameOf(x); if (n) return n; } return ''; }
      if (v.__w === 'Scaffold' || v.__w === 'MaterialApp') {
        const sub = v.__w === 'MaterialApp' ? ((v.named || {}).home || null) : null;
        if (sub) { const sn = this.widgetNameOf(sub); if (sn) return v.__w + ' → ' + sn; }
        const appBar = (v.named || {}).appBar;
        if (appBar) {
          const title = (appBar.named || {}).title;
          const tt = title ? this.nodeText(title) : '';
          return v.__w + (tt ? ` (“${tt}”)` : '');
        }
        return v.__w;
      }
      if (v.__w === 'Placeholder' && v.text) return v.text;
      if (v.__w) return v.__w;
      return '';
    }
    describeRoute(route, env, scope) {
      if (!route) return 'new screen';
      if (route.__w === 'MaterialPageRoute' || route.__w === 'CupertinoPageRoute' || route.__w === 'PageRouteBuilder') {
        const b = (route.named || {}).builder;
        if (b && (b.__lambda || b.__method)) {
          try {
            const v = this.invokeCallable(b, { pos: [{ __sym: 'BuildContext' }], named: {} }, env || new Map(), scope || {});
            const nm = this.widgetNameOf(v);
            if (nm) return route.__w + ' → ' + nm;
          } catch (e) { /* ignore */ }
        }
        return route.__w + ' → new screen';
      }
      if (route.__w) return route.__w + ' → new screen';
      return (this.toText(route) || 'new route');
    }
    callValueMethod(recv, method, args, env, scope) {
      const p = args.pos, n = args.named;
      // FormState from a GlobalKey<FormState>
      if (recv.__formState) {
        if (method === 'validate') return this.validateFields();
        if (method === 'save') { this.saveFields(); return null; }
        if (method === 'reset') { this.resetFields(); return null; }
        return null;
      }
      if (recv.__w === 'TextEditingController') {
        if (method === 'clear') {
          recv.__text = '';
          if (recv.__fieldIdx != null) this.fieldValues[recv.__fieldIdx] = '';
          return null;
        }
        if (method === 'dispose') return null;
        if (method === 'toString') return this.controllerText(recv);
        return null;
      }
      if (Array.isArray(recv)) {
        switch (method) {
          case 'add': recv.push(p[0]); return null;
          case 'addAll': for (const x of (Array.isArray(p[0]) ? p[0] : [p[0]])) recv.push(x); return null;
          case 'insert': recv.splice(Number(p[0]) || 0, 0, p[1]); return null;
          case 'remove': { const i = recv.findIndex(x => this.same(x, p[0])); if (i >= 0) recv.splice(i, 1); return null; }
          case 'removeAt': return recv.splice(Number(p[0]) || 0, 1)[0];
          case 'removeLast': return recv.pop();
          case 'removeWhere': { if (p[0]) { const keep = recv.filter((x, i) => this.invokeCallable(p[0], { pos: [x, i], named: {} }, new Map(), {}) !== true); recv.length = 0; for (const k of keep) recv.push(k); } return null; }
          case 'clear': recv.length = 0; return null;
          case 'contains': return recv.some(x => this.same(x, p[0]));
          case 'indexOf': return recv.findIndex(x => this.same(x, p[0]));
          case 'sublist': return recv.slice(Number(p[0]) || 0, p[1] != null ? Number(p[1]) : recv.length);
          case 'toList': return recv.slice();
          case 'join': return recv.map(x => this.toText(x)).join(p[0] != null ? this.toText(p[0]) : ',');
          case 'map': {
            const out = [];
            if (p[0]) for (let i = 0; i < recv.length; i++) out.push(this.invokeCallable(p[0], { pos: [recv[i], i], named: {} }, new Map(), {}));
            return out;
          }
          case 'where': {
            const out = [];
            if (p[0]) for (let i = 0; i < recv.length; i++) { if (this.invokeCallable(p[0], { pos: [recv[i], i], named: {} }, new Map(), {}) === true) out.push(recv[i]); }
            return out;
          }
          case 'forEach': { if (p[0]) for (let i = 0; i < recv.length; i++) this.invokeCallable(p[0], { pos: [recv[i], i], named: {} }, new Map(), {}); return null; }
          case 'any': { if (p[0]) for (let i = 0; i < recv.length; i++) if (this.invokeCallable(p[0], { pos: [recv[i], i], named: {} }, new Map(), {}) === true) return true; return false; }
          case 'every': { if (p[0]) for (let i = 0; i < recv.length; i++) if (this.invokeCallable(p[0], { pos: [recv[i], i], named: {} }, new Map(), {}) !== true) return false; return true; }
          case 'reversed': return recv.slice().reverse();
          case 'isEmpty': return recv.length === 0;
          case 'isNotEmpty': return recv.length > 0;
          case 'toString': return '[' + recv.map(x => this.toText(x)).join(', ') + ']';
          default: return undefined;
        }
      }
      if (typeof recv === 'string') {
        const s = recv;
        switch (method) {
          case 'trim': return s.trim();
          case 'trimLeft': return s.trimStart();
          case 'trimRight': return s.trimEnd();
          case 'toUpperCase': return s.toUpperCase();
          case 'toLowerCase': return s.toLowerCase();
          case 'toString': return s;
          case 'contains': return s.includes(this.toText(p[0]));
          case 'startsWith': return s.startsWith(this.toText(p[0]));
          case 'endsWith': return s.endsWith(this.toText(p[0]));
          case 'indexOf': return s.indexOf(this.toText(p[0]));
          case 'substring': return s.substring(Number(p[0]) || 0, p[1] != null ? Number(p[1]) : s.length);
          case 'split': return s.split(this.toText(p[0]));
          case 'replaceAll': return s.split(this.toText(p[0])).join(this.toText(p[1]));
          case 'padLeft': return s.padStart(Number(p[0]) || 0, p[1] != null ? this.toText(p[1]) : ' ');
          case 'padRight': return s.padEnd(Number(p[0]) || 0, p[1] != null ? this.toText(p[1]) : ' ');
          case 'isEmpty': return s.length === 0;
          case 'isNotEmpty': return s.length > 0;
          default: return undefined;
        }
      }
      if (typeof recv === 'number') {
        switch (method) {
          case 'toString': return String(recv);
          case 'toStringAsFixed': return recv.toFixed(Math.max(0, Math.min(20, Number(p[0]) || 0)));
          case 'round': return Math.round(recv);
          case 'floor': return Math.floor(recv);
          case 'ceil': return Math.ceil(recv);
          case 'abs': return Math.abs(recv);
          case 'toInt': return Math.trunc(recv);
          case 'toDouble': return recv;
          case 'clamp': return Math.max(Number(p[0]), Math.min(Number(p[1]), recv));
          default: return undefined;
        }
      }
      if (recv.__color) {
        if (method === 'withOpacity' || method === 'withAlpha') {
          const a = method === 'withAlpha' ? Number(p[0]) / 255 : Number(p[0]);
          const c = this.opacityColor(recv.__color, a);
          return c ? { __color: c } : recv;
        }
        if (method === 'withValues') return recv;
        return undefined;
      }
      if (recv.__instance) return undefined;
      return undefined;
    }
    opacityColor(col, a) {
      if (typeof col !== 'string') return null;
      const m = /^#([0-9a-f]{6})$/i.exec(col);
      if (!m) return null;
      const v = parseInt(m[1], 16);
      const al = Math.max(0, Math.min(1, isFinite(a) ? a : 1));
      return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${Math.round(al * 1000) / 1000})`;
    }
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
        case 'Future.error': return { __future: true, value: null, error: p[0] };
        case 'Theme.of': return sym('ThemeData');
        case 'MediaQuery.of': return { __media: true };
        case 'Provider.of': return sym('Provider');
        case 'Navigator.of': return sym('Navigator');
        case 'ScaffoldMessenger.of': return sym('ScaffoldMessenger');
        case 'GlobalKey': return { __w: 'GlobalKey', named: n, pos: p };
        case 'TextEditingController': {
          const t = n.text != null ? this.toText(n.text) : '';
          return { __w: 'TextEditingController', named: n, pos: p, __text: t };
        }
        case 'setState': {
          if (this.building) this.warn('setState() was called during build() — in Flutter this throws a framework error. Pass the method itself (onPressed: _increment), not a call (onPressed: _increment()).');
          if (p[0]) {
            try { this.invokeCallable(p[0], { pos: [], named: {} }, env, scope); }
            catch (e) { this.warn('setState callback error: ' + (e && e.message || e)); }
          }
          this.stateChanged = true;
          return null;
        }
        case 'debugPrint': case 'print': {
          const line = p.map(x => this.toText(x)).join(' ');
          this.prints.push(line);
          return null;
        }
        case 'showSnackBar': {
          let text = '';
          const sb = p[0];
          if (sb && sb.__w === 'SnackBar') {
            const c = (sb.named || {}).content;
            text = c ? (this.nodeText(c) || this.toText(c)) : '';
          } else text = this.toText(sb);
          this.effects.push('SnackBar: ' + (text || '(shown)'));
          return null;
        }
        case 'hideCurrentSnackBar': case 'removeCurrentSnackBar': case 'clearSnackBars': {
          for (let i = this.effects.length - 1; i >= 0; i--) if (/^SnackBar:/.test(this.effects[i])) { this.effects.splice(i, 1); break; }
          return null;
        }
        case 'showDialog': this.effects.push('showDialog → dialog opened'); return sym('Future');
        case 'Navigator.push': case 'Navigator.pushReplacement': case 'Navigator.pushAndRemoveUntil': {
          this.effects.push('Navigator.' + name.split('.')[1] + ' → ' + this.describeRoute(p[1], env, scope));
          // keep the descriptor so a bare Navigator.*(...) statement still renders as a labelled note
          return { __w: name, pos: p, named: n };
        }
        case 'Navigator.pop': case 'Navigator.maybePop': {
          this.effects.push('Navigator.pop → returned to the previous screen');
          return { __w: name, pos: p, named: n };
        }
        case 'Navigator.pushNamed': case 'Navigator.pushReplacementNamed': case 'Navigator.popAndPushNamed': {
          const route = (this.toText(p[1]) || '/').replace(/^['"]|['"]$/g, '');
          const ok = this.routeExists(route);
          this.effects.push('Navigator.' + name.split('.')[1] + "('" + route + "') → " + (ok ? 'opened route ' + route : "no route registered for '" + route + "' → runtime error"));
          // keep the descriptor so a bare Navigator.*(...) statement still renders as a labelled note
          return { __w: name, pos: p, named: n };
        }
        case 'Navigator.popUntil': this.effects.push('Navigator.popUntil → popped routes'); return { __w: name, pos: p, named: n };
        case 'int.tryParse': case 'int.parse': {
          const v = p[0];
          if (v == null) return null;
          const t = String(v).trim();
          if (!/^[+-]?\d+$/.test(t)) return null;
          return parseInt(t, 10);
        }
        case 'double.tryParse': case 'double.parse': case 'num.tryParse': case 'num.parse': {
          const v = p[0];
          if (v == null) return null;
          const t = String(v).trim();
          if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) return null;
          return parseFloat(t);
        }
        case 'List.generate': {
          const len = Number(p[0] || 0), fn = p[1];
          const out = [];
          for (let i = 0; i < Math.min(len, 50); i++) out.push(fn && fn.__lambda ? this.callLambda(fn, [i]) : i);
          return out;
        }
        case 'List.filled': {
          const len = Math.min(Number(p[0] || 0), 50);
          return Array.from({ length: Math.max(0, len) }, () => p[1]);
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
  function isCallable(v) { return !!(v && (v.__lambda || v.__method)); }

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
    this.fieldSeq = 0;
    let v = value;
    let inner;
    // unwrap MaterialApp
    let appTitle = null;
    if (v && v.__w === 'MaterialApp') {
      const n = v.named || {};
      appTitle = n.title || null;
      const home = this.appHomeWidget(v);
      if (home) v = home;
      else {
        const keys = n.routes && typeof n.routes === 'object' ? Object.keys(n.routes) : [];
        v = { __w: 'Placeholder', temple: 'MaterialApp', text: keys.length
          ? `Named routes: ${keys.join(', ')}. Preview a page widget to see that screen's layout.`
          : 'No home, child or route builder found for this MaterialApp.' };
      }
    }
    const rootIsScaffold = v && (v.__w === 'Scaffold' || (Array.isArray(v) && v.some(x => x && x.__w === 'Scaffold')));
    const rootIsAppBar = v && v.__w === 'AppBar';
    if (rootIsScaffold) inner = this.renderNode(v);
    else {
      const bg = '#f4f7fb';
      inner = `<div class="pf-body wm-root${rootIsAppBar ? '' : ' pf-safe-top-pad'}" style="background:${bg}">${appTitle ? `<div class="wm-apptitle">${esc(this.toText(appTitle))}</div>` : ''}${this.renderNode(v)}</div>`;
    }
    if (this.opts && this.opts.phone === false) return inner;
    return `<div class="phone-frame small"><div class="pf-notch"></div><div class="pf-status"><span>9:41</span><span>▮▮▮ 100%</span></div><div class="pf-screen">${inner}</div></div>`;
  };

  // ---------- interactivity helpers (write data-wm-act hooks used by site JS) ----------
  proto.actAttr = function (fn, args, label) {
    if (!isCallable(fn)) return '';
    const idx = this.addInteraction(fn, args || [], label || '');
    return idx >= 0 ? ` data-wm-act="${idx}"` : '';
  };
  proto.actAttrs = function (o) {
    o = o || {};
    const parts = [];
    const a = this.actAttr(o.primary, o.args, o.label);
    if (a) parts.push(a.trim());
    const b = this.actAttr(o.second, o.args2, (o.label || '') + ' (double tap)');
    if (b) parts.push(b.trim().replace('data-wm-act=', 'data-wm-act2='));
    const c = this.actAttr(o.third, o.args3, (o.label || '') + ' (long press)');
    if (c) parts.push(c.trim().replace('data-wm-act=', 'data-wm-act3='));    return parts.length ? ' ' + parts.join(' ') : '';
  };
  proto.live = function (fn) { return isCallable(fn) && !this.isNoopCallable(fn) ? ' wm-live' : ''; };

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
      case 'Placeholder': {
        const tag = w.temple || n.temple || 'Not rendered in mock';
        const body = w.text || n.text || '';
        return `<div class="wm-placeholder"><div class="ph-tag">${esc(tag)}</div><div>${esc(body)}</div></div>`;
      }

      case 'Scaffold': {
        const appbar = n.appBar != null ? this.renderNode(n.appBar) : '';
        const body = n.body != null ? this.renderNode(n.body) : '';
        const fab = n.floatingActionButton != null ? this.renderNode(n.floatingActionButton) : '';
        const bottom = n.bottomNavigationBar != null ? this.renderNode(n.bottomNavigationBar)
          : (n.bottomSheet != null ? this.renderNode(n.bottomSheet) : '');
        const bg = colorCss(n.backgroundColor);
        const drawer = n.drawer != null ? `<div class="wm-drawer-hint">☰ drawer available</div>` : '';
        return `<div class="wm-scaffold" style="display:flex;flex-direction:column;min-height:100%;height:100%;${bg ? `background:${bg};` : ''}">${appbar}<div class="pf-body wm-root${n.appBar != null ? '' : ' pf-safe-top-pad'}">${drawer}${body}</div>${fab}${bottom}</div>`;
      }

      case 'AppBar': {
        const bg = colorCss(n.backgroundColor) || '#2f6db3';
        const fg = colorCss(n.foregroundColor) || '#fff';
        const title = n.title != null ? this.renderNode(n.title) : '';
        const leading = n.leading != null ? this.renderNode(n.leading)
          : (n.automaticallyImplyLeading === false ? '' : `<span class="pf-back">←</span>`);
        const actions = arr(n.actions).map(a => {
          if (a && a.__w === 'IconButton') {
            const onP = (a.named || {}).onPressed;
            return `<span class="pf-action${this.live(onP)}"${this.actAttr(onP, [], 'AppBar action')}>${this.iconHtml((a.named || {}).icon, null, 20)}</span>`;
          }
          if (a && a.__w === 'Icon') return `<span class="pf-action">${this.iconHtml((a.named || {}).icon, null, 20)}</span>`;
          return `<span class="pf-action">${this.renderNode(a)}</span>`;
        }).join('');
        return `<div class="pf-appbar" style="background:${bg};color:${fg}">${leading}<span class="pf-title">${title}</span>${actions}</div>`;
      }

      case 'BottomNavigationBar': {
        const items = arr(n.items);
        const cur = n.currentIndex != null ? Number(n.currentIndex) : 0;
        const onTap = n.onTap;
        return `<div class="pf-bottom">${items.map((it, i) => {
          const nm = (it && it.named) || {};
          const ch = this.renderIconChar(nm.icon) || '•';
          const lbl = esc(this.toText(nm.label));
          const attr = this.actAttr(onTap, [i], 'Tab ' + (this.toText(nm.label) || i));
          return `<button type="button" class="pf-nav-item${i === cur ? ' on' : ''}${this.live(onTap)}"${attr}><i>${esc(ch)}</i>${lbl}</button>`;
        }).join('')}</div>`;
      }
      case 'NavigationBar': {
        const items = arr(n.destinations).length ? arr(n.destinations) : arr(n.children);
        const cur = n.selectedIndex != null ? Number(n.selectedIndex) : 0;
        const onSel = n.onDestinationSelected;
        return `<div class="pf-bottom">${items.map((it, i) => {
          const nm = (it && it.named) || {};
          const ch = this.renderIconChar(nm.icon) || '•';
          const lbl = esc(this.toText(nm.label));
          const attr = this.actAttr(onSel, [i], 'Destination ' + (this.toText(nm.label) || i));
          return `<button type="button" class="pf-nav-item${i === cur ? ' on' : ''}${this.live(onSel)}"${attr}><i>${esc(ch)}</i>${lbl}</button>`;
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
        const onP = n.onPressed;
        return `<button class="pf-fab${this.live(onP)}" type="button" title="${esc(n.tooltip || 'FloatingActionButton')}"${this.actAttr(onP, [], n.tooltip || 'FloatingActionButton')}>${esc(ch)}</button>`;
      }

      case 'Text': case 'Text.rich': {
        let data = p[0];
        let inner;
        const rawText = name === 'Text.rich' || (data && data.__w === 'TextSpan') ? '' : this.toText(data);
        if (name === 'Text.rich' || (data && data.__w === 'TextSpan')) inner = this.renderSpan(data);
        else if (rawText === '') inner = '<span class="wm-text-empty">Text(\'\') — empty string at runtime</span>';
        else inner = esc(rawText);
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
        if (!child) {
          // An empty Container still paints its decoration in Flutter; in the
          // mock a childless div collapses to 0 height, so give it visible size.
          const hasFixedH = hv != null && isFinite(hv) && hv > 0;
          const hasFixedW = wv != null && isFinite(wv) && wv > 0;
          if (!hasFixedH) css.push('min-height:64px');
          if (!hasFixedW) css.push('width:100%');
          const hasPaint = (deco && (deco.color != null || deco.border != null || deco.gradient != null || (deco.boxShadow != null))) || n.color != null;
          if (!hasPaint) css.push('background:rgba(148,163,184,.14);box-shadow:inset 0 0 0 1px rgba(100,116,139,.4)');
        }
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
        const onT = n.onTap;
        return `<div class="wm-listitem${this.live(onT)}"${this.actAttr(onT, [], 'ListTile')}>${lead}${lead ? '' : '<span class="lead">●</span>'}<div style="flex:1;min-width:0"><div class="tit">${title}</div>${sub}</div>${trailing}</div>`;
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
        const g = this.actAttrs({ primary: n.onTap, second: n.onDoubleTap, third: n.onLongPress, label: name });
        const live = isCallable(n.onTap) || isCallable(n.onDoubleTap) || isCallable(n.onLongPress);
        return `<div class="wm-gesture${live ? ' wm-live' : ''}"${g}>${n.child != null ? this.renderNode(n.child) : kids()}</div>`;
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
        const onP = n.onPressed;
        const disabled = isNullSym(onP) && Object.prototype.hasOwnProperty.call(n, 'onPressed');
        return `<button class="wm-btn ${kind}${disabled ? ' disabled' : ''}${disabled ? '' : this.live(onP)}" type="button"${disabled ? '' : this.actAttr(onP, [], 'Button ' + name)}>${ic}${label}</button>`;
      }
      case 'IconButton': {
        const onP = n.onPressed;
        const off = isNullSym(onP) && Object.prototype.hasOwnProperty.call(n, 'onPressed');
        if (off) return `<span class="wm-iconbtn" style="opacity:.4">${this.iconHtml(n.icon, null, 22)}</span>`;
        return `<button class="wm-iconbtn wm-gesture${this.live(onP)}" type="button" style="border:none;background:transparent" title="${esc(this.toText(n.tooltip || 'IconButton'))}"${this.actAttr(onP, [], n.tooltip || 'IconButton')}>${this.iconHtml(n.icon, null, 22)}</button>`;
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
        const staticErr = dec.errorText != null && !isNullSym(dec.errorText) ? this.toText(dec.errorText) : '';
        const idx = this.fieldSeq++;
        const ctrl = n.controller && n.controller.__w === 'TextEditingController' ? n.controller : null;
        if (ctrl) ctrl.__fieldIdx = idx;
        const initial = n.initialValue != null ? this.toText(n.initialValue) : (ctrl ? this.controllerText(ctrl) : '');
        const hasStored = Object.prototype.hasOwnProperty.call(this.fieldValues, idx);
        let val = hasStored ? this.fieldValues[idx] : initial;
        if (ctrl && !hasStored) val = this.controllerText(ctrl);
        this.addInput(idx, n.onChanged, { initial: val, validator: n.validator, onSaved: n.onSaved, label: label || hint || ('Field ' + (idx + 1)), kind: name });
        const err = this.fieldErrors[idx] || staticErr;
        const ob = n.obscureText === true;
        const live = isCallable(n.onChanged);
        return `<div class="wm-input wm-field" data-wm-field="${idx}">${label ? `<span class="lbl">${esc(label)}</span>` : ''}<input type="${ob ? 'password' : 'text'}" placeholder="${esc(hint || (ob ? '••••••••' : ''))}" value="${esc(ob ? (val ? '••••••' : '') : val)}" data-wm-input="${idx}" data-wm-field="${idx}" autocomplete="off" spellcheck="false" style="${err ? 'border-color:#d9534f;background:#fffafa' : ''};${live ? 'cursor:text' : ''}">${err ? `<span class="wm-err" style="font-size:11.5px;color:#b42318">⚠ ${esc(err)}</span>` : ''}</div>`;
      }
      case 'Form': {
        const inner = n.child != null ? this.renderNode(n.child) : kids();
        return `<div class="wm-form" style="display:flex;flex-direction:column;gap:10px">${inner}${n.key == null ? '<div class="wm-tooltip">Form without a GlobalKey&lt;FormState&gt; — validate() cannot reach it</div>' : ''}</div>`;
      }

      case 'Checkbox': case 'Switch': case 'Radio': {
        const v = n.value === true;
        const onC = n.onChanged;
        const live = isCallable(onC);
        if (name === 'Switch') return `<button type="button" class="wm-switch${v ? ' on' : ''}${live ? ' wm-live' : ''}"${live ? this.actAttr(onC, [!v], 'Switch') : ''} style="border:none;background:transparent;padding:0;cursor:${live ? 'pointer' : 'default'}"><span class="sw"></span></button>`;
        if (name === 'Checkbox') return `<input type="checkbox" ${v ? 'checked' : ''}${live ? this.actAttr(onC, [!v], 'Checkbox') : ''} style="width:18px;height:18px;accent-color:#2f6db3${live ? ';cursor:pointer' : ''}">`;
        return `<input type="radio" ${v ? 'checked' : ''}${live ? this.actAttr(onC, [true], 'Radio') : ''} style="accent-color:#2f6db3${live ? ';cursor:pointer' : ''}">`;
      }
      case 'CheckboxListTile': case 'SwitchListTile': {
        const v = n.value === true;
        const onC = n.onChanged;
        const live = isCallable(onC);
        const ctrl = name === 'SwitchListTile'
          ? `<span class="wm-switch${v ? ' on' : ''}" style="pointer-events:none"><span class="sw"></span></span>`
          : `<input type="checkbox" ${v ? 'checked' : ''} tabindex="-1" style="width:18px;height:18px;accent-color:#2f6db3;pointer-events:none">`;
        return `<div class="wm-listitem${live ? ' wm-live' : ''}"${live ? this.actAttr(onC, [!v], name) : ''}><div style="flex:1"><div class="tit">${this.renderNode(n.title)}</div>${n.subtitle != null ? `<div class="sub">${this.renderNode(n.subtitle)}</div>` : ''}</div>${ctrl}</div>`;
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
          if (fut && fut.__future) snap = { __snapshot: true, connectionState: { __sym: 'ConnectionState.done' }, hasData: fut.value != null, data: fut.value, error: fut.error != null ? fut.error : null, hasError: fut.error != null };
          else if (Array.isArray(fut) || typeof fut === 'string' || typeof fut === 'number') snap = { __snapshot: true, connectionState: { __sym: 'ConnectionState.done' }, hasData: true, data: fut, error: null, hasError: false };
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
      case 'MaterialApp': {
        const body = this.appHomeWidget(w);
        if (body) return this.renderNode(body);
        const routes = n.routes && typeof n.routes === 'object' ? Object.keys(n.routes) : [];
        return `<div class="wm-placeholder"><div class="ph-tag">MaterialApp</div><div>${routes.length ? 'Named routes: ' + esc(routes.join(', ')) + '. Preview a page widget to see that screen\'s layout.' : 'No home, child or route builder found for this MaterialApp.'}</div></div>`;
      }
      case 'Theme': case 'Directionality': case 'MediaQuery': case 'DefaultTextStyle': {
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
      case 'OrientationBuilder': {
        const fn = n.builder;
        if (fn && fn.__lambda) {
          try {
            const v = this.callLambda(fn, [{ __sym: 'BuildContext' }, { __sym: 'Orientation.portrait' }]);
            if (v) return this.renderNode(v);
          } catch (e) { /* fall through */ }
        }
        return `<div class="wm-placeholder"><div class="ph-tag">OrientationBuilder</div><div>Builder could not be evaluated — portrait layout is shown when possible.</div></div>`;
      }
      case 'Navigator.pushNamed': case 'Navigator.pushReplacementNamed':
      case 'Navigator.popAndPushNamed': case 'Navigator.push': case 'Navigator.pop': {
        let target = '';
        if (p[1] != null) {
          if (typeof p[1] === 'string') target = p[1];
          else if (p[1].__w) target = p[1].__w === 'MaterialPageRoute' ? 'new page' : p[1].__w;
          else target = this.toText(p[1]);
        }
        const args = n.arguments != null ? ` · arguments: ${this.toText(n.arguments)}` : '';
        return `<div class="wm-nav-card"><div class="ph-tag">Navigator</div><div>${esc(name.replace(/^Navigator\./, ''))}${target ? ' → ' + esc(target) : ''}${esc(args)}</div></div>`;
      }
      case 'PopupMenuButton': {
        const fn = n.itemBuilder;
        let items = [];
        if (fn && fn.__lambda) {
          try {
            const v = this.callLambda(fn, [{ __sym: 'BuildContext' }]);
            if (Array.isArray(v)) items = v;
          } catch (e) { /* menu stays empty */ }
        }
        const rows = items.map((it, i) => {
          const label = (it && (it.named || {}).child != null) ? this.renderNode(it.named.child)
            : (it && (it.pos || [])[0] != null ? this.renderNode(it.pos[0]) : 'Item ' + (i + 1));
          return `<div class="wm-popup-item">${label}</div>`;
        }).join('');
        return `<div class="wm-popup"><div class="wm-popup-btn" title="PopupMenuButton">⋮</div><div class="wm-popup-menu">${rows || '<div class="wm-popup-item">Menu items</div>'}</div><div class="wm-popup-note">menu shown open</div></div>`;
      }
      case 'TextSpan': case 'WidgetSpan': return this.renderSpan(w);

      default: {
        // generic fallbacks: named.child → children → first positional widget → placeholder
        if (/^[A-Z][A-Za-z0-9_]*$/.test(name) && /(Page|Screen|View|App|Home|Form|Card|Button|Switch|Tile|Dialog|Sheet|Panel|Drawer)$/i.test(name)) {
          const note = `${name} is defined outside this snippet, so this shows its place in the navigation tree.`;
          return `<div class="wm-page-stub"><div class="wm-page-stub-bar">${esc(name)}</div><div class="wm-page-stub-body">${esc(note)}</div></div>`;
        }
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
    // `renderer` keeps the live instance cache (State objects), interaction/input
    // registries and effect logs so the page can drive the preview interactively.
    return Object.assign({}, res, { phone: res.html, renderer: r });
  };
  WM.renderSource = function (code, opts) {
    return WM.render(code, opts);
  };
  WM.WIDGETS = ['Scaffold', 'MaterialApp', 'AppBar', 'Text', 'Container', 'Row', 'Column', 'Center', 'Padding', 'Expanded', 'Stack', 'Positioned', 'ListView', 'ListTile', 'Card', 'ElevatedButton', 'FilledButton', 'OutlinedButton', 'TextButton', 'FloatingActionButton', 'Icon', 'TextField', 'TextFormField', 'Form', 'Image', 'RichText', 'SafeArea', 'FutureBuilder', 'CheckboxListTile', 'SwitchListTile', 'Slider', 'BottomNavigationBar'];
})(typeof window !== 'undefined' ? window : globalThis);
