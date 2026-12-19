/* ==========================================================================
   Interactive demos — Book 4: Row/Column layout, overflow, Container styling
   ========================================================================== */
(function () {
  'use strict';
  const DEMOS = window.DEMOS;

  // ------------------------------------------------------ layout-playground
  DEMOS['layout-playground'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const mainVals = ['start', 'center', 'end', 'spaceBetween', 'spaceAround', 'spaceEvenly'];
    const crossVals = ['start', 'center', 'end', 'stretch'];
    const mainNames = { start: 'MainAxisAlignment.start', center: 'MainAxisAlignment.center', end: 'MainAxisAlignment.end', spaceBetween: 'MainAxisAlignment.spaceBetween', spaceAround: 'MainAxisAlignment.spaceAround', spaceEvenly: 'MainAxisAlignment.spaceEvenly' };
    const crossNames = { start: 'CrossAxisAlignment.start', center: 'CrossAxisAlignment.center', end: 'CrossAxisAlignment.end', stretch: 'CrossAxisAlignment.stretch' };
    root.innerHTML = `
<div class="lab">
  <div class="lab-grid two">
    <div class="lab-col">
      <div class="control">Direction
        <div class="seg" id="lpDir"><button type="button" data-dir="row" class="active">Row (horizontal)</button><button type="button" data-dir="column">Column (vertical)</button></div>
      </div>
      <label class="control">mainAxisAlignment (distributes free space along the main axis)
        <select id="lpMain" class="select-input">${mainVals.map(v => `<option value="${v}"${v === 'spaceBetween' ? ' selected' : ''}>${v}</option>`).join('')}</select>
      </label>
      <label class="control">crossAxisAlignment (aligns on the other axis)
        <select id="lpCross" class="select-input">${crossVals.map(v => `<option value="${v}"${v === 'center' ? ' selected' : ''}>${v}</option>`).join('')}</select>
      </label>
      <label class="control">Child width: <span class="val" id="lpWVal">80</span> px
        <input type="range" id="lpW" min="40" max="140" step="10" value="80">
      </label>
      <label class="switch"><input type="checkbox" id="lpExp"><span class="track"></span>Make B <b>Expanded</b> (fills leftover space)</label>
      <div class="lab-callout" id="lpNote"></div>
    </div>
    <div class="lab-col">
      <div class="lp-stage"><div class="lp-canvas dir-row" id="lpCanvas"><div class="lp-box">A</div><div class="lp-box b">B</div><div class="lp-box c">C</div></div></div>
      <pre class="code-mini" id="lpCode" style="max-height:230px"></pre>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    let dir = 'row';
    const justifyMap = { start: 'flex-start', center: 'center', end: 'flex-end', spaceBetween: 'space-between', spaceAround: 'space-around', spaceEvenly: 'space-evenly' };
    const alignMap = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' };
    function render() {
      const main = $('#lpMain').value, cross = $('#lpCross').value, w = Number($('#lpW').value), exp = $('#lpExp').checked;
      $('#lpWVal').textContent = String(w);
      const canvas = $('#lpCanvas');
      canvas.className = 'lp-canvas dir-' + dir;
      canvas.style.justifyContent = justifyMap[main];
      canvas.style.alignItems = alignMap[cross];
      canvas.style.gap = '0';
      const boxes = Array.from(canvas.querySelectorAll('.lp-box'));
      boxes.forEach((b, i) => {
        b.classList.toggle('expanded', exp && i === 1);
        b.classList.remove('tall');
        if (dir === 'row') {
          b.style.width = (exp && i === 1) ? '' : w + 'px';
          b.style.height = '';
        } else {
          b.style.width = cross === 'stretch' ? '' : w + 'px';
          b.style.height = (exp && i === 1) ? '' : '44px';
        }
      });
      // overflow hint
      const avail = Math.max(0, canvas.clientWidth - 32);
      const overflow = (dir === 'row' && !exp) ? (w * 3 - avail) : 0;
      const note = $('#lpNote');
      const axis = dir === 'row' ? 'horizontal (left → right)' : 'vertical (top → bottom)';
      const crossAxis = dir === 'row' ? 'vertical' : 'horizontal';
      if (overflow > 0) {
        note.className = 'lab-callout warn';
        note.innerHTML = `<b>Main axis is ${axis}.</b> ${esc(mainNames[main])} places children with this rule; the 3 × ${w}px children exceed the ${avail}px available by ${Math.round(overflow)}px — a real Row would throw <b>RenderFlex overflowed by ${Math.round(overflow)} pixels on the right</b>. Turn on <b>Expanded</b> for B to let it shrink.`;
      } else {
        let rule = '';
        if (main === 'start') rule = 'children pack at the start of the main axis; free space stays at the end.';
        else if (main === 'center') rule = 'children are grouped in the middle; free space is split at both ends.';
        else if (main === 'end') rule = 'children pack at the end of the main axis; free space stays at the start.';
        else if (main === 'spaceBetween') rule = 'first and last child touch the edges; free space is divided evenly <b>between</b> children.';
        else if (main === 'spaceAround') rule = 'every child gets equal space on both sides (outer edges get half).';
        else if (main === 'spaceEvenly') rule = 'free space is divided equally before, between and after children.';
        note.className = 'lab-callout';
        note.innerHTML = `<b>Main axis = ${axis}.</b> ${esc(mainNames[main])}: ${rule} <b>Cross axis = ${crossAxis}</b>: ${esc(crossNames[cross])} aligns children on it.${exp ? ' <b>Expanded</b> gives B flex: 1, so it absorbs the leftover space after A and C take their natural widths.' : ''}`;
      }
      // code
      const childCode = (name, i) => {
        if (exp && i === 1) return `    Expanded(child: Container(height: 44, child: const Text('B'))),`;
        if (dir === 'row') return `    Container(width: ${w}, height: 44, child: const Text('${name}')),`;
        return `    Container(width: ${cross === 'stretch' ? 'double.infinity' : w}, height: 44, child: const Text('${name}')),`;
      };
      const code = `${dir === 'row' ? 'Row' : 'Column'}(\n  mainAxisAlignment: ${mainNames[main]},\n  crossAxisAlignment: ${crossNames[cross]},\n  children: [\n${childCode('A', 0)}\n${childCode('B', 1)}\n${childCode('C', 2)}\n  ],\n)`;
      $('#lpCode').innerHTML = S.hl(code);
    }
    root.querySelector('#lpDir').addEventListener('click', e => {
      const b = e.target.closest('[data-dir]');
      if (!b) return;
      dir = b.dataset.dir;
      root.querySelectorAll('#lpDir button').forEach(x => x.classList.toggle('active', x === b));
      render();
    });
    ['#lpMain', '#lpCross', '#lpW', '#lpExp'].forEach(sel => {
      $(sel).addEventListener('input', render);
      $(sel).addEventListener('change', render);
    });
    window.addEventListener('resize', render);
    render();
  };

  // ---------------------------------------------------------- overflow-lab
  DEMOS['overflow-lab'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    root.innerHTML = `
<div class="lab">
  <div class="seg" id="ovTabs">
    <button type="button" data-tab="row" class="active">Row overflow</button>
    <button type="button" data-tab="col">Unbounded height error</button>
  </div>
  <div id="ovRowPane">
    <div class="lab-grid two">
      <div class="lab-col">
        <label class="control">Available screen width: <span class="val" id="ovSwVal">292</span> px
          <input type="range" id="ovScreenW" min="220" max="360" step="8" value="292">
        </label>
        <label class="control">Each child's width: <span class="val" id="ovCwVal">120</span> px
          <input type="range" id="ovChildW" min="50" max="200" step="5" value="120">
        </label>
        <label class="switch"><input type="checkbox" id="ovExpanded"><span class="track"></span>Wrap each child in <b>Expanded</b> (the fix)</label>
        <div id="ovRowMsg"></div>
        <div class="lab-callout" id="ovRowNote"></div>
      </div>
      <div class="lab-col">
        <div class="lp-stage" style="align-items:center;padding:18px 10px;background:#e9eef5">
          <div id="ovScreen" style="background:#f4f7fb;border:10px solid #0a1626;border-radius:28px;padding:12px;box-shadow:0 16px 34px rgba(10,24,44,.25)"></div>
        </div>
        <pre class="code-mini" id="ovRowCode"></pre>
      </div>
    </div>
  </div>
  <div id="ovColPane" hidden>
    <div class="lab-grid two">
      <div class="lab-col">
        <div class="lab-callout"><b>The scenario:</b> a page <code>Column</code> with a title and a <code>ListView</code> of 8 items underneath. A Column gives non-flex children <b>unbounded height</b>, so the ListView has no height to fill.</div>
        <label class="switch"><input type="checkbox" id="ovExp"><span class="track"></span>Wrap the ListView in <b>Expanded</b></label>
        <label class="switch"><input type="checkbox" id="ovSized"><span class="track"></span>Wrap it in <b>SizedBox(height: 150)</b></label>
        <label class="switch"><input type="checkbox" id="ovShrink"><span class="track"></span>Set <b>shrinkWrap: true</b> on the ListView</label>
        <div id="ovColMsg"></div>
        <div class="lab-callout" id="ovColNote"></div>
        <pre class="code-mini" id="ovColCode" style="max-height:200px"></pre>
      </div>
      <div class="lab-col">
        <div class="phone-frame small" style="width:260px"><div class="pf-notch"></div><div class="pf-status"><span>9:41</span><span>▮▮▮ 100%</span></div><div class="pf-screen" style="height:400px;background:#fff"><div id="ovColScreen" style="display:flex;flex-direction:column;height:100%;padding:12px;gap:8px;background:#f4f7fb"></div></div></div>
      </div>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    $('#ovTabs').addEventListener('click', e => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      root.querySelectorAll('#ovTabs button').forEach(x => x.classList.toggle('active', x === b));
      const tab = b.dataset.tab;
      $('#ovRowPane').hidden = tab !== 'row';
      $('#ovColPane').hidden = tab !== 'col';
    });

    // ----- Row mode
    function renderRow() {
      const sw = Number($('#ovScreenW').value), cw = Number($('#ovChildW').value);
      const exp = $('#ovExpanded').checked;
      $('#ovSwVal').textContent = String(sw);
      $('#ovCwVal').textContent = String(cw);
      const screen = $('#ovScreen');
      screen.style.width = (sw + 24) + 'px';
      screen.style.maxWidth = '100%';
      const innerW = sw - 24; // padding 12 each side
      // gap 8 between 3 items
      const gap = 8;
      const fixedTotal = cw * 3 + gap * 2;
      const overflow = exp ? 0 : Math.max(0, fixedTotal - innerW);
      const boxBase = 'display:flex;align-items:center;justify-content:center;height:46px;border-radius:8px;font-weight:700;font-size:14px;flex-shrink:0;';
      const colors = ['background:#dbeafe;border:1.5px solid #7aa7e0;color:#17406f', 'background:#dcf3e5;border:1.5px solid #6dba8e;color:#1f5e3b', 'background:#f6e6f7;border:1.5px solid #c48fca;color:#6a2f72'];
      if (overflow > 0) {
        screen.innerHTML = `<div class="wm-overflow" style="height:58px;border-radius:10px">
  <div class="wm-overflow-inner" style="width:${fixedTotal + 8}px;gap:${gap}px;padding:0 4px;background:transparent">
    ${['A', 'B', 'C'].map((t, i) => `<div style="${boxBase}width:${cw}px;${colors[i]}">${t} · ${cw}px</div>`).join('')}
  </div>
  <span class="wm-overflow-tag" style="align-self:flex-end;margin-bottom:4px">overflowed by ${overflow}px</span>
</div>
<div style="margin-top:10px;font-size:12px;color:#6b7a8c;font-family:var(--mono)">Row viewport: ${innerW}px · children: 3 × ${cw}px + gaps</div>`;
        $('#ovRowMsg').innerHTML = `<div class="error-box"><span class="e-title">FlutterError — RenderFlex overflowed</span>A RenderFlex overflowed by ${overflow} pixels on the right.\nThe relevant error-causing widget was: Row\nThe overflowing RenderFlex has an orientation of Axis.horizontal.</div>`;
        $('#ovRowNote').className = 'lab-callout bad';
        $('#ovRowNote').innerHTML = `<b>Why it happens:</b> a Row lays out children at their natural widths (${cw}px each) and cannot shrink them. ${cw * 3}px + gaps exceeds the ${innerW}px it was given, so the extra <b>${overflow}px</b> is drawn outside the bound (yellow-and-black stripes in debug). <b>Fixes:</b> wrap children in <code>Expanded</code>/<code>Flexible</code> (try the toggle), use <code>Wrap</code>, or make the row scroll inside a <code>SingleChildScrollView(scrollDirection: Axis.horizontal)</code>.`;
      } else {
        const count = 3;
        screen.innerHTML = `<div style="display:flex;gap:${gap}px;align-items:center">${['A', 'B', 'C'].map((t, i) => `<div style="${boxBase}${exp ? 'flex:1 1 0;min-width:0;' : `width:${cw}px;`}${colors[i]}">${t}${exp ? '' : ' · ' + cw + 'px'}</div>`).join('')}</div>
<div style="margin-top:10px;font-size:12px;color:#6b7a8c;font-family:var(--mono)">${exp ? 'Expanded → each child gets an equal share of the width' : `Fits: 3 × ${cw}px + ${gap * 2}px gaps ≤ ${innerW}px`}</div>`;
        $('#ovRowMsg').innerHTML = exp
          ? `<div class="lab-callout good"><b>Fixed with Expanded.</b> Each child gets <code>flex: 1</code> and a flex-basis of 0, so Row divides its width evenly and nothing overflows — text inside should use <code>overflow: TextOverflow.ellipsis</code> or wrap if it is long.</div>`
          : `<div class="lab-callout good"><b>No overflow.</b> The children fit inside the viewport with ${Math.max(0, innerW - fixedTotal)}px to spare.</div>`;
        $('#ovRowNote').className = 'lab-callout';
        $('#ovRowNote').innerHTML = exp
          ? '<b>Expanded</b> tells Row “give this child whatever space is left after inflexible children”. It is the standard fix for RenderFlex overflow — but if children have large fixed minimum widths or long unbreakable text, you may still overflow.'
          : '<b>Still fits — now shrink the screen width or widen the children</b> until the yellow-and-black stripe appears and the error box reports the exact overflow in pixels.';
      }
      const code = `Row(\n  children: [\n${['A', 'B', 'C'].map(t => exp ? `    Expanded(child: Container(height: 46, child: const Text('${t}'))),` : `    Container(width: ${cw}, height: 46, child: const Text('${t}')),`).join('\n')}\n  ],\n)` +
        (overflow > 0 ? `\n\n// ⚠ RenderFlex overflowed by ${overflow} pixels on the right.` : exp ? '\n\n// ✓ Expanded children share the available width.' : '\n\n// ✓ Fits with the current widths.');
      $('#ovRowCode').innerHTML = S.hl(code);
    }
    ['#ovScreenW', '#ovChildW', '#ovExpanded'].forEach(sel => { $(sel).addEventListener('input', renderRow); $(sel).addEventListener('change', renderRow); });

    // ----- Column unbounded-height mode
    function renderCol() {
      const exp = $('#ovExp').checked, sized = $('#ovSized').checked, shrink = $('#ovShrink').checked;
      const items = ['Inbox', 'Starred', 'Sent', 'Drafts', 'Archive', 'Spam', 'Trash', 'All mail'];
      const rows = items.map((t, i) => `<div class="wm-listitem" style="border:1px solid #e8edf4;border-radius:8px;padding:8px 10px;flex-shrink:0"><span class="lead">${i + 1}</span><div class="tit">${t}</div></div>`).join('');
      const screen = $('#ovColScreen');
      let ok = true, mode = 'error';
      if (exp || sized) mode = 'bounded';
      else if (shrink) mode = 'shrink';
      if (mode === 'error') {
        ok = false;
        screen.innerHTML = `<div style="font-weight:700;font-size:15px;color:#10233b">Inbox</div>
<div style="flex:1;min-height:0;border:2px dashed #e0a800;border-radius:10px;background:#fff8e6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:10px;text-align:center">
  <span style="font-size:26px">🚨</span>
  <b style="font-size:13.5px;color:#7a5200">ListView has no bounded height</b>
  <span style="font-family:var(--mono);font-size:11px;color:#8a5a00">Vertical viewport was given unbounded height.</span>
</div>`;
        $('#ovColMsg').innerHTML = `<div class="error-box"><span class="e-title">FlutterError — Vertical viewport was given unbounded height</span>Vertical viewport was given unbounded height.\nViewports expand in the scrolling direction to fill their container. In this case, a vertical viewport was given an unlimited amount of vertical space in which to expand.</div>`;
        $('#ovColNote').className = 'lab-callout bad';
        $('#ovColNote').innerHTML = '<b>Why:</b> the outer Column measures non-flex children with <b>unbounded</b> vertical constraints. A ListView wants to fill whatever height it is given, cannot with infinite height, so it throws. <b>Fix:</b> give it a bounded height — wrap in <code>Expanded</code> (fills remaining Column space) or a <code>SizedBox(height: …)</code>; or use <code>shrinkWrap: true</code> for short lists.';
      } else if (mode === 'bounded') {
        const style = exp ? 'flex:1;min-height:0;overflow-y:auto' : 'height:150px;flex:none;overflow-y:auto';
        screen.innerHTML = `<div style="font-weight:700;font-size:15px;color:#10233b">Inbox</div>
<div style="${style};display:flex;flex-direction:column;gap:6px;border:1px solid #dbe4ef;border-radius:10px;padding:6px;background:#fff">${rows}</div>`;
        $('#ovColMsg').innerHTML = `<div class="lab-callout good"><b>Fixed${exp ? ' with Expanded' : ' with SizedBox(height: 150)'}.</b> The ListView now receives a bounded height${exp ? ' equal to the space left in the Column' : ' of 150px'}, builds lazily and scrolls its 8 items.</div>`;
        $('#ovColNote').className = 'lab-callout';
        $('#ovColNote').innerHTML = exp
          ? '<b>Expanded</b> gives the ListView a bounded height equal to the remaining Column space and still lets it build items lazily. This is the usual fix when the list should fill the rest of the screen.'
          : '<b>SizedBox(height: 150)</b> bounds the list explicitly. Good when the list only takes part of the screen; <code>Expanded</code> is better when it should take all remaining space.';
      } else {
        screen.innerHTML = `<div style="font-weight:700;font-size:15px;color:#10233b">Inbox</div>
<div style="flex:none;display:flex;flex-direction:column;gap:6px;border:1px solid #dbe4ef;border-radius:10px;padding:6px;background:#fff">${rows}</div>`;
        $('#ovColMsg').innerHTML = `<div class="lab-callout warn"><b>Works, but with a cost:</b> <code>shrinkWrap: true</code> sizes the ListView to the total height of all 8 children. The list is no longer lazy (it builds every item up front) and cannot scroll on its own once it exceeds the screen.</div>`;
        $('#ovColNote').className = 'lab-callout warn';
        $('#ovColNote').innerHTML = '<b>shrinkWrap</b> makes the viewport ask children for their natural height instead of expanding infinitely, so the unbounded error disappears. Use it only for short lists; for long lists keep the ListView lazy and give it bounded height with <code>Expanded</code> or <code>SizedBox</code>.';
      }
      let code;
      if (mode === 'bounded' && exp) code = `Column(\n  children: [\n    const Text('Inbox'),\n    Expanded(child: ListView(children: items)),\n  ],\n)`;
      else if (mode === 'bounded') code = `Column(\n  children: [\n    const Text('Inbox'),\n    SizedBox(height: 150, child: ListView(children: items)),\n  ],\n)`;
      else if (mode === 'shrink') code = `Column(\n  children: [\n    const Text('Inbox'),\n    ListView(shrinkWrap: true, children: items),\n  ],\n)`;
      else code = `Column(\n  children: [\n    const Text('Inbox'),\n    ListView(children: items), // ⚠ Vertical viewport was given unbounded height.\n  ],\n)`;
      $('#ovColCode').innerHTML = S.hl(code);
    }
    ['#ovExp', '#ovSized', '#ovShrink'].forEach(sel => $(sel).addEventListener('change', renderCol));
    renderRow(); renderCol();
  };

  // ----------------------------------------------------------- container-lab
  DEMOS['container-lab'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const colors = [
      { key: 'blue', label: 'Blue', hex: '#2f6db3', dart: 'Colors.blue', dark: false },
      { key: 'teal', label: 'Teal', hex: '#0e7c86', dart: 'Colors.teal', dark: false },
      { key: 'amber', label: 'Amber', hex: '#f2b134', dart: 'Colors.amber', dark: true },
      { key: 'red', label: 'Red', hex: '#d9534f', dart: 'Colors.red', dark: false },
      { key: 'plum', label: 'Plum', hex: '#6a4c93', dart: 'Colors.deepPurple', dark: false },
      { key: 'none', label: 'None', hex: 'transparent', dart: 'null', dark: true },
    ];
    root.innerHTML = `
<div class="lab">
  <div class="lab-grid two">
    <div class="lab-col">
      <div class="control">Colour
        <div class="lab-row" id="cnColors">${colors.map(c => `<button type="button" class="chip${c.key === 'blue' ? ' active' : ''}" data-color="${c.key}"><span class="chip-dot" style="background:${c.hex === 'transparent' ? '#fff' : c.hex};${c.hex === 'transparent' ? 'border:1px solid #94a3b8' : ''}"></span>${c.label}</button>`).join('')}</div>
      </div>
      <label class="switch"><input type="checkbox" id="cnDeco"><span class="track"></span>Use <b>BoxDecoration</b> (radius, border, shadow)</label>
      <label class="switch danger"><input type="checkbox" id="cnBoth"><span class="track"></span>Also pass <b>color:</b> alongside decoration (triggers assert)</label>
      <label class="control">Padding (inside): <span class="val" id="cnPadVal">16</span> px
        <input type="range" id="cnPad" min="0" max="40" step="4" value="16">
      </label>
      <label class="control">Margin (outside): <span class="val" id="cnMarVal">12</span> px
        <input type="range" id="cnMar" min="0" max="40" step="4" value="12">
      </label>
      <label class="control">Border radius: <span class="val" id="cnRadVal">12</span> px
        <input type="range" id="cnRad" min="0" max="36" step="4" value="12">
      </label>
      <label class="control">Border width: <span class="val" id="cnBwVal">2</span> px
        <input type="range" id="cnBw" min="0" max="8" step="1" value="2">
      </label>
      <div class="lab-row">
        <label class="switch"><input type="checkbox" id="cnShadow" checked><span class="track"></span>boxShadow</label>
        <label class="control" style="flex-direction:row;align-items:center;gap:8px">Width: <input type="range" id="cnWidth" min="90" max="230" step="10" value="160"></label>
      </div>
    </div>
    <div class="lab-col">
      <div class="lp-canvas" id="cnCanvas" style="align-items:center;justify-content:center;min-height:240px"></div>
      <div id="cnMsg"></div>
      <pre class="code-mini" id="cnCode" style="max-height:260px"></pre>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    let colorKey = 'blue';
    $('#cnColors').addEventListener('click', e => {
      const b = e.target.closest('[data-color]');
      if (!b) return;
      colorKey = b.dataset.color;
      root.querySelectorAll('#cnColors .chip').forEach(x => x.classList.toggle('active', x === b));
      render();
    });
    ['#cnDeco', '#cnBoth', '#cnPad', '#cnMar', '#cnRad', '#cnBw', '#cnShadow', '#cnWidth'].forEach(sel => {
      $(sel).addEventListener('input', render);
      $(sel).addEventListener('change', render);
    });
    function render() {
      const col = colors.find(c => c.key === colorKey);
      const deco = $('#cnDeco').checked, both = $('#cnBoth').checked;
      const pad = Number($('#cnPad').value), mar = Number($('#cnMar').value), rad = Number($('#cnRad').value), bw = Number($('#cnBw').value), width = Number($('#cnWidth').value), shadow = $('#cnShadow').checked;
      ['cnPadVal:pad', 'cnMarVal:mar', 'cnRadVal:rad', 'cnBwVal:bw'].forEach(pair => {
        const [id, v] = pair.split(':');
        $('#' + id).textContent = String({ pad, mar, rad, bw }[v]);
      });
      $('#cnBoth').disabled = !deco;
      if (!deco && both) $('#cnBoth').checked = false;
      // disabled adjustments for deco-only controls
      ['#cnRad', '#cnBw', '#cnShadow'].forEach(sel => { $(sel).disabled = !deco; });
      const canvas = $('#cnCanvas');
      if (deco && both) {
        canvas.innerHTML = `<div class="wm-placeholder" style="max-width:330px;background:#fff8e6;border-color:#e0a800;color:#6b4a00">
  <div class="ph-tag" style="color:#8a5a00">⚠ Assertion failed</div>
  <div style="font-family:var(--sans);font-size:15px;line-height:1.5">Cannot provide both a color and a decoration.<br>The color argument is just a shorthand for <code>decoration: BoxDecoration(color: color)</code>.</div>
  <div style="font-family:var(--sans);font-size:13.5px">Pick one: move <code>color: ${esc(col.dart)}</code> <b>inside</b> <code>BoxDecoration(color: …)</code>, or remove <code>decoration</code>.</div>
</div>`;
        $('#cnMsg').innerHTML = `<div class="error-box"><span class="e-title">Assertion failed — Container constructor</span>Cannot provide both a color and a decoration\nTo provide both, use "decoration: BoxDecoration(color: color)".</div>`;
        $('#cnMsg').className = '';
      } else {
        const style = [];
        style.push(`width:${width}px`);
        style.push(`padding:${pad}px`);
        style.push(`margin:${mar}px`);
        const useBg = col.hex !== 'transparent';
        if (!deco) {
          if (useBg) style.push(`background:${col.hex}`);
          style.push('border-radius:6px');
        } else {
          if (useBg) style.push(`background:${col.hex}`);
          style.push(`border-radius:${rad}px`);
          if (bw > 0) style.push(`border:${bw}px solid rgba(15,35,59,.35)`);
          if (shadow) style.push('box-shadow:0 6px 18px rgba(16,35,59,.25)');
        }
        const textColor = !useBg ? '#1d2733' : col.dark ? '#3b2a00' : '#fff';
        canvas.innerHTML = `<div style="${style.join(';')};color:${textColor};font-weight:700;font-size:15px;text-align:center">Hello<br><span style="font-weight:500;font-size:12px;opacity:.85">${deco ? 'BoxDecoration' : 'colour only'}</span></div>`;
        $('#cnMsg').innerHTML = `<div class="lab-callout"><b>${deco ? 'BoxDecoration' : 'Plain Container'}.</b> Padding (${pad}px) is space <b>inside</b> the coloured box; margin (${mar}px) is space <b>outside</b> it.${deco ? ' Radius, border and shadow are drawn by the BoxDecoration.' : ' With no decoration, colour is just shorthand for BoxDecoration(color: …). Turn on BoxDecoration to style the shape.'}</div>`;
        $('#cnMsg').className = '';
      }
      const lines = ['Container(', `  width: ${width},`, `  padding: const EdgeInsets.all(${pad}),`, `  margin: const EdgeInsets.all(${mar}),`];
      if (deco && both) {
        if (col.hex !== 'transparent') lines.push(`  color: ${col.dart}, // ✗ cannot combine with decoration`);
      } else if (!deco && col.hex !== 'transparent') {
        lines.push(`  color: ${col.dart},`);
      }
      if (deco) {
        lines.push('  decoration: BoxDecoration(');
        if (col.hex !== 'transparent') lines.push(`    color: ${col.dart},`);
        lines.push(`    borderRadius: BorderRadius.circular(${rad}),`);
        if (bw > 0) lines.push(`    border: Border.all(color: Colors.black38, width: ${bw}),`);
        if (shadow) lines.push('    boxShadow: [BoxShadow(color: Colors.black26, blurRadius: 12, offset: Offset(0, 4))],');
        lines.push('  ),');
      }
      lines.push("  child: const Text('Hello'),", ')');
      $('#cnCode').innerHTML = S.hl(lines.join('\n'));
    }
    render();
  };
})();
