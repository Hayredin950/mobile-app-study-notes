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
