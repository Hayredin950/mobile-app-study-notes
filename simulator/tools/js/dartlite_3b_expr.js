/* ==========================================================================
   DartLite — part 3b: expressions, operators, member access
   ========================================================================== */
(function (root) {
  'use strict';
  const DL = root.__DL;
  const {
    Dbl, DMap, DSet, DartError, Instance, DClass, DFunction, DFuture, Builtin, Namespace, Signal, SIG,
    typeOf, isDoubleVal, numVal, isNum, mkNum, formatDouble, dartToString, isTruthy, parseDartExpr,
  } = DL;
  const Interp = DL.Interp;
  const proto = Interp.prototype;
  const bi = (fn, name) => new Builtin(fn, name);

  // =====================================================================
  // Expressions
  // =====================================================================
  proto.evalExpr = async function (node, env, ctx) {
    if (!node) return null;
    this.tick();
    switch (node.type) {
      case 'Num': return node.isDouble ? new Dbl(node.value) : node.value;
      case 'Bool': return node.value;
      case 'Null': return null;
      case 'This': return ctx.self;
      case 'Paren': return await this.evalExpr(node.expr, env, ctx);
      case 'Str': return await this.evalString(node, env, ctx);
      case 'Ident': return await this.evalIdent(node.name, env, ctx);
      case 'ListLit': {
        const arr = [];
        for (const el of node.elems) await this.evalCollectionElement(el, arr, env, ctx);
        if (node.isConst) this.markConst(arr);
        return arr;
      }
      case 'SetLit': {
        const set = new DSet();
        const tmp = [];
        for (const el of node.elems) await this.evalCollectionElement(el, tmp, env, ctx);
        for (const v of tmp) set.add(v);
        if (node.isConst) this.markConst(set);
        return set;
      }
      case 'MapLit': {
        const m = new DMap();
        for (const entry of node.entries) {
          if (entry.kind === 'spread') {
            const sp = await this.evalExpr(entry.expr, env, ctx);
            if (sp instanceof DMap) for (const [k, v] of sp.map) m.map.set(k, v);
            else throw new DartError('TypeError', 'Spread in a map literal must be a Map');
          } else if (entry.kind === 'if') {
            const c = await this.evalExpr(entry.cond, env, ctx);
            const sel = c === true ? entry.then : entry.alt;
            if (sel) await this.addMapEntry(m, sel, env, ctx);
          } else if (entry.kind === 'forin') {
            const it = await this.evalExpr(entry.iterable, env, ctx);
            for (const item of this.toArray(it)) {
              const ienv = new (DL.Env)(env); ienv.define(entry.name, item, 'final');
              await this.addMapEntry(m, entry.entry, ienv, ctx);
            }
          } else {
            await this.addMapEntry(m, entry, env, ctx);
          }
        }
        if (node.isConst) this.markConst(m);
        return m;
      }
      case 'Lambda': return new DFunction({
        name: '<anonymous>', params: node.params, body: node.body, isAsync: !!node.isAsync,
        env, self: ctx.self, klass: null, arrow: !!node.arrow,
      });
      case 'Unary': return await this.evalUnary(node, env, ctx);
      case 'Postfix': {
        const old = await this.evalExpr(node.arg, env, ctx);
        const nv = this.arith(node.op === '--' ? '-' : '+', old, 1);
        await this.assignTarget(node.arg, nv, env, ctx);
        return old;
      }
      case 'Binary': {
        if (node.op === '&&') {
          const l = await this.evalExpr(node.left, env, ctx);
          this.expectBool(l, '&&');
          if (!l) return false;
          const r = await this.evalExpr(node.right, env, ctx);
          this.expectBool(r, '&&');
          return !!r;
        }
        if (node.op === '||') {
          const l = await this.evalExpr(node.left, env, ctx);
          this.expectBool(l, '||');
          if (l) return true;
          const r = await this.evalExpr(node.right, env, ctx);
          this.expectBool(r, '||');
          return !!r;
        }
        if (node.op === '??') {
          const l = await this.evalExpr(node.left, env, ctx);
          return (l === null || l === undefined) ? await this.evalExpr(node.right, env, ctx) : l;
        }
        const l = await this.evalExpr(node.left, env, ctx);
        const r = await this.evalExpr(node.right, env, ctx);
        return await this.applyBinary(node.op, l, r);
      }
      case 'Cond': {
        const c = await this.evalExpr(node.cond, env, ctx);
        this.expectBool(c, '?:');
        return c ? await this.evalExpr(node.then, env, ctx) : await this.evalExpr(node.alt, env, ctx);
      }
      case 'Assign': return await this.evalAssign(node, env, ctx);
      case 'Await': {
        let v = await this.evalExpr(node.expr, env, ctx);
        if (v instanceof DFuture) { v.handled = true; v = await v.promise; }
        else v = await Promise.resolve(v);
        return v;
      }
      case 'ThrowExpr': { const v = await this.evalExpr(node.expr, env, ctx); throw v; }
      case 'Is': {
        const v = await this.evalExpr(node.expr, env, ctx);
        const ok = this.isType(v, node.testType);
        return node.negate ? !ok : ok;
      }
      case 'As': {
        const v = await this.evalExpr(node.expr, env, ctx);
        if (v === null && node.testType && node.testType.nullable) return null;
        return v;
      }
      case 'NonNull': {
        const v = await this.evalExpr(node.expr, env, ctx);
        if (v === null || v === undefined) throw new DartError('TypeError', 'Null check operator used on a null value');
        return v;
      }
      case 'Member': {
        if (node.obj.type === 'Super') {
          let k = ctx.self && ctx.self.klass ? ctx.self.klass.superClass : null;
          while (k) {
            if (k.getters.has(node.name)) {
              const fn = new DFunction(Object.assign({}, k.getters.get(node.name), { self: ctx.self }));
              return await this.callValue(fn, { pos: [], named: {} }, ctx);
            }
            if (k.methods.has(node.name)) {
              return new DFunction(Object.assign({}, k.methods.get(node.name), { self: ctx.self }));
            }
            k = k.superClass;
          }
          throw new DartError('NoSuchMethodError', `The getter 'super.${node.name}' isn't defined.`);
        }
        const obj = await this.evalExpr(node.obj, env, ctx);
        if (obj === null || obj === undefined) {
          if (node.nullAware) return null;
          throw new DartError('NoSuchMethodError', `The property '${node.name}' can't be unconditionally accessed because the receiver can be 'null'.`);
        }
        return await this.getMember(obj, node.name, ctx, { forCall: false });
      }
      case 'Index': {
        const obj = await this.evalExpr(node.obj, env, ctx);
        if (obj === null || obj === undefined) {
          if (node.nullAware) return null;
          throw new DartError('NoSuchMethodError', 'The [] operator was called on null.');
        }
        const idx = await this.evalExpr(node.index, env, ctx);
        return this.getIndex(obj, idx);
      }
      case 'Call': return await this.evalCall(node, env, ctx);
      case 'Cascade': {
        const target = await this.evalExpr(node.target, env, ctx);
        for (const sec of node.sections) {
          if (sec.kind === 'prop') { await this.getMember(target, sec.name, ctx, {}); }
          else if (sec.kind === 'call') {
            const args = await this.evalArgs(sec.args, env, ctx);
            const m = await this.getMember(target, sec.name, ctx, { forCall: true });
            await this.callValue(m, args, ctx);
          } else if (sec.kind === 'assign') {
            let val;
            if (sec.op === '=') val = await this.evalExpr(sec.value, env, ctx);
            else {
              const old = await this.getMember(target, sec.name, ctx, {});
              const rhs = await this.evalExpr(sec.value, env, ctx);
              val = sec.op === '??=' ? (old === null ? rhs : old) : await this.applyBinary(sec.op.slice(0, -1), old, rhs);
            }
            await this.setProperty(target, sec.name, val, ctx);
          } else if (sec.kind === 'index') {
            const idx = await this.evalExpr(sec.index, env, ctx);
            if (sec.op === '=') { const val = await this.evalExpr(sec.value, env, ctx); await this.setIndex(target, idx, val); }
          }
        }
        return target;
      }
      case 'SwitchExpr': {
        const disc = await this.evalExpr(node.disc, env, ctx);
        for (const c of node.cases) {
          if (await this.matchPattern(c.pat, disc, env, ctx)) return await this.evalExpr(c.value, env, ctx);
        }
        throw new DartError('StateError', 'No case matched in switch expression');
      }
      case 'Seq': { let v = null; for (const e of node.exprs) v = await this.evalExpr(e, env, ctx); return v; }
      case 'FuncDecl': return null;
      default:
        throw new DartError('Error', `Unsupported expression: ${node.type}`);
    }
  };

  proto.expectBool = function (v, op) {
    if (typeof v !== 'boolean') throw new DartError('TypeError', `The operands of '${op}' must be bool, not ${typeOf(v)}`);
  };

  proto.evalIdent = async function (name, env, ctx) {
    const b = env.lookup(name);
    if (b) return b.value;
    if (this.globals.has(name)) return this.globals.get(name);
    if (this.classes.has(name)) return this.classes.get(name);
    if (ctx && ctx.self instanceof Instance) {
      try { return await this.getInstanceMember(ctx.self, name, ctx, { forCall: true }); }
      catch (e) { /* fall through to Undefined name */ }
    }
    throw new DartError('Error', `Undefined name '${name}'`);
  };

  proto.addMapEntry = async function (m, entry, env, ctx) {
    const k = await this.evalExpr(entry.key, env, ctx);
    const v = await this.evalExpr(entry.value, env, ctx);
    m.set(k, v);
  };

  proto.evalCollectionElement = async function (el, arr, env, ctx) {
    if (el.kind === 'expr') { arr.push(await this.evalExpr(el.expr, env, ctx)); }
    else if (el.kind === 'spread') {
      const v = await this.evalExpr(el.expr, env, ctx);
      if (v === null || v === undefined) { if (el.nullAware) return; throw new DartError('TypeError', "Spread element can't be null"); }
      for (const x of this.toArray(v)) arr.push(x);
    } else if (el.kind === 'if') {
      const c = await this.evalExpr(el.cond, env, ctx);
      if (c === true) await this.evalCollectionElement(el.then, arr, env, ctx);
      else if (el.alt) await this.evalCollectionElement(el.alt, arr, env, ctx);
    } else if (el.kind === 'forin') {
      const it = await this.evalExpr(el.iterable, env, ctx);
      for (const item of this.toArray(it)) {
        const ienv = new (DL.Env)(env); ienv.define(el.name, item, 'final');
        await this.evalCollectionElement(el.body, arr, ienv, ctx);
      }
    } else if (el.kind === 'for') {
      const fenv = new (DL.Env)(env);
      if (el.init) await this.execStmt(el.init, fenv, ctx);
      let guard = 0;
      while (true) {
        this.tick();
        if (++guard > 100000) throw new DartError('Error', 'Collection-for loop ran too many times');
        if (el.cond) { const c = await this.evalExpr(el.cond, fenv, ctx); if (c !== true) break; }
        await this.evalCollectionElement(el.body, arr, fenv, ctx);
        for (const u of el.updates) await this.evalExpr(u, fenv, ctx);
      }
    }
  };

  // ---------------------------------------------------------------------
  // Strings (with interpolation and escapes)
  // ---------------------------------------------------------------------
  proto.evalString = async function (node, env, ctx) {
    let out = '';
    for (const part of node.parts || []) out += await this.expandString(part.raw, !!part.rawString, env, ctx);
    return out;
  };
  proto.expandString = async function (raw, isRaw, env, ctx) {
    let out = '';
    let i = 0;
    const n = raw.length;
    while (i < n) {
      const c = raw[i];
      if (!isRaw && c === '\\') {
        const nx = raw[i + 1];
        i += 2;
        if (nx === 'n') out += '\n';
        else if (nx === 't') out += '\t';
        else if (nx === 'r') out += '\r';
        else if (nx === 'b') out += '\b';
        else if (nx === 'f') out += '\f';
        else if (nx === 'v') out += '\v';
        else if (nx === '$') out += '$';
        else if (nx === "'") out += "'";
        else if (nx === '"') out += '"';
        else if (nx === '\\') out += '\\';
        else if (nx === 'u') {
          if (raw[i] === '{') { const end = raw.indexOf('}', i); const code = parseInt(raw.slice(i + 1, end), 16); out += String.fromCodePoint(code); i = end + 1; }
          else { out += String.fromCharCode(parseInt(raw.substr(i, 4), 16)); i += 4; }
        } else if (nx === 'x') { out += String.fromCharCode(parseInt(raw.substr(i, 2), 16)); i += 2; }
        else out += nx;
        continue;
      }
      if (!isRaw && c === '$') {
        if (raw[i + 1] === '{') {
          let depth = 0, j = i + 1;
          while (j < n) {
            if (raw[j] === '{') depth++;
            else if (raw[j] === '}') { depth--; if (depth === 0) break; }
            else if (raw[j] === "'" || raw[j] === '"') {
              const q = raw[j]; j++;
              while (j < n) { if (raw[j] === '\\') { j += 2; continue; } if (raw[j] === q) break; if (raw[j] === '$' && raw[j + 1] === '{') { /* nested */ } j++; }
            }
            j++;
          }
          const exprSrc = raw.slice(i + 2, j);
          let val;
          try {
            const ast = parseDartExpr(exprSrc);
            val = await this.evalExpr(ast, env, ctx);
          } catch (e) {
            if (e && e.isSyntax) throw e;
            throw e;
          }
          out += await this.stringify(val);
          i = j + 1;
          continue;
        }
        const m = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(raw.slice(i + 1));
        if (m) {
          const val = await this.evalIdent(m[0], env, ctx);
          out += await this.stringify(val);
          i += 1 + m[0].length;
          continue;
        }
      }
      out += c; i++;
    }
    return out;
  };

  // ---------------------------------------------------------------------
  // Operators
  // ---------------------------------------------------------------------
  proto.evalUnary = async function (node, env, ctx) {
    if (node.op === '++' || node.op === '--') {
      const old = await this.evalExpr(node.arg, env, ctx);
      const nv = this.arith(node.op === '++' ? '+' : '-', old, 1);
      await this.assignTarget(node.arg, nv, env, ctx);
      return nv;
    }
    const v = await this.evalExpr(node.arg, env, ctx);
    if (node.op === '-') {
      if (v instanceof Dbl) return new Dbl(-v.value);
      if (typeof v === 'number') return -v;
      throw new DartError('TypeError', `The unary '-' operator isn't defined for '${typeOf(v)}'`);
    }
    if (node.op === '!') { if (typeof v !== 'boolean') throw new DartError('TypeError', "The '!' operator requires a bool"); return !v; }
    if (node.op === '~') { if (isNum(v)) return ~numVal(v) | 0; throw new DartError('TypeError', `The unary '~' operator isn't defined for '${typeOf(v)}'`); }
    return v;
  };

  proto.arith = function (op, l, r) {
    if (op === '+' && typeof l === 'string' && typeof r === 'string') return l + r;
    if (op === '+' && Array.isArray(l) && Array.isArray(r)) return l.concat(r);
    if (!isNum(l) || !isNum(r)) {
      if (op === '+' && (typeof l === 'string' || typeof r === 'string')) throw new DartError('TypeError', `The '+' operator can't combine '${typeOf(l)}' and '${typeOf(r)}'`);
      throw new DartError('TypeError', `The operator '${op}' isn't defined for '${typeOf(l)}' and '${typeOf(r)}'`);
    }
    const a = numVal(l), b = numVal(r);
    const dbl = isDoubleVal(l) || isDoubleVal(r);
    switch (op) {
      case '+': return dbl ? new Dbl(a + b) : (a + b);
      case '-': return dbl ? new Dbl(a - b) : (a - b);
      case '*': return dbl ? new Dbl(a * b) : (a * b);
      case '/': return new Dbl(a / b);
      case '~/': {
        if (b === 0) throw new DartError('UnsupportedError', 'Result of integer division is not finite');
        return Math.trunc(a / b);
      }
      case '%': {
        if (b === 0) throw new DartError('UnsupportedError', 'Result of modulo is not finite');
        let rem = a % b;
        if (rem !== 0 && ((rem < 0) !== (b < 0))) rem += b;
        return dbl ? new Dbl(rem) : rem;
      }
      default: throw new DartError('TypeError', `Unknown arithmetic operator ${op}`);
    }
  };

  proto.valuesEqual = function (a, b) {
    if (isNum(a) && isNum(b)) return numVal(a) === numVal(b);
    if (a === b) return true;
    if (a === null || b === null) return a === b;
    return false;
  };

  proto.compareOp = function (op, l, r) {
    if (op === '==') return this.valuesEqual(l, r);
    if (op === '!=') return !this.valuesEqual(l, r);
    let a = l, b = r;
    if (isNum(a) && isNum(b)) { a = numVal(a); b = numVal(b); }
    else if (typeof a === 'string' && typeof b === 'string') { /* lexicographic */ }
    else if (a instanceof Instance || b instanceof Instance || typeof a !== typeof b) {
      throw new DartError('TypeError', `The operator '${op}' isn't defined for '${typeOf(l)}' and '${typeOf(r)}'`);
    }
    switch (op) {
      case '<': return a < b; case '>': return a > b; case '<=': return a <= b; case '>=': return a >= b;
    }
    throw new DartError('TypeError', `Unknown comparison ${op}`);
  };

  proto.applyBinary = async function (op, l, r) {
    if (l instanceof Instance && op !== '==' && op !== '!=') {
      const om = this.findMethod(l.klass, 'operator' + op);
      if (om) return await this.callValue(new DFunction(Object.assign({}, om, { self: l })), { pos: [r], named: {} }, {});
    }
    switch (op) {
      case '+': case '-': case '*': case '/': case '~/': case '%': return this.arith(op, l, r);
      case '==': {
        if (l instanceof Instance) {
          const m = this.findMethod(l.klass, 'operator==');
          if (m) {
            const res = await this.callValue(new DFunction(Object.assign({}, m, { self: l })), { pos: [r], named: {} }, {});
            return res === true;
          }
        }
        return this.valuesEqual(l, r);
      }
      case '!=': return !(await this.applyBinary('==', l, r));
      case '<': case '>': case '<=': case '>=': return this.compareOp(op, l, r);
      case '&': case '|': case '^': case '<<': case '>>': case '>>>': {
        if (!isNum(l) || !isNum(r)) throw new DartError('TypeError', `Bitwise operator '${op}' requires ints`);
        const a = numVal(l) | 0, b = numVal(r) | 0;
        if (op === '&') return a & b; if (op === '|') return a | b; if (op === '^') return a ^ b;
        if (op === '<<') return a << b; if (op === '>>') return a >> b; return a >>> b;
      }
      default: throw new DartError('Error', `Unknown operator ${op}`);
    }
  };

  proto.isType = function (v, ty) {
    if (!ty) return true;
    const base = String(ty.base || ty).replace(/^.*\./, '');
    if (base === 'dynamic' || base === 'Object' || base === 'Object?') return v !== null || base === 'Object?';
    if (v === null || v === undefined) return !!ty.nullable || base === 'Null';
    switch (base) {
      case 'int': return typeof v === 'number' && Number.isInteger(v);
      case 'double': return v instanceof Dbl || (typeof v === 'number' && !Number.isInteger(v));
      case 'num': return isNum(v);
      case 'String': return typeof v === 'string';
      case 'bool': return typeof v === 'boolean';
      case 'List': case 'Iterable': return Array.isArray(v);
      case 'Map': return v instanceof DMap;
      case 'Set': return v instanceof DSet;
      case 'Function': return v instanceof DFunction || v instanceof Builtin;
      case 'Future': return v instanceof DFuture;
      case 'Null': return v === null;
      case 'Type': return v instanceof DClass || v instanceof Namespace;
      default: {
        if (v instanceof Instance) {
          const seen = new Set();
          const check = (k) => {
            if (!k || seen.has(k)) return false;
            seen.add(k);
            if (k.name === base) return true;
            if (check(k.superClass)) return true;
            for (const m of (k.mixins || [])) if (check(m)) return true;
            for (const iname of ((k.ast && k.ast.implements) || [])) {
              if (iname === base) return true;
              const ic = this.classes.get(iname);
              if (ic && check(ic)) return true;
            }
            return false;
          };
          return check(v.klass);
        }
        if (v instanceof DClass) return v.name === base;
        return false;
      }
    }
  };

  // ---------------------------------------------------------------------
  // Assignment
  // ---------------------------------------------------------------------
  proto.evalAssign = async function (node, env, ctx) {
    const op = node.op;
    if (op === '=') {
      const val = await this.evalExpr(node.value, env, ctx);
      await this.assignTarget(node.target, val, env, ctx);
      return val;
    }
    if (op === '??=') {
      const old = await this.getTarget(node.target, env, ctx);
      if (old !== null && old !== undefined) return old;
      const val = await this.evalExpr(node.value, env, ctx);
      await this.assignTarget(node.target, val, env, ctx);
      return val;
    }
    const old = await this.getTarget(node.target, env, ctx);
    const rhs = await this.evalExpr(node.value, env, ctx);
    const val = await this.applyBinary(op.slice(0, -1), old, rhs);
    await this.assignTarget(node.target, val, env, ctx);
    return val;
  };

  proto.getTarget = async function (target, env, ctx) {
    if (target.type === 'Ident') {
      const b = env.lookup(target.name);
      if (!b) throw new DartError('Error', `Undefined name '${target.name}'`);
      return b.value;
    }
    if (target.type === 'Member') {
      const obj = await this.evalExpr(target.obj, env, ctx);
      if (obj === null) throw new DartError('NoSuchMethodError', `The property '${target.name}' can't be unconditionally accessed because the receiver can be 'null'.`);
      return await this.getMember(obj, target.name, ctx, {});
    }
    if (target.type === 'Index') {
      const obj = await this.evalExpr(target.obj, env, ctx);
      const idx = await this.evalExpr(target.index, env, ctx);
      return this.getIndex(obj, idx);
    }
    throw new DartError('Error', 'Invalid assignment target');
  };

  proto.assignTarget = async function (target, value, env, ctx) {
    if (target.type === 'Ident') {
      if (env.assign(target.name, value, ctx)) return;
      if (ctx && ctx.self instanceof Instance) {
        const inst = ctx.self;
        if (inst.fields.has(target.name)) { inst.fields.set(target.name, value); return; }
        if (inst.klass.setters.has(target.name)) {
          const m = inst.klass.setters.get(target.name);
          await this.callValue(new DFunction(Object.assign({}, m, { self: inst })), { pos: [value], named: {} }, ctx);
          return;
        }
      }
      throw new DartError('Error', `Undefined name '${target.name}'`);
    }
    if (target.type === 'Member') {
      const obj = await this.evalExpr(target.obj, env, ctx);
      if (obj === null) throw new DartError('NoSuchMethodError', `The setter '${target.name}' can't be unconditionally accessed because the receiver can be 'null'.`);
      await this.setProperty(obj, target.name, value, ctx);
      return;
    }
    if (target.type === 'Index') {
      const obj = await this.evalExpr(target.obj, env, ctx);
      const idx = await this.evalExpr(target.index, env, ctx);
      await this.setIndex(obj, idx, value);
      return;
    }
    throw new DartError('Error', 'Invalid assignment target');
  };

  // ---------------------------------------------------------------------
  // Calls
  // ---------------------------------------------------------------------
  proto.evalCall = async function (node, env, ctx) {
    const callee = node.callee;
    if (callee.type === 'Super') {
      const args = await this.evalArgs(node.args, env, ctx);
      const inst = ctx.self;
      if (inst instanceof Instance && inst.klass.superClass) {
        await this.constructInto(inst, inst.klass.superClass, args, '', true);
        return null;
      }
      throw new DartError('Error', "'super' can only be used inside a subclass constructor");
    }
    if (callee.type === 'Member' && callee.obj.type === 'Super') {
      const args = await this.evalArgs(node.args, env, ctx);
      const inst = ctx.self;
      if (!(inst instanceof Instance)) throw new DartError('Error', "'super' can only be used inside an instance method");
      let k = inst.klass.superClass;
      while (k) {
        if (k.methods.has(callee.name)) {
          const m = k.methods.get(callee.name);
          return await this.callValue(new DFunction(Object.assign({}, m, { self: inst })), args, ctx);
        }
        k = k.superClass;
      }
      throw new DartError('NoSuchMethodError', `The method '${callee.name}' isn't defined in a superclass of '${inst.klass.name}'.`);
    }
    if (callee.type === 'Member') {
      const obj = await this.evalExpr(callee.obj, env, ctx);
      const args = await this.evalArgs(node.args, env, ctx);
      if (obj === null || obj === undefined) {
        if (callee.nullAware) return null;
        throw new DartError('NoSuchMethodError', `The method '${callee.name}' was called on null.`);
      }
      const m = await this.getMember(obj, callee.name, ctx, { forCall: true });
      return await this.callValue(m, args, ctx);
    }
    if (callee.type === 'Ident') {
      const name = callee.name;
      const b = env.lookup(name);
      let fn;
      if (b) fn = b.value;
      else if (this.globals.has(name)) fn = this.globals.get(name);
      else if (this.classes.has(name)) fn = this.classes.get(name);
      else if (ctx && ctx.self instanceof Instance) {
        try { fn = await this.getInstanceMember(ctx.self, name, ctx, { forCall: true }); }
        catch (e) { throw new DartError('Error', `Undefined name '${name}'`); }
      }
      else throw new DartError('Error', `Undefined name '${name}'`);
      const args = await this.evalArgs(node.args, env, ctx);
      if (fn === undefined || fn === null) throw new DartError('NoSuchMethodError', `The function '${name}' is null.`);
      // A field holding a closure that is a method? plain call
      return await this.callValue(fn, args, ctx);
    }
    if (callee.type === 'Super') {
      // super.method(...) handled by Member(Super) normally; plain super(...) not valid here
    }
    const fn = await this.evalExpr(callee, env, ctx);
    const args = await this.evalArgs(node.args, env, ctx);
    return await this.callValue(fn, args, ctx);
  };

  // ---------------------------------------------------------------------
  // Indexing
  // ---------------------------------------------------------------------
  proto.getIndex = function (obj, idx) {
    if (Array.isArray(obj)) {
      if (!isNum(idx) || !Number.isInteger(numVal(idx))) throw new DartError('TypeError', 'List index must be an int');
      const i = numVal(idx);
      if (i < 0 || i >= obj.length) throw new DartError('RangeError', `Invalid value: ${i} (index must be in 0..${obj.length - 1})`);
      return obj[i];
    }
    if (typeof obj === 'string') {
      const i = numVal(idx);
      if (i < 0 || i >= obj.length) throw new DartError('RangeError', `Invalid value: ${i}`);
      return obj[i];
    }
    if (obj instanceof DMap) return obj.get(idx);
    if (obj instanceof Instance) {
      const m = this.findMethod(obj.klass, 'operator[]');
      if (m) return this.callValue(new DFunction(Object.assign({}, m, { self: obj })), { pos: [idx], named: {} }, {});
    }
    throw new DartError('NoSuchMethodError', `The operator '[]' isn't defined for the class '${typeOf(obj)}'.`);
  };
  proto.setIndex = async function (obj, idx, value) {
    if (obj instanceof Instance) {
      const m = this.findMethod(obj.klass, 'operator[]=');
      if (m) { await this.callValue(new DFunction(Object.assign({}, m, { self: obj })), { pos: [idx, value], named: {} }, {}); return; }
    }
    if (Array.isArray(obj)) {
      if (this.constObjs.has(obj)) throw new DartError('UnsupportedError', 'Cannot modify an unmodifiable list');
      const i = numVal(idx);
      if (i < 0 || i >= obj.length) throw new DartError('RangeError', `Invalid value: ${i} (index must be in 0..${obj.length - 1})`);
      obj[i] = value; return;
    }
    if (obj instanceof DMap) { obj.set(idx, value); return; }
    throw new DartError('NoSuchMethodError', `The operator '[]=' isn't defined for the class '${typeOf(obj)}'.`);
  };

  // =====================================================================
  // Member access
  // =====================================================================
  proto.getMember = async function (obj, name, ctx, opts) {
    opts = opts || {};
    if (obj === null || obj === undefined) throw new DartError('NoSuchMethodError', `The getter '${name}' can't be unconditionally accessed because the receiver can be 'null'.`);
    // --- namespaces & classes ---
    if (obj instanceof Namespace) {
      const r = obj.getter(name);
      if (r !== undefined) return r;
      throw new DartError('NoSuchMethodError', `The getter '${name}' isn't defined for '${obj.name}'.`);
    }
    if (obj instanceof DClass) return await this.getClassMember(obj, name, ctx, opts);
    if (obj instanceof Instance) return await this.getInstanceMember(obj, name, ctx, opts);
    if (obj instanceof DFuture) return this.getFutureMember(obj, name);
    if (obj instanceof DMap) return this.getMapMember(obj, name, opts);
    if (obj instanceof DSet) return this.getSetMember(obj, name, opts);
    if (Array.isArray(obj)) return this.getListMember(obj, name, opts);
    if (typeof obj === 'string') return this.getStringMember(obj, name, opts);
    if (isNum(obj)) return this.getNumMember(obj, name, opts);
    if (obj instanceof DartError) {
      if (name === 'message') return obj.message;
      if (name === 'toString') return bi(() => obj.toString(), 'toString');
      if (name === 'runtimeType') return new Namespace(obj.dartType, () => undefined);
    }
    if (obj && obj.__duration) {
      if (name === 'inMilliseconds') return Math.round(obj.ms);
      if (name === 'inSeconds') return Math.round(obj.ms / 1000);
      if (name === 'inMinutes') return Math.round(obj.ms / 60000);
      if (name === 'inHours') return Math.round(obj.ms / 3600000);
      if (name === 'inDays') return Math.round(obj.ms / 86400000);
      if (name === 'toString') return bi(() => dartToString(obj));
    }
    if (obj && obj.__datetime) {
      if (name in obj) return obj[name];
      if (name === 'toString') return bi(() => obj.__datetime);
      if (name === 'toIso8601String') return bi(() => obj.__datetime);
    }
    if (obj && obj.__entry) {
      if (name === 'key') return DL.helpers.parseKey(obj.key);
      if (name === 'value') return obj.value;
    }
    if (obj && obj.__random) {
      if (name === 'nextInt') return bi((args) => Math.floor(Math.random() * numVal(args.pos[0])));
      if (name === 'nextDouble') return bi(() => new Dbl(Math.random()));
    }
    if (obj instanceof DFunction || obj instanceof Builtin) {
      if (name === 'runtimeType') return new Namespace('Function', () => undefined);
      if (name === 'toString') return bi(() => 'Closure: ' + (obj.name || 'anonymous'));
    }
    // extensions
    const ext = this.findExtension(obj, name);
    if (ext) {
      const m = ext.member;
      if (m.isGetter) {
        const fn = this.makeFunction(m, this.globals, obj, null);
        return await this.callValue(fn, { pos: [], named: {} }, ctx);
      }
      return this.makeFunction(m, this.globals, obj, null);
    }
    if (name === 'toString') return bi(() => dartToString(obj), 'toString');
    if (name === 'runtimeType') return new Namespace(typeOf(obj), () => undefined);
    if (name === 'hashCode') return 0;
    throw new DartError('NoSuchMethodError', opts.forCall ? `The method '${name}' isn't defined for the class '${typeOf(obj)}'.` : `The getter '${name}' isn't defined for the class '${typeOf(obj)}'.`);
  };

  proto.findExtension = function (obj, name) {
    const t = typeOf(obj);
    for (const ext of this.extensions) {
      const on = ext.on;
      const ok = on === 'dynamic' || on === 'Object' || on === t || ((t === 'int' || t === 'double') && on === 'num');
      if (!ok) continue;
      for (const m of ext.members) {
        if ((m.kind === 'method') && m.name === name) return { ext, member: m };
      }
    }
    return null;
  };

  proto.setProperty = async function (obj, name, value, ctx) {
    if (obj instanceof Instance) {
      if (obj.fields.has(name)) { obj.fields.set(name, value); return; }
      if (obj.klass.setters.has(name)) {
        const m = obj.klass.setters.get(name);
        await this.callValue(new DFunction(Object.assign({}, m, { self: obj })), { pos: [value], named: {} }, ctx);
        return;
      }
      throw new DartError('NoSuchMethodError', `The setter '${name}' isn't defined for the class '${obj.klass.name}'.`);
    }
    if (obj instanceof DClass) {
      const f = obj.staticFields.get(name);
      if (f) {
        if (f.isFinal || f.isConst) throw new DartError('Error', `Can't set a final static field '${name}'`);
        f.value = value; return;
      }
      throw new DartError('NoSuchMethodError', `The setter '${name}' isn't defined for '${obj.name}'.`);
    }
    if (obj && typeof obj === 'object') { obj[name] = value; return; }
    throw new DartError('NoSuchMethodError', `Cannot set '${name}' on '${typeOf(obj)}'`);
  };

  // =====================================================================
  // Future members
  // =====================================================================
  proto.getFutureMember = function (fut, name) {
    const self = this;
    if (name === 'then') return bi(async (args) => {
      fut.handled = true;
      const onValue = args.pos[0], onError = args.pos[1];
      const p = fut.promise.then(async (v) => await self.resolveMaybe(await self.callValue(onValue, { pos: [v], named: {} }, {})));
      if (onError) p.catch(async (e) => await self.callValue(onError, { pos: [e], named: {} }, {}));
      return new DFuture(p.then(x => x), 'Future<dynamic>');
    });
    if (name === 'catchError') return bi(async (args) => {
      fut.handled = true;
      const onError = args.pos[0];
      const p = fut.promise.catch(async (e) => await self.resolveMaybe(await self.callValue(onError, { pos: [e], named: {} }, {})));
      return new DFuture(p, 'Future<dynamic>');
    });
    if (name === 'whenComplete') return bi(async (args) => {
      fut.handled = true;
      const fn = args.pos[0];
      const p = fut.promise.then(
        async (v) => { await self.callValue(fn, { pos: [], named: {} }, {}); return v; },
        async (e) => { await self.callValue(fn, { pos: [], named: {} }, {}); throw e; },
      );
      return new DFuture(p, 'Future<dynamic>');
    });
    if (name === 'timeout') return bi((args) => new DFuture(Promise.race([
      fut.promise,
      new Promise((_, rej) => setTimeout(() => rej(new DartError('TimeoutException', 'Future not completed')), numVal(args.pos[0] && args.pos[0].ms !== undefined ? args.pos[0].ms : 0))),
    ]), 'Future<dynamic>'));
    if (name === 'ignore') return bi(() => { fut.handled = true; fut.promise.catch(() => {}); return null; });
    if (name === 'toString') return bi(() => dartToString(fut));
    throw new DartError('NoSuchMethodError', `The getter '${name}' isn't defined for 'Future'.`);
  };

  // =====================================================================
  // String & number members
  // =====================================================================
  proto.getStringMember = function (s, name, opts) {
    const self = this;
    switch (name) {
      case 'length': return s.length;
      case 'isEmpty': return s.length === 0;
      case 'isNotEmpty': return s.length > 0;
      case 'codeUnits': return Array.from(s).map(c => c.charCodeAt(0));
      case 'runes': { const a = Array.from(s).map(c => c.codePointAt(0)); return a; }
      case 'runtimeType': return new Namespace('String', () => undefined);
      case 'toUpperCase': return bi(() => s.toUpperCase());
      case 'toLowerCase': return bi(() => s.toLowerCase());
      case 'trim': return bi(() => s.trim());
      case 'trimLeft': return bi(() => s.replace(/^\s+/, ''));
      case 'trimRight': return bi(() => s.replace(/\s+$/, ''));
      case 'toString': return bi(() => s);
      case 'substring': return bi((args) => {
        const a = numVal(args.pos[0]); const b = args.pos.length > 1 ? numVal(args.pos[1]) : s.length;
        if (a < 0 || b > s.length || a > b) throw new DartError('RangeError', `Invalid value: ${a}..${b} (length ${s.length})`);
        return s.substring(a, b);
      });
      case 'split': return bi((args) => {
        const sep = args.pos[0];
        if (sep === '') return Array.from(s);
        return s.split(String(sep));
      });
      case 'replaceAll': return bi((args) => self.replaceAllStr(s, String(args.pos[0]), String(args.pos[1])));
      case 'replaceFirst': return bi((args) => {
        const a = String(args.pos[0]), b = String(args.pos[1]); const i = s.indexOf(a); return i < 0 ? s : s.slice(0, i) + b + s.slice(i + a.length);
      });
      case 'contains': return bi((args) => s.includes(String(args.pos[0]), args.pos[1] !== undefined ? numVal(args.pos[1]) : 0));
      case 'startsWith': return bi((args) => s.startsWith(String(args.pos[0])));
      case 'endsWith': return bi((args) => s.endsWith(String(args.pos[0])));
      case 'indexOf': return bi((args) => {
        const needle = String(args.pos[0]); const from = args.pos[1] !== undefined ? numVal(args.pos[1]) : 0;
        return s.indexOf(needle, from);
      });
      case 'lastIndexOf': return bi((args) => {
        const needle = String(args.pos[0]); const from = args.pos[1] !== undefined ? numVal(args.pos[1]) : s.length;
        return s.lastIndexOf(needle, from);
      });
      case 'padLeft': return bi((args) => self.pad(s, true, numVal(args.pos[0]), args.pos[1] !== undefined ? String(args.pos[1]) : ' '));
      case 'padRight': return bi((args) => self.pad(s, false, numVal(args.pos[0]), args.pos[1] !== undefined ? String(args.pos[1]) : ' '));
      case 'codeUnitAt': return bi((args) => s.charCodeAt(numVal(args.pos[0])));
      case 'compareTo': return bi((args) => { const o = String(args.pos[0]); return s < o ? -1 : s > o ? 1 : 0; });
      case 'toUpperCase': return bi(() => s.toUpperCase());
      case 'allMatches': case 'replaceAllMapped': return bi(() => []);
      default: return { __missing: true, name };
    }
  };
  // wrapper that distinguishes "missing" from real members
  const _getStringMember = proto.getStringMember;
  proto.getStringMember = function (s, name, opts) {
    const r = _getStringMember.call(this, s, name, opts);
    if (r && r.__missing) {
      throw new DartError('NoSuchMethodError', opts && opts.forCall ? `The method '${name}' isn't defined for the class 'String'.` : `The getter '${name}' isn't defined for the class 'String'.`);
    }
    return r;
  };
  proto.replaceAllStr = function (s, from, to) {
    if (from === '') return to + Array.from(s).join(to) + to;
    return s.split(from).join(to);
  };
  proto.pad = function (s, left, width, pad) {
    if (s.length >= width) return s;
    const need = width - s.length;
    let fill = '';
    while (fill.length < need) fill += pad;
    fill = fill.slice(0, need);
    return left ? fill + s : s + fill;
  };

  proto.getNumMember = function (v, name, opts) {
    const n = numVal(v);
    const isInt = !isDoubleVal(v);
    switch (name) {
      case 'isEven': return isInt && n % 2 === 0;
      case 'isOdd': return isInt && Math.abs(n % 2) === 1;
      case 'isNaN': return Number.isNaN(n);
      case 'isFinite': return Number.isFinite(n);
      case 'isInfinite': return !Number.isFinite(n) && !Number.isNaN(n);
      case 'isNegative': return n < 0;
      case 'sign': return n > 0 ? 1 : n < 0 ? -1 : 0;
      case 'bitLength': return Math.abs(n).toString(2).length;
      case 'runtimeType': return new Namespace(typeOf(v), () => undefined);
      case 'abs': return bi(() => isDoubleVal(v) ? new Dbl(Math.abs(n)) : Math.abs(n));
      case 'toInt': return bi(() => Math.trunc(n));
      case 'toDouble': return bi(() => new Dbl(n));
      case 'toString': return bi((args) => {
        if (args && args.pos && args.pos.length) { const radix = numVal(args.pos[0]); return Math.trunc(n).toString(radix); }
        return dartToString(v);
      });
      case 'toStringAsFixed': return bi((args) => {
        const d = numVal(args.pos[0]); if (d < 0 || d > 20) throw new DartError('RangeError', 'Invalid value');
        return n.toFixed(d);
      });
      case 'toStringAsPrecision': return bi((args) => n.toPrecision(numVal(args.pos[0])));
      case 'round': return bi(() => Math.round(n));
      case 'ceil': return bi(() => Math.ceil(n));
      case 'floor': return bi(() => Math.floor(n));
      case 'truncate': return bi(() => Math.trunc(n));
      case 'remainder': return bi((args) => { const o = numVal(args.pos[0]); return isDoubleVal(v) || isDoubleVal(args.pos[0]) ? new Dbl(n % o) : n % o; });
      case 'compareTo': return bi((args) => { const o = numVal(args.pos[0]); return n < o ? -1 : n > o ? 1 : 0; });
      case 'clamp': return bi((args) => { const lo = numVal(args.pos[0]), hi = numVal(args.pos[1]); return n < lo ? args.pos[0] : n > hi ? args.pos[1] : v; });
      case 'hashCode': return 0;
      default: return undefined;
    }
  };

  // expose to part 3c
  DL.getNumMember = proto.getNumMember;
})(typeof window !== 'undefined' ? window : globalThis);
