/* Teki Solves React Lab: free "fix the bug" React interview challenges.
   - The reader edits real React code; it compiles in the browser (lab-runtime.js) and renders live.
   - Hidden checks run the component and decide pass / fail. XP, rank and progress are saved on the device.
   - No accounts, no servers, no paid services. Kept light for low-end phones. */
(function () {
  'use strict';
  var Lab = window.TekiLab;
  var GUIDE = 'https://tekisolve.gumroad.com/l/react-interview-questions';

  /* ---------- challenges (add new ones to this list) ---------- */
  var CHALLENGES = [{
    id: 'triple-tap',
    num: '01',
    title: 'The Triple Tap',
    component: 'ShieldCharger',
    topic: 'useState and batched updates',
    brief: 'Each tap on Boost should add 3 to the shield. Right now it only adds 1. Fix the code so one tap gives +3.',
    starter: [
      'function ShieldCharger() {',
      '  const [charge, setCharge] = useState(0);',
      '',
      '  function boost() {',
      '    // Each tap should add 3 charge',
      '    setCharge(charge + 1);',
      '    setCharge(charge + 1);',
      '    setCharge(charge + 1);',
      '  }',
      '',
      '  return (',
      '    <div className="charger">',
      '      <div className="meter">',
      "        <i style={{ width: Math.min(charge, 12) / 12 * 100 + '%' }} />",
      '      </div>',
      '      <p>Shield: <b>{charge}</b> / 12</p>',
      '      <button onClick={boost}>Boost +3</button>',
      '    </div>',
      '  );',
      '}'
    ].join('\n'),
    hints: [
      'Look at the value of charge inside boost(). Does it change between the three calls, or is it the same number each time?',
      'setCharge can take a function instead of a value: setCharge(prev => prev + 1). React passes it the latest state.'
    ],
    // Checks run against a hidden copy of the reader's component.
    checks: [
      { label: 'Code compiles and renders', run: function (t) { return t.ok; } },
      { label: 'Shield starts at 0', run: function (t) { return t.read() === '0'; } },
      { label: 'One tap adds 3', run: function (t) { return t.tap().then(function () { return t.read() === '3'; }); } },
      { label: 'Three taps reach 9', run: function (t) { return t.tap().then(t.tap).then(function () { return t.read() === '9'; }); } }
    ],
    // Bonus: the fix an interviewer hopes to see.
    senior: function (code) { return /setCharge\(\s*\(?\s*[A-Za-z_$][\w$]*\s*\)?\s*=>/.test(code); },
    seniorNote: 'You used an updater function, so each call builds on the latest value. That is the answer interviewers listen for, and it stays correct even when updates come from timers or effects.',
    juniorNote: 'It works. But setCharge(charge + 3) still reads the value from this render. Interviewers usually push for the updater form: setCharge(prev => prev + 1). Try it for the Senior badge.',
    quiz: {
      q: 'Interview follow-up: why did three setCharge(charge + 1) calls only add 1?',
      options: [
        'React ignores repeated state updates in the same click.',
        'Each call used the same charge value from that render, so all three set it to 1.',
        'useState only allows one update per event.'
      ],
      answer: 1,
      explain: 'State is a snapshot for each render. All three calls saw charge = 0, so each one asked React to set it to 1. React batches them, and the result is 1.'
    }
  }];

  /* ---------- saved progress (fails safely if storage is blocked) ---------- */
  var KEY = 'tk-react-lab-v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var state = load();
  state.xp = state.xp || 0; state.done = state.done || {}; state.code = state.code || {}; state.hints = state.hints || {};

  var RANKS = [[0, 'Intern'], [150, 'Junior'], [400, 'Mid-level'], [800, 'Senior'], [1400, 'Staff']];
  function rank(xp) {
    var r = RANKS[0], next = null;
    for (var i = 0; i < RANKS.length; i++) { if (xp >= RANKS[i][0]) { r = RANKS[i]; next = RANKS[i + 1] || null; } }
    return { name: r[1], from: r[0], to: next ? next[0] : r[0], next: next ? next[1] : null };
  }

  /* ---------- DOM ---------- */
  var $ = function (id) { return document.getElementById(id); };
  // Pick a challenge with ?c=<id> (defaults to the first). Ids are exposed for the automated tests.
  window.TekiLabChallenges = CHALLENGES.map(function (c) { return c.id; });
  var wanted = new URLSearchParams(location.search).get('c');
  var ch = CHALLENGES.filter(function (c) { return c.id === wanted; })[0] || CHALLENGES[0];
  var editor = $('labCode'), preview = $('labPreview'), errorBox = $('labError'), checksList = $('labChecks');
  var previewRoot = null, timer = null;

  function hud() {
    var r = rank(state.xp);
    $('labRank').textContent = r.name;
    $('labXp').textContent = state.xp + ' XP';
    var pct = r.next ? Math.round((state.xp - r.from) / (r.to - r.from) * 100) : 100;
    $('labXpBar').style.width = pct + '%';
    $('labNext').textContent = r.next ? (r.to - state.xp) + ' XP to ' + r.next : 'Top rank';
    $('labCleared').textContent = Object.keys(state.done).length + ' cleared · more coming';
  }
  function addXp(n, why) {
    state.xp = Math.max(0, state.xp + n); save(); hud();
    var f = document.createElement('span');
    f.className = 'lab-float ' + (n < 0 ? 'neg' : '');
    f.textContent = (n > 0 ? '+' : '') + n + ' XP ' + (why || '');
    $('labHud').appendChild(f);
    setTimeout(function () { f.remove(); }, 1600);
  }

  /* ---------- live preview ---------- */
  function showError(e) {
    errorBox.hidden = !e;
    errorBox.textContent = e ? friendly(e) : '';
  }
  function friendly(e) {
    var m = String(e && e.message || e);
    if (/Unexpected token|Unterminated|Expected/.test(m)) return 'Syntax error: ' + m + '. Check your brackets and quotes.';
    if (/Too many re-renders/.test(m)) return 'Too many re-renders: something sets state during render. Only set state inside the click handler.';
    return m;
  }
  // Error boundary so a broken component doesn't take the page down.
  var Boundary = (function () {
    var R = Lab.React;
    function B(p) { R.Component.call(this, p); this.state = { err: null }; }
    B.prototype = Object.create(R.Component.prototype);
    B.getDerivedStateFromError = function (err) { return { err: err }; };
    B.prototype.componentDidCatch = function (err) { showError(err); };
    B.prototype.render = function () { return this.state.err ? null : this.props.children; };
    return B;
  })();

  function render() {
    var code = editor.value;
    state.code[ch.id] = code; save();
    var Comp;
    try { Comp = Lab.makeComponent(code, ch.component); showError(null); }
    catch (e) { showError(e); return; }
    if (!previewRoot) previewRoot = Lab.createRoot(preview);
    // A new key each run resets the component's state.
    previewRoot.render(Lab.React.createElement(Boundary, { key: Date.now() }, Lab.React.createElement(Comp)));
  }
  function scheduleRender() { clearTimeout(timer); timer = setTimeout(render, 500); }

  /* ---------- hidden test run ---------- */
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
  function runChecks() {
    var code = editor.value, host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-9999px;top:0';
    document.body.appendChild(host);
    var t = { ok: false };
    var root = null;
    try {
      var Comp = Lab.makeComponent(code, ch.component);
      root = Lab.createRoot(host);
      Lab.flushSync(function () { root.render(Lab.React.createElement(Boundary, null, Lab.React.createElement(Comp))); });
      t.ok = !!host.querySelector('button');
    } catch (e) { showError(e); }
    t.read = function () { var b = host.querySelector('b'); return b ? b.textContent.trim() : null; };
    t.tap = function () { var b = host.querySelector('button'); if (b) b.click(); return tick().then(tick); };

    var items = ch.checks.map(function (c) {
      var li = document.createElement('li'); li.textContent = c.label; return li;
    });
    checksList.innerHTML = ''; items.forEach(function (li) { checksList.appendChild(li); });

    var results = [];
    var chain = Promise.resolve();
    ch.checks.forEach(function (c, i) {
      chain = chain.then(function () {
        if (!t.ok && i > 0) return false;
        return Promise.resolve().then(function () { return c.run(t); }).catch(function () { return false; });
      }).then(function (pass) {
        results.push(!!pass);
        items[i].className = pass ? 'pass' : 'fail';
      });
    });
    return chain.then(function () {
      if (root) root.unmount();
      host.remove();
      return results.every(Boolean);
    });
  }

  /* ---------- win flow ---------- */
  function win() {
    var code = editor.value, first = !state.done[ch.id], senior = ch.senior(code);
    var prev = state.done[ch.id] || {};
    var gained = 0;
    if (first) gained += 100;
    if (senior && !prev.senior) gained += 50;
    state.done[ch.id] = { senior: senior || !!prev.senior, quiz: !!prev.quiz };
    if (gained) addXp(gained, senior && !prev.senior ? '· Senior fix' : '· Bug squashed');
    save(); hud();
    $('winTitle').textContent = senior ? 'Senior fix. Bug squashed.' : 'Bug squashed.';
    $('winBadge').textContent = senior ? 'SENIOR BADGE' : 'JUNIOR FIX';
    $('winBadge').className = 'lab-badge ' + (senior ? 'gold' : '');
    $('winNote').textContent = senior ? ch.seniorNote : ch.juniorNote;
    buildQuiz();
    $('labWin').hidden = false;
    $('labWin').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function buildQuiz() {
    var q = ch.quiz, box = $('quizOptions');
    $('quizQ').textContent = q.q; $('quizExplain').hidden = true; box.innerHTML = '';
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
        if (right && !state.done[ch.id].quiz) { state.done[ch.id].quiz = true; addXp(50, '· Follow-up'); }
      };
      box.appendChild(b);
    });
  }

  /* ---------- wire up ---------- */
  $('labNum').textContent = 'BUG HUNT ' + ch.num;
  $('labTitle').textContent = ch.title;
  $('labTopic').textContent = ch.topic;
  $('labBrief').textContent = ch.brief;
  editor.value = state.code[ch.id] || ch.starter;
  editor.addEventListener('input', scheduleRender);
  // Tab inserts two spaces instead of leaving the editor.
  editor.addEventListener('keydown', function (e) {
    if (e.key === 'Tab') { e.preventDefault(); insert('  '); }
  });
  function insert(text) {
    var s = editor.selectionStart, e = editor.selectionEnd;
    editor.setRangeText(text, s, e, 'end'); editor.focus(); scheduleRender();
  }
  // Phone key bar: symbols that are hard to reach on a mobile keyboard.
  Array.prototype.forEach.call(document.querySelectorAll('[data-key]'), function (b) {
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { insert(b.getAttribute('data-key')); });
  });
  $('labRun').addEventListener('click', function () {
    render();
    var btn = this; btn.disabled = true;
    runChecks().then(function (pass) {
      btn.disabled = false;
      $('labVerdict').textContent = pass ? 'All checks passed.' : 'Not yet. Check the red items, then try again.';
      $('labVerdict').className = 'lab-verdict ' + (pass ? 'ok' : 'no');
      if (pass) win();
    });
  });
  $('labReset').addEventListener('click', function () {
    editor.value = ch.starter; render();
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
  showHints(); hud(); render();
})();
