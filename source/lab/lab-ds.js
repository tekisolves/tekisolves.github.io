/* Teki Lab console: turns a lab page into one handheld-style game screen.
   Top screen = the world (rank, the live result, Sir Segfault, the mission and checks).
   Bottom screen = the controls (Byte, the code, Run / Hint / Reset).
   It only moves the lab's existing panels into a console frame, so lab.js, ts-lab.js and the tests are untouched.
   Also here: the title screen, level select, "Your Run" (progress across both labs), a save code to move
   devices without an account, a share card, sound, text size and high contrast. Settings are remembered.

   Standards this follows (see .github/LAB-UI-STANDARD.md):
   - Game Accessibility Guidelines: start fast with few menus, own pace, settings saved, motion can be turned off.
   - Xbox Accessibility Guidelines 101/102: adjustable text size, 4.5:1 contrast (7:1 in high-contrast mode).
   - Apple HIG for games: main controls at least 44x44, everything fits the screen without zooming or sideways scroll. */
(function () {
  'use strict';
  var grid = document.querySelector('.lab-grid');
  if (!grid || !document.getElementById('labCode')) return;

  var $ = function (id) { return document.getElementById(id); };
  var LAB = /typescript/.test(location.pathname) ? 'ts' : 'react';
  var LABS = {   // the two labs share one "run" (one player profile)
    react: { name: 'React Lab', href: '../react-interview-lab/', key: 'tk-react-lab-v1', total: 15 },
    ts: { name: 'TypeScript Lab', href: '../typescript-interview-lab/', key: 'tk-ts-lab-v1', total: 12 }
  };
  var RANKS = [[0, 'Intern'], [150, 'Junior'], [500, 'Mid-level'], [1000, 'Senior'], [1600, 'Staff']];
  var RUN_KEY = 'tk-run-v1', SET_KEY = 'tk-ds-settings-v1';
  var AUTOMATED = navigator.webdriver === true;   // tests skip the title screen so they land on the bug

  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function rankOf(xp) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (xp >= x[0]) r = x[1]; }); return r; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function today() { return new Date().toISOString().slice(0, 10); }

  /* ---------- settings (text size, contrast, motion, sound), remembered ---------- */
  var set = Object.assign({ text: 1, contrast: false, calm: false, sound: false }, read(SET_KEY));
  function applySettings() {
    document.documentElement.style.setProperty('--ds-text', [1, 1.15, 1.3][set.text] || 1);
    document.body.classList.toggle('ds-contrast', !!set.contrast);
    document.body.classList.toggle('ds-calm', !!set.calm);
    write(SET_KEY, set);
  }

  /* ---------- tiny sound effects, made in code (no files), off by default ---------- */
  var ctx;
  function blip(kind) {
    if (!set.sound) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      var notes = { start: [523, 784], pass: [523, 659, 784, 1047], fail: [220, 165], hit: [392], tap: [660] }[kind] || [440];
      notes.forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.08;
        o.type = 'square'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.14);
      });
    } catch (e) {}
  }

  /* ---------- build the console from the page's own panels ---------- */
  var panels = grid.querySelectorAll(':scope > .lab-panel');
  var mission = grid.querySelector('.lab-mission');
  var result = grid.querySelector('[style*="grid-area:result"]') || $('labPreview').closest('.lab-panel');   // React: live result. TypeScript: what the compiler sees.
  var code = $('labCode').closest('.lab-panel');
  var checks = $('labChecks').closest('.lab-panel');
  var steps = document.querySelector('.lab-steps');
  var hudBox = $('labHud'), map = $('labMap'), win = $('labWin');

  var ds = el('section', 'ds');
  ds.id = 'labDs'; ds.setAttribute('aria-label', LABS[LAB].name + ' console');
  var top = el('div', 'ds-screen ds-top'); top.setAttribute('aria-label', 'Game screen');
  var bar = el('div', 'ds-bar');
  var menuBtn = el('button', 'ds-icon ds-menu', '<span aria-hidden="true">≡</span><span class="ds-sr">Menu</span>');
  menuBtn.type = 'button'; menuBtn.setAttribute('aria-label', 'Menu: levels, your run and settings');
  var exitBtn = el('button', 'ds-icon ds-exit', '<span aria-hidden="true">✕</span>');
  exitBtn.type = 'button'; exitBtn.setAttribute('aria-label', 'Leave full screen');
  bar.appendChild(menuBtn); bar.appendChild(hudBox); bar.appendChild(exitBtn);
  var stage = el('div', 'ds-stage'); stage.appendChild(result);
  var talk = el('div', 'ds-talk'); talk.appendChild(mission); talk.appendChild(checks);
  top.appendChild(bar); top.appendChild(stage); top.appendChild(talk);
  var hinge = el('div', 'ds-hinge'); if (steps) hinge.appendChild(steps);
  var bottom = el('div', 'ds-screen ds-bottom'); bottom.setAttribute('aria-label', 'Controls'); bottom.appendChild(code);
  ds.appendChild(top); ds.appendChild(hinge); ds.appendChild(bottom);
  grid.parentNode.insertBefore(ds, grid);
  grid.hidden = true;   // now empty: every panel lives in the console
  Array.prototype.forEach.call(panels, function (p) { p.style.gridArea = ''; });

  // The live result shrinks to fit its screen (never below 75%, so buttons stay easy to tap), so the whole mini app is always in view.
  var arena = $('labPreview');
  function fit() {
    if (!arena) return;
    arena.style.zoom = '';
    var k = Math.min(1, (arena.clientHeight - 8) / Math.max(1, arena.scrollHeight), (arena.clientWidth - 8) / Math.max(1, arena.scrollWidth));
    if (k < 0.99) arena.style.zoom = Math.max(0.75, k).toFixed(3);
  }
  if (arena && window.ResizeObserver) {
    new ResizeObserver(fit).observe(stage);
    new MutationObserver(function () { requestAnimationFrame(fit); }).observe(arena, { childList: true, subtree: true });
  }

  // After Run, bring the checks into view inside the talk box (not the page).
  $('labRun').addEventListener('click', function () { setTimeout(function () { talk.scrollTo({ top: checks.offsetTop - talk.offsetTop, behavior: set.calm ? 'auto' : 'smooth' }); }, 400); });

  // The editor measures itself; tell it whenever its box changes size.
  var cm = window.TekiEditor && window.TekiEditor.cm;
  if (cm) { cm.refresh(); if (window.ResizeObserver) new ResizeObserver(function () { cm.refresh(); }).observe(bottom); }

  /* ---------- "bug defeated" takes over the bottom screen; the beaten bug stays on the top screen ---------- */
  var winWrap = el('div', 'ds-overlay ds-win'); winWrap.setAttribute('role', 'dialog'); winWrap.setAttribute('aria-label', 'Bug defeated');
  var winHead = el('p', 'ds-win-head', '<b>BUG DEFEATED</b><span>Teki Lab</span>');
  var winClose = el('button', 'ds-icon ds-win-close', '<span aria-hidden="true">✕</span>'); winClose.type = 'button'; winClose.setAttribute('aria-label', 'Back to the bug');
  winWrap.appendChild(winHead); winWrap.appendChild(winClose); winWrap.appendChild(win); bottom.appendChild(winWrap);
  new MutationObserver(function () { ds.classList.toggle('ds-won', !win.hidden); if (!win.hidden) blip('pass'); })
    .observe(win, { attributes: true, attributeFilter: ['hidden'] });
  winClose.addEventListener('click', function () { win.hidden = true; });
  // The Run / Hint / Reset row stays usable under the win screen (Reset brings Sir Segfault back for another round).
  var actions = code.querySelector('.lab-actions');
  function actionsHeight() { if (actions) bottom.style.setProperty('--ds-actions-h', (bottom.getBoundingClientRect().bottom - actions.getBoundingClientRect().top + 6) + 'px'); }
  if (window.ResizeObserver && actions) new ResizeObserver(actionsHeight).observe(bottom);
  $('labReset').addEventListener('click', function () { win.hidden = true; });

  /* ---------- play mode: the console takes the whole screen, like a handheld ---------- */
  // The console moves to the top of <body> while playing, so nothing on the page can sit on top of it.
  var home = document.createComment('ds');
  ds.parentNode.insertBefore(home, ds);
  function play(on) {
    if (on === document.body.classList.contains('ds-play')) return;
    document.body.classList.toggle('ds-play', on);
    if (on) { document.body.appendChild(ds); blip('start'); }
    else { home.parentNode.insertBefore(ds, home.nextSibling); ds.scrollIntoView({ block: 'start' }); }
    if (cm) setTimeout(function () { cm.refresh(); }, 50);
  }
  exitBtn.addEventListener('click', function () { play(false); });
  // Tapping into the console while reading the page above it goes full screen on phones.
  // On click (not pointerdown): moving the console mid-tap would swallow the button's own click.
  ds.addEventListener('click', function (e) {
    if (e.target.closest('.ds-overlay, .ds-exit')) return;
    if (!document.body.classList.contains('ds-play') && matchMedia('(max-width: 899px)').matches && !AUTOMATED) play(true);
  });

  // Phones: while the keyboard is open, the top screen shrinks to a status strip so the code has room.
  var vv = window.visualViewport;
  if (vv) vv.addEventListener('resize', function () {
    var typing = document.activeElement && document.activeElement.closest && document.activeElement.closest('.ds-bottom');
    document.body.classList.toggle('ds-typing', !!typing && vv.height < window.innerHeight * 0.75);
  });

  /* ---------- the run: progress across both labs ---------- */
  var run = read(RUN_KEY); run.days = run.days || []; run.best = run.best || {};
  if (run.days[run.days.length - 1] !== today()) { run.days.push(today()); run.days = run.days.slice(-60); write(RUN_KEY, run); }
  function streak() {
    var n = 0, d = new Date();
    for (;;) { var k = d.toISOString().slice(0, 10); if (run.days.indexOf(k) < 0) break; n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  var started = Date.now(), here = (window.TekiLabApi && window.TekiLabApi.id) || '';
  window.addEventListener('teki:lab', function (e) {
    var t = e.detail && e.detail.type;
    if (t === 'pass' && here) {   // best time for this bug, in seconds
      var s = Math.round((Date.now() - started) / 1000), key = LAB + ':' + here;
      if (!run.best[key] || s < run.best[key]) { run.best[key] = s; write(RUN_KEY, run); }
    }
    if (t === 'fail') blip('fail');
    if (t === 'hint') blip('tap');
  });
  function profile() {
    var out = { xp: 0, cleared: 0, total: 0, xmas: 0, labs: {} };   // xmas: Christmas bugs cleared (7 in all)
    Object.keys(LABS).forEach(function (k) {
      var s = read(LABS[k].key), done = Object.keys(s.done || {});
      out.labs[k] = { xp: s.xp || 0, done: done, senior: done.filter(function (id) { return s.done[id] && s.done[id].senior; }).length };
      out.xp += s.xp || 0; out.cleared += done.length; out.total += LABS[k].total;
      out.xmas += done.filter(function (id) { return /^xmas-/.test(id); }).length;
    });
    out.rank = rankOf(out.xp); out.streak = streak();
    return out;
  }

  /* ---------- save code: move your run to another device, no account ---------- */
  function b64(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  function sum(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h.toString(36); }
  function saveCode() {
    var data = {};
    Object.keys(LABS).forEach(function (k) { var s = read(LABS[k].key); data[k] = { x: s.xp || 0, d: s.done || {} }; });
    var body = b64(JSON.stringify(data));
    return 'TEKI-' + body + '-' + sum(body);
  }
  function loadCode(code) {
    var m = /^TEKI-([A-Za-z0-9_-]+)-([a-z0-9]+)$/.exec((code || '').trim());
    if (!m || sum(m[1]) !== m[2]) return false;
    var data; try { data = JSON.parse(unb64(m[1])); } catch (e) { return false; }
    Object.keys(LABS).forEach(function (k) {   // merge: keep the best of both devices, never lose progress
      if (!data[k]) return;
      var s = read(LABS[k].key); s.done = s.done || {};
      s.xp = Math.max(s.xp || 0, data[k].x || 0);
      Object.keys(data[k].d || {}).forEach(function (id) { s.done[id] = s.done[id] || data[k].d[id]; });
      write(LABS[k].key, s);
    });
    return true;
  }
  var incoming = new URLSearchParams(location.search).get('run');
  if (incoming && loadCode(incoming)) { history.replaceState(null, '', location.pathname); location.reload(); }

  /* ---------- share card: a picture of your run, drawn in the brand style ---------- */
  function card() {
    var p = profile(), c = document.createElement('canvas'); c.width = 1200; c.height = 630;
    var g = c.getContext('2d');
    g.fillStyle = '#101311'; g.fillRect(0, 0, 1200, 630);
    g.strokeStyle = 'rgba(244,243,237,.05)'; for (var x = 0; x < 1200; x += 54) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 630); g.stroke(); }
    for (var y = 0; y < 630; y += 54) { g.beginPath(); g.moveTo(0, y); g.lineTo(1200, y); g.stroke(); }
    var r = g.createRadialGradient(900, 300, 10, 900, 300, 420); r.addColorStop(0, 'rgba(178,221,49,.22)'); r.addColorStop(1, 'rgba(178,221,49,0)');
    g.fillStyle = r; g.fillRect(0, 0, 1200, 630);
    g.fillStyle = '#B2DD31'; g.font = '500 26px "DM Mono", monospace'; g.fillText('TEKI LAB · MY RUN', 80, 110);
    g.fillStyle = '#F4F3ED'; g.font = '700 92px "Space Grotesk", sans-serif'; g.fillText(p.cleared + ' / ' + p.total + ' bugs fixed', 80, 230);
    g.fillStyle = '#F2B63D'; g.font = '700 54px "Space Grotesk", sans-serif'; g.fillText('Rank: ' + p.rank, 80, 320);
    g.fillStyle = '#C9CFC9'; g.font = '500 32px "DM Mono", monospace';
    g.fillText(p.xp + ' XP   ·   ' + p.streak + '-day streak', 80, 390);
    g.fillText('React ' + p.labs.react.done.length + '/' + LABS.react.total + '   ·   TypeScript ' + p.labs.ts.done.length + '/' + LABS.ts.total, 80, 440);
    if (p.xmas >= 7) {   // the gold badge for clearing all 7 Bugs of Christmas
      g.fillStyle = '#F2B63D'; g.beginPath(); g.arc(1010, 470, 92, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#101311'; g.textAlign = 'center'; g.font = '700 30px "Space Grotesk", sans-serif';
      g.fillText('7 BUGS', 1010, 462); g.font = '500 20px "DM Mono", monospace'; g.fillText('OF CHRISTMAS', 1010, 494); g.textAlign = 'left';
    } else if (p.xmas) { g.fillStyle = '#F2B63D'; g.font = '500 28px "DM Mono", monospace'; g.fillText('\u2744 Christmas bugs: ' + p.xmas + '/7', 80, 490); }
    g.fillStyle = '#A9B1AA'; g.font = '500 26px "DM Mono", monospace'; g.fillText('Free interview practice: tekisolves.github.io/labs', 80, 560);
    return c;
  }
  function share() {
    var c = card();
    c.toBlob(function (blob) {
      var file = new File([blob], 'teki-lab-run.png', { type: 'image/png' });
      var text = 'I fixed ' + profile().cleared + ' real interview bugs in the free Teki Lab.';
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], text: text, url: 'https://tekisolves.github.io/labs/' }).catch(function () {});
      } else {
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'teki-lab-run.png'; a.click();
      }
    });
  }

  /* ---------- the menu: title screen, levels, your run, settings ---------- */
  var menu = el('div', 'ds-overlay ds-title'); menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Menu');
  menu.innerHTML =
    '<div class="ds-title-top"><span class="ds-chip">TEKI LAB</span><button type="button" class="ds-icon ds-close" aria-label="Close the menu"><span aria-hidden="true">✕</span></button></div>' +
    '<h2 class="ds-logo">' + LABS[LAB].name.replace(' Lab', '') + '<b> LAB</b></h2>' +
    '<p class="ds-tag">Fix the bug. Learn the why.</p>' +
    '<button type="button" class="ds-start">Press start</button>' +
    '<nav class="ds-tabs" aria-label="Menu sections"><button type="button" data-tab="levels" aria-pressed="true">Levels</button>' +
    '<button type="button" data-tab="run" aria-pressed="false">Your run</button><button type="button" data-tab="settings" aria-pressed="false">Settings</button></nav>' +
    '<div class="ds-pane" data-pane="levels"></div><div class="ds-pane" data-pane="run" hidden></div><div class="ds-pane" data-pane="settings" hidden></div>';
  ds.appendChild(menu);
  var levels = menu.querySelector('[data-pane="levels"]');
  if (map) levels.appendChild(map);
  var other = LAB === 'react' ? 'ts' : 'react';
  levels.appendChild(el('p', 'ds-other', 'Next: <a href="' + LABS[other].href + '">' + LABS[other].name + ' →</a>'));

  function drawRun() {
    var p = profile(), pane = menu.querySelector('[data-pane="run"]');
    var bestHere = Object.keys(run.best).filter(function (k) { return k.indexOf(LAB + ':') === 0; }).length;
    pane.innerHTML =
      '<div class="ds-stats"><div><small>RANK</small><b>' + p.rank + '</b></div><div><small>XP</small><b>' + p.xp + '</b></div>' +
      '<div><small>STREAK</small><b>' + p.streak + 'd</b></div><div><small>FIXED</small><b>' + p.cleared + '/' + p.total + '</b></div></div>' +
      Object.keys(LABS).map(function (k) {
        var l = p.labs[k];
        return '<div class="ds-lab"><span>' + LABS[k].name + '</span><i style="--p:' + Math.round(l.done.length / LABS[k].total * 100) + '%"></i><small>' + l.done.length + '/' + LABS[k].total + ' · ' + l.senior + ' senior</small></div>';
      }).join('') +
      '<p class="ds-note">' + (bestHere ? 'Best times saved for ' + bestHere + ' bug' + (bestHere > 1 ? 's' : '') + ' here.' : 'Fix a bug to record your best time.') + '</p>' +
      '<div class="ds-row"><button type="button" class="ds-btn" data-act="share">Share my run</button><button type="button" class="ds-btn" data-act="save">Save code</button></div>' +
      '<div class="ds-save" hidden><p>Open this link on your other phone or laptop to carry your run over. Nothing is stored on our side.</p>' +
      '<input class="ds-code" readonly aria-label="Your save link"><div class="ds-row"><button type="button" class="ds-btn" data-act="copy">Copy link</button></div>' +
      '<p>Or paste a save code from another device:</p><input class="ds-paste" aria-label="Paste a save code" placeholder="TEKI-..."><div class="ds-row"><button type="button" class="ds-btn" data-act="load">Load it</button></div><p class="ds-msg" role="status"></p></div>';
  }
  function drawSettings() {
    var pane = menu.querySelector('[data-pane="settings"]');
    function sw(key, label, on) { return '<label class="ds-switch"><input type="checkbox" data-set="' + key + '"' + (on ? ' checked' : '') + '><span>' + label + '</span></label>'; }
    pane.innerHTML =
      '<p class="ds-label">Text size</p><div class="ds-row" role="group" aria-label="Text size">' +
      ['A', 'A+', 'A++'].map(function (t, i) { return '<button type="button" class="ds-btn" data-text="' + i + '" aria-pressed="' + (set.text === i) + '">' + t + '</button>'; }).join('') + '</div>' +
      sw('sound', 'Sound effects', set.sound) + sw('contrast', 'High contrast', set.contrast) + sw('calm', 'Calm mode (less motion)', set.calm) +
      '<p class="ds-note">Saved on this device. Shortcuts: Ctrl+Enter runs the checks, Esc closes this menu.</p>';
  }
  function tab(name) {
    Array.prototype.forEach.call(menu.querySelectorAll('[data-tab]'), function (b) { b.setAttribute('aria-pressed', b.dataset.tab === name); });
    Array.prototype.forEach.call(menu.querySelectorAll('[data-pane]'), function (p) { p.hidden = p.dataset.pane !== name; });
    if (name === 'run') drawRun();
    if (name === 'settings') drawSettings();
  }
  function openMenu(on) {
    ds.classList.toggle('ds-menu-open', on);
    if (on) { tab('levels'); menu.querySelector('.ds-start').focus({ preventScroll: true }); }
    else $('labCode').focus && document.activeElement && document.activeElement.closest('.ds-title') && menuBtn.focus({ preventScroll: true });
  }
  menuBtn.addEventListener('click', function () { blip('tap'); openMenu(true); });
  menu.addEventListener('click', function (e) {
    var b = e.target.closest('button, input[type=checkbox]'); if (!b) return;
    if (b.classList.contains('ds-close')) openMenu(false);
    if (b.classList.contains('ds-start')) { openMenu(false); try { sessionStorage.setItem('tk-ds-started', '1'); } catch (x) {} play(matchMedia('(max-width: 899px)').matches); }
    if (b.dataset.tab) tab(b.dataset.tab);
    if (b.dataset.text) { set.text = +b.dataset.text; applySettings(); drawSettings(); }
    if (b.dataset.set) { set[b.dataset.set] = b.checked; applySettings(); if (b.dataset.set === 'sound' && b.checked) blip('start'); }
    var act = b.dataset.act, pane = menu.querySelector('[data-pane="run"]');
    if (act === 'share') share();
    if (act === 'save') { pane.querySelector('.ds-save').hidden = false; pane.querySelector('.ds-code').value = location.origin + location.pathname + '?run=' + saveCode(); }
    if (act === 'copy') { var i = pane.querySelector('.ds-code'); i.select(); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.resolve(document.execCommand('copy'))).then(function () { pane.querySelector('.ds-msg').textContent = 'Copied.'; }); }
    if (act === 'load') {
      var v = pane.querySelector('.ds-paste').value.replace(/^.*[?&]run=/, '');
      if (loadCode(v)) location.reload(); else pane.querySelector('.ds-msg').textContent = "That code didn't work. Check it was copied in full.";
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (ds.classList.contains('ds-menu-open')) openMenu(false); else if (!win.hidden) win.hidden = true; else if (document.body.classList.contains('ds-play')) play(false); }
  });

  applySettings();
  document.body.classList.add('ds-on');
  // Title screen once per visit, unless you came straight to a bug (campaign links use ?c=) or a test is running.
  // Land straight on the bug (9 Dec 2026): the tracker showed first-time visitors leaving the title screen within
  // 20 seconds without typing. The menu stays one tap away; on a first visit its button glows once to say so.
  var seen = false; try { seen = !!localStorage.getItem('tk-ds-seen'); localStorage.setItem('tk-ds-seen', '1'); } catch (e) {}
  if (!seen && !AUTOMATED) { menuBtn.classList.add('ds-glow'); setTimeout(function () { menuBtn.classList.remove('ds-glow'); }, 6000); }
})();
