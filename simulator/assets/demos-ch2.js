/* ==========================================================================
   Interactive demos — Book 2: CLI, project structure, pubspec.yaml
   ========================================================================== */
(function () {
  'use strict';
  const DEMOS = window.DEMOS;

  // ---------------------------------------------------------- cli-terminal
  DEMOS['cli-terminal'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    root.innerHTML = `
<div class="lab">
  <div class="lab-grid two">
    <div class="lab-col">
      <div class="term">
        <div class="term-bar"><i></i><i></i><i></i><span id="ctTitle">bash — ~/projects</span></div>
        <div class="term-body" id="ctOut"></div>
      </div>
      <div class="term-cmds" id="ctChips">
        <button class="term-cmd" type="button" data-cmd="flutter doctor">flutter doctor</button>
        <button class="term-cmd" type="button" data-cmd="flutter create my_app">flutter create my_app</button>
        <button class="term-cmd" type="button" data-cmd="cd my_app">cd my_app</button>
        <button class="term-cmd" type="button" data-cmd="flutter pub add provider">flutter pub add provider</button>
        <button class="term-cmd" type="button" data-cmd="flutter pub get">flutter pub get</button>
        <button class="term-cmd" type="button" data-cmd="flutter run">flutter run</button>
        <button class="term-cmd" type="button" data-cmd="flutter build apk --release">flutter build apk --release</button>
      </div>
      <form class="lab-row" id="ctForm" style="margin-top:2px">
        <input type="text" class="text-input" id="ctInput" placeholder="Type a command: flutter test, flutter clean, flutter devices…" style="flex:1" autocomplete="off" aria-label="Terminal command">
        <button class="btn btn-primary" type="submit">Run ↵</button>
        <button class="btn" type="button" id="ctClear">Clear</button>
      </form>
    </div>
    <div class="lab-col">
      <div class="lab-callout"><b>What the main commands do</b>
        <ul style="margin:8px 0 0;padding-left:19px;font-size:14px;line-height:1.55">
          <li><code>flutter doctor</code> — checks your SDK, toolchains and devices; fix anything marked ✗ first.</li>
          <li><code>flutter create name</code> — scaffolds a runnable project (<code>lib/main.dart</code>, <code>pubspec.yaml</code>, android/ios shells).</li>
          <li><code>flutter pub get</code> — resolves and downloads packages listed in <code>pubspec.yaml</code>.</li>
          <li><code>flutter pub add pkg</code> — adds a dependency to <code>pubspec.yaml</code> and fetches it.</li>
          <li><code>flutter run</code> — builds, installs and launches on a device with Hot Reload ready.</li>
          <li><code>flutter build apk --release</code> — produces a release binary for distribution.</li>
        </ul>
      </div>
      <div class="lab-callout bad"><b>Common failures:</b> <code>flutter: command not found</code> (SDK not on PATH), <code>No pubspec.yaml file found</code> (wrong folder), <code>No supported devices connected</code> (start an emulator/plug a phone), <code>version solving failed</code> (incompatible constraints in pubspec.yaml).</div>
    </div>
  </div>
</div>`;

    const $ = s => root.querySelector(s);
    const out = $('#ctOut');
    let dir = '~/projects';
    function line(html) {
      const sp = document.createElement('span');
      sp.innerHTML = html + '\n';
      out.appendChild(sp);
      out.scrollTop = out.scrollHeight;
      return sp;
    }
    function promptLine(cmd) {
      line(`<span class="dim">${esc(dir)}$</span> <span class="cmd">${esc(cmd)}</span>`);
    }
    function output(htmlLines) {
      htmlLines.forEach(h => line(h));
    }
    function run(raw) {
      const cmd = raw.trim();
      if (!cmd) return;
      if (dir === '~/projects') $('#ctTitle').textContent = 'bash — ~/projects';
      promptLine(cmd);
      const c = cmd.toLowerCase();
      if (/^cls$|^clear$/.test(c)) { out.innerHTML = ''; return; }
      if (/^flutter\s+--version|^flutter\s+doctor/.test(c)) {
        output([
          '<span class="dim">Doctor summary (to see all details, run flutter doctor -v):</span>',
          '<span class="ok">[✓]</span> Flutter (Channel stable, 3.24.x, on Linux)',
          '<span class="ok">[✓]</span> Android toolchain — Android SDK configured',
          '<span class="ok">[✓]</span> Chrome — develop for the web',
          '<span class="ok">[✓]</span> Android Studio / VS Code plugins installed',
          '<span class="ok">[✓]</span> Connected device (2 available)',
          '<span class="ok">• No issues found!</span>',
        ]);
      } else if (/^flutter\s+create\s+(\S+)/.test(c)) {
        const name = cmd.match(/^\S+\s+\S+\s+(\S+)/)[1];
        output([
          '<span class="dim">Creating project ' + esc(name) + '…</span>',
          '  ' + esc(name) + '/lib/main.dart',
          '  ' + esc(name) + '/pubspec.yaml',
          '  ' + esc(name) + '/android/…  ios/…  test/widget_test.dart',
          '<span class="dim">Running "flutter pub get" in ' + esc(name) + '…</span>',
          '<span class="ok">Wrote 74 files.</span> All done!',
          'Next: <span class="cmd">cd ' + esc(name) + '</span> then <span class="cmd">flutter run</span>',
        ]);
      } else if (/^cd(\s|$)/.test(c)) {
        const arg = (cmd.match(/^cd\s*(.*)$/) || [])[1].trim();
        if (arg === 'my_app' || arg === '') {
          dir = arg ? '~/projects/my_app' : '~';
          $('#ctTitle').textContent = 'bash — ' + dir;
          if (arg) output(['<span class="dim">Now inside the project folder — pubspec.yaml is here.</span>']);
        } else if (arg === '..') {
          dir = '~/projects'; $('#ctTitle').textContent = 'bash — ' + dir;
        } else {
          output(['<span class="err">bash: cd: ' + esc(arg) + ': No such file or directory</span>', '<span class="dim">Hint: flutter create my_app makes that folder first.</span>']);
        }
      } else if (/^flutter\s+pub\s+add\s+(\S+)/.test(c)) {
        const pkg = cmd.split(/\s+/).pop();
        output([
          '<span class="dim">Resolving dependencies…</span>',
          '<span class="ok">+ ' + esc(pkg) + ' added to dependencies in pubspec.yaml</span>',
          '<span class="ok">Changed 1 dependency in pubspec.yaml.</span>',
          '<span class="ok">Got dependencies!</span>',
        ]);
      } else if (/^flutter\s+(pub|packages)\s+get/.test(c)) {
        output(['<span class="dim">Running "flutter pub get" in my_app…</span>', '<span class="ok">Got dependencies!</span>']);
      } else if (/^flutter\s+run/.test(c)) {
        output([
          '<span class="dim">Launching lib/main.dart on Chrome in debug mode…</span>',
          '<span class="dim">Building Flutter web application…</span>',
          '<span class="ok">A Dart VM Service on Chrome is available at http://127.0.0.1:54321</span>',
          '<span class="dim">Flutter run key commands: r Hot Reload · R Hot Restart · q Quit</span>',
        ]);
      } else if (/^flutter\s+build/.test(c)) {
        output(['<span class="dim">Building release bundle…</span>', '<span class="ok">✓ Built build/app/outputs/flutter-apk/app-release.apk</span>']);
      } else if (/^flutter\s+test/.test(c)) {
        output(['<span class="dim">00:02 +0: loading test/widget_test.dart</span>', '<span class="ok">00:02 +1: All tests passed!</span>']);
      } else if (/^flutter\s+clean/.test(c)) {
        output(['<span class="ok">Deleting build/… .dart_tool/… done.</span>']);
      } else if (/^flutter\s+devices/.test(c)) {
        output(['2 connected devices:', '  • Chrome (web) · chrome', '  • sdk gphone64 x86 64 (mobile) · android']);
      } else if (/^flutter\b/.test(c)) {
        output(['<span class="warn">Could not find a command named "' + esc(cmd.split(/\s+/)[1] || cmd) + '".</span>', '<span class="dim">Run "flutter --help" for available commands: doctor, create, run, pub, build, test, clean…</span>']);
      } else {
        output(['<span class="err">bash: ' + esc(cmd.split(/\s+/)[0]) + ': command not found</span>']);
      }
    }
    root.querySelectorAll('.term-cmd').forEach(b => b.addEventListener('click', () => run(b.dataset.cmd)));
    $('#ctForm').addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('#ctInput');
      if (inp.value.trim()) { run(inp.value); inp.value = ''; }
    });
    $('#ctClear').addEventListener('click', () => { out.innerHTML = ''; });
    output([
      '<span class="cmt"># Flutter CLI simulator — try the chips or type a command.</span>',
      '<span class="cmt"># Start with: flutter doctor</span>',
    ]);
  };

  // ------------------------------------------------------ project-explorer
  DEMOS['project-explorer'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    const nodes = [
      { id: 'root', depth: 0, icon: '📁', name: 'my_app/', dir: true, tag: 'Project', bad: false,
        path: 'my_app/', badge: 'Root',
        desc: ['The project folder created by <code>flutter create my_app</code>. Everything the app needs lives here, and this is the folder you open in your IDE.'],
        list: ['<code>lib/</code> — your Dart source code (the only folder you edit for a pure Dart app)', '<code>test/</code> — automated tests', '<code>android/</code>, <code>ios/</code> — platform shells', '<code>pubspec.yaml</code> — dependencies and assets', '<code>build/</code> — generated outputs (ignore)'] },
      { id: 'lib', depth: 1, icon: '📁', name: 'lib/', dir: true, tag: 'Your code', path: 'my_app/lib/', badge: 'Edit',
        desc: ['All Dart source code for the app lives here. <code>main.dart</code> is the entry point; as the app grows you add folders for models, screens and widgets.'],
        list: ['Keep UI (screens/widgets), state and data models in separate files.', 'Anything here is hot-reloaded when you save and press <code>r</code>.'] },
      { id: 'main', depth: 2, icon: '🎯', name: 'main.dart', tag: 'Entry point', path: 'my_app/lib/main.dart', badge: 'Edit',
        desc: ['The entry point. <code>void main()</code> calls <code>runApp(MyApp())</code>, which attaches the root widget to the screen. The generated <code>MyApp</code> / <code>MyHomePage</code> counter is a sample you replace.'],
        list: ['<code>MaterialApp</code> sets up theming, routes and the home screen.', 'This is the first file you edit after creating a project.'] },
      { id: 'models', depth: 2, icon: '🧱', name: 'models/cart.dart', tag: 'Data', path: 'my_app/lib/models/cart.dart', badge: 'Add yourself',
        desc: ['Plain Dart classes for your data and business logic (e.g. <code>Cart</code> as a <code>ChangeNotifier</code>). Keeping models out of widgets makes them testable and shareable.'],
        list: ['No <code>BuildContext</code> or widgets here.', 'Later chapters put <code>ChangeNotifier</code> / Provider state in this layer.'] },
      { id: 'screens', depth: 2, icon: '🖥️', name: 'screens/home_page.dart', tag: 'Screens', path: 'my_app/lib/screens/home_page.dart', badge: 'Add yourself',
        desc: ['One file per full-screen page. Screens compose widgets and read state; navigation pushes routes that return these screens.'],
        list: ['Feature-first alternative: <code>lib/features/cart/…</code>.', 'Keep build() small by extracting widgets into <code>widgets/</code>.'] },
      { id: 'widgets', depth: 2, icon: '🧩', name: 'widgets/product_card.dart', tag: 'Reusable UI', path: 'my_app/lib/widgets/product_card.dart', badge: 'Add yourself',
        desc: ['Small reusable widgets used by several screens. A widget should take data in via constructor parameters and emit events through callbacks.'],
        list: ['Reusable widgets are easy to preview and test in isolation.'] },
      { id: 'test', depth: 1, icon: '📁', name: 'test/', dir: true, tag: 'Tests', path: 'my_app/test/', badge: 'Edit',
        desc: ['Unit tests and widget tests. <code>flutter test</code> runs every <code>*_test.dart</code> file in this folder. The generated <code>widget_test.dart</code> is a smoke test that taps the + button and checks the counter.'],
        list: ['Update the default test once you change the generated counter app — otherwise it fails.', 'Tests run on the Dart VM (fast), no device needed.'] },
      { id: 'wtest', depth: 2, icon: '🧪', name: 'widget_test.dart', tag: 'Widget test', path: 'my_app/test/widget_test.dart', badge: 'Edit',
        desc: ['The default smoke test pumped <code>MyApp</code>, looked for the counter text, tapped the <code>+</code> button with <code>find.byIcon(Icons.add)</code> and expected <code>find.text(\'1\')</code>.'],
        list: ['<code>tester.pumpWidget()</code> builds the app; <code>tester.tap()</code> + <code>pump()</code> drive it.', 'This is the test we simulate in the Test Runner lab.'] },
      { id: 'android', depth: 1, icon: '🤖', name: 'android/', dir: true, tag: 'Platform shell', path: 'my_app/android/', badge: 'Rarely edit',
        desc: ['Generated Android host project (Gradle, manifest, MainActivity). Flutter draws the UI, but this shell supplies permissions, app name, icon and launch screen.'],
        list: ['Edit for permissions, signing or custom icons.', 'Regenerate/upgrade with <code>flutter create .</code> if you delete it.'] },
      { id: 'ios', depth: 1, icon: '🍎', name: 'ios/', dir: true, tag: 'Platform shell', path: 'my_app/ios/', badge: 'Rarely edit',
        desc: ['Generated iOS host project (Xcode workspace, Runner, Info.plist). Holds iOS permissions, bundle id and launch screen.'],
        list: ['Open <code>Runner.xcworkspace</code> in Xcode when you need native iOS settings.', 'You do not write Swift/Objective-C for normal Flutter UI.'] },
      { id: 'pubspec', depth: 1, icon: '📦', name: 'pubspec.yaml', tag: 'Manifest', path: 'my_app/pubspec.yaml', badge: 'Edit often',
        desc: ['The project manifest: app name, version, SDK constraint, dependencies and assets/fonts. Edit it to add packages, then run <code>flutter pub get</code>.'],
        list: ['The package name in <code>name:</code> must be lowercase_with_underscores.', 'YAML is indentation-sensitive — no tabs.'] },
      { id: 'lock', depth: 1, icon: '🔒', name: 'pubspec.lock', tag: 'Generated', path: 'my_app/pubspec.lock', badge: 'Do not edit',
        desc: ['Auto-generated lockfile pinning the exact versions of every resolved package (including transitive ones). <code>pub get</code> rewrites it; teams commit it so everyone builds the same versions.'],
        list: ['Delete/refresh it only if resolution is stuck (then <code>flutter pub get</code>).'] },
      { id: 'analysis', depth: 1, icon: '🔍', name: 'analysis_options.yaml', tag: 'Lint config', path: 'my_app/analysis_options.yaml', badge: 'Edit',
        desc: ['Configures the Dart analyzer and lints (the generated file includes <code>package:flutter_lints/flutter.yaml</code>). Warnings show in the IDE and <code>flutter analyze</code>.'],
        list: ['Tune or disable individual rules here when a project needs exceptions.'] },
      { id: 'gitignore', depth: 1, icon: '🚫', name: '.gitignore', tag: 'Git config', path: 'my_app/.gitignore', badge: 'Edit rarely',
        desc: ['Tells Git to ignore generated folders such as <code>build/</code> and <code>.dart_tool/</code> so only source files are committed.'],
        list: ['Keep it; commit <code>pubspec.lock</code> for apps.'] },
      { id: 'build', depth: 1, icon: '🗑️', name: 'build/', dir: true, tag: 'Generated output', path: 'my_app/build/', badge: 'Never edit',
        desc: ['Build artifacts (APK, iOS bundle, web output, compiled snapshots) created by <code>flutter build/run</code>. Safe to delete — <code>flutter clean</code> removes it and the next build regenerates it.'],
        list: ['Do not commit and do not hand-edit.', 'If builds behave oddly, <code>flutter clean</code> then <code>flutter pub get</code>.'] },
    ];
    const byId = {};
    nodes.forEach(n => byId[n.id] = n);
    const badgeClass = { 'Edit': 'good', 'Edit often': 'good', 'Do not edit': 'bad', 'Never edit': 'bad', 'Rarely edit': 'warn', 'Root': 'info', 'Generated': 'warn' };
    root.innerHTML = `
<div class="lab">
  <div class="explorer">
    <div class="tree-list" id="peTree"></div>
    <div class="explain-panel" id="peExplain"></div>
  </div>
  <div class="lab-callout"><b>Rule of thumb:</b> write Dart in <code>lib/</code>, tests in <code>test/</code>, dependencies and assets in <code>pubspec.yaml</code>, platform settings in <code>android/</code> or <code>ios/</code>, and never touch <code>build/</code>. Click any entry to see its job.</div>
</div>`;
    const tree = root.querySelector('#peTree');
    tree.innerHTML = nodes.map(n => `<button class="tree-item${n.dir ? ' dir' : ''}" type="button" data-id="${n.id}" style="padding-left:${8 + n.depth * 15}px"><span class="ti-ic">${n.icon}</span><span class="ti-name">${esc(n.name)}</span><span class="ti-badge">${esc(n.tag)}</span></button>`).join('');
    function select(id) {
      const n = byId[id];
      if (!n) return;
      tree.querySelectorAll('.tree-item').forEach(b => b.classList.toggle('active', b.dataset.id === id));
      const panel = root.querySelector('#peExplain');
      panel.innerHTML = `<h4>${n.icon} ${esc(n.name)} <span class="pill ${badgeClass[n.badge] || 'info'}">${esc(n.badge)}</span></h4>
<div class="pathline">${esc(n.path)}</div>
${n.desc.map(p => `<p>${p}</p>`).join('')}
${n.list && n.list.length ? `<ul>${n.list.map(li => `<li>${li}</li>`).join('')}</ul>` : ''}`;
    }
    tree.addEventListener('click', e => {
      const btn = e.target.closest('.tree-item');
      if (btn) select(btn.dataset.id);
    });
    select('main');
  };

  // ----------------------------------------------------------- pubspec-lab
  DEMOS['pubspec-lab'] = function (root, ctx) {
    const S = window.Site, esc = S.esc;
    root.innerHTML = `
<div class="lab">
  <div class="lab-grid two">
    <div class="lab-col">
      <label class="control">name (package name)
        <input type="text" id="psName" value="my_app" maxlength="32" spellcheck="false">
      </label>
      <label class="control">description
        <input type="text" id="psDesc" value="A new Flutter project." maxlength="80">
      </label>
      <label class="control">version (semver, optionally +build)
        <input type="text" id="psVer" value="1.0.0+1" maxlength="24" spellcheck="false">
      </label>
      <label class="control">Dart SDK constraint
        <select id="psSdk" class="select-input">
          <option value="'&gt;=3.0.0 &lt;4.0.0'">'&gt;=3.0.0 &lt;4.0.0' (Dart 3)</option>
          <option value="'^3.5.0'">'^3.5.0' (3.5+)</option>
          <option value="'&gt;=2.19.0 &lt;4.0.0'">'&gt;=2.19.0 &lt;4.0.0' (2.19+)</option>
        </select>
      </label>
      <div class="lab-row">
        <label class="switch"><input type="checkbox" id="psProvider" checked><span class="track"></span>provider</label>
        <label class="switch"><input type="checkbox" id="psCupertino" checked><span class="track"></span>cupertino_icons</label>
        <label class="switch"><input type="checkbox" id="psLints" checked><span class="track"></span>flutter_lints (dev)</label>
      </div>
      <div class="lab-row">
        <label class="switch"><input type="checkbox" id="psMaterial" checked><span class="track"></span>uses-material-design</label>
        <label class="switch"><input type="checkbox" id="psAssets"><span class="track"></span>assets/images/</label>
      </div>
      <div class="lab-row" id="psStatus"></div>
      <div id="psErrors"></div>
    </div>
    <div class="lab-col">
      <pre class="code-mini" id="psYaml" style="max-height:430px"></pre>
      <div class="lab-row">
        <button class="btn" id="psCopy" type="button">Copy YAML</button>
        <a class="btn" href="${S.demoUrl('cli-terminal')}">Run pub get in CLI lab →</a>
      </div>
    </div>
  </div>
  <div class="lab-callout"><b>Why each part matters:</b> <code>name</code> is used in imports (<code>package:my_app/…</code>) and must be lowercase_with_underscores; <code>environment.sdk</code> restricts which Dart SDK can resolve the project; <code>dependencies</code> are bundled at runtime while <code>dev_dependencies</code> are test/tooling only; <code>uses-material-design: true</code> enables the Material icon font; <code>assets:</code> lists files copied into the bundle. After any edit run <code>flutter pub get</code>.</div>
</div>`;

    const $ = s => root.querySelector(s);
    function makeYaml() {
      const name = $('#psName').value.trim();
      const desc = $('#psDesc').value.trim();
      const ver = $('#psVer').value.trim();
      const sdk = $('#psSdk').value;
      const L = [];
      L.push(`name: ${name}`);
      L.push(`description: ${desc ? `'${desc.replace(/'/g, "''")}'` : "''"}`);
      L.push(`publish_to: 'none'`);
      L.push(`version: ${ver}`);
      L.push('');
      L.push('environment:');
      L.push(`  sdk: ${sdk}`);
      L.push('');
      L.push('dependencies:');
      L.push('  flutter:');
      L.push('    sdk: flutter');
      if ($('#psCupertino').checked) L.push('  cupertino_icons: ^1.0.6');
      if ($('#psProvider').checked) L.push('  provider: ^6.1.0');
      L.push('');
      L.push('dev_dependencies:');
      L.push('  flutter_test:');
      L.push('    sdk: flutter');
      if ($('#psLints').checked) L.push('  flutter_lints: ^3.0.0');
      L.push('');
      L.push('flutter:');
      L.push(`  uses-material-design: ${$('#psMaterial').checked ? 'true' : 'false'}`);
      if ($('#psAssets').checked) {
        L.push('  assets:');
        L.push('    - assets/images/');
      }
      return L.join('\n');
    }
    function validate(name, desc, ver) {
      const errors = [];
      if (!name) errors.push('name is required — it becomes your package name.');
      else if (!/^[a-z][a-z0-9_]*$/.test(name)) errors.push(`Invalid package name “${name}”: use only lowercase letters, digits and underscores, and start with a letter (try ${name.toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^[^a-z]+/, 'app_') || 'my_app'}).`);
      if (/\s{2,}/.test(name) || /\s/.test(name)) errors.push('A package name cannot contain spaces.');
      if (!desc) errors.push('description should not be empty (it shows on pub.dev and in tooling).');
      if (!/^\d+\.\d+\.\d+(\+\d+)?$/.test(ver)) errors.push(`Invalid version “${ver}”: expected MAJOR.MINOR.PATCH with an optional +build number, e.g. 1.0.0+1.`);
      return errors;
    }
    function paint() {
      const yaml = makeYaml();
      $('#psYaml').innerHTML = S.hl(yaml);
      const name = $('#psName').value.trim(), desc = $('#psDesc').value.trim(), ver = $('#psVer').value.trim();
      const errors = validate(name, desc, ver);
      $('#psErrors').innerHTML = errors.length
        ? `<div class="error-box"><span class="e-title">pubspec.yaml would be rejected</span>${errors.map(esc).join('\n')}</div>`
        : '';
      $('#psStatus').innerHTML = errors.length
        ? '<span class="pill bad">✗ invalid manifest</span>'
        : '<span class="pill good">✓ valid pubspec.yaml</span><span class="pill info">next: flutter pub get</span>';
    }
    ['#psName', '#psDesc', '#psVer', '#psSdk', '#psProvider', '#psCupertino', '#psLints', '#psMaterial', '#psAssets'].forEach(sel => {
      const el = $(sel);
      el.addEventListener('input', paint);
      el.addEventListener('change', paint);
    });
    $('#psCopy').addEventListener('click', async () => {
      try { await S.copyText(makeYaml()); S.toast('pubspec.yaml copied', 'good', 1400); }
      catch (e) { S.toast('Could not copy', 'bad'); }
    });
    paint();
  };
})();
