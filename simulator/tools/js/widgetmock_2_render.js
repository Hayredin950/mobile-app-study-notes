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
