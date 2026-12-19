/* ==========================================================================
   DartLite — part 2: runtime values & helpers
   ========================================================================== */
(function (root) {
  'use strict';
  const { parseDart, parseDartExpr, syntax } = root.__DartLiteParser || {};

  class Dbl {
    constructor(v) { this.value = Number(v); }
  }
  class DMap {
    constructor(entries) {
      this.map = new Map();
      if (entries) for (const [k, v] of entries) this.set(k, v);
    }
    get(k) { return this.map.has(canon(k)) ? this.map.get(canon(k)) : null; }
    set(k, v) { this.map.set(canon(k), v); return this; }
    has(k) { return this.map.has(canon(k)); }
    delete(k) { const c = canon(k); const had = this.map.has(c); const v = this.map.get(c); this.map.delete(c); return had ? (v === undefined ? null : v) : null; }
    get size() { return this.map.size; }
  }
  class DSet {
    constructor(values) { this.map = new Map(); if (values) for (const v of values) this.map.set(canon(v), v); }
    add(k) { this.map.set(canon(k), k); return this; }
    has(k) { return this.map.has(canon(k)); }
    delete(k) { const c = canon(k); const had = this.map.has(c); this.map.delete(c); return had; }
    get size() { return this.map.size; }
    valuesList() { return Array.from(this.map.values()); }
  }
  function canon(v) {
    // Dart equality for primitives; identity for objects
    if (v instanceof Dbl) return 'd:' + v.value;
    if (typeof v === 'number') return 'd:' + v;
    if (typeof v === 'string') return 's:' + v;
    if (typeof v === 'boolean') return 'b:' + v;
    if (v === null) return 'null';
    return v;
  }
  class DartError extends Error {
    constructor(type, message) { super(message || ''); this.dartType = type; this.isDart = true; }
    toString() { return this.message ? `${this.dartType}: ${this.message}` : this.dartType; }
  }
  class Instance {
    constructor(klass) { this.klass = klass; this.fields = new Map(); }
  }
  class DClass {
    constructor(ast) {
      this.ast = ast;
      this.name = ast.name;
      this.kind = ast.kind || 'class';
      this.superClass = null;
      this.mixins = [];
      this.methods = new Map();
      this.getters = new Map();
      this.setters = new Map();
      this.ctors = new Map();
      this.staticFields = new Map();
      this.staticMethods = new Map();
      this.instanceFields = [];
      this.enumValues = null;
    }
  }
  class DFunction {
    constructor(def) { Object.assign(this, def); this.__isDFunction = true; }
  }
  class DFuture {
    constructor(promise, typeLabel) {
      this.promise = Promise.resolve(promise);
      this.typeLabel = typeLabel || 'Future<dynamic>';
      this.__isDFuture = true;
    }
  }
  class Builtin {
    constructor(fn, name) { this.fn = fn; this.name = name || 'builtin'; this.__isBuiltin = true; }
  }
  class Namespace {
    constructor(name, getter) { this.name = name; this.getter = getter; this.__isNamespace = true; }
  }
  const SIG = { BREAK: Symbol('break'), CONTINUE: Symbol('continue'), RETURN: Symbol('return') };
  class Signal { constructor(sig, value) { this.sig = sig; this.value = value; } }

  class Env {
    constructor(parent) { this.parent = parent || null; this.vars = new Map(); }
    define(name, value, kind) { this.vars.set(name, { value, kind: kind || 'var' }); }
    lookup(name) { let e = this; while (e) { if (e.vars.has(name)) return e.vars.get(name); e = e.parent; } return null; }
    get(name) { const b = this.lookup(name); return b ? b.value : undefined; }
    has(name) { return !!this.lookup(name); }
    assign(name, value, ctx) {
      let e = this;
      while (e) {
        if (e.vars.has(name)) {
          const b = e.vars.get(name);
          if (b.kind === 'const') throw new DartError('Error', `Can't assign to const variable '${name}'`);
          if (b.kind === 'final') throw new DartError('Error', `Can't assign to final variable '${name}'`);
          b.value = value; return true;
        }
        e = e.parent;
      }
      return false;
    }
  }

  function typeOf(v) {
    if (v === null || v === undefined) return 'Null';
    if (v instanceof Dbl) return 'double';
    if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'double';
    if (typeof v === 'string') return 'String';
    if (typeof v === 'boolean') return 'bool';
    if (Array.isArray(v)) return 'List';
    if (v instanceof DMap) return 'Map';
    if (v instanceof DSet) return 'Set';
    if (v instanceof DFuture) return 'Future';
    if (v instanceof DFunction || v instanceof Builtin) return 'Function';
    if (v instanceof Instance) return v.klass.name;
    if (v instanceof DClass) return 'Type';
    if (v instanceof Namespace) return 'Type';
    if (v && v.__duration) return 'Duration';
    return 'Object';
  }
  function isDoubleVal(v) { return v instanceof Dbl || (typeof v === 'number' && !Number.isInteger(v)); }
  function numVal(v) { if (v instanceof Dbl) return v.value; if (typeof v === 'number') return v; return NaN; }
  function isNum(v) { return typeof v === 'number' || v instanceof Dbl; }
  function mkNum(n, dbl) { return dbl ? new Dbl(n) : (Number.isInteger(n) ? n : new Dbl(n)); }

  function formatDouble(n) {
    if (Number.isNaN(n)) return 'NaN';
    if (n === Infinity) return 'Infinity';
    if (n === -Infinity) return '-Infinity';
    if (Number.isInteger(n)) return (Object.is(n, -0) ? '-0.0' : n.toFixed(1));
    let s = String(n);
    if (s.includes('e')) {
      // Dart prints e.g. 1e+21; keep JS form
    }
    return s;
  }
  function dartToString(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'string') return v;
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (v instanceof Dbl) return formatDouble(v.value);
    if (typeof v === 'number') return String(v);
    if (v && v.__reversed) { const items = v.items || v; return '(' + Array.prototype.map.call(items, dartToString).join(', ') + ')'; }
    if (Array.isArray(v)) return '[' + v.map(dartToString).join(', ') + ']';
    if (v instanceof DMap) {
      const parts = [];
      for (const [k, val] of v.map.entries()) parts.push(dartToString(parseMapKey(k)) + ': ' + dartToString(val));
      return '{' + parts.join(', ') + '}';
    }
    if (v instanceof DSet) return '{' + v.valuesList().map(dartToString).join(', ') + '}';
    if (v instanceof DFuture) return `Instance of '${v.typeLabel}'`;
    if (v instanceof DFunction || v instanceof Builtin) return 'Closure: ' + (v.name || 'anonymous');
    if (v instanceof DClass) return `Type: ${v.name}`;
    if (v instanceof Namespace) return `Type: ${v.name}`;
    if (v instanceof Instance) {
      if (v.klass.enumValues) return `${v.klass.name}.${v.fields.get('name')}`;
      return `Instance of '${v.klass.name}'`;
    }
    if (v && v.__duration) {
      const ms = v.ms;
      if (ms === 0) return '0:00:00.000000';
      if (ms < 1000) return `0:00:00.${String(ms).padStart(3, '0')}000`;
      const s = ms / 1000;
      return `0:00:${String(Math.floor(s)).padStart(2, '0')}.${String(Math.round((s % 1) * 1000)).padStart(3, '0')}000`;
    }
    if (v && v.__datetime) return v.__datetime;
    if (v && v.__exception) return v.toString();
    return String(v);
  }
  function parseMapKey(k) {
    if (typeof k === 'string' && /^[dbs]:/.test(k)) {
      if (k[0] === 'd') return Number(k.slice(2));
      if (k[0] === 'b') return k.slice(2) === 'true';
      return k.slice(2);
    }
    return k;
  }

  function isTruthy(v) { return v === true; }

  root.__DL = {
    Dbl, DMap, DSet, DartError, Instance, DClass, DFunction, DFuture, Builtin, Namespace, Signal, SIG, Env,
    typeOf, isDoubleVal, numVal, isNum, mkNum, formatDouble, dartToString, isTruthy, canon, parseMapKey, parseDart, parseDartExpr, syntax,
  };
})(typeof window !== 'undefined' ? window : globalThis);
