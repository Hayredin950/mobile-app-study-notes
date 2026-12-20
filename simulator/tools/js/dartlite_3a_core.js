/* ==========================================================================
   DartLite — part 3a: interpreter core (control flow, functions, classes)
   ========================================================================== */
(function (root) {
  'use strict';
  const DL = root.__DL;
  const {
    Dbl, DMap, DSet, DartError, Instance, DClass, DFunction, DFuture, Builtin, Namespace, Signal, SIG, Env,
    typeOf, isDoubleVal, numVal, isNum, mkNum, formatDouble, dartToString, isTruthy, parseDart, parseDartExpr,
  } = DL;

  class Interp {
    constructor(opts) {
      opts = opts || {};
      this.opts = opts;
      this.globals = new Env(null);
      this.classes = new Map();
      this.extensions = [];
      this.lines = [];
      this.pending = 0;
      this.steps = 0;
      this.maxSteps = opts.maxSteps || 200000;
      this.scaleDen = opts.timeScale || 25;
      this.constObjs = new WeakSet();
      this.fixedLists = new WeakSet();
      this.fatal = null;
      this.uncaught = [];
      this.installBuiltins();
    }

    // ---------------- logging / results ----------------
    log(text, type) { this.lines.push({ type: type || 'out', text: String(text) }); }
    result(ok, error) {
      return {
        ok: !!ok,
        lines: this.lines.slice(),
        output: this.lines.map(l => l.text).join('\n'),
        error: error || null,
      };
    }
    tick(n) {
      this.steps += (n || 1);
      if (this.steps > this.maxSteps) throw new DartError('Error', 'Execution stopped: too many steps (possible infinite loop)');
    }
    describeError(e) {
      if (e instanceof DartError) return e.toString();
      if (e instanceof Error) {
        if (e.isSyntax) return 'Syntax error: ' + e.message;
        return e.message || String(e);
      }
      if (e && e.__isInstance) return (e.klass.name + ': ' + dartToString(e));
      return dartToString(e);
    }
    onAsyncError(e) { this.uncaught.push(e); }
    async stringify(v) {
      if (v instanceof Instance && !v.klass.enumValues) {
        const m = this.findMethod(v.klass, 'toString');
        if (m && !m.isDefaultToString) {
          const r = await this.callDFunction(new DFunction(Object.assign({}, m, { self: v })), { pos: [], named: {} }, {});
          const s = await this.resolveMaybe(r);
          return typeof s === 'string' ? s : dartToString(s);
        }
        return dartToString(v);
      }
      if (Array.isArray(v)) {
        if (v.__reversed) return '(' + (await Promise.all(v.slice().reverse().map(x => this.stringify(x)))).join(', ') + ')';
        const parts = [];
        for (const x of v) parts.push(await this.stringify(x));
        return '[' + parts.join(', ') + ']';
      }
      if (v instanceof DMap) {
        const parts = [];
        for (const [k, val] of v.map.entries()) parts.push(await this.stringify(DL.parseMapKey(k)) + ': ' + await this.stringify(val));
        return '{' + parts.join(', ') + '}';
      }
      if (v instanceof DSet) {
        const parts = [];
        for (const x of v.valuesList()) parts.push(await this.stringify(x));
        return '{' + parts.join(', ') + '}';
      }
      if (v && v.__entry) return `MapEntry(${await this.stringify(DL.parseMapKey(v.key))}: ${await this.stringify(v.value)})`;
      return dartToString(v);
    }
    async resolveMaybe(v) { return (v instanceof DFuture) ? await v.promise : v; }

    // ---------------- builtin namespaces ----------------
    installBuiltins() {
      const self = this;
      const bi = (fn, name) => new Builtin(fn, name);
      const errCtor = (type) => bi((args) => {
        const msg = args.pos.length ? (typeof args.pos[0] === 'string' ? args.pos[0] : dartToString(args.pos[0])) : '';
        return new DartError(type, msg);
      }, type);

      this.globals.define('print', bi(async (args) => {
        const parts = [];
        for (const a of args.pos) parts.push(await self.stringify(a));
        self.log(parts.join(' '), 'out');
        return null;
      }, 'print'));
      this.globals.define('identical', bi((args) => {
        const a = args.pos[0], b = args.pos[1];
        if (isNum(a) && isNum(b)) return numVal(a) === numVal(b);
        return a === b;
      }, 'identical'));
      this.globals.define('max', bi((args) => {
        const a = args.pos[0], b = args.pos[1];
        const dbl = isDoubleVal(a) || isDoubleVal(b);
        return mkNum(Math.max(numVal(a), numVal(b)), dbl);
      }, 'max'));
      this.globals.define('min', bi((args) => {
        const a = args.pos[0], b = args.pos[1];
        const dbl = isDoubleVal(a) || isDoubleVal(b);
        return mkNum(Math.min(numVal(a), numVal(b)), dbl);
      }, 'min'));
      this.globals.define('sqrt', bi((args) => new Dbl(Math.sqrt(numVal(args.pos[0]))), 'sqrt'));
      this.globals.define('pow', bi((args) => {
        const r = Math.pow(numVal(args.pos[0]), numVal(args.pos[1]));
        return Number.isInteger(r) && args.pos[0] instanceof Dbl === false && args.pos[1] instanceof Dbl === false && numVal(args.pos[1]) >= 0 ? r : new Dbl(r);
      }, 'pow'));

      // ---- int ----
      this.globals.define('int', new Namespace('int', (name) => {
        if (name === 'parse') return bi((args) => self.intParse(args.pos[0], args.named), 'int.parse');
        if (name === 'tryParse') return bi((args) => { try { return self.intParse(args.pos[0], args.named); } catch (e) { return null; } }, 'int.tryParse');
        return undefined;
      }));
      this.globals.define('double', new Namespace('double', (name) => {
        if (name === 'parse') return bi((args) => self.doubleParse(args.pos[0]), 'double.parse');
        if (name === 'tryParse') return bi((args) => { try { return self.doubleParse(args.pos[0]); } catch (e) { return null; } }, 'double.tryParse');
        if (name === 'infinity') return new Dbl(Infinity);
        if (name === 'negativeInfinity') return new Dbl(-Infinity);
        if (name === 'nan') return new Dbl(NaN);
        if (name === 'maxFinite') return new Dbl(Number.MAX_VALUE);
        return undefined;
      }));
      this.globals.define('num', new Namespace('num', (name) => {
        if (name === 'parse') return bi((args) => { const s = String(args.pos[0]).trim(); return /^[+-]?\d+$/.test(s) ? parseInt(s, 10) : new Dbl(parseFloat(s)); }, 'num.parse');
        if (name === 'tryParse') return bi((args) => { try { const s = String(args.pos[0]).trim(); if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return null; return /^[+-]?\d+$/.test(s) ? parseInt(s, 10) : new Dbl(parseFloat(s)); } catch (e) { return null; } }, 'num.tryParse');
        return undefined;
      }));
      this.globals.define('String', new Namespace('String', (name) => {
        if (name === 'fromCharCode') return bi((args) => String.fromCharCode(numVal(args.pos[0])));
        if (name === 'fromCharCodes') return bi((args) => {
          let arr = args.pos[0];
          if (arr instanceof DSet) arr = arr.valuesList();
          if (Array.isArray(arr)) return String.fromCodePoint.apply(String, arr.map(numVal));
          return '';
        });
        if (name === 'fromEnvironment') return bi((args) => args.named.fallbackValue !== undefined ? args.named.fallbackValue : null);
        return undefined;
      }));
      this.globals.define('Runes', bi((args) => {
        const s = String(args.pos[0] === undefined ? '' : args.pos[0]);
        const arr = Array.from(s).map(ch => ch.codePointAt(0));
        arr.toString = function () { return '(' + this.join(', ') + ')'; };
        return arr;
      }, 'Runes'));
      this.globals.define('List', new Namespace('List', (name) => {
        if (name === 'filled') return bi((args) => {
          const n = numVal(args.pos[0]); const val = args.pos.length > 1 ? args.pos[1] : null;
          const growable = args.named.growable === true;
          const arr = new Array(n).fill(val);
          if (!growable) self.fixedLists.add(arr);
          return arr;
        });
        if (name === 'generate') return bi(async (args) => {
          const n = numVal(args.pos[0]); const fn = args.pos[1]; const arr = [];
          for (let i = 0; i < n; i++) arr.push(await self.resolveMaybe(await self.callValue(fn, { pos: [i], named: {} }, {})));
          return arr;
        });
        if (name === 'unmodifiable') return bi((args) => {
          const arr = self.toArray(args.pos[0]).slice(); self.constObjs.add(arr); return arr;
        });
        if (name === 'from') return bi((args) => self.toArray(args.pos[0]).slice());
        if (name === 'of') return bi((args) => new Array(numVal(args.pos[0])).fill(null));
        return undefined;
      }));
      this.globals.define('Map', new Namespace('Map', (name) => {
        if (name === 'from') return bi(async (args) => {
          const m = new DMap();
          const src = args.pos[0];
          if (src instanceof DMap) { for (const [k, v] of src.map.entries()) { const kv = await self.resolveMaybe(await self.callValue(args.pos[1], { pos: [DL.parseMapKey(k), v], named: {} }, {})); const arr = self.toArray(kv); m.set(arr[0], arr.length > 1 ? arr[1] : null); } }
          return m;
        });
        if (name === 'of') return bi(() => new DMap());
        if (name === 'unmodifiable') return bi((args) => { const m = new DMap(); if (args.pos[0] instanceof DMap) for (const [k, v] of args.pos[0].map) m.map.set(k, v); self.constObjs.add(m); return m; });
        if (name === 'fromIterable') return bi(async (args) => {
          const m = new DMap(); const iter = self.toArray(args.pos[0]);
          for (const el of iter) { const kv = self.toArray(await self.resolveMaybe(await self.callValue(args.pos[1], { pos: [el], named: {} }, {}))); m.set(kv[0], kv.length > 1 ? kv[1] : el); }
          return m;
        });
        if (name === 'fromIterables') return bi((args) => {
          const keys = self.toArray(args.pos[0]), vals = self.toArray(args.pos[1]); const m = new DMap();
          keys.forEach((k, i) => m.set(k, vals[i] === undefined ? null : vals[i])); return m;
        });
        return undefined;
      }));
      this.globals.define('Set', new Namespace('Set', (name) => {
        if (name === 'from') return bi((args) => new DSet(self.toArray(args.pos[0])));
        if (name === 'of') return bi(() => new DSet());
        if (name === 'identity') return bi(() => new DSet());
        return undefined;
      }));
      this.globals.define('Future', new Namespace('Future', (name) => {
        if (name === 'value') return bi((args) => new DFuture(Promise.resolve(self.resolveMaybe(args.pos[0])), 'Future<dynamic>'), 'Future.value');
        if (name === 'error') return bi((args) => {
          const f = new DFuture(Promise.reject(args.pos[0]), 'Future<dynamic>');
          f.promise.catch((e) => { setTimeout(() => { if (!f.handled) self.onAsyncError(e); }, 0); });
          return f;
        }, 'Future.error');
        if (name === 'delayed') return bi((args) => {
          const dur = args.pos[0]; const comp = args.pos[1];
          const ms = dur && dur.__duration ? dur.ms : 0;
          const fut = new DFuture(new Promise((resolve, reject) => {
            self.scheduleTimer(async () => {
              try {
                let v = null;
                if (comp) v = await self.resolveMaybe(await self.callValue(comp, { pos: [], named: {} }, {}));
                resolve(v);
              } catch (e) { reject(e); }
            }, ms);
          }), 'Future<dynamic>');
          fut.promise.catch((e) => { setTimeout(() => { if (!fut.handled) self.onAsyncError(e); }, 0); });
          return fut;
        }, 'Future.delayed');
        if (name === 'microtask') return bi((args) => new DFuture(Promise.resolve().then(async () => await self.resolveMaybe(await self.callValue(args.pos[0], { pos: [], named: {} }, {}))), 'Future<dynamic>'), 'Future.microtask');
        if (name === 'sync') return bi((args) => { try { return new DFuture(Promise.resolve(self.callValue(args.pos[0], { pos: [], named: {} }, {})), 'Future<dynamic>'); } catch (e) { return new DFuture(Promise.reject(e), 'Future<dynamic>'); } });
        if (name === 'wait') return bi((args) => {
          const arr = self.toArray(args.pos[0]);
          const all = arr.map(x => x instanceof DFuture ? x.promise.then(v => { if (x) x.handled = true; return v; }) : Promise.resolve(x));
          return new DFuture(Promise.all(all), 'Future<List<dynamic>>');
        }, 'Future.wait');
        return undefined;
      }));
      // Future(...) as a callable constructor
      const futureNs = this.globals.get('Future');
      futureNs.callable = bi((args) => {
        const comp = args.pos[0];
        return new DFuture(new Promise((resolve, reject) => {
          self.scheduleTimer(async () => { try { resolve(await self.resolveMaybe(await self.callValue(comp, { pos: [], named: {} }, {}))); } catch (e) { reject(e); } }, 0);
        }), 'Future<dynamic>');
      }, 'Future');

      this.globals.define('Duration', new Namespace('Duration', () => undefined));
      this.globals.get('Duration').callable = bi((args) => {
        const n = args.named;
        let ms = 0;
        if (n.days !== undefined) ms += numVal(n.days) * 86400000;
        if (n.hours !== undefined) ms += numVal(n.hours) * 3600000;
        if (n.minutes !== undefined) ms += numVal(n.minutes) * 60000;
        if (n.seconds !== undefined) ms += numVal(n.seconds) * 1000;
        if (n.milliseconds !== undefined) ms += numVal(n.milliseconds);
        if (n.microseconds !== undefined) ms += numVal(n.microseconds) / 1000;
        if (args.pos.length) ms += numVal(args.pos[0]);
        return { __duration: true, ms };
      }, 'Duration');

      this.globals.define('DateTime', new Namespace('DateTime', (name) => {
        if (name === 'now') return bi(() => ({ __datetime: new Date().toISOString().replace('T', ' ').slice(0, 23), year: new Date().getFullYear() }));
        return undefined;
      }));
      this.globals.get('DateTime').callable = bi((args) => {
        const d = new Date(numVal(args.pos[0]), numVal(args.pos[1] || 1) - 1, numVal(args.pos[2] || 1));
        d.year = d.getFullYear(); d.month = d.getMonth() + 1; d.day = d.getDate();
        return { __datetime: d.toISOString().replace('T', ' ').slice(0, 19), __dateObj: d };
      }, 'DateTime');

      this.globals.define('MapEntry', bi((args) => ({ __entry: true, key: DL.canon(args.pos[0]), value: args.pos[1] }), 'MapEntry'));
      // exception types
      for (const t of ['Exception', 'FormatException', 'StateError', 'ArgumentError', 'RangeError', 'UnsupportedError', 'NoSuchMethodError', 'TypeError', 'AssertionError', 'Error', 'StackTrace']) {
        this.globals.define(t, errCtor(t));
      }
      // dart:convert json
      const jsonNs = new Namespace('json', (name) => {
        if (name === 'encode') return bi((args) => JSON.stringify(self.toPlain(args.pos[0])));
        if (name === 'decode') return bi((args) => {
          try { return self.fromPlain(JSON.parse(String(args.pos[0]))); }
          catch (e) { throw new DartError('FormatException', 'Unexpected character (at character 1)'); }
        });
        return undefined;
      });
      this.globals.define('json', jsonNs);
      const mathNs = new Namespace('math', (name) => {
        if (name === 'max') return this.globals.get('max');
        if (name === 'min') return this.globals.get('min');
        if (name === 'sqrt') return this.globals.get('sqrt');
        if (name === 'pow') return this.globals.get('pow');
        if (name === 'pi') return new Dbl(Math.PI);
        if (name === 'Random') return bi((args) => ({ __random: true, nextInt: (m) => Math.floor(Math.random() * numVal(m)) }), 'Random');
        if (name === 'sin') return bi((a) => new Dbl(Math.sin(numVal(a.pos[0]))));
        if (name === 'cos') return bi((a) => new Dbl(Math.cos(numVal(a.pos[0]))));
        return undefined;
      });
      this.globals.define('math', mathNs);
    }

    toPlain(v) {
      if (v instanceof DMap) { const o = {}; for (const [k, val] of v.map) o[parseMapKey(k)] = this.toPlain(val); return o; }
      if (v instanceof DSet) return v.valuesList().map(x => this.toPlain(x));
      if (Array.isArray(v)) return v.map(x => this.toPlain(x));
      if (v instanceof Dbl) return v.value;
      if (v instanceof Instance) { const o = {}; for (const [k, val] of v.fields) if (k !== '__enum') o[k] = this.toPlain(val); return o; }
      return v;
    }
    fromPlain(v) {
      if (Array.isArray(v)) return v.map(x => this.fromPlain(x));
      if (v && typeof v === 'object') { const m = new DMap(); for (const k of Object.keys(v)) m.map.set(k, this.fromPlain(v[k])); return m; }
      return v;
    }
    intParse(v, named) {
      const s = String(v === null || v === undefined ? '' : dartToString2(v)).trim();
      const radix = named && named.radix !== undefined ? numVal(named.radix) : 10;
      if (radix === 10) { if (!/^[+-]?\d+$/.test(s)) throw new DartError('FormatException', `Invalid radix-10 number`); return parseInt(s, 10); }
      const n = parseInt(s, radix);
      if (Number.isNaN(n) || !/^[+-]?[0-9a-zA-Z]+$/.test(s)) throw new DartError('FormatException', `Invalid radix-${radix} number`);
      return n;
    }
    doubleParse(v) {
      const s = String(v === null || v === undefined ? '' : dartToString2(v)).trim();
      if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) throw new DartError('FormatException', 'Invalid double literal');
      return new Dbl(parseFloat(s));
    }
    toArray(v, what) {
      if (v === null || v === undefined) throw new DartError('NoSuchMethodError', `The method 'toList' isn't defined for the class 'Null'`);
      if (Array.isArray(v)) return v;
      if (v instanceof DSet) return v.valuesList();
      if (v instanceof DMap) return Array.from(v.map.keys()).map(parseKey);
      if (v && v.__reversed) return v.items.slice();
      if (typeof v === 'string') return Array.from(v);
      if (v instanceof DFuture) throw new DartError('Error', 'Cannot iterate a Future without await');
      throw new DartError('NoSuchMethodError', `Value is not iterable (${what || 'expected a List, Set or Map'})`);
    }
    scheduleTimer(fn, ms) {
      this.pending++;
      const delay = Math.max(0, Math.round((ms || 0) / this.scaleDen));
      setTimeout(async () => {
        try { await fn(); } catch (e) { this.onAsyncError(e); } finally { this.pending--; }
      }, delay);
    }
    async waitForPending() {
      await new Promise(r => setTimeout(r, 0));
      const start = Date.now();
      while ((this.pending > 0 || this.uncaught.length) && Date.now() - start < 4000) {
        if (this.uncaught.length) {
          const e = this.uncaught.shift();
          const d = this.describeError(e);
          this.log('Uncaught ' + d, 'err');
          this.fatal = d; this.okFlag = false;
        }
        await new Promise(r => setTimeout(r, 2));
      }
    }

    // ---------------- top-level run ----------------
    async run(src) {
      this.lines = []; this.fatal = null; this.uncaught = []; this.okFlag = true;
      let ast;
      try { ast = parseDart(src); }
      catch (e) {
        const msg = 'Syntax error: ' + e.message;
        this.log(msg, 'err');
        return this.result(false, msg);
      }
      try {
        await this.execute(ast);
        await this.waitForPending();
      } catch (e) {
        const d = this.describeError(e);
        this.log('Uncaught ' + d, 'err');
        this.fatal = d; this.okFlag = false;
      }
      await this.waitForPending();
      if (this.fatal) this.okFlag = false;
      return this.result(this.okFlag, this.fatal);
    }

    async execute(program) {
      const items = program.items || [];
      // 1. hoist type declarations
      for (const it of items) {
        if (it.kind === 'class' || it.kind === 'mixin' || it.kind === 'mixinclass' || it.kind === 'enum') {
          const dc = new DClass(it);
          this.classes.set(it.name, dc);
        }
      }
      for (const it of items) {
        if (it.kind === 'extension') {
          this.extensions.push(it);
        }
      }
      // 2. build classes (super, mixins, members)
      for (const [, dc] of this.classes) this.buildClass(dc);
      // 3. enum values
      for (const it of items) {
        if (it.kind === 'enum') {
          const dc = this.classes.get(it.name);
          const vals = [];
          it.values.forEach((vname, idx) => {
            const inst = new Instance(dc);
            inst.fields.set('name', vname); inst.fields.set('index', idx); inst.fields.set('__enum', true);
            vals.push(inst);
          });
          dc.enumValues = vals;
          dc.enumByName = new Map(it.values.map((n, i) => [n, vals[i]]));
        }
      }
      // 4. static field initializers
      for (const [, dc] of this.classes) {
        for (const [name, f] of dc.staticFields) {
          if (f.init) {
            const ctx = { self: dc, klass: dc };
            dc.staticFields.set(name, { value: await this.evalExpr(f.init, new Env(this.globals), ctx), isFinal: f.isFinal, isConst: f.isConst });
          } else if (!('value' in f)) {
            dc.staticFields.set(name, { value: null, isFinal: f.isFinal, isConst: f.isConst });
          }
        }
      }
      // 5. top-level functions
      for (const it of items) {
        if (it.kind === 'function') {
          this.globals.define(it.name, this.makeFunction(it, this.globals), 'final');
        }
      }
      // 6. variables and implicit statements, in source order
      for (const it of items) {
        if (it.kind) continue; // declarations already handled
        if (it.type === 'VarDecl') await this.execStmt(it, this.globals, { self: null, klass: null });
        else if (it.type) {
          const res = await this.execStmt(it, this.globals, { self: null, klass: null });
          if (res instanceof Signal) break;
        }
      }
      // 7. main
      const mainFn = this.globals.get('main');
      if (mainFn instanceof DFunction) {
        const res = await this.callDFunction(mainFn, { pos: [], named: {} }, {});
        if (res instanceof DFuture) { res.handled = true; await res.promise; }
      }
    }

    makeFunction(node, env, self, klass) {
      return new DFunction({
        name: node.name, params: node.params || [], body: node.body, isAsync: !!node.isAsync,
        env: env || this.globals, self: self === undefined ? null : self, klass: klass || null,
        retType: node.retType || null, arrow: !!node.isArrow,
      });
    }
    futureLabel(fn) {
      const rt = fn.retType;
      if (rt && rt.base === 'Future') return `Future<${(rt.args && rt.args[0]) || 'dynamic'}>`;
      return 'Future<dynamic>';
    }

    buildClass(dc) {
      const ast = dc.ast;
      if (ast.kind === 'enum') return;
      if (dc._built) return;
      dc._built = true;
      dc.superClass = ast.superName ? (this.classes.get(ast.superName) || null) : null;
      if (dc.superClass) this.buildClass(dc.superClass);
      dc.mixins = (ast.mixins || []).map(n => this.classes.get(n)).filter(Boolean);
      for (const m of dc.mixins) this.buildClass(m);
      // inherit methods
      const addMembers = (src) => {
        for (const [n, f] of src.methods) dc.methods.set(n, f);
        for (const [n, f] of src.getters) dc.getters.set(n, f);
        for (const [n, f] of src.setters) dc.setters.set(n, f);
        for (const f of src.instanceFields) dc.instanceFields.push(f);
      };
      if (dc.superClass) addMembers(dc.superClass);
      for (const m of dc.mixins) addMembers(m);
      // own members
      for (const mem of (ast.members || [])) {
        if (mem.kind === 'field') {
          for (const f of mem.fields) {
            if (mem.isStatic) {
              dc.staticFields.set(f.name, { init: f.init, isFinal: mem.isFinal, isConst: mem.isConst });
            } else {
              dc.instanceFields.push({ name: f.name, init: f.init, klass: dc, isFinal: mem.isFinal });
            }
          }
        } else if (mem.kind === 'ctor') {
          dc.ctors.set(mem.name || '', mem);
        } else if (mem.kind === 'method') {
          const fn = this.makeFunction(mem, this.globals, null, dc);
          if (mem.isStatic) {
            dc.staticMethods.set(mem.name, fn);
          } else if (mem.isGetter) {
            dc.getters.set(mem.name, fn);
          } else if (mem.isSetter) {
            dc.setters.set(mem.name, fn);
          } else {
            dc.methods.set(mem.name, fn);
          }
        }
      }
    }
    findMethod(dc, name) {
      if (dc.methods.has(name)) return dc.methods.get(name);
      return null;
    }

    // ---------------- classes: instantiate ----------------
    async instantiate(dc, args, ctorName) {
      const inst = new Instance(dc);
      if (dc.enumValues) return inst;
      await this.constructInto(inst, dc, args || { pos: [], named: {} }, ctorName || '', false);
      return inst;
    }
    async constructInto(inst, dc, args, ctorName, isSuper) {
      const ctor = dc.ctors.get(ctorName || '');
      if (!ctor) {
        if (ctorName) {
          if (dc.superClass) return this.constructInto(inst, dc.superClass, args, ctorName, true);
          throw new DartError('NoSuchMethodError', `The method '${dc.name}.${ctorName}' isn't defined`);
        }
        if (dc.superClass) await this.constructInto(inst, dc.superClass, { pos: [], named: {} }, '', false);
        await this.initFields(inst, dc, new Env(this.globals), { self: inst, klass: dc });
        return;
      }
      const env = new Env(this.globals);
      const ctx = { self: inst, klass: dc };
      this.bindParams(ctor.params, args, env, ctx);
      let superCalled = false;
      if (ctor.inits) {
        for (const init of ctor.inits) {
          if (init.kind === 'super') {
            superCalled = true;
            if (dc.superClass) {
              const sargs = await this.evalArgs(init.args, env, ctx);
              await this.constructInto(inst, dc.superClass, sargs, '', true);
            }
          } else if (init.kind === 'this') {
            // redirecting constructor
            superCalled = true;
            const targs = await this.evalArgs(init.args, env, ctx);
            await this.constructInto(inst, dc, targs, '', false);
          } else if (init.kind === 'field') {
            inst.fields.set(init.name, await this.evalExpr(init.expr, env, ctx));
          }
        }
      }
      if (!superCalled && dc.superClass) await this.constructInto(inst, dc.superClass, { pos: [], named: {} }, '', false);
      await this.initFields(inst, dc, env, ctx);
      for (const p of ctor.params) if (p.thisField) inst.fields.set(p.name, env.get(p.name));
      if (ctor.body) {
        await this.execBlock(ctor.body, new Env(env), ctx);
      }
    }
    async initFields(inst, dc, env, ctx) {
      for (const f of dc.instanceFields) {
        if (f.klass !== dc) continue;
        if (inst.fields.has(f.name)) continue;
        if (f.init) inst.fields.set(f.name, await this.evalExpr(f.init, env, ctx));
        else inst.fields.set(f.name, null);
      }
    }

    bindParams(params, args, env, ctx) {
      args = args || { pos: [], named: {} };
      const pos = args.pos || []; const named = args.named || {};
      let pi = 0;
      for (const p of params || []) {
        let val;
        if (p.mode === 'named') {
          if (Object.prototype.hasOwnProperty.call(named, p.name)) val = named[p.name];
          else if (p.default) val = this.evalExpr(p.default, env, ctx);
          else if (p.required) throw new DartError('ArgumentError', `Required named parameter '${p.name}' is missing`);
          else val = null;
        } else {
          if (pi < pos.length) val = pos[pi++];
          else if (p.default) val = this.evalExpr(p.default, env, ctx);
          else if (p.mode === 'req') throw new DartError('ArgumentError', `Too few positional arguments: at least ${params.filter(q => q.mode === 'req').length} required, but ${pos.length} given`);
          else val = null;
        }
        env.define(p.name, val, 'var');
      }
    }

    callDFunction(fn, args, ctx) {
      const env = new Env(fn.env || this.globals);
      const c = { self: fn.self !== undefined && fn.self !== null ? fn.self : (ctx && ctx.self) || null, klass: fn.klass || null };
      this.bindParams(fn.params, args, env, c);
      let p;
      try {
        p = this.execFuncBody(fn, env, c);
      } catch (e) { p = Promise.reject(e); }
      if (fn.isAsync) {
        const fut = new DFuture(p, this.futureLabel(fn));
        const self = this;
        fut.promise.catch((e) => { setTimeout(() => { if (!fut.handled) self.onAsyncError(e); }, 0); });
        return fut;
      }
      return p;
    }
    async callValue(fn, args, ctx) {
      if (fn instanceof DFunction) {
        const r = this.callDFunction(fn, args || { pos: [], named: {} }, ctx || {});
        return r;
      }
      if (fn instanceof Builtin) {
        return await fn.fn(args || { pos: [], named: {} }, this, ctx || {});
      }
      if (fn instanceof Namespace && fn.callable) {
        return await fn.callable.fn(args || { pos: [], named: {} }, this, ctx || {});
      }
      if (fn instanceof DClass) {
        // constructor tear-off / call
        return await this.instantiate(fn, args || { pos: [], named: {} }, '');
      }
      if (fn instanceof Instance) {
        const m = this.findMethod(fn.klass, 'call');
        if (m) return await this.callValue(new DFunction(Object.assign({}, m, { self: fn })), args || { pos: [], named: {} }, ctx || {});
      }
      throw new DartError('NoSuchMethodError', `The expression doesn't evaluate to a function, so it can't be invoked.`);
    }
    async execFuncBody(fn, env, ctx) {
      const body = fn.body;
      if (!body) return null;
      if (body.type === 'Block') {
        const res = await this.execBlock(body, env, ctx);
        if (res instanceof Signal && res.sig === SIG.RETURN) return res.value;
        return null;
      }
      return null;
    }

    async evalArgs(argNodes, env, ctx) {
      const out = { pos: [], named: {} };
      for (const a of argNodes || []) {
        const v = await this.evalExpr(a.value, env, ctx);
        if (a.name) out.named[a.name] = v; else out.pos.push(v);
      }
      return out;
    }

    // ---------------- statements ----------------
    async execBlock(block, env, ctx) {
      for (const st of block.stmts || []) {
        const res = await this.execStmt(st, env, ctx);
        if (res instanceof Signal) return res;
      }
      return null;
    }

    async execStmt(node, env, ctx) {
      if (!node) return null;
      this.tick();
      switch (node.type) {
        case 'Block': return await this.execBlock(node, new Env(env), ctx);
        case 'Empty': return null;
        case 'ExprStmt': await this.evalExpr(node.expr, env, ctx); return null;
        case 'VarDecl': {
          for (const d of node.decls) {
            let val = null;
            if (d.init) {
              val = await this.evalExpr(d.init, env, ctx);
              if (node.isConst || d.init.isConst) this.markConst(val);
            }
            // re-declaring a top-level function? no
            env.define(d.name, val, node.isConst ? 'const' : node.isFinal ? 'final' : 'var');
          }
          return null;
        }
        case 'FuncDecl': {
          env.define(node.fn.name, this.makeFunction(node.fn, env, ctx.self, ctx.klass), 'final');
          return null;
        }
        case 'If': {
          const c = await this.evalExpr(node.cond, env, ctx);
          if (!(c === true)) {
            if (c === false || c === null) { if (node.alt) return await this.execStmt(node.alt, env, ctx); return null; }
            throw new DartError('TypeError', `Conditions must have a static type of 'bool'.`);
          }
          return await this.execStmt(node.then, env, ctx);
        }
        case 'For': {
          const fenv = new Env(env);
          if (node.init) { const r = await this.execStmt(node.init, fenv, ctx); if (r instanceof Signal) return r; }
          let guard = 0;
          while (true) {
            this.tick();
            if (++guard > 200000) throw new DartError('Error', 'Execution stopped: loop ran too many times');
            if (node.cond) {
              const c = await this.evalExpr(node.cond, fenv, ctx);
              if (!(c === true)) break;
            }
            const res = await this.execStmt(node.body, fenv, ctx);
            if (res instanceof Signal) {
              if (res.sig === SIG.BREAK) break;
              if (res.sig === SIG.RETURN) return res;
            }
            for (const u of node.updates || []) await this.evalExpr(u, fenv, ctx);
          }
          return null;
        }
        case 'ForIn': {
          const it = await this.evalExpr(node.iterable, env, ctx);
          const arr = this.toArray(it, 'for-in');
          for (const item of arr.slice()) {
            this.tick();
            const ienv = new Env(env);
            ienv.define(node.name, item, node.isFinal ? 'final' : 'var');
            const res = await this.execStmt(node.body, ienv, ctx);
            if (res instanceof Signal) {
              if (res.sig === SIG.BREAK) break;
              if (res.sig === SIG.CONTINUE) continue;
              if (res.sig === SIG.RETURN) return res;
            }
          }
          return null;
        }
        case 'While': {
          let guard = 0;
          while (true) {
            this.tick();
            if (++guard > 200000) throw new DartError('Error', 'Execution stopped: loop ran too many times');
            const c = await this.evalExpr(node.cond, env, ctx);
            if (!(c === true)) break;
            const res = await this.execStmt(node.body, env, ctx);
            if (res instanceof Signal) {
              if (res.sig === SIG.BREAK) break;
              if (res.sig === SIG.CONTINUE) continue;
              if (res.sig === SIG.RETURN) return res;
            }
          }
          return null;
        }
        case 'DoWhile': {
          let guard = 0;
          while (true) {
            this.tick();
            if (++guard > 200000) throw new DartError('Error', 'Execution stopped: loop ran too many times');
            const res = await this.execStmt(node.body, env, ctx);
            if (res instanceof Signal) {
              if (res.sig === SIG.BREAK) break;
              if (res.sig === SIG.CONTINUE) { /* fall to cond */ }
              if (res.sig === SIG.RETURN) return res;
            }
            const c = await this.evalExpr(node.cond, env, ctx);
            if (!(c === true)) break;
          }
          return null;
        }
        case 'Return': {
          let v = null;
          if (node.expr) v = await this.evalExpr(node.expr, env, ctx);
          return new Signal(SIG.RETURN, v);
        }
        case 'Break': return new Signal(SIG.BREAK);
        case 'Continue': return new Signal(SIG.CONTINUE);
        case 'Switch': {
          const disc = await this.evalExpr(node.disc, env, ctx);
          for (const c of node.cases) {
            const matched = c.isDefault ? true : await this.matchPattern(c.pat, disc, env, ctx);
            if (!matched) continue;
            const cenv = new Env(env);
            for (const st of c.stmts) {
              const res = await this.execStmt(st, cenv, ctx);
              if (res instanceof Signal) return res;
            }
            break; // Dart does not fall through
          }
          return null;
        }
        case 'Try': {
          let res = null, err = null, handled = false;
          try { res = await this.execBlock(node.block, new Env(env), ctx); }
          catch (e) { err = e; }
          if (err !== null) {
            for (const c of node.catches) {
              if (this.errorMatches(err, c.type)) {
                handled = true;
                const cenv = new Env(env);
                if (c.name) cenv.define(c.name, err instanceof DartError ? err : err, 'final');
                if (c.name2) cenv.define(c.name2, { __stacktrace: true }, 'final');
                try { res = await this.execBlock(c.body, cenv, ctx); } catch (e2) { err = e2; handled = false; }
                break;
              }
            }
          }
          if (node.fin) {
            const fr = await this.execBlock(node.fin, new Env(env), ctx);
            if (fr instanceof Signal) return fr;
          }
          if (err !== null && !handled) throw err;
          return res;
        }
        case 'Throw': {
          const v = await this.evalExpr(node.expr, env, ctx);
          throw v;
        }
        case 'Yield': return null;
        default:
          throw new DartError('Error', `Unsupported statement: ${node.type}`);
      }
    }

    markConst(v) {
      if (v && typeof v === 'object' && (Array.isArray(v) || v instanceof DMap || v instanceof DSet)) this.constObjs.add(v);
    }
    errorMatches(err, typeName) {
      if (!typeName) return true;
      const n = typeName.split('.').pop();
      if (err instanceof DartError) {
        if (err.dartType === n) return true;
        if (n === 'Exception' && /Exception$/.test(err.dartType)) return true;
        if (n === 'Error' && /Error$/.test(err.dartType)) return true;
        return false;
      }
      if (err instanceof Instance) return err.klass.name === n || (n === 'Exception' || n === 'Object');
      return n === 'Object';
    }
    async matchPattern(pat, value, env, ctx) {
      if (!pat) return false;
      if (pat.type === 'Wildcard') return true;
      if (pat.type === 'RelPat') {
        const rhs = await this.evalExpr(pat.rhs, env, ctx);
        return this.compareOp(pat.op, value, rhs);
      }
      if (pat.type === 'ExprPat') {
        const v = await this.evalExpr(pat.expr, env, ctx);
        return this.valuesEqual(value, v);
      }
      return false;
    }
  }

  function dartToString2(v) {
    if (v === null || v === undefined) return '';
    if (v instanceof Dbl) return String(v.value);
    return String(v);
  }
  function parseKey(k) { return DL.canon ? (typeof k === 'string' && /^[dbs]:/.test(k) ? (k[0] === 'd' ? Number(k.slice(2)) : k[0] === 'b' ? k.slice(2) === 'true' : k.slice(2)) : k) : k; }

  DL.Interp = Interp;
  DL.helpers = { dartToString2, parseKey };
})(typeof window !== 'undefined' ? window : globalThis);
