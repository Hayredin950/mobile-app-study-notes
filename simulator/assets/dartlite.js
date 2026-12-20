/* ==========================================================================
   DartLite — part 1: tokenizer + parser
   A small Dart-subset interpreter for the study companion.  It is a teaching
   simulator, not a Dart compiler: it executes the subset used in the notes
   and reports a clear message for anything it cannot handle.
   ========================================================================== */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------
  // Tokenizer
  // ---------------------------------------------------------------------
  const OPS = ['...?', '>>>=', '??=', '~/=', '<<=', '>>=', '>>>', '...', '=>', '??', '?.', '..', '?..',
    '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '~/',
    '+', '-', '*', '/', '%', '~', '!', '&', '|', '^', '<', '>', '=', '?', ':', ';', ',', '.', '(', ')', '[', ']', '{', '}', '@', '#'];

  function syntax(msg, pos) {
    const e = new Error(msg);
    e.isSyntax = true; e.pos = pos;
    return e;
  }

  function skipBraced(src, i) {
    // src[i] === '{'; returns index of matching '}'
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === '{') { depth++; i++; continue; }
      if (c === '}') { depth--; i++; if (depth === 0) return i - 1; continue; }
      if (c === '"' || c === "'") {
        const q = c; const triple = src.substr(i, 3) === q + q + q;
        i += triple ? 3 : 1;
        while (i < src.length) {
          if (src[i] === '\\') { i += 2; continue; }
          if (triple ? src.substr(i, 3) === q + q + q : src[i] === q) { i += triple ? 3 : 1; break; }
          if (src[i] === '$' && src[i + 1] === '{') { i = skipBraced(src, i + 1) + 1; continue; }
          i++;
        }
        continue;
      }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
      i++;
    }
    throw syntax('Unterminated ${...} interpolation', i);
  }

  function readString(src, i, raw) {
    // i points at the opening quote
    const q = src[i];
    const triple = src.substr(i, 3) === q + q + q;
    let j = i + (triple ? 3 : 1);
    let content = '';
    while (j < src.length) {
      const c = src[j];
      if (!raw && c === '\\') { content += c + (src[j + 1] || ''); j += 2; continue; }
      if (triple ? src.substr(j, 3) === q + q + q : c === q) {
        return { content, end: j + (triple ? 3 : 1), triple, raw };
      }
      if (!raw && c === '$' && src[j + 1] === '{') {
        const end = skipBraced(src, j + 1);
        content += src.slice(j, end + 1); j = end + 1; continue;
      }
      if (!triple && c === '\n') throw syntax('Unterminated string literal', i);
      content += c; j++;
    }
    throw syntax('Unterminated string literal', i);
  }

  function tokenize(src) {
    const toks = [];
    let i = 0;
    const n = src.length;
    while (i < n) {
      const c = src[i];
      if (c === ' ' || c === '\t' || c === '\r' || c === '\n') { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        i += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
        i += 2; continue;
      }
      if (c === 'r' && (src[i + 1] === "'" || src[i + 1] === '"')) {
        const r = readString(src, i + 1, true);
        toks.push({ t: 'str', raw: r.content, rawString: true, triple: r.triple, pos: i });
        i = r.end; continue;
      }
      if (c === "'" || c === '"') {
        const r = readString(src, i, false);
        toks.push({ t: 'str', raw: r.content, rawString: false, triple: r.triple, pos: i });
        i = r.end; continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        let j = i;
        if (c === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
          j = i + 2; while (j < n && /[0-9a-fA-F]/.test(src[j])) j++;
          toks.push({ t: 'num', v: parseInt(src.slice(i + 2, j), 16), isDouble: false, pos: i }); i = j; continue;
        }
        while (j < n && /[0-9]/.test(src[j])) j++;
        let isDouble = false;
        if (src[j] === '.' && /[0-9]/.test(src[j + 1] || '')) { isDouble = true; j++; while (j < n && /[0-9]/.test(src[j])) j++; }
        else if (src[j] === '.' && !/[a-zA-Z_$]/.test(src[j + 1] || '') && src[j + 1] !== '.') { isDouble = true; j++; }
        if (src[j] === 'e' || src[j] === 'E') {
          let k = j + 1; if (src[k] === '+' || src[k] === '-') k++;
          if (/[0-9]/.test(src[k] || '')) { isDouble = true; j = k; while (j < n && /[0-9]/.test(src[j])) j++; }
        }
        const text = src.slice(i, j);
        toks.push({ t: 'num', v: isDouble ? parseFloat(text) : parseInt(text, 10), isDouble, pos: i });
        i = j; continue;
      }
      if (/[a-zA-Z_$]/.test(c)) {
        let j = i + 1;
        while (j < n && /[a-zA-Z0-9_$]/.test(src[j])) j++;
        // raw string prefix handled above; adjacent strings only when directly adjacent
        const prev = toks[toks.length - 1];
        if (prev && prev.t === 'ident' && prev.end === i) prev.adjacent = true;
        toks.push({ t: 'ident', v: src.slice(i, j), pos: i, end: j });
        i = j; continue;
      }
      let matched = null;
      for (const op of OPS) { if (src.startsWith(op, i)) { matched = op; break; } }
      if (!matched) throw syntax(`Unexpected character '${c}'`, i);
      toks.push({ t: 'op', v: matched, pos: i });
      i += matched.length;
    }
    // mark which tokens are directly adjacent (for >> splitting heuristics)
    let prevEnd = -1;
    for (const t of toks) { t.spaceBefore = prevEnd >= 0 && t.pos > prevEnd; prevEnd = t.pos + String(t.v || t.raw || '').length; }
    toks.push({ t: 'eof', v: 'EOF', pos: n });
    return toks;
  }

  // ---------------------------------------------------------------------
  // Parser
  // ---------------------------------------------------------------------
  const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '~/=', '%=', '??=', '&=', '|=', '^=', '<<=', '>>=']);
  const BIN_LEVELS = [
    ['??'],
    ['||'],
    ['&&'],
    ['|'],
    ['^'],
    ['&'],
    ['==', '!='],
    ['<', '>', '<=', '>=', 'is', 'as'],
    ['<<', '>>', '>>>'],
    ['+', '-'],
    ['*', '/', '~/', '%'],
  ];

  class Parser {
    constructor(src) {
      this.src = src;
      this.toks = tokenize(src);
      this.i = 0;
      this.imports = [];
    }
    t(k = 0) { return this.toks[this.i + k] || this.toks[this.toks.length - 1]; }
    tt(k = 0) { return this.t(k).t; }
    v(k = 0) { return this.t(k).v; }
    is(v) { return this.t().v === v && this.t().t !== 'str'; }
    isId(k = 0) { return this.t(k).t === 'ident'; }
    next() { return this.toks[this.i++]; }
    eat(v) { if (this.is(v)) { this.i++; return true; } return false; }
    expect(v) {
      if (!this.eat(v)) throw syntax(`Expected '${v}' but found '${this.v()}'`, this.t().pos);
      return true;
    }
    atEnd() { return this.tt() === 'eof'; }
    save() { return this.i; }
    restore(i) { this.i = i; }

    // skip balanced (), [], {} or generic <>
    skipBalanced(open, close) {
      this.expect(open);
      let depth = 1;
      while (!this.atEnd() && depth > 0) {
        const tk = this.next();
        if (tk.v === open) depth++;
        else if (tk.v === close) depth--;
      }
    }
    skipGenerics() {
      // current token is '<'
      this.expect('<');
      let depth = 1;
      while (!this.atEnd()) {
        const tk = this.t();
        if (tk.v === '<') { depth++; this.i++; }
        else if (tk.v === '>') { depth--; this.i++; if (depth <= 0) return; }
        else if (tk.v === '>>') { this.i++; if (depth <= 2) return; depth -= 2; }
        else if (tk.v === '>>>') { this.i++; if (depth <= 3) return; depth -= 3; }
        else if (tk.v === '(' || tk.v === '[' || tk.v === '{') { this.skipBalanced(tk.v, tk.v === '(' ? ')' : tk.v === '[' ? ']' : '}'); }
        else if (tk.t === 'eof') throw syntax('Unterminated generic type arguments', tk.pos);
        else this.i++;
      }
    }

    skipAnnotations() {
      while (this.is('@')) {
        this.i++;
        if (this.isId()) { this.i++; while (this.is('.')) { this.i++; if (this.isId()) this.i++; } }
        if (this.is('(')) this.skipBalanced('(', ')');
      }
    }

    parseProgram() {
      const items = [];
      while (!this.atEnd()) {
        if (this.eat(';')) continue;
        const it = this.parseTopItem();
        if (it) items.push(it);
      }
      return { type: 'Program', items, imports: this.imports };
    }

    parseTopItem() {
      this.skipAnnotations();
      if (this.atEnd()) return null;
      if (this.is('import') || this.is('export') || this.is('library')) {
        if (this.is('import')) {
          const s = this.t(1);
          if (s.t === 'str' && s.raw) {
            const m = /dart:math/.test(s.raw) ? 'math' : /dart:async/.test(s.raw) ? 'async' : /dart:convert/.test(s.raw) ? 'convert' : s.raw;
            let pref = null;
            if (this.is('import')) {
              // detect "as prefix" before ';'
              let k = this.i + 2;
              while (this.toks[k] && this.toks[k].v !== ';') { if (this.toks[k].v === 'as') pref = this.toks[k + 1] && this.toks[k + 1].v; k++; }
            }
            this.imports.push({ uri: s.raw, prefix: pref, kind: m });
          }
        }
        while (!this.atEnd() && !this.is(';')) this.i++;
        this.eat(';');
        return null;
      }
      if (this.is('typedef')) {
        this.i++;
        // typedef Name = Type;  OR  typedef Return Name(params);
        while (!this.atEnd() && !this.is(';')) {
          if (this.is('{')) { this.skipBalanced('{', '}'); break; }
          this.i++;
        }
        this.eat(';');
        return { kind: 'typedef' };
      }
      // class / mixin / enum / extension, possibly preceded by modifiers
      let k = this.i;
      const modifiers = [];
      while (this.toks[k] && ['abstract', 'base', 'final', 'interface', 'sealed', 'mixin', 'augment'].includes(this.toks[k].v)) {
        if (this.toks[k].v === 'mixin' && !(this.toks[k + 1] && this.toks[k + 1].v === 'class')) break;
        modifiers.push(this.toks[k].v); k++;
      }
      if (this.toks[k] && this.toks[k].v === 'class') {
        this.i = k + 1;
        return this.parseClass(modifiers.includes('mixin') ? 'mixinclass' : 'class', modifiers.includes('abstract'));
      }
      if (this.toks[k] && this.toks[k].v === 'mixin' && !modifiers.includes('class')) {
        // "mixin Name" (plain mixin declaration). Note "mixin class" lands in the class branch above.
        this.i = k + 1;
        return this.parseClass('mixin', false);
      }
      if (this.is('enum')) { this.i++; return this.parseEnum(); }
      if (this.is('extension')) { this.i++; return this.parseExtension(); }
      // top-level function
      let save = this.save();
      let fn = null;
      try { fn = this.tryParseFunction(false, null); } catch (e) { fn = null; }
      if (fn) return fn;
      this.restore(save);
      // top-level variable
      const vd = this.tryParseVarDecl(true);
      if (vd) return vd;
      this.restore(save);
      // top-level statement (the notes use fragments)
      return this.parseStatement();
    }

    parseClass(kind, isAbstract) {
      if (!this.isId()) throw syntax('Expected class name', this.t().pos);
      const realName = this.next().v;
      const cls = { kind, name: realName, superName: null, mixins: [], implements: [], members: [], isAbstract };
      if (this.eat('extends')) { cls.superName = this.parseType().base; }
      if (this.eat('with')) { do { cls.mixins.push(this.parseType().base); } while (this.eat(',')); }
      if (this.eat('implements')) { do { cls.implements.push(this.parseType().base); } while (this.eat(',')); }
      if (!this.is('{')) throw syntax(`Expected '{' to start class ${realName}`, this.t().pos);
      cls.members = this.parseClassBody(realName);
      return cls;
    }

    parseClassBody(className) {
      const members = [];
      this.expect('{');
      while (!this.atEnd() && !this.is('}')) {
        this.skipAnnotations();
        if (this.eat(';')) continue;
        const m = this.parseMember(className);
        if (m) members.push(m);
      }
      this.expect('}');
      return members;
    }

    parseMember(className) {
      const start = this.save();
      // ---- constructor ----
      let save = this.save();
      let isConst = false, isFactory = false;
      while (this.is('const') || this.is('factory') || this.is('external')) {
        if (this.is('const')) isConst = true;
        if (this.is('factory')) isFactory = true;
        this.i++;
      }
      if (this.is(className) && (this.v(1) === '(' || (this.v(1) === '.' && this.tt(2) === 'ident' && this.v(3) === '('))) {
        this.i++;
        let cname = '';
        if (this.eat('.')) cname = this.next().v;
        const params = this.parseParams();
        let inits = null;
        if (this.eat(':')) inits = this.parseInitializers();
        let body = null;
        if (this.is('{')) body = this.parseBlock();
        else if (this.eat('=>')) { const e = this.parseExpression(); this.expect(';'); body = { type: 'Block', stmts: [{ type: 'Return', expr: e }] }; }
        else this.expect(';');
        return { kind: 'ctor', name: cname, params, inits, body, isConst, isFactory };
      }
      this.restore(save);
      // ---- static modifier / field or method ----
      let isStatic = false;
      if (this.is('static')) { this.i++; isStatic = true; }
      // try method / getter / setter (with or without a return type)
      save = this.save();
      let method = null;
      try { method = this.tryParseFunction(true, className); } catch (e) { method = null; }
      if (method) { method.isStatic = isStatic; return method; }
      this.restore(save);
      if (isStatic) { this.restore(start); }
      // field declaration: [late] [final|const|var] [Type] name [= expr] [, name2 [= expr]];
      if (this.is('static')) this.i++;
      let isFinal = false, isConstF = false;
      while (this.is('late') || this.is('final') || this.is('const') || this.is('var') || this.is('covariant')) {
        if (this.is('final')) isFinal = true;
        if (this.is('const')) isConstF = true;
        this.i++;
      }
      let type = null;
      if (this.isId() && !(this.v(1) === '=' || this.v(1) === ';' || this.v(1) === ',')) {
        const ty = this.parseType();
        if (this.isId()) type = ty.base; else { this.restore(start); throw syntax('Could not parse class member', this.t().pos); }
      }
      if (!this.isId()) {
        // maybe operator method with no return type: operator ==(...)
        if (this.is('operator')) {
          this.i++;
          const op = this.parseOperatorName();
          const params = this.parseParams();
          let body = null;
          if (this.is('{')) body = this.parseBlock(); else if (this.eat('=>')) { const e = this.parseExpression(); this.expect(';'); body = { type: 'Block', stmts: [{ type: 'Return', expr: e }] }; }
          return { kind: 'method', name: 'operator' + op, params, body, isStatic, isAsync: false, isArrow: false };
        }
        this.restore(start);
        throw syntax('Could not parse class member', this.t().pos);
      }
      const fields = [];
      do {
        const fname = this.next().v;
        let init = null;
        if (this.eat('=')) init = this.parseExpression();
        fields.push({ name: fname, init });
      } while (this.eat(','));
      this.expect(';');
      return { kind: 'field', fields, type, isFinal, isConst: isConstF, isStatic: isStatic || /^static/.test('') };
    }

    parseInitializers() {
      const inits = [];
      do {
        if (this.is('assert')) { this.i++; if (this.is('(')) this.skipBalanced('(', ')'); continue; }
        if (this.is('super') && this.v(1) === '(') { this.i++; const args = this.parseArgs(); inits.push({ kind: 'super', args }); continue; }
        if (this.is('this') && this.v(1) === '(') { this.i++; const args = this.parseArgs(); inits.push({ kind: 'this', args }); continue; }
        const name = this.next().v;
        this.expect('=');
        const expr = this.parseExpression();
        inits.push({ kind: 'field', name, expr });
      } while (this.eat(','));
      return inits;
    }

    parseEnum() {
      const name = this.next().v;
      const values = [];
      let hasMembers = false;
      if (this.eat('with')) { while (!this.is('{') && !this.atEnd()) this.i++; }
      this.expect('{');
      while (!this.atEnd() && !this.is('}')) {
        if (this.eat(';')) { hasMembers = true; break; }
        const vname = this.next().v;
        values.push(vname);
        if (this.is('(')) this.skipBalanced('(', ')');
        if (this.is('{')) { this.skipBalanced('{', '}'); }
        if (!this.eat(',')) break;
      }
      // skip any advanced-enum members
      while (!this.atEnd() && !this.is('}')) { if (this.is('{')) this.skipBalanced('{', '}'); else this.i++; }
      this.expect('}');
      void hasMembers;
      return { kind: 'enum', name, values };
    }

    parseExtension() {
      let name = '';
      if (this.isId() && !this.is('on')) name = this.next().v;
      this.expect('on');
      const onType = this.parseType();
      const members = this.parseClassBody(name || 'Extension');
      return { kind: 'extension', name, on: onType.base, members };
    }

    parseType() {
      // returns { base, name, nullable, args }
      let base = '';
      let args = [];
      let nullable = false;
      if (this.is('Function')) {
        this.i++;
        if (this.is('<')) this.skipGenerics();
        if (this.is('(')) this.skipBalanced('(', ')');
        if (this.eat('?')) { /* nullable function */ }
        return { base: 'Function', args: [], nullable: false };
      }
      if (!this.isId()) throw syntax(`Expected a type but found '${this.v()}'`, this.t().pos);
      base = this.next().v;
      // prefixed types e.g. math.Random
      while (this.is('.') && this.tt(1) === 'ident') { this.i++; base += '.' + this.next().v; }
      if (this.is('<')) {
        // parse generic args as types (or skip)
        const save = this.save();
        try {
          this.i++;
          while (!this.is('>') && !this.is('>>') && !this.is('>>>')) {
            args.push(this.parseType().base);
            if (this.eat(',')) continue;
            if (!this.is('>') && !this.is('>>') && !this.is('>>>')) throw syntax('bad generic', this.t().pos);
          }
          if (this.is('>>')) { // split token into two '>' by replacing current token
            const tk = this.t();
            this.toks.splice(this.i, 1, { t: 'op', v: '>', pos: tk.pos, spaceBefore: false }, { t: 'op', v: '>', pos: tk.pos + 1, spaceBefore: false });
          } else if (this.is('>>>')) {
            const tk = this.t();
            this.toks.splice(this.i, 1, { t: 'op', v: '>', pos: tk.pos }, { t: 'op', v: '>', pos: tk.pos + 1 }, { t: 'op', v: '>', pos: tk.pos + 2 });
          }
          this.expect('>');
        } catch (e) { this.restore(save); this.skipGenerics(); args = []; }
      }
      if (this.eat('?')) nullable = true;
      // Function type: ReturnType Function(params)
      if (this.is('Function') && this.v(1) === '(') {
        this.i++; this.skipBalanced('(', ')'); if (this.eat('?')) nullable = true;
        return { base: 'Function', args: [], nullable, returns: base };
      }
      // dotted generic etc. not needed
      return { base, args, nullable, name: base };
    }

    parseParams() {
      this.expect('(');
      const params = [];
      while (!this.atEnd() && !this.is(')')) {
        if (this.eat('[')) {
          while (!this.is(']') && !this.atEnd()) {
            params.push(this.parseParam('optpos'));
            if (!this.eat(',')) break;
          }
          this.expect(']');
          continue;
        }
        if (this.eat('{')) {
          while (!this.is('}') && !this.atEnd()) {
            params.push(this.parseParam('named'));
            if (!this.eat(',')) break;
          }
          this.expect('}');
          continue;
        }
        params.push(this.parseParam('req'));
        if (!this.eat(',')) break;
      }
      this.expect(')');
      return params;
    }

    parseParam(mode) {
      this.skipAnnotations();
      let required = mode === 'req';
      if (this.is('required')) { this.i++; required = true; }
      let type = null, name = null, thisField = false, def = null;
      const isParamField = () => ((this.is('this') || this.is('super')) && this.v(1) === '.');
      if (isParamField()) {
        this.i += 2; name = this.next().v; thisField = true;
      } else {
        // typed if a type is followed by another identifier (or this.x / super.x)
        if (this.isId() && !['this', 'super'].includes(this.v())) {
          const tsave = this.save();
          try {
            const ty = this.parseType();
            if (this.isId() || isParamField()) type = ty;
            else { this.restore(tsave); }
          } catch (e) { this.restore(tsave); }
        }
        if (isParamField()) { this.i += 2; name = this.next().v; thisField = true; }
        else if (this.isId()) { name = this.next().v; }
        else throw syntax('Expected a parameter', this.t().pos);
      }
      if (this.eat('=')) def = this.parseExpression();
      if (this.is(':')) { // old-style named param `int x: 2`
        this.i++; def = this.parseExpression(); mode = 'named';
      }
      return { name, type, mode, required, default: def, thisField };
    }

    tryParseFunction(isMember, className) {
      // `await expr;` and `yield expr;` are expressions, not declarations of
      // a function named fetch with return type `await` (the parser would
      // otherwise read `await fetch();` as a body-less local function).
      if (!isMember && (this.is('await') || this.is('yield'))) return null;
      // optional return type and getter/setter
      let retType = null;
      let hadType = false;
      const start = this.save();
      // getter/setter without return type
      if ((this.is('get') || this.is('set')) && this.isId(1)) return this.parseGetterSetter(null);
      if (!(this.isId() && this.v(1) === '(')) {
        // a return type must come first
        try { retType = this.parseType(); hadType = true; } catch (e) { this.restore(start); return null; }
        if ((this.is('get') || this.is('set')) && this.isId(1)) return this.parseGetterSetter(retType);
        if (this.is('operator')) {
          this.i++;
          const op = this.parseOperatorName();
          const params = this.parseParams();
          if (this.eat(';')) return { kind: 'method', name: 'operator' + op, retType, params, body: null, isAsync: false, isArrow: false, isStatic: false };
          const body = this.parseFuncBody();
          return { kind: 'method', name: 'operator' + op, retType, params, body: body.body, isAsync: body.isAsync, isArrow: body.arrow, isStatic: false };
        }
      }
      if (!this.isId()) { this.restore(start); return null; }
      const name = this.next().v;
      if (!this.is('(')) { this.restore(start); return null; }
      const params = this.parseParams();
      let isAsync = false;
      if (this.eat('async')) { isAsync = true; this.eat('*'); }
      if (this.eat(';')) {
        if (!hadType && !isMember) { this.restore(start); return null; }
        return {
          kind: isMember ? 'method' : 'function', name, retType, params,
          body: null, isAsync: false, isArrow: false, isGetter: false, isSetter: false,
        };
      }
      if (this.is('{') || this.is('=>')) {
        const body = this.parseFuncBody(isAsync);
        return {
          kind: isMember ? 'method' : 'function', name, retType, params,
          body: body.body, isAsync: body.isAsync, isArrow: body.arrow, isGetter: false, isSetter: false,
        };
      }
      this.restore(start);
      return null;
    }

    parseOperatorName() {
      if (this.is('[')) {
        this.i++;
        this.expect(']');
        if (this.eat('=')) return '[]=';
        return '[]';
      }
      return this.next().v;
    }

    parseGetterSetter(retType) {
      const which = this.next().v; // get / set
      const name = this.next().v;
      const params = which === 'set' ? this.parseParams() : [];
      const body = this.parseFuncBody();
      return {
        kind: 'method', name, retType, params, body: body.body, isAsync: body.isAsync, isArrow: body.arrow,
        isGetter: which === 'get', isSetter: which === 'set', isStatic: false,
      };
    }

    parseFuncBody(knownAsync) {
      let isAsync = !!knownAsync;
      if (!isAsync && this.eat('async')) { isAsync = true; this.eat('*'); }
      if (this.is('{')) return { body: this.parseBlock(), isAsync, arrow: false };
      if (this.eat('=>')) {
        const e = this.parseExpression();
        this.expect(';');
        return { body: { type: 'Block', stmts: [{ type: 'Return', expr: e }] }, isAsync, arrow: true };
      }
      throw syntax(`Expected function body but found '${this.v()}'`, this.t().pos);
    }

    tryParseVarDecl(allowStatic) {
      const start = this.save();
      let isFinal = false, isConst = false, isLate = false, isStatic = false, sawMod = false;
      while (true) {
        if (this.is('late')) { isLate = true; sawMod = true; this.i++; }
        else if (this.is('final')) { isFinal = true; sawMod = true; this.i++; }
        else if (this.is('const')) { isConst = true; sawMod = true; this.i++; }
        else if (this.is('var')) { sawMod = true; this.i++; }
        else if (allowStatic && this.is('static')) { isStatic = true; sawMod = true; this.i++; }
        else break;
      }
      let type = null;
      if (this.isId() && !(this.v(1) === '=' || this.v(1) === ';' || this.v(1) === ',' || this.v(1) === 'in')) {
        const save2 = this.save();
        try {
          const ty = this.parseType();
          if (this.isId() && (this.v(1) === '=' || this.v(1) === ';' || this.v(1) === ',')) { type = ty.base; }
          else { this.restore(save2); type = null; }
        } catch (e) { this.restore(save2); type = null; }
      }
      if (!sawMod && !type) { this.restore(start); return null; }
      if (!this.isId()) { this.restore(start); return null; }
      const decls = [];
      try {
        do {
          const name = this.next().v;
          let init = null;
          if (this.eat('=')) init = this.parseExpression();
          decls.push({ name, init });
        } while (this.eat(','));
        this.expect(';');
      } catch (e) { this.restore(start); return null; }
      return { type: 'VarDecl', decls, isFinal, isConst, isLate, isStatic, varType: type };
    }

    parseBlock() {
      this.expect('{');
      const stmts = [];
      while (!this.atEnd() && !this.is('}')) {
        const s = this.parseStatement();
        if (s) stmts.push(s);
      }
      this.expect('}');
      return { type: 'Block', stmts };
    }

    parseStatement() {
      if (this.is('{')) return this.parseBlock();
      if (this.eat(';')) return { type: 'Empty' };
      if (this.is('@')) { this.skipAnnotations(); }
      switch (this.v()) {
        case 'if': {
          this.i++; this.expect('(');
          const cond = this.parseExpression();
          this.expect(')');
          const then = this.parseStatement();
          let alt = null;
          if (this.eat('else')) alt = this.parseStatement();
          return { type: 'If', cond, then, alt };
        }
        case 'for': {
          this.i++; this.expect('(');
          // determine for-in vs classic by scanning to matching ')'
          const insideStart = this.i;
          let depth = 0, inPos = -1, semiPos = -1;
          for (let k = this.i; k < this.toks.length; k++) {
            const tk = this.toks[k];
            if (tk.v === '(' || tk.v === '[' || tk.v === '{') depth++;
            else if (tk.v === ')' || tk.v === ']' || tk.v === '}') { if (depth === 0) break; depth--; }
            else if (depth === 0 && tk.v === 'in' && semiPos < 0) { inPos = k; break; }
            else if (depth === 0 && tk.v === ';') semiPos = k;
          }
          if (inPos >= 0) {
            // for (final x in expr) / for (var x in expr) / for (x in expr)
            let isFinal = false;
            while (this.is('final') || this.is('var') || this.is('const')) { if (this.is('final') || this.is('const')) isFinal = true; this.i++; }
            // possible type before variable name
            if (this.isId() && this.tt(1) === 'ident' && this.v(1) !== 'in') { this.parseType(); }
            const name = this.next().v;
            this.expect('in');
            const iterable = this.parseExpression();
            this.expect(')');
            const body = this.parseStatement();
            return { type: 'ForIn', name, isFinal, iterable, body };
          }
          void insideStart;
          // classic for
          let init = null;
          if (this.is(';')) { this.i++; }
          else {
            init = this.tryParseVarDecl(false);
            if (!init) {
              const list = [];
              do { list.push(this.parseExpression()); } while (this.eat(','));
              this.expect(';');
              init = { type: 'ExprStmt', expr: list.length === 1 ? list[0] : { type: 'Seq', exprs: list } };
            }
          }
          let cond = null;
          if (!this.is(';')) cond = this.parseExpression();
          this.expect(';');
          const updates = [];
          if (!this.is(')')) { do { updates.push(this.parseExpression()); } while (this.eat(',')); }
          this.expect(')');
          const body = this.parseStatement();
          return { type: 'For', init, cond, updates, body };
        }
        case 'while': {
          this.i++; this.expect('(');
          const cond = this.parseExpression(); this.expect(')');
          const body = this.parseStatement();
          return { type: 'While', cond, body };
        }
        case 'do': {
          this.i++;
          const body = this.parseStatement();
          this.expect('while'); this.expect('(');
          const cond = this.parseExpression(); this.expect(')'); this.expect(';');
          return { type: 'DoWhile', body, cond };
        }
        case 'switch': {
          this.i++; this.expect('(');
          const disc = this.parseExpression(); this.expect(')'); this.expect('{');
          const cases = [];
          while (!this.atEnd() && !this.is('}')) {
            if (this.eat('case')) {
              const pat = this.parsePattern();
              this.expect(':');
              const stmts = [];
              while (!this.atEnd() && !this.is('case') && !this.is('default') && !this.is('}')) stmts.push(this.parseStatement());
              cases.push({ pat, stmts, isDefault: false });
            } else if (this.eat('default')) {
              this.expect(':');
              const stmts = [];
              while (!this.atEnd() && !this.is('case') && !this.is('default') && !this.is('}')) stmts.push(this.parseStatement());
              cases.push({ pat: null, stmts, isDefault: true });
            } else { this.i++; }
          }
          this.expect('}');
          return { type: 'Switch', disc, cases };
        }
        case 'return': {
          this.i++;
          let expr = null;
          if (!this.is(';')) expr = this.parseExpression();
          this.expect(';');
          return { type: 'Return', expr };
        }
        case 'break': { this.i++; if (this.isId()) this.i++; this.expect(';'); return { type: 'Break' }; }
        case 'continue': { this.i++; if (this.isId()) this.i++; this.expect(';'); return { type: 'Continue' }; }
        case 'try': {
          this.i++;
          const block = this.parseBlock();
          const catches = [];
          while (this.is('on') || this.is('catch')) {
            let type = null, name = null, name2 = null;
            if (this.eat('on')) type = this.parseType().base;
            if (this.eat('catch')) {
              this.expect('('); name = this.next().v; if (this.eat(',')) name2 = this.next().v; this.expect(')');
            }
            const body = this.parseBlock();
            catches.push({ type, name, name2, body });
          }
          let fin = null;
          if (this.eat('finally')) fin = this.parseBlock();
          return { type: 'Try', block, catches, fin };
        }
        case 'throw': { this.i++; const e = this.parseExpression(); this.expect(';'); return { type: 'Throw', expr: e }; }
        case 'assert': {
          this.i++; if (this.is('(')) this.skipBalanced('(', ')'); this.expect(';');
          return { type: 'Empty' };
        }
        case 'yield': { // not supported meaningfully
          this.i++; if (this.eat('*')) {}
          let e = null; if (!this.is(';')) e = this.parseExpression();
          this.expect(';'); return { type: 'Yield', expr: e };
        }
      }
      // label
      if (this.isId() && this.v(1) === ':' && !['default'].includes(this.v())) {
        this.i += 2;
        return this.parseStatement();
      }
      // local var declaration?
      const save = this.save();
      const vd = this.tryParseVarDecl(false);
      if (vd) return vd;
      this.restore(save);
      // local function declaration?
      if (this.is('final') || this.is('const') || this.is('var') || this.is('late')) {
        // should have been parsed by tryParseVarDecl; if we are here it's a syntax error or destructuring
      }
      let fn = null;
      try { fn = this.tryParseFunction(false, ''); } catch (e) { fn = null; }
      if (fn) return { type: 'FuncDecl', fn };
      this.restore(save);
      // expression statement (may be multiple comma separated? Dart doesn't have comma operator outside for)
      const expr = this.parseExpression();
      this.expect(';');
      return { type: 'ExprStmt', expr };
    }

    parsePattern() {
      // supports literals, _, relational (>= x), or-patterns not needed
      const start = this.save();
      if (this.is('_')) { this.i++; return { type: 'Wildcard' }; }
      const ops = ['<=', '>=', '<', '>', '==', '!='];
      if (ops.includes(this.v())) {
        const op = this.next().v;
        const rhs = this.parseUnary();
        return { type: 'RelPat', op, rhs };
      }
      if (this.v() === 'final' || this.v() === 'var') { this.i++; }
      // typed variable pattern `int x` not supported specially; try expression
      try {
        const e = this.parseExpression();
        return { type: 'ExprPat', expr: e };
      } catch (err) { this.restore(start); throw err; }
    }

    parseExpression() {
      // cascade at assignment level
      const start = this.save();
      const left = this.parseConditional();
      if (ASSIGN_OPS.has(this.v()) && this.tt() === 'op') {
        const op = this.next().v;
        const right = this.parseExpression();
        return { type: 'Assign', op, target: left, value: right };
      }
      // cascade
      if (this.is('..') || this.is('?..')) {
        const target = left;
        const sections = [];
        while (this.is('..') || this.is('?..')) {
          this.i++;
          if (this.is('[')) { // ..[index] = value
            const idx = this.parseExpression(); this.expect(']');
            let op = null, value = null;
            if (ASSIGN_OPS.has(this.v())) { op = this.next().v; value = this.parseExpression(); }
            sections.push({ kind: 'index', index: idx, op, value });
            continue;
          }
          const name = this.next().v;
          if (this.is('(')) {
            const args = this.parseArgs();
            sections.push({ kind: 'call', name, args });
          } else if (ASSIGN_OPS.has(this.v())) {
            const op = this.next().v;
            const value = this.parseExpression();
            sections.push({ kind: 'assign', name, op, value });
          } else {
            sections.push({ kind: 'prop', name });
          }
        }
        void start;
        return { type: 'Cascade', target, sections };
      }
      return left;
    }

    parseConditional() {
      const cond = this.parseIfNull();
      if (this.eat('?')) {
        const then = this.parseExpression();
        this.expect(':');
        const alt = this.parseExpression();
        return { type: 'Cond', cond, then, alt };
      }
      return cond;
    }

    parseIfNull() {
      let left = this.parseBinary(1);
      if (this.is('??')) {
        this.i++;
        const right = this.parseIfNull();
        return { type: 'Binary', op: '??', left, right };
      }
      return left;
    }

    parseBinary(level) {
      if (level > BIN_LEVELS.length) return this.parseUnary();
      let left = this.parseBinary(level + 1);
      while (true) {
        const ops = BIN_LEVELS[level - 1];
        const tk = this.t();
        let matched = null;
        if (tk.t === 'op' && ops.includes(tk.v)) matched = tk.v;
        if (tk.t === 'ident' && ops.includes(tk.v)) matched = tk.v;
        if (!matched) break;
        // avoid consuming '>' when it's part of a generic or '=>' (handled by tokenizer as =>)
        if (matched === 'is' && this.v(1) === '!') {
          this.i += 2;
          const ty = this.parseType();
          left = { type: 'Is', expr: left, testType: ty, negate: true };
          continue;
        }
        if (matched === 'is') {
          this.i++;
          const ty = this.parseType();
          left = { type: 'Is', expr: left, testType: ty, negate: false };
          continue;
        }
        if (matched === 'as') {
          this.i++;
          const ty = this.parseType();
          left = { type: 'As', expr: left, testType: ty };
          continue;
        }
        this.i++;
        const right = this.parseBinary(level + 1);
        left = { type: 'Binary', op: matched, left, right };
      }
      return left;
    }

    parseUnary() {
      const v = this.v();
      if (v === 'await' && this.tt() === 'ident') {
        this.i++;
        const expr = this.parseUnary();
        return { type: 'Await', expr };
      }
      if (['-', '!', '~', '++', '--'].includes(v) && this.tt() === 'op') {
        this.i++;
        const arg = this.parseUnary();
        if (v === '-' && arg.type === 'Num' && !arg.isDouble) return { type: 'Num', value: -arg.value, isDouble: false };
        return { type: 'Unary', op: v, arg };
      }
      if (v === 'throw') {
        this.i++;
        const expr = this.parseExpression();
        return { type: 'ThrowExpr', expr };
      }
      return this.parsePostfix();
    }

    looksLikeLambda() {
      // current token is '(' ; find matching ')' then check for '=>' , '{', or 'async'
      let depth = 0, k = this.i;
      while (k < this.toks.length) {
        const v = this.toks[k].v;
        if (v === '(') depth++;
        else if (v === ')') { depth--; if (depth === 0) { k++; break; } }
        k++;
      }
      const nxt = this.toks[k];
      if (!nxt) return false;
      if (nxt.v === '=>' || nxt.v === '{') return true;
      if (nxt.v === 'async' && this.toks[k + 1] && (this.toks[k + 1].v === '=>' || this.toks[k + 1].v === '{')) return true;
      return false;
    }

    parsePostfix() {
      let expr = this.parsePrimary();
      while (true) {
        if (this.is('(')) {
          const args = this.parseArgs();
          expr = { type: 'Call', callee: expr, args };
        } else if (this.is('.')) {
          this.i++;
          const name = this.next().v;
          expr = { type: 'Member', obj: expr, name, nullAware: false };
        } else if (this.is('?.')) {
          this.i++;
          if (this.is('[')) {
            this.i++; const idx = this.parseExpression(); this.expect(']');
            expr = { type: 'Index', obj: expr, index: idx, nullAware: true };
          } else {
            const name = this.next().v;
            expr = { type: 'Member', obj: expr, name, nullAware: true };
          }
        } else if (this.is('[')) {
          this.i++;
          const idx = this.parseExpression();
          this.expect(']');
          expr = { type: 'Index', obj: expr, index: idx, nullAware: false };
        } else if (this.is('!')) {
          // postfix null assertion (careful: `!=` is separate token)
          this.i++;
          expr = { type: 'NonNull', expr };
        } else if (this.is('++') || this.is('--')) {
          const op = this.next().v;
          expr = { type: 'Postfix', op, arg: expr };
        } else if (this.is('<')) {
          // possible generic call: foo<int>(...) — try lookahead
          const save = this.save();
          let ok = false;
          try {
            this.skipGenerics();
            if (this.is('(')) ok = true;
          } catch (e) { ok = false; }
          if (ok) {
            // type args ignored, loop will parse '(' next
            continue;
          }
          this.restore(save);
          break;
        } else break;
      }
      return expr;
    }

    parseArgs() {
      this.expect('(');
      const args = [];
      while (!this.atEnd() && !this.is(')')) {
        // named argument: ident ':' expr
        if (this.isId() && this.v(1) === ':') {
          const name = this.next().v; this.i++;
          const value = this.parseExpression();
          args.push({ name, value });
        } else {
          args.push({ value: this.parseExpression() });
        }
        if (!this.eat(',')) break;
      }
      this.expect(')');
      return args;
    }

    parsePrimary() {
      const tk = this.t();
      if (tk.t === 'num') { this.i++; return { type: 'Num', value: tk.v, isDouble: tk.isDouble }; }
      if (tk.t === 'str') {
        const parts = [];
        while (this.t().t === 'str') { const s = this.next(); parts.push({ raw: s.raw, rawString: s.rawString }); }
        return { type: 'Str', parts };
      }
      if (this.is('true')) { this.i++; return { type: 'Bool', value: true }; }
      if (this.is('false')) { this.i++; return { type: 'Bool', value: false }; }
      if (this.is('null')) { this.i++; return { type: 'Null' }; }
      if (this.is('this')) { this.i++; return { type: 'This' }; }
      if (this.is('super')) { this.i++; return { type: 'Super' }; }
      if (this.is('const') || this.is('new')) {
        this.i++;
        // const Duration(...) / const [...] / const {...} / const Class(...)
        if (this.is('[') || this.is('{')) { const lit = this.parsePrimary(); lit.isConst = true; return lit; }
        if (this.is('<')) {
          const save = this.save();
          const ty = this.parseType();
          if (this.is('[') || this.is('{')) { const lit = this.parsePrimary(); lit.isConst = true; lit.typeArg = ty.base; return lit; }
          this.restore(save);
        }
        const p = this.parsePostfix();
        p.isConst = true;
        return p;
      }
      if (this.is('[')) return this.parseListLiteral();
      if (this.is('{')) return this.parseBraceLiteral(null);
      if (this.is('<')) {
        // typed collection literal: <int>[...] / <String, int>{...} / <int>{}
        const save = this.save();
        try {
          this.i++; // consume '<'
          const t1 = this.parseType();
          let ty;
          if (this.is(',')) {
            this.i++;
            const t2 = this.parseType();
            ty = { base: 'Map', args: [t1.base, t2.base] };
          } else {
            ty = { base: t1.base, args: [t1.base] };
          }
          if (this.is('>>')) {
            const tk = this.t();
            this.toks.splice(this.i, 1, { t: 'op', v: '>', pos: tk.pos, spaceBefore: false }, { t: 'op', v: '>', pos: tk.pos + 1, spaceBefore: false });
          }
          if (this.eat('>')) {
            if (this.is('[')) { const lit = this.parseListLiteral(); lit.typeArg = t1.base; lit.explicitType = ty; return lit; }
            if (this.is('{')) { const lit = this.parseBraceLiteral(ty); return lit; }
          }
        } catch (e) { /* fall through */ }
        this.restore(save);
      }
      if (this.is('switch') && this.v(1) === '(') return this.parseSwitchExpr();
      if (this.is('(')) {
        if (this.looksLikeLambda()) {
          const params = this.parseParams();
          let isAsync = false;
          if (this.eat('async')) isAsync = true;
          if (this.is('{')) {
            const body = this.parseBlock();
            return { type: 'Lambda', params, body, isAsync, arrow: false };
          }
          this.expect('=>');
          const expr = this.parseExpression();
          return { type: 'Lambda', params, body: { type: 'Block', stmts: [{ type: 'Return', expr }] }, isAsync, arrow: true };
        }
        this.i++;
        const e = this.parseExpression();
        this.expect(')');
        return { type: 'Paren', expr: e };
      }
      if (this.is('[')) return this.parseListLiteral();
      if (tk.t === 'ident') {
        this.i++;
        return { type: 'Ident', name: tk.v };
      }
      throw syntax(`Unexpected token '${tk.v}'`, tk.pos);
    }

    parseSwitchExpr() {
      this.expect('switch'); this.expect('(');
      const disc = this.parseExpression();
      this.expect(')'); this.expect('{');
      const cases = [];
      while (!this.atEnd() && !this.is('}')) {
        let pat = null;
        if (this.eat('_')) pat = { type: 'Wildcard' };
        else pat = this.parsePattern();
        this.expect('=>');
        const value = this.parseExpression();
        cases.push({ pat, value });
        if (!this.eat(',')) break;
      }
      this.expect('}');
      return { type: 'SwitchExpr', disc, cases };
    }

    parseListLiteral() {
      this.expect('[');
      const elems = [];
      while (!this.atEnd() && !this.is(']')) {
        elems.push(this.parseCollectionElement());
        if (!this.eat(',')) break;
      }
      this.expect(']');
      return { type: 'ListLit', elems };
    }

    parseCollectionElement() {
      if (this.is('...') || this.is('...?')) {
        const nullAware = this.next().v === '...?';
        return { kind: 'spread', expr: this.parseExpression(), nullAware };
      }
      if (this.is('if') && this.tt(1) === 'op' && this.v(1) === '(') {
        this.i++; this.expect('(');
        const cond = this.parseExpression(); this.expect(')');
        const then = this.parseCollectionElement();
        let alt = null;
        if (this.eat('else')) alt = this.parseCollectionElement();
        return { kind: 'if', cond, then, alt };
      }
      if (this.is('for') && this.v(1) === '(') {
        this.i++; this.expect('(');
        const save = this.save();
        // for-in?
        let isForIn = false;
        let depth = 0;
        for (let k = this.i; k < this.toks.length; k++) {
          const tk = this.toks[k];
          if (tk.v === '(' || tk.v === '[' || tk.v === '{') depth++;
          else if (tk.v === ')' || tk.v === ']' || tk.v === '}') { if (depth === 0) break; depth--; }
          else if (depth === 0 && tk.v === 'in') { isForIn = true; break; }
          else if (depth === 0 && tk.v === ';') break;
        }
        if (isForIn) {
          while (this.is('final') || this.is('var') || this.is('const')) this.i++;
          if (this.isId() && this.tt(1) === 'ident' && this.v(1) !== 'in') this.parseType();
          const name = this.next().v; this.expect('in');
          const iterable = this.parseExpression(); this.expect(')');
          const body = this.parseCollectionElement();
          return { kind: 'forin', name, iterable, body };
        }
        this.restore(save);
        // classic for
        let init = null;
        if (this.is(';')) this.i++;
        else {
          init = this.tryParseVarDecl(false);
          if (!init) { const list = []; do { list.push(this.parseExpression()); } while (this.eat(',')); this.expect(';'); init = { type: 'ExprStmt', expr: list.length === 1 ? list[0] : { type: 'Seq', exprs: list } }; }
        }
        let cond = null; if (!this.is(';')) cond = this.parseExpression(); this.expect(';');
        const updates = []; if (!this.is(')')) { do { updates.push(this.parseExpression()); } while (this.eat(',')); }
        this.expect(')');
        const body = this.parseCollectionElement();
        return { kind: 'for', init, cond, updates, body };
      }
      return { kind: 'expr', expr: this.parseExpression() };
    }

    parseBraceLiteral(type) {
      // { } empty map; { k: v } map; { a, b } set
      this.expect('{');
      if (this.is('}')) { this.i++; return { type: 'MapLit', entries: [], isSet: type && type.args.length <= 1 && type.args.length === 1 ? true : false, explicitType: type }; }
      // lookahead: map if first element is expr ':' ...; handle spread & if/for as elements
      const isMap = (() => {
        if (type && type.args && type.args.length === 2) return true;
        if (type && type.args && type.args.length === 1) return false;
        // scan: from current to matching ',' or '}' at depth 0; if ':' before -> map
        let depth = 0;
        for (let k = this.i; k < this.toks.length; k++) {
          const v = this.toks[k].v;
          if (v === '(' || v === '[' || v === '{') depth++;
          else if (v === ')' || v === ']' || v === '}') { if (depth === 0) break; depth--; }
          else if (depth === 0 && v === ':') return true;
          else if (depth === 0 && v === ',') return false;
          else if (v === '?' && this.toks[k + 1] && this.toks[k + 1].v !== ':') { /* ternary */ }
        }
        return false;
      })();
      if (isMap) {
        const entries = [];
        while (!this.atEnd() && !this.is('}')) {
          if (this.is('...') || this.is('...?')) {
            this.i++;
            entries.push({ kind: 'spread', expr: this.parseExpression() });
          } else if (this.is('if') && this.v(1) === '(') {
            this.i++; this.expect('('); const cond = this.parseExpression(); this.expect(')');
            const thenE = this.parseMapEntry(); let altE = null; if (this.eat('else')) altE = this.parseMapEntry();
            entries.push({ kind: 'if', cond, then: thenE, alt: altE });
          } else if (this.is('for') && this.v(1) === '(') {
            // collection-for over map entries
            this.i++; this.expect('(');
            let isForIn = false, depth = 0;
            for (let k = this.i; k < this.toks.length; k++) { const v = this.toks[k].v; if (v === '(' || v === '[' || v === '{') depth++; else if (v === ')' || v === ']' || v === '}') { if (depth === 0) break; depth--; } else if (depth === 0 && v === 'in') { isForIn = true; break; } else if (depth === 0 && v === ';') break; }
            if (isForIn) {
              while (this.is('final') || this.is('var') || this.is('const')) this.i++;
              if (this.isId() && this.tt(1) === 'ident' && this.v(1) !== 'in') this.parseType();
              const name = this.next().v; this.expect('in'); const iterable = this.parseExpression(); this.expect(')');
              const entry = this.parseMapEntry();
              entries.push({ kind: 'forin', name, iterable, entry });
            }
          } else {
            entries.push(this.parseMapEntry());
          }
          if (!this.eat(',')) break;
        }
        this.expect('}');
        return { type: 'MapLit', entries, isSet: false, explicitType: type };
      }
      const elems = [];
      while (!this.atEnd() && !this.is('}')) {
        elems.push(this.parseCollectionElement());
        if (!this.eat(',')) break;
      }
      this.expect('}');
      return { type: 'SetLit', elems, explicitType: type };
    }

    parseMapEntry() {
      const key = this.parseExpression();
      this.expect(':');
      const value = this.parseExpression();
      return { key, value };
    }
  }

  // remove accidental label (kept for clarity in parseCollectionElement)
  function parseDart(src) { return new Parser(src).parseProgram(); }
  function parseDartExpr(src) {
    const p = new Parser(src);
    const e = p.parseExpression();
    if (!p.atEnd()) {
      // allow trailing semicolon / whitespace
      if (p.is(';')) { p.i++; }
      if (!p.atEnd()) throw syntax(`Unexpected '${p.v()}' after expression`, p.t().pos);
    }
    return e;
  }
  root.__DartLiteParser = { Parser, parseDart, parseDartExpr, tokenize, syntax };
})(typeof window !== 'undefined' ? window : globalThis);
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
