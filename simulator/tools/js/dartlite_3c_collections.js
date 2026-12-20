/* ==========================================================================
   DartLite — part 3c: List, Map and Set members
   ========================================================================== */
(function (root) {
  'use strict';
  const DL = root.__DL;
  const {
    Dbl, DMap, DSet, DartError, Instance, DClass, DFunction, DFuture, Builtin, Namespace, Signal, SIG,
    typeOf, isDoubleVal, numVal, isNum, mkNum, formatDouble, dartToString, isTruthy,
  } = DL;
  const Interp = DL.Interp;
  const proto = Interp.prototype;
  const bi = (fn, name) => new Builtin(fn, name);

  // ---------------------------------------------------------------------
  // Shared helpers
  // ---------------------------------------------------------------------
  proto.listEnsureMutable = function (arr) {
    if (this.constObjs.has(arr)) throw new DartError('UnsupportedError', 'Cannot modify an unmodifiable list');
  };
  proto.listEnsureGrowable = function (arr, message) {
    this.listEnsureMutable(arr);
    if (this.fixedLists.has(arr)) throw new DartError('UnsupportedError', message || 'Cannot add to a fixed-length list');
  };
  proto.listCheckIndex = function (arr, i, allowEnd) {
    i = numVal(i);
    if (!Number.isInteger(i)) throw new DartError('RangeError', 'Invalid value: index must be an int');
    const max = allowEnd ? arr.length : arr.length - 1;
    if (i < 0 || i > max) throw new DartError('RangeError', `Invalid value: ${i} (index must be in 0..${max})`);
    return i;
  };
  proto.listDartSort = async function (arr, cmp, ctx) {
    // async insertion sort — lists in the notes are small, and Dart comparators can call closures
    const less = async (a, b) => {
      if (cmp) {
        const r = await this.callValue(cmp, { pos: [a, b], named: {} }, ctx || {});
        return numVal(r) < 0;
      }
      if (isNum(a) && isNum(b)) return numVal(a) < numVal(b);
      if (typeof a === 'string' && typeof b === 'string') return a < b;
      throw new DartError('TypeError', `The operator '<' isn't defined for '${typeOf(a)}' and '${typeOf(b)}'`);
    };
    for (let i = 1; i < arr.length; i++) {
      const x = arr[i];
      let j = i - 1;
      while (j >= 0 && await less(x, arr[j])) { arr[j + 1] = arr[j]; j--; }
      arr[j + 1] = x;
    }
  };
  proto.iterableToArray = function (v) { return this.toArray(v); };
  proto.callIter = async function (fn, args, ctx) {
    return await this.resolveMaybe(await this.callValue(fn, { pos: args, named: {} }, ctx || {}));
  };

  // ---------------------------------------------------------------------
  // List
  // ---------------------------------------------------------------------
  proto.getListMember = function (arr, name, opts) {
    const self = this;
    const call = (ctx) => ctx;
    switch (name) {
      case 'length': return arr.length;
      case 'isEmpty': return arr.length === 0;
      case 'isNotEmpty': return arr.length > 0;
      case 'first':
        if (!arr.length) throw new DartError('StateError', 'No element');
        return arr[0];
      case 'last':
        if (!arr.length) throw new DartError('StateError', 'No element');
        return arr[arr.length - 1];
      case 'single':
        if (arr.length !== 1) throw new DartError('StateError', arr.length === 0 ? 'No element' : 'Too many elements');
        return arr[0];
      case 'reversed': {
        const r = arr.slice().reverse();
        r.__reversed = true;
        return r;
      }
      case 'runtimeType': return new Namespace('List<' + (arr.length ? typeOf(arr[0]) : 'dynamic') + '>', () => undefined);
      case 'hashCode': return 0;
      case 'add': return bi((a) => {
        self.listEnsureGrowable(arr, 'Cannot add to a fixed-length list');
        arr.push(a.pos[0]);
        return null;
      }, 'add');
      case 'addAll': return bi((a) => {
        self.listEnsureGrowable(arr, 'Cannot add to a fixed-length list');
        for (const x of self.toArray(a.pos[0])) arr.push(x);
        return null;
      }, 'addAll');
      case 'insert': return bi((a) => {
        self.listEnsureGrowable(arr, 'Cannot add to a fixed-length list');
        const i = numVal(a.pos[0]);
        if (i < 0 || i > arr.length) throw new DartError('RangeError', `Invalid value: ${i} (index must be in 0..${arr.length})`);
        arr.splice(i, 0, a.pos[1]);
        return null;
      }, 'insert');
      case 'insertAll': return bi((a) => {
        self.listEnsureGrowable(arr, 'Cannot add to a fixed-length list');
        const i = numVal(a.pos[0]);
        if (i < 0 || i > arr.length) throw new DartError('RangeError', `Invalid value: ${i} (index must be in 0..${arr.length})`);
        arr.splice(i, 0, ...self.toArray(a.pos[1]));
        return null;
      }, 'insertAll');
      case 'remove': return bi((a) => {
        self.listEnsureGrowable(arr, 'Cannot remove from a fixed-length list');
        const i = arr.findIndex(x => self.valuesEqual(x, a.pos[0]));
        if (i < 0) return false;
        arr.splice(i, 1);
        return true;
      }, 'remove');
      case 'removeAt': return bi((a) => {
        self.listEnsureGrowable(arr, 'Cannot remove from a fixed-length list');
        const i = self.listCheckIndex(arr, a.pos[0], false);
        return arr.splice(i, 1)[0];
      }, 'removeAt');
      case 'removeLast': return bi(() => {
        self.listEnsureGrowable(arr, 'Cannot remove from a fixed-length list');
        if (!arr.length) throw new DartError('RangeError', 'No element');
        return arr.pop();
      }, 'removeLast');
      case 'removeWhere': return bi(async (a, _i, ctx) => {
        self.listEnsureGrowable(arr, 'Cannot remove from a fixed-length list');
        await self.removeWhereAsync(arr, a.pos[0], ctx);
        return null;
      }, 'removeWhere');
      case 'retainWhere': return bi(async (a, _i, ctx) => {
        self.listEnsureGrowable(arr, 'Cannot remove from a fixed-length list');
        const keep = [];
        for (const x of arr.slice()) if ((await self.callIter(a.pos[0], [x], ctx)) === true) keep.push(x);
        arr.length = 0; arr.push(...keep);
        return null;
      }, 'retainWhere');
      case 'clear': return bi(() => { self.listEnsureGrowable(arr, 'Cannot clear a fixed-length list'); arr.length = 0; return null; }, 'clear');
      case 'contains': return bi((a) => arr.some(x => self.valuesEqual(x, a.pos[0])), 'contains');
      case 'indexOf': return bi((a) => {
        for (let i = 0; i < arr.length; i++) if (self.valuesEqual(arr[i], a.pos[0])) return i;
        return -1;
      }, 'indexOf');
      case 'lastIndexOf': return bi((a) => {
        for (let i = arr.length - 1; i >= 0; i--) if (self.valuesEqual(arr[i], a.pos[0])) return i;
        return -1;
      }, 'lastIndexOf');
      case 'indexWhere': return bi(async (a, _i, ctx) => {
        const start = a.pos.length > 1 ? numVal(a.pos[1]) : 0;
        for (let i = start; i < arr.length; i++) if ((await self.callIter(a.pos[0], [arr[i]], ctx)) === true) return i;
        return -1;
      }, 'indexWhere');
      case 'lastIndexWhere': return bi(async (a, _i, ctx) => {
        const start = a.pos.length > 1 ? numVal(a.pos[1]) : arr.length - 1;
        for (let i = Math.min(start, arr.length - 1); i >= 0; i--) if ((await self.callIter(a.pos[0], [arr[i]], ctx)) === true) return i;
        return -1;
      }, 'lastIndexWhere');
      case 'any': return bi(async (a, _i, ctx) => {
        for (const x of arr.slice()) if ((await self.callIter(a.pos[0], [x], ctx)) === true) return true;
        return false;
      }, 'any');
      case 'every': return bi(async (a, _i, ctx) => {
        for (const x of arr.slice()) if ((await self.callIter(a.pos[0], [x], ctx)) !== true) return false;
        return true;
      }, 'every');
      case 'where': return bi(async (a, _i, ctx) => {
        const out = [];
        for (const x of arr.slice()) if ((await self.callIter(a.pos[0], [x], ctx)) === true) out.push(x);
        return out;
      }, 'where');
      case 'whereType': return bi(() => arr.slice(), 'whereType');
      case 'firstWhere': return bi(async (a, _i, ctx) => {
        for (const x of arr.slice()) if ((await self.callIter(a.pos[0], [x], ctx)) === true) return x;
        const oe = a.named && a.named.orElse;
        if (oe) return await self.callIter(oe, [], ctx);
        throw new DartError('StateError', 'Bad state: No element');
      }, 'firstWhere');
      case 'lastWhere': return bi(async (a, _i, ctx) => {
        for (let i = arr.length - 1; i >= 0; i--) if ((await self.callIter(a.pos[0], [arr[i]], ctx)) === true) return arr[i];
        const oe = a.named && a.named.orElse;
        if (oe) return await self.callIter(oe, [], ctx);
        throw new DartError('StateError', 'Bad state: No element');
      }, 'lastWhere');
      case 'singleWhere': return bi(async (a, _i, ctx) => {
        let found = null, n = 0;
        for (const x of arr.slice()) if ((await self.callIter(a.pos[0], [x], ctx)) === true) { found = x; n++; }
        if (n === 1) return found;
        const oe = a.named && a.named.orElse;
        if (n === 0 && oe) return await self.callIter(oe, [], ctx);
        throw new DartError('StateError', n === 0 ? 'Bad state: No element' : 'Bad state: Too many elements');
      }, 'singleWhere');
      case 'map': return bi(async (a, _i, ctx) => {
        const out = [];
        for (const x of arr.slice()) out.push(await self.callIter(a.pos[0], [x], ctx));
        return out;
      }, 'map');
      case 'expand': return bi(async (a, _i, ctx) => {
        const out = [];
        for (const x of arr.slice()) {
          const r = await self.callIter(a.pos[0], [x], ctx);
          for (const y of self.toArray(r)) out.push(y);
        }
        return out;
      }, 'expand');
      case 'forEach': return bi(async (a, _i, ctx) => {
        for (const x of arr.slice()) await self.callIter(a.pos[0], [x], ctx);
        return null;
      }, 'forEach');
      case 'fold': return bi(async (a, _i, ctx) => {
        let acc = a.pos[0];
        for (const x of arr.slice()) acc = await self.callIter(a.pos[1], [acc, x], ctx);
        return acc;
      }, 'fold');
      case 'reduce': return bi(async (a, _i, ctx) => {
        if (!arr.length) throw new DartError('StateError', 'No element');
        let acc = arr[0];
        for (let i = 1; i < arr.length; i++) acc = await self.callIter(a.pos[0], [acc, arr[i]], ctx);
        return acc;
      }, 'reduce');
      case 'take': return bi((a) => arr.slice(0, Math.max(0, numVal(a.pos[0]))), 'take');
      case 'takeWhile': return bi(async (a, _i, ctx) => {
        const out = [];
        for (const x of arr.slice()) { if ((await self.callIter(a.pos[0], [x], ctx)) !== true) break; out.push(x); }
        return out;
      }, 'takeWhile');
      case 'skip': return bi((a) => arr.slice(Math.max(0, numVal(a.pos[0]))), 'skip');
      case 'skipWhile': return bi(async (a, _i, ctx) => {
        let i = 0;
        while (i < arr.length && (await self.callIter(a.pos[0], [arr[i]], ctx)) === true) i++;
        return arr.slice(i);
      }, 'skipWhile');
      case 'toList': return bi((a) => {
        const out = arr.slice();
        if (a.named && a.named.growable === false) self.fixedLists.add(out);
        return out;
      }, 'toList');
      case 'toSet': return bi(() => new DSet(arr.slice()), 'toSet');
      case 'join': return bi(async (a) => {
        const sep = a.pos.length ? String(a.pos[0]) : '';
        const parts = [];
        for (const x of arr.slice()) parts.push(await self.stringify(x));
        return parts.join(sep);
      }, 'join');
      case 'sort': return bi(async (a, _i, ctx) => {
        self.listEnsureMutable(arr);
        await self.listDartSort(arr, a.pos[0] || null, ctx);
        return null;
      }, 'sort');
      case 'sublist': return bi((a) => {
        const s = numVal(a.pos[0]); const e = a.pos.length > 1 ? numVal(a.pos[1]) : arr.length;
        if (s < 0 || e > arr.length || s > e) throw new DartError('RangeError', `Invalid value: ${s}..${e}`);
        return arr.slice(s, e);
      }, 'sublist');
      case 'elementAt': return bi((a) => arr[self.listCheckIndex(arr, a.pos[0], false)], 'elementAt');
      case 'getRange': return bi((a) => {
        const s = numVal(a.pos[0]), e = numVal(a.pos[1]);
        if (s < 0 || e > arr.length || s > e) throw new DartError('RangeError', `Invalid value: ${s}..${e}`);
        return arr.slice(s, e);
      }, 'getRange');
      case 'asMap': return bi(() => {
        const m = new DMap();
        arr.forEach((v, i) => m.map.set('d:' + i, v));
        return m;
      }, 'asMap');
      case 'followedBy': return bi((a) => arr.concat(self.toArray(a.pos[0])), 'followedBy');
      case 'cast': return bi(() => arr.slice(), 'cast');
      case 'setAll': return bi((a) => {
        self.listEnsureMutable(arr);
        const i = numVal(a.pos[0]);
        const vals = self.toArray(a.pos[1]);
        if (i < 0 || i + vals.length > arr.length) throw new DartError('RangeError', 'Invalid value: range');
        vals.forEach((v, k) => { arr[i + k] = v; });
        return null;
      }, 'setAll');
      case 'replaceRange': return bi((a) => {
        self.listEnsureMutable(arr);
        const s = numVal(a.pos[0]), e = numVal(a.pos[1]);
        if (s < 0 || e > arr.length || s > e) throw new DartError('RangeError', `Invalid value: ${s}..${e}`);
        const repl = self.toArray(a.pos[2]);
        if (self.fixedLists.has(arr) && repl.length !== e - s) throw new DartError('UnsupportedError', repl.length > e - s ? 'Cannot add to a fixed-length list' : 'Cannot remove from a fixed-length list');
        arr.splice(s, e - s, ...repl);
        return null;
      }, 'replaceRange');
      case 'fillRange': return bi((a) => {
        self.listEnsureMutable(arr);
        const s = numVal(a.pos[0]), e = a.pos.length > 2 ? numVal(a.pos[1]) : arr.length;
        const v = a.pos.length > 2 ? a.pos[2] : a.pos[1];
        if (s < 0 || e > arr.length || s > e) throw new DartError('RangeError', `Invalid value: ${s}..${e}`);
        for (let i = s; i < e; i++) arr[i] = v;
        return null;
      }, 'fillRange');
      case 'containsAll': return bi((a) => {
        const it = self.toArray(a.pos[0]);
        return it.every(x => arr.some(y => self.valuesEqual(x, y)));
      }, 'containsAll');
      case 'shuffle': return bi(() => {
        self.listEnsureMutable(arr);
        for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
        return null;
      }, 'shuffle');
      case 'toString': return bi(() => dartToString(arr), 'toString');
      default:
        throw new DartError('NoSuchMethodError', opts && opts.forCall ? `The method '${name}' isn't defined for the class 'List'.` : `The getter '${name}' isn't defined for the class 'List'.`);
    }
  };
  proto.removeWhereAsync = async function (arr, pred, ctx) {
    const keep = [];
    for (const x of arr.slice()) if ((await this.callIter(pred, [x], ctx)) !== true) keep.push(x);
    arr.length = 0; arr.push(...keep);
    return null;
  };

  // ---------------------------------------------------------------------
  // Map
  // ---------------------------------------------------------------------
  proto.getMapMember = function (m, name, opts) {
    const self = this;
    switch (name) {
      case 'length': return m.size;
      case 'isEmpty': return m.size === 0;
      case 'isNotEmpty': return m.size > 0;
      case 'keys': return Array.from(m.map.keys()).map(k => DL.parseMapKey(k));
      case 'values': return Array.from(m.map.values());
      case 'entries': return Array.from(m.map.entries()).map(([k, v]) => ({ __entry: true, key: k, value: v }));
      case 'runtimeType': return new Namespace('Map', () => undefined);
      case 'hashCode': return 0;
      case 'containsKey': return bi((a) => m.has(a.pos[0]), 'containsKey');
      case 'containsValue': return bi((a) => Array.from(m.map.values()).some(v => self.valuesEqual(v, a.pos[0])), 'containsValue');
      case 'putIfAbsent': return bi(async (a, _i, ctx) => {
        const k = a.pos[0];
        if (m.has(k)) return m.get(k);
        self.mapEnsureMutable(m);
        const v = await self.callIter(a.pos[1], [], ctx);
        m.set(k, v);
        return v;
      }, 'putIfAbsent');
      case 'remove': return bi((a) => {
        self.mapEnsureMutable(m);
        return m.delete(a.pos[0]);
      }, 'remove');
      case 'addAll': return bi((a) => {
        self.mapEnsureMutable(m);
        const o = a.pos[0];
        if (o instanceof DMap) for (const [k, v] of o.map) m.map.set(k, v);
        else throw new DartError('TypeError', 'Map.addAll expects a Map');
        return null;
      }, 'addAll');
      case 'forEach': return bi(async (a, _i, ctx) => {
        for (const [k, v] of Array.from(m.map.entries())) await self.callIter(a.pos[0], [DL.parseMapKey(k), v], ctx);
        return null;
      }, 'forEach');
      case 'map': return bi(async (a, _i, ctx) => {
        const out = new DMap();
        for (const [k, v] of Array.from(m.map.entries())) {
          const e = await self.callIter(a.pos[0], [DL.parseMapKey(k), v], ctx);
          if (e && e.__entry) out.set(DL.parseMapKey(e.key), e.value);
        }
        return out;
      }, 'map');
      case 'update': return bi(async (a, _i, ctx) => {
        const k = a.pos[0];
        if (m.has(k)) {
          const nv = await self.callIter(a.pos[1], [m.get(k)], ctx);
          m.set(k, nv);
          return nv;
        }
        const ia = a.named && a.named.ifAbsent;
        if (ia) { const nv = await self.callIter(ia, [], ctx); m.set(k, nv); return nv; }
        throw new DartError('ArgumentError', `Key not in map: ${dartToString(k)}`);
      }, 'update');
      case 'updateAll': return bi(async (a, _i, ctx) => {
        for (const [k, v] of Array.from(m.map.entries())) m.set(DL.parseMapKey(k), await self.callIter(a.pos[0], [DL.parseMapKey(k), v], ctx));
        return null;
      }, 'updateAll');
      case 'clear': return bi(() => { self.mapEnsureMutable(m); m.map.clear(); return null; }, 'clear');
      case 'cast': return bi(() => { const o = new DMap(); for (const [k, v] of m.map) o.map.set(k, v); return o; }, 'cast');
      case 'toString': return bi(() => dartToString(m), 'toString');
      default:
        throw new DartError('NoSuchMethodError', opts && opts.forCall ? `The method '${name}' isn't defined for the class 'Map'.` : `The getter '${name}' isn't defined for the class 'Map'.`);
    }
  };
  proto.mapEnsureMutable = function (m) {
    if (this.constObjs.has(m)) throw new DartError('UnsupportedError', 'Cannot modify an unmodifiable map');
  };

  // ---------------------------------------------------------------------
  // Set
  // ---------------------------------------------------------------------
  proto.getSetMember = function (s, name, opts) {
    const self = this;
    const vals = () => s.valuesList();
    const other = (a) => {
      const o = a.pos[0];
      if (o instanceof DSet) return o.valuesList();
      return self.toArray(o);
    };
    switch (name) {
      case 'length': return s.size;
      case 'isEmpty': return s.size === 0;
      case 'isNotEmpty': return s.size > 0;
      case 'first':
        if (!s.size) throw new DartError('StateError', 'No element');
        return vals()[0];
      case 'last':
        if (!s.size) throw new DartError('StateError', 'No element');
        return vals()[s.size - 1];
      case 'single':
        if (s.size !== 1) throw new DartError('StateError', s.size === 0 ? 'No element' : 'Too many elements');
        return vals()[0];
      case 'iterator': return vals();
      case 'runtimeType': return new Namespace('Set', () => undefined);
      case 'hashCode': return 0;
      case 'add': return bi((a) => { s.add(a.pos[0]); return true; }, 'add');
      case 'addAll': return bi((a) => { for (const x of self.toArray(a.pos[0])) s.add(x); return null; }, 'addAll');
      case 'remove': return bi((a) => s.delete(a.pos[0]), 'remove');
      case 'removeAll': return bi((a) => { for (const x of other(a)) s.delete(x); return null; }, 'removeAll');
      case 'retainAll': return bi((a) => {
        const keep = new DSet(other(a));
        for (const x of vals()) if (!keep.has(x)) s.delete(x);
        return null;
      }, 'retainAll');
      case 'removeWhere': return bi(async (a, _i, ctx) => {
        for (const x of vals()) if ((await self.callIter(a.pos[0], [x], ctx)) === true) s.delete(x);
        return null;
      }, 'removeWhere');
      case 'retainWhere': return bi(async (a, _i, ctx) => {
        for (const x of vals()) if ((await self.callIter(a.pos[0], [x], ctx)) !== true) s.delete(x);
        return null;
      }, 'retainWhere');
      case 'contains': return bi((a) => s.has(a.pos[0]), 'contains');
      case 'containsAll': return bi((a) => other(a).every(x => s.has(x)), 'containsAll');
      case 'lookup': return bi((a) => s.has(a.pos[0]) ? a.pos[0] : null, 'lookup');
      case 'clear': return bi(() => { s.map.clear(); return null; }, 'clear');
      case 'union': return bi((a) => new DSet(vals().concat(other(a))), 'union');
      case 'intersection': return bi((a) => { const o = new DSet(other(a)); return new DSet(vals().filter(x => o.has(x))); }, 'intersection');
      case 'difference': return bi((a) => { const o = new DSet(other(a)); return new DSet(vals().filter(x => !o.has(x))); }, 'difference');
      case 'toList': return bi((a) => { const out = vals(); if (a && a.named && a.named.growable === false) self.constObjs.add(out); return out; }, 'toList');
      case 'toSet': return bi(() => new DSet(vals()), 'toSet');
      case 'forEach': return bi(async (a, _i, ctx) => { for (const x of vals().slice()) await self.callIter(a.pos[0], [x], ctx); return null; }, 'forEach');
      case 'map': return bi(async (a, _i, ctx) => { const out = []; for (const x of vals().slice()) out.push(await self.callIter(a.pos[0], [x], ctx)); return out; }, 'map');
      case 'where': return bi(async (a, _i, ctx) => { const out = []; for (const x of vals().slice()) if ((await self.callIter(a.pos[0], [x], ctx)) === true) out.push(x); return out; }, 'where');
      case 'any': return bi(async (a, _i, ctx) => { for (const x of vals().slice()) if ((await self.callIter(a.pos[0], [x], ctx)) === true) return true; return false; }, 'any');
      case 'every': return bi(async (a, _i, ctx) => { for (const x of vals().slice()) if ((await self.callIter(a.pos[0], [x], ctx)) !== true) return false; return true; }, 'every');
      case 'cast': return bi(() => new DSet(vals()), 'cast');
      case 'toString': return bi(() => dartToString(s), 'toString');
      default:
        throw new DartError('NoSuchMethodError', opts && opts.forCall ? `The method '${name}' isn't defined for the class 'Set'.` : `The getter '${name}' isn't defined for the class 'Set'.`);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
