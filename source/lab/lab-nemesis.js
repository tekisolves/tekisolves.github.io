/* Sir Segfault, the bug you are fighting: a posh pixel cockroach with a gold monocle. He lives in the Bug HP box.
   "AI" here means a small rule-based dialogue director, like the bark systems in games: every line has a moment
   (an event) and a condition on what is going on (run number, Bug HP, the check that failed, pastes, hints, time of
   day, how many times you have beaten him). The most specific matching rule wins, lines don't repeat back to back,
   and {placeholders} fill in the details. He remembers you between visits (localStorage). Free, instant, offline.
   It listens for 'teki:lab' events and reads the page; it never changes the lab. Byte sometimes answers back. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var boss = document.querySelector('.lab-boss'), api = window.TekiLabApi;
  if (!boss || !api) return;
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NAME = 'Sir Segfault';

  /* ---------- the sprite: 23 x 18 pixels, faces patched onto rows 5-8 ---------- */
  var PAL = { o: '#0b0e0c', r: '#ff7a59', R: '#c4492f', B: '#8c3422', h: '#ffbeaa', e: '#f4f3ed', k: '#101311',
    a: '#c4492f', l: '#7a2e1f', m: '#3c120c', g: '#f2b63d', c: '#7fd8c9' };
  var BASE = [
    "...aa.............aa...",
    ".....a...........a.....",
    "......a.........a......",
    ".......ooooooooo.......",
    "......orrrrrrrrro......",
    ".....orhrrrrrrrrro.....",
    ".....orrrrrrrrrrro.....",
    ".....orrrrrrrrrrro.....",
    ".....orrrrrrrrrrro.....",
    "......orrrrrrrrro......",
    "....ooooBBBBBBBoooo....",
    "...oBBBBBBBoBBBBBBBo...",
    "l.oBhBBBBBBoBBBBBBBBo.l",
    ".loBhBBBBBBoBBBBBBBBol.",
    "l.oBBBBBBBBoBBBBBBBBo.l",
    ".loBBBBBBBBoBBBBBBBBol.",
    "...oBBBBBBBoBBBBBBBo...",
    "....ooooooooooooooo...."
  ];
  var FACES = {
    idle: ["rRRrrrrgggr", "reeRrrgeeeg", "rekerrgekeg", "rrmmmrrgggr"],
    smug: ["rrrrrrrgggr", "rRRRrrgRRRg", "rekerrgekeg", "rmmmmmrgggr"],
    hurt: ["rrrrrrrgggr", "rkkrrrgrkkg", "rrrkrrgkrrg", "rrmmmmrgggr"],
    panic: ["rrrrrrrgggr", "reeerrgeeeg", "reekrrgkeeg", "rmrmrmrgggr"],
    dead: ["rrrrrrrrrrr", "rkrkrrrkrkr", "rrkrrrrrkrr", "rrrmmmrrrrr"]
  };
  var W = 23, H = BASE.length;
  function rows(face, frame) {
    var r = BASE.slice(), f = FACES[face] || FACES.idle;
    for (var i = 0; i < 4; i++) r[5 + i] = r[5 + i].slice(0, 6) + f[i] + r[5 + i].slice(17);
    if (face !== 'dead') r[9] = r[9].slice(0, 16) + 'g' + r[9].slice(17);           // monocle chain (it falls off when he loses)
    if (face === 'panic') { r[5] = r[5].slice(0, 4) + 'c' + r[5].slice(5); r[6] = r[6].slice(0, 4) + 'c' + r[6].slice(5); }
    if (frame % 2) { r[0] = '....aa...........aa....'; r[1] = '......a.........a......'; }   // antenna twitch
    if (frame % 2 && face !== 'idle') for (var y = 12; y < 16; y++) r[y] = r[y].charAt(1) + r[y].slice(1, 22) + r[y].charAt(21);   // legs scuttle
    return r;
  }

  /* ---------- his corner of the Bug HP box ---------- */
  boss.classList.add('has-nemesis');
  var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'lab-nemesis-poke';
  btn.setAttribute('aria-label', 'Poke ' + NAME + ', the bug you are fighting');
  var cv = document.createElement('canvas'); cv.className = 'lab-nemesis-art'; cv.width = W + 2; cv.height = H + 2; cv.setAttribute('aria-hidden', 'true');
  btn.appendChild(cv); boss.insertBefore(btn, boss.firstChild);
  var tag = document.createElement('span'); tag.className = 'lab-nemesis-name'; tag.textContent = NAME;
  boss.querySelector('.lab-boss-top').insertBefore(tag, boss.querySelector('.lab-boss-name'));
  var say = document.createElement('p'); say.className = 'lab-nemesis-say'; say.id = 'labNemesisSay';
  say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite');
  boss.appendChild(say);
  var ctx = cv.getContext('2d');

  var face = 'idle', faceUntil = 0, frame = 0, raf = 0, last = 0, dead = false;
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    var r = rows(dead ? 'dead' : face, frame);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var col = PAL[r[y].charAt(x)]; if (col) { ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, 1, 1); }
    }
  }
  function tick(t) {
    raf = 0;
    if (t - last >= 1000 / 8) {   // 8fps: a scuttle, not a blur
      last = t; frame++;
      if (faceUntil && t > faceUntil) { face = 'idle'; faceUntil = 0; }
      draw();
    }
    if (!REDUCED && (faceUntil || dead)) raf = requestAnimationFrame(tick);
  }
  function animate() { if (!raf && !REDUCED) raf = requestAnimationFrame(tick); else draw(); }
  // An idle twitch now and then, so he feels alive without burning battery.
  (function twitch() { if (!faceUntil && !dead) { frame++; draw(); setTimeout(function () { frame++; draw(); }, 220); } setTimeout(twitch, 3000 + Math.random() * 4000); })();

  /* ---------- memory (this browser only) ---------- */
  var KEY = 'tk-nemesis-v1', mem = { defeats: 0, beat: {}, visits: 0 };
  try { mem = Object.assign(mem, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  mem.visits++; save();

  /* ---------- what he knows right now ---------- */
  var c = { id: api.id, title: (document.querySelector('.lab-brief h2, .lab-title, h1') || {}).textContent || 'this bug',
    runs: 0, fails: 0, hp: 1, prevPass: 0, pass: 0, total: 0, hits: 0, left: 0, failed: '', pastes: 0, hints: 0,
    started: Date.now(), hour: new Date().getHours(), get defeats() { return mem.defeats; },
    get beatThis() { return !!mem.beat[api.id]; }, senior: false, pokes: 0 };

  /* ---------- the lines. p = priority: the most specific rule that matches wins ---------- */
  var TAUNT = {
    // React Lab
    'triple-tap': 'Three taps, one charge. Maths is hard, isn\'t it?',
    'frozen-clock': 'I froze your clock at 1. Time is a construct, darling.',
    'ghost-listener': 'My listeners never leave. Close the panel all you like.',
    'squad-keys': 'I shuffled the roles. Ava\'s job just moved house.',
    'overheating-engine': 'Smell that? An effect that never stops. Divine.',
    'callsign': 'The callsign box ignores you. It has excellent taste.',
    'loot-bag': 'I hid your gem in plain sight. Mutation is my love language.',
    'signal-scanner': 'Scan on every keystroke. Energy bills are my hobby.',
    'weather-relay': 'Oslo\'s late reply wins. I do love a slow surprise.',
    'optimistic-upvote': 'Laggy upvotes. Users adore waiting. Trust me.',
    // TypeScript Lab
    'unknown-signal': 'Junk JSON goes in, crashes come out. Bliss.',
    'missing-case': 'You forgot a case. I live in the gap.',
    'loose-lookup': '"nmae" compiles. Typos are my secret entrance.',
    'overwritten-id': 'Patch the whole crew, change the ID. What could go wrong?',
    'widened-config': 'Record<string, Route>. Every typo is a valid key. Lovely.',
    'forced-unwrap': 'Those ! marks? Pure confidence. I adore it.',
    'two-faced-scanner': 'number | number[]. Make every caller guess. Delicious.',
    'sorted-sabotage': 'Sorted in place. Your season log is my scrambled egg.',
    'crossed-wires': '"dokc" compiles. My favourite dock.',
    'nested-cargo': 'Promises in Promises in Promises. Unwrap that, clever clogs.'
  };
  var RULES = [
    // arriving
    { on: 'intro', p: 1, say: ['Ah, a challenger. I am ' + NAME + ', and this code is my estate.', 'Welcome to my lab. Mind the bugs. Mostly me.'] },
    { on: 'intro', p: 2, if: function () { return !!TAUNT[c.id]; }, say: [function () { return TAUNT[c.id]; }] },
    { on: 'intro', p: 3, if: function () { return c.defeats >= 1 && Math.random() < .5; }, say: ['You again. {defeats} defeat{ds} and I\'m still not over it.', 'Back for more? I\'ve polished my monocle.'] },
    { on: 'intro', p: 3, if: function () { return c.beatThis && Math.random() < .6; }, say: ['You beat me here before. Lightning won\'t strike twice. Probably.'] },
    { on: 'intro', p: 4, if: function () { return (c.hour >= 23 || c.hour < 5) && Math.random() < .5; }, say: ['Coding at this hour? Respect. I\'ll still win.'] },
    { on: 'intro', p: 4, if: function () { return c.hour >= 5 && c.hour < 9 && Math.random() < .4; }, say: ['Morning. Coffee first, then lose to me.'] },
    // a run that fails
    { on: 'fail', p: 1, say: ['Not a scratch. Marvellous.', 'Is that a fix or a cry for help?', '"{failed}"? Failed. As planned.'], byte: ['Every red check is a clue. Read it.'] },
    { on: 'fail', p: 2, if: function () { return c.hits > 0; }, say: ['Ow! Fine. {hits} hit{hs}. Lucky.', 'That one stung. Still {left} to go, though.'], face: 'hurt', byte: ['He felt that one!'] },
    { on: 'fail', p: 3, if: function () { return c.left === 1; }, say: ['One check. ONE. I\'m... perfectly fine.', 'Hanging on by a single check. Like a champion.'], face: 'panic', byte: ['One more hit. Finish him.'] },
    { on: 'fail', p: 3, if: function () { return c.pass < c.prevPass; }, say: ['Ha! You broke something that worked. My favourite move.'] },
    { on: 'fail', p: 2, if: function () { return c.runs >= 4; }, say: ['Run {runs}. I could do this all day. I literally live here.', 'Run {runs}. My popcorn is getting cold.'], byte: ['Stuck? The hint is right there.'] },
    // the win
    { on: 'pass', p: 1, say: ['Impossible! Curse your clean code!', 'I\'ll be back. Probably in production.', 'Tell my larvae I loved them.'], face: 'hurt' },
    { on: 'pass', p: 2, if: function () { return c.runs <= 1; }, say: ['First try? That\'s just rude.'], face: 'hurt' },
    { on: 'pass', p: 2, if: function () { return c.senior; }, say: ['The senior move as well? Show-off.'], face: 'hurt' },
    // everything else
    { on: 'paste', p: 1, say: ['Copied? So was I, once. From a forum in 2009.', 'Paste all you like. The XP comes out of your pocket.', 'Ctrl+V. The ancient art of hoping.'], face: 'smug' },
    { on: 'hint', p: 1, say: ['A hint? Hints are for people who want to win.', 'Reading the hint won\'t save y... oh. It might.'], face: 'panic' },
    { on: 'senior', p: 1, say: ['Wait. Put that down. Where did you learn that?', 'Is that... the senior move? Nobody told me about this.'], face: 'panic', byte: ['He knows. Run the checks!'] },
    { on: 'compiles', p: 1, say: ['It compiles. That means nothing. Nothing!', 'Compiling isn\'t winning, darling.'], face: 'smug' },
    { on: 'typing', p: 1, say: ['All that typing. Adorable.', 'Type away. I\'ve survived three framework rewrites.'], face: 'smug' },
    { on: 'idle', p: 1, say: ['Thinking? Take your time. I\'m immortal.', 'Still there? I\'ll just redecorate your code.'], face: 'smug' },
    { on: 'reset', p: 1, say: ['Back to square one. My favourite square.', 'A fresh start? Cockroaches love a fresh start.'], face: 'smug' },
    { on: 'respawn', p: 1, say: ['I\'m back. Cockroaches always come back.'], face: 'smug' },
    // when you poke him
    { on: 'poke', p: 1, say: ['Unhand me. This monocle is vintage.', 'Poking the bug won\'t fix it. Typing might.', 'Careful. I bite. Well, I throw exceptions.',
      'Do you poke all your problems? Explains a lot.', 'I was here before your framework, and I\'ll be here after it.', 'Rubber duck debugging is so last year. Try poking a roach.',
      'Hands off. I\'m a feature, technically.'], face: 'smug', byte: ['Poke him harder. With code.'] },
    { on: 'poke', p: 2, if: function () { return c.runs === 0; }, say: ['Go on, run the checks. I dare you.', 'All talk and no Run button, I see.'], face: 'smug' },
    { on: 'poke', p: 3, if: function () { return c.pokes >= 3 && c.pokes < 6; }, say: ['Poke me once more and I become a Heisenbug.', 'Stop that. I\'m undefined enough as it is.'], face: 'hurt' },
    { on: 'poke', p: 3, if: function () { return c.pokes >= 6; }, say: ['That\'s it. I\'m filing a bug report. About you.', 'Rate limited. Try again in 429 seconds.'], face: 'panic' },
    { on: 'poke', p: 4, if: function () { return c.left === 1 && !dead; }, say: ['Gently! I\'m down to one check. I bruise.'], face: 'panic' },
    { on: 'poke', p: 5, if: function () { return dead; }, say: ['I\'m not dead. I\'m deprecated.', 'Let me rest. I\'ll be back next sprint.', 'Stop poking the corpse. It\'s unprofessional.'] }
  ];

  /* ---------- the director ---------- */
  var recent = [], lastSaid = 0, typer = 0, full = '';
  function fill(t) {
    return t.replace(/\{(\w+)\}/g, function (_, k) {
      if (k === 'ds') return c.defeats === 1 ? '' : 's';
      if (k === 'hs') return c.hits === 1 ? '' : 's';
      if (k === 'failed') return c.failed.replace(/^[^\w"']+/, '').slice(0, 48);
      return c[k] != null ? c[k] : '';
    });
  }
  function choose(ev) {
    var best = null, top = -1;
    RULES.forEach(function (r) {
      if (r.on !== ev || (r.if && !r.if())) return;
      var s = r.p + Math.random() * .5;
      if (s > top) { top = s; best = r; }
    });
    if (!best) return null;
    var lines = best.say.map(function (l) { return typeof l === 'function' ? l() : l; })
      .filter(function (l) { return !(c.failed === '' && /\{failed\}/.test(l)); });
    var fresh = lines.filter(function (l) { return recent.indexOf(l) < 0; });
    var line = (fresh.length ? fresh : lines)[Math.floor(Math.random() * (fresh.length || lines.length))];
    recent.push(line); if (recent.length > 6) recent.shift();
    return { rule: best, text: fill(line) };
  }
  function speak(ev, force) {
    var now = Date.now();
    if (!force && now - lastSaid < 4000) return;   // don't talk over yourself
    var pick = choose(ev); if (!pick) return;
    lastSaid = now; full = pick.text;
    face = pick.rule.face || (ev === 'fail' ? 'smug' : 'idle'); faceUntil = performance.now() + 2200;
    if (ev === 'pass') { dead = true; boss.classList.add('nemesis-down'); setTimeout(function () { face = 'dead'; draw(); }, 2200); }
    animate();
    // typewriter: he talks like an old game boss
    clearInterval(typer); boss.classList.add('nemesis-talking');
    if (REDUCED) say.textContent = full;
    else { var i = 0; say.textContent = ''; typer = setInterval(function () { i += 2; say.textContent = full.slice(0, i); if (i >= full.length) clearInterval(typer); }, 28); }
    // Byte answers back now and then
    var retort = pick.rule.byte;
    if (retort && window.TekiMascot && Math.random() < .5)
      setTimeout(function () { window.TekiMascot.react('happy', retort[Math.floor(Math.random() * retort.length)], 1000, { hold: 3500 }); }, 1800);
  }
  var lastPoke = 0;
  btn.addEventListener('click', function () {
    var now = Date.now(); if (now - lastPoke < 500) return;   // no machine-gun clicking
    lastPoke = now; c.pokes++;
    btn.classList.remove('poked'); void btn.offsetWidth; btn.classList.add('poked');
    speak('poke', true);
    if (dead) { face = 'dead'; faceUntil = 0; draw(); }
  });
  window.TekiNemesis = { said: function () { return full; }, face: function () { return dead ? 'dead' : face; }, speak: speak, rules: RULES, ctx: c };

  /* ---------- listening to the lab ---------- */
  var typed = 0, typingTaunts = 0, idleTimer = 0, seniorTimer = 0, idleSaid = false;
  window.addEventListener('teki:lab', function (e) {
    var d = e.detail || {};
    switch (d.type) {
      case 'fail': case 'pass':
        c.runs++; c.prevPass = c.pass; c.pass = d.pass || 0; c.total = d.total || 0; c.left = c.total - c.pass;
        c.hits = Math.max(0, c.pass - c.prevPass); c.failed = d.failed || '';
        if (d.type === 'pass') { c.senior = api.isSenior(window.TekiEditor ? window.TekiEditor.get() : ''); mem.defeats++; mem.beat[c.id] = true; save(); }
        else c.fails++;
        setTimeout(function () { speak(d.type, true); }, 450);   // after the Bug HP bar takes the hit
        break;
      case 'paste': c.pastes++; if (Math.random() < .7) speak('paste'); break;
      case 'hint': c.hints++; speak('hint'); break;
      case 'reset':
        c.pass = c.prevPass = 0;
        if (dead) { dead = false; boss.classList.remove('nemesis-down'); speak('respawn', true); } else speak('reset');
        break;
      case 'type':
        typed += d.n || 0;
        if (typed > 160 && typingTaunts < 1 && Math.random() < .5) { typingTaunts++; speak('typing'); }
        clearTimeout(idleTimer); idleTimer = setTimeout(function () { if (!idleSaid && !dead) { idleSaid = true; speak('idle'); } }, 60000);
        clearTimeout(seniorTimer); seniorTimer = setTimeout(function () {
          if (!c.senior && !dead && api.isSenior(window.TekiEditor.get())) { c.senior = true; speak('senior', true); }
        }, 500);
        break;
    }
  });
  // A clean compile after an error makes him nervous.
  var watch = $('labError') || $('tsErrors'), hadError = false;
  function hasError() { var re = $('labError'), ts = $('tsErrors'); return re ? !re.hidden && !!re.textContent.trim() : ts ? !!ts.querySelector('.bad') : false; }
  if (watch) new MutationObserver(function () { var now = hasError(); if (hadError && !now && !dead && Math.random() < .6) speak('compiles'); hadError = now; })
    .observe(watch, { attributes: true, childList: true, subtree: true, characterData: true });

  draw();
  setTimeout(function () { speak('intro', true); }, 3200);   // after Byte says hello
})();
