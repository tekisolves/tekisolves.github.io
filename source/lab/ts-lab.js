/* Teki Solves TypeScript Lab: free "fix the bug" TypeScript interview challenges.
   - The reader edits real TypeScript. The real compiler (TypeScript 6, in a web worker) checks it as they type.
   - Hidden type tests decide whether the types are right; runtime tests run the compiled JavaScript.
   - XP, rank and progress are saved on the device. No accounts, no servers, no paid services.
   Challenges live in ts-challenges.js. Tests: tests/ts_lab_test.py. */
(function () {
  'use strict';
  var CHALLENGES = window.TekiTsChallenges;
  var GUIDE = 'https://tekisolve.gumroad.com/l/typescript-interview-questions';
  // The worker sits next to this script. data-v changes whenever the compiler files change.
  var me = document.currentScript;
  var WORKER = me && me.src ? me.src.replace(/ts-lab\.js(\?.*)?$/, 'ts-worker.js') + '?v=' + (me.getAttribute('data-v') || '1') : 'lab/ts-worker.js';

  /* ---------- saved progress (fails safely if storage is blocked) ---------- */
  var KEY = 'tk-ts-lab-v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var state = load();
  state.xp = state.xp || 0; state.done = state.done || {}; state.code = state.code || {}; state.hints = state.hints || {};

  var RANKS = [[0, 'Intern'], [150, 'Junior'], [500, 'Mid-level'], [1000, 'Senior'], [1600, 'Staff']];
  function rank(xp) {
    var r = RANKS[0], next = null;
    for (var i = 0; i < RANKS.length; i++) { if (xp >= RANKS[i][0]) { r = RANKS[i]; next = RANKS[i + 1] || null; } }
    return { name: r[1], from: r[0], to: next ? next[0] : r[0], next: next ? next[1] : null };
  }

  /* ---------- pick the challenge (?c=<id>, default: first not yet cleared) ---------- */
  window.TekiTsLabChallenges = CHALLENGES.map(function (c) { return c.id; });   // used by the automated tests
  // Christmas bugs open at 06:00 Irish time (UTC in December) on their day. Automated tests see them all.
  function isOpen(c) { return !c.unlock || navigator.webdriver || Date.now() >= Date.parse(c.unlock + 'T06:00:00Z'); }
  function opensOn(c) { return new Date(c.unlock + 'T12:00:00Z').toLocaleDateString('en-IE', { day: 'numeric', month: 'short' }); }
  window.TekiLabOpen = CHALLENGES.filter(isOpen).map(function (c) { return c.id; });
  var wanted = new URLSearchParams(location.search).get('c');
  var ch = CHALLENGES.filter(function (c) { return c.id === wanted && isOpen(c); })[0] ||
    CHALLENGES.filter(function (c) { return isOpen(c) && !state.done[c.id]; })[0] || CHALLENGES[0];
  var idx = CHALLENGES.indexOf(ch);
  // Shared with lab-hud.js (copy-paste rule) and lab-mascot.js (live feedback). Kept small on purpose.
  window.TekiLabApi = { id: ch.id,
    addXp: function (n, why) { var before = state.xp; addXp(n, why); return state.xp - before; },   // the XP actually gained or lost
    isSenior: function (code) { return !!ch.senior && new RegExp(ch.senior).test(code); } };

  /* ---------- DOM ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var editor = $('labCode'), checksList = $('labChecks');

  function hud() {
    var r = rank(state.xp);
    $('labRank').textContent = r.name;
    $('labXp').textContent = state.xp + ' XP';
    $('labXpBar').style.width = (r.next ? Math.round((state.xp - r.from) / (r.to - r.from) * 100) : 100) + '%';
    $('labNext').textContent = r.next ? (r.to - state.xp) + ' XP to ' + r.next : 'Top rank';
    $('labCleared').textContent = Object.keys(state.done).length + ' / ' + CHALLENGES.filter(isOpen).length + ' cleared';   // locked Christmas bugs don't count yet
    map();
  }
  function map() {
    var box = $('labMap'); if (!box) return;
    box.innerHTML = '';
    CHALLENGES.forEach(function (c) {
      var d = state.done[c.id], open = isOpen(c), a = document.createElement(open ? 'a' : 'span');
      if (open) a.href = '?c=' + c.id;
      a.className = 'lab-node' + (c.xmas ? ' xmas' : '') + (open ? '' : ' locked') + (c === ch ? ' current' : '') + (d ? ' done' : '') + (d && (d.senior || !c.senior) ? ' star' : '');
      a.setAttribute('aria-label', c.num + ' ' + (open ? c.title + (d ? ', cleared' : '') : 'Christmas bug, opens ' + opensOn(c)));
      if (c === ch) a.setAttribute('aria-current', 'page');
      a.innerHTML = '<b></b><span></span>';
      a.firstChild.textContent = c.num; a.lastChild.textContent = open ? c.title.replace(/^The /, '') : 'Opens ' + opensOn(c);
      box.appendChild(a);
      if (c === ch) requestAnimationFrame(function () { box.scrollLeft = Math.max(0, a.offsetLeft - box.offsetLeft - 12); });
    });
  }
  function addXp(n, why) {
    state.xp = Math.max(0, state.xp + n); save(); hud();
    var f = document.createElement('span');
    f.className = 'lab-float' + (n < 0 ? ' neg' : '');
    f.textContent = (n > 0 ? '+' : '') + n + ' XP ' + (why || '');
    $('labHud').appendChild(f);
    setTimeout(function () { f.remove(); }, 1600);
  }

  /* ---------- the compiler, in a worker ---------- */
  var worker = null, ready = false, seq = 0, pending = {}, queued = [];
  var TIMEOUT = 10000;   // an answer that runs longer than this probably loops forever
  function status(text) { $('tsStatus').textContent = text; }
  function startWorker() {
    ready = false;
    status('Loading the TypeScript checker (about 1 MB, only once)...');
    try { worker = new Worker(WORKER); }
    catch (e) { status('This browser can’t run the TypeScript checker. Try a recent Chrome, Edge, Firefox or Safari.'); return; }
    worker.onmessage = function (e) {
      var m = e.data;
      if (m.ready) {
        ready = true; status('TypeScript ' + m.version + ' is checking your code as you type.');
        var q = queued; queued = []; q.forEach(function (job) { send(job); });
        return;
      }
      var job = pending[m.id]; if (!job) return;
      delete pending[m.id]; clearTimeout(job.timer);
      if (m.error) job.reject(new Error(m.error)); else job.resolve(m.res);
    };
    worker.onerror = function (e) {
      e.preventDefault && e.preventDefault();
      status('The TypeScript checker failed to load. Check your connection and refresh the page.');
    };
  }
  function send(job) {
    job.id = ++seq; pending[job.id] = job;
    job.timer = setTimeout(function () {
      // Probably an infinite loop in the answer: stop the worker and start a fresh one.
      delete pending[job.id];
      worker.terminate();
      Object.keys(pending).forEach(function (k) { clearTimeout(pending[k].timer); pending[k].reject(new Error('stopped')); });
      pending = {};
      job.reject(new Error('Your code took too long to run. Is there an infinite loop?'));
      startWorker();
    }, TIMEOUT);
    worker.postMessage({ id: job.id, ch: plain(ch), code: job.code, withTests: job.withTests });
  }
  function evaluate(code, withTests) {
    return new Promise(function (resolve, reject) {
      var job = { code: code, withTests: withTests, resolve: resolve, reject: reject };
      if (!worker) return reject(new Error('No TypeScript checker in this browser.'));
      if (ready) send(job); else queued.push(job);
    });
  }
  // Only the data the worker needs (no hints, quiz or notes).
  function plain(c) {
    return { id: c.id, rules: c.rules, forbid: c.forbid, prelude: c.prelude, typeTests: c.typeTests,
      runtime: c.runtime, show: c.show, demo: c.demo, senior: c.senior };
  }

  /* ---------- "What TypeScript sees" panel ---------- */
  function li(text, cls) { var el = document.createElement('li'); el.textContent = text; if (cls) el.className = cls; return el; }
  function paint(res) {
    var errs = $('tsErrors'); errs.innerHTML = '';
    if (!res.errors.length) errs.appendChild(li('No type errors in your code.', 'ok'));
    res.errors.slice(0, 6).forEach(function (e) { errs.appendChild(li('Line ' + e.line + ': ' + e.message.split('\n')[0], 'bad')); });
    if (res.errors.length > 6) errs.appendChild(li('...and ' + (res.errors.length - 6) + ' more.', 'bad'));
    var types = $('tsTypes'); types.innerHTML = '';
    $('tsTypesWrap').hidden = !res.shown.length;
    res.shown.forEach(function (s) {
      var el = document.createElement('li'), b = document.createElement('b');
      b.textContent = s.name; el.appendChild(b); el.appendChild(document.createTextNode(': ' + s.type));
      types.appendChild(el);
    });
    var out = $('tsOutput');
    $('tsOutputWrap').hidden = !ch.demo;
    out.textContent = res.logs.length ? res.logs.join('\n') : (res.crashed ? 'Crashed: ' + res.crashed : '(no output)');
  }
  var live = { timer: null, n: 0 };
  function relive() {
    var code = editor.value, n = ++live.n;
    state.code[ch.id] = code; save();
    evaluate(code, false).then(function (res) { if (n === live.n) paint(res); }, function (e) {
      if (n === live.n && e.message !== 'stopped') { $('tsOutput').textContent = e.message; }
    });
  }
  function scheduleLive() { clearTimeout(live.timer); live.timer = setTimeout(relive, 600); }

  /* ---------- run the checks ---------- */
  function runChecks() {
    checksList.innerHTML = '';
    checksList.appendChild(li('Checking...'));
    return evaluate(editor.value, true).then(function (res) {
      paint(res);
      checksList.innerHTML = '';
      res.grade.checks.forEach(function (c) { checksList.appendChild(li(c.label, c.pass ? 'pass' : 'fail')); });
      return res.grade;
    }, function (e) {
      checksList.innerHTML = '';
      checksList.appendChild(li(e.message, 'fail'));
      return { pass: false };
    });
  }

  /* ---------- win flow ---------- */
  function win(g) {
    var prev = state.done[ch.id] || {}, first = !state.done[ch.id];
    var tiered = g.tiered, senior = g.senior;
    var gained = 0;
    if (first) gained += 100;
    if (tiered && senior && !prev.senior) gained += 50;
    state.done[ch.id] = { senior: senior || !!prev.senior, quiz: !!prev.quiz };
    if (gained) addXp(gained, tiered && senior && !prev.senior ? '· Senior fix' : '· Bug squashed');
    save(); hud();
    $('winTitle').textContent = !tiered ? 'Clean fix. Bug squashed.' : senior ? 'Senior fix. Bug squashed.' : 'Bug squashed.';
    $('winBadge').textContent = !tiered ? 'CLEAN FIX' : senior ? 'SENIOR BADGE' : 'JUNIOR FIX';
    $('winBadge').className = 'lab-badge' + (senior ? ' gold' : '');
    $('winNote').textContent = senior ? ch.seniorNote : ch.juniorNote;
    buildQuiz();
    var next = CHALLENGES[idx + 1];
    $('labNextLink').hidden = !next;
    if (next) { $('labNextLink').href = '?c=' + next.id; $('labNextLink').textContent = 'Next: ' + next.num + ' ' + next.title; }
    $('labWin').hidden = false;
    $('labWin').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function buildQuiz() {
    var q = ch.quiz, box = $('quizOptions');
    $('quizQ').textContent = 'Interview follow-up: ' + q.q; $('quizExplain').hidden = true; box.innerHTML = '';
    q.options.forEach(function (o, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lab-option'; b.textContent = o;
      b.onclick = function () {
        Array.prototype.forEach.call(box.children, function (x) { x.disabled = true; });
        var right = i === q.answer;
        b.classList.add(right ? 'right' : 'wrong');
        box.children[q.answer].classList.add('right');
        $('quizExplain').hidden = false;
        $('quizExplain').textContent = (right ? 'Correct. ' : 'Not quite. ') + q.explain;
        if (right && !state.done[ch.id].quiz) { state.done[ch.id].quiz = true; save(); addXp(50, '· Follow-up'); }
      };
      box.appendChild(b);
    });
  }

  /* ---------- wire up ---------- */
  $('labNum').textContent = 'BUG HUNT ' + ch.num + ' / ' + CHALLENGES.length;
  $('labTitle').textContent = ch.title;
  $('labTopic').textContent = ch.topic;
  $('labBrief').textContent = ch.brief;
  editor.value = state.code[ch.id] || ch.starter;
  editor.addEventListener('input', scheduleLive);
  editor.addEventListener('keydown', function (e) { if (e.key === 'Tab') { e.preventDefault(); insert('  '); } });
  function insert(text) {
    var s = editor.selectionStart, e = editor.selectionEnd;
    editor.setRangeText(text, s, e, 'end'); editor.focus(); scheduleLive();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-key]'), function (b) {
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the editor focused
    b.addEventListener('click', function () { insert(b.getAttribute('data-key')); });
  });
  $('labRun').addEventListener('click', function () {
    var btn = this; btn.disabled = true;
    clearTimeout(live.timer);
    state.code[ch.id] = editor.value; save();
    $('labVerdict').textContent = ready ? 'Running checks...' : 'Running checks (the TypeScript checker is still loading)...';
    $('labVerdict').className = 'lab-verdict';
    runChecks().then(function (g) {
      btn.disabled = false;
      $('labVerdict').textContent = g.pass ? 'All checks passed.' : 'Not yet. Check the red items, then try again.';
      $('labVerdict').className = 'lab-verdict ' + (g.pass ? 'ok' : 'no');
      if (g.pass) win(g);
    });
  });
  $('labReset').addEventListener('click', function () {
    editor.value = ch.starter; relive();
    checksList.innerHTML = ''; $('labVerdict').textContent = '';
  });
  var hintBox = $('labHintText');
  function showHints() {
    var used = state.hints[ch.id] || 0;
    hintBox.innerHTML = '';
    for (var i = 0; i < used; i++) { var p = document.createElement('p'); p.textContent = 'Hint ' + (i + 1) + ': ' + ch.hints[i]; hintBox.appendChild(p); }
    $('labHint').textContent = used < ch.hints.length ? 'Hint (−15 XP)' : 'No more hints';
    $('labHint').disabled = used >= ch.hints.length;
  }
  $('labHint').addEventListener('click', function () {
    var used = state.hints[ch.id] || 0;
    if (used >= ch.hints.length) return;
    state.hints[ch.id] = used + 1; save();
    if (!state.done[ch.id]) addXp(-15, '· Hint');
    showHints();
  });
  $('labGuide').href = GUIDE;
  showHints(); hud();
  startWorker(); relive();
})();
