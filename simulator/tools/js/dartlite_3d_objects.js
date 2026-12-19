/* ==========================================================================
   DartLite — part 3d: object members + public API
   ========================================================================== */
(function (root) {
  'use strict';
  const DL = root.__DL;
  const {
    Dbl, DMap, DSet, DartError, Instance, DClass, DFunction, DFuture, Builtin, Namespace, Signal, SIG,
    typeOf, dartToString,
  } = DL;
  const Interp = DL.Interp;
  const proto = Interp.prototype;
  const bi = (fn, name) => new Builtin(fn, name);

  // ---------------------------------------------------------------------
  // Instance members
  // ---------------------------------------------------------------------
  proto.getInstanceMember = async function (obj, name, ctx, opts) {
    const self = this;
    const dc = obj.klass;
    if (name === '__proto__' || name === 'constructor') throw new DartError('NoSuchMethodError', `The getter '${name}' isn't defined for the class '${dc.name}'.`);

    if (obj.fields.has(name)) return obj.fields.get(name);
    // enum helper fields
    if (dc.enumValues) {
      if (name === 'name') return obj.fields.get('name');
      if (name === 'index') return obj.fields.get('index');
    }

    const getter = dc.getters.get(name);
    if (getter) {
      const fn = new DFunction(Object.assign({}, getter, { self: obj, env: getter.env || this.globals }));
      return await this.callValue(fn, { pos: [], named: {} }, ctx || {});
    }
    const m = dc.methods.get(name);
    if (m) {
      // method tear-off / bound method
      return new DFunction(Object.assign({}, m, { self: obj, env: m.env || this.globals }));
    }
    if (name === 'runtimeType') return new Namespace(dc.name, () => undefined);
    if (name === 'hashCode') return 0;
    if (name === 'toString') return bi(() => dartToString(obj), 'toString');
    const nsm = dc.methods.get('noSuchMethod');
    if (nsm) {
      const inv = new Namespace('Invocation', () => undefined);
      const fn = new DFunction(Object.assign({}, nsm, { self: obj, env: nsm.env || this.globals }));
      // noSuchMethod is normally called by the runtime when a member is missing
      return await this.callValue(fn, { pos: [inv], named: {} }, ctx || {});
    }
    throw new DartError('NoSuchMethodError', opts && opts.forCall
      ? `The method '${name}' isn't defined for the class '${dc.name}'.`
      : `The getter '${name}' isn't defined for the class '${dc.name}'.`);
  };

  // ---------------------------------------------------------------------
  // Class (static) members, enum values, named constructors
  // ---------------------------------------------------------------------
  proto.getClassMember = async function (dc, name, ctx, opts) {
    const self = this;
    if (dc.enumByName && dc.enumByName.has(name)) return dc.enumByName.get(name);
    if (dc.enumValues && name === 'values') return dc.enumValues.slice();
    const sf = dc.staticFields.get(name);
    if (sf) return sf.value;
    if (dc.ctors.has(name)) {
      return bi((args) => self.instantiate(dc, args, name), `${dc.name}.${name}`);
    }
    const sm = dc.staticMethods.get(name);
    if (sm) return new DFunction(Object.assign({}, sm, { self: null, klass: dc }));
    if (name === 'runtimeType') return new Namespace('Type', () => undefined);
    if (name === 'toString') return bi(() => `Type: ${dc.name}`, 'toString');
    throw new DartError('NoSuchMethodError', opts && opts.forCall
      ? `The method '${name}' isn't defined for '${dc.name}'.`
      : `The getter '${name}' isn't defined for '${dc.name}'.`);
  };

  // expose helpers used by parts
  if (DL.helpers) DL.parseKey = DL.helpers.parseKey;

  // ---------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------
  const DartLite = {
    version: '1.0',
    Interp: Interp,

    /** Run a complete Dart-subset program. Returns {ok, output, lines, error}. */
    async run(source, opts) {
      const interp = new Interp(opts || {});
      return await interp.run(String(source == null ? '' : source));
    },

    /** Parse without running; useful for widget mock-ups. */
    parse(source) {
      try {
        return { ok: true, ast: DL.parseDart(String(source)) };
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : String(e) };
      }
    },

    parseExpression(exprSrc) {
      try {
        return { ok: true, ast: DL.parseDartExpr(String(exprSrc)) };
      } catch (e) {
        return { ok: false, error: e && e.message ? e.message : String(e) };
      }
    },

    tokenize(source) {
      try { return root.__DartLiteParser.tokenize(String(source)); }
      catch (e) { return []; }
    },

    /** Evaluate a single expression in a fresh interpreter and return its printed value. */
    async evalExpression(exprSrc, opts) {
      const interp = new Interp(opts || {});
      interp.lines = [];
      try {
        // parse imports / helper statements + a synthetic main
        const wrapped = `void main() { print(${exprSrc}); }`;
        const res = await interp.run(wrapped);
        return { ok: res.ok, value: res.lines.length ? res.lines[0].text : '', error: res.error };
      } catch (e) {
        return { ok: false, value: '', error: e && e.message ? e.message : String(e) };
      }
    },
  };

  DL.DartLite = DartLite;
  root.DartLite = DartLite;
})(typeof window !== 'undefined' ? window : globalThis);
