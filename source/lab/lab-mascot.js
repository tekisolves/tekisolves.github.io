/* Byte, the Teki Solves lab mascot: an undercover senior dev. A pixel elephant in a fedora and trench coat, with the gold Teki badge.
   Byte watches the lab and reacts in real time: typing streaks, a clean compile, the senior move, a pass,
   a failed run, a hint, a paste. Drawn on a tiny canvas from the pixel map below (no images, no libraries).
   It listens for 'teki:lab' events (from lab-hud.js and lab-fx.js) and reads the page; it never changes the lab. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var area = $('labCode');
  if (!area || !window.TekiEditor) return;
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the sprite: 28 x 23 pixels ----------
     An undercover senior dev: a round, big-eyed elephant (cute shapes help people slow down and focus:
     Nittono et al., PLOS ONE 2012) in a fedora with the lime band, a trench coat and the gold Teki badge.
     Faces are pixel patches [x, y, colour] over the eyes. */
  var PAL = { o: '#0b0e0c', b: '#d6dbd4', s: '#a8b1a8', p: '#ffaaa0', P: '#e8827a', e: '#161a17', w: '#ffffff',
    H: '#262c28', h: '#3e4640', v: '#b2dd31', k: '#d6be8c', K: '#aa9264', g: '#f2b63d', c: '#7fd8c9', G: '#141815' };
  var BASE = [
    ".........oHHHooHHHo.........",
    "........oHHHHhhHHHHo........",
    "........oHHHHHHHHHHo........",
    ".....oooovvvvvvvvvvoooo.....",
    "....oHHHHHHHHHHHHHHHHHHo....",
    "...oHoooooobbbbbbooooooHo...",
    "...oooooobbbbbbbbbboooooo...",
    "..osssssbbbbbbbbbbbbssssso..",
    ".osssppbbbbbbbbbbbbbbppssso.",
    ".osspppbbbbbbbbbbbbbbpppsso.",
    "ossspppbbbbbbbbbbbbbbpppssso",
    "osspppbbbbbbbbbbbbbbbbpppsso",
    "osspppbbbbbbbbbbbbbbbbpppsso",
    "ossspppbppbbbsbbbbppbpppssso",
    ".osspppbbbbbbsbbbbbbbpppsso.",
    ".osssppbbbbPbsbbsbbbbppssso.",
    "..ossssssbbbPsbbsbbsssssso..",
    "...oooooossssssssssoooooo...",
    "......oKKKkkkKKkkkKKKo......",
    "......okkkKkkKKkkKkkko......",
    "......okkkkKkKKkKkkkko......",
    "......okkkgkkKKkkkkkko......",
    "......oKKgKgKKKKKKKKKo......"
  ];
  var FACES = {
    idle: [[9, 9, "w"], [10, 9, "e"], [11, 9, "e"], [9, 10, "e"], [10, 10, "e"], [11, 10, "e"], [9, 11, "e"], [10, 11, "e"], [11, 11, "e"], [16, 9, "w"], [17, 9, "e"], [18, 9, "e"], [16, 10, "e"], [17, 10, "e"], [18, 10, "e"], [16, 11, "e"], [17, 11, "e"], [18, 11, "e"]],
    blink: [[9, 9, "b"], [10, 9, "b"], [11, 9, "b"], [9, 10, "b"], [10, 10, "b"], [11, 10, "b"], [9, 11, "e"], [10, 11, "e"], [11, 11, "e"], [16, 9, "b"], [17, 9, "b"], [18, 9, "b"], [16, 10, "b"], [17, 10, "b"], [18, 10, "b"], [16, 11, "e"], [17, 11, "e"], [18, 11, "e"]],
    happy: [[9, 9, "b"], [10, 9, "b"], [11, 9, "b"], [9, 10, "b"], [10, 10, "e"], [11, 10, "b"], [9, 11, "e"], [10, 11, "b"], [11, 11, "e"], [16, 9, "b"], [17, 9, "b"], [18, 9, "b"], [16, 10, "b"], [17, 10, "e"], [18, 10, "b"], [16, 11, "e"], [17, 11, "b"], [18, 11, "e"], [8, 12, "P"], [19, 12, "P"]],
    oops: [[9, 9, "w"], [10, 9, "w"], [11, 9, "w"], [9, 10, "w"], [10, 10, "e"], [11, 10, "w"], [9, 11, "w"], [10, 11, "w"], [11, 11, "w"], [16, 9, "w"], [17, 9, "w"], [18, 9, "w"], [16, 10, "w"], [17, 10, "e"], [18, 10, "w"], [16, 11, "w"], [17, 11, "w"], [18, 11, "w"], [23, 6, "c"], [23, 7, "c"]],
    think: [[9, 9, "e"], [10, 9, "e"], [11, 9, "e"], [9, 10, "e"], [10, 10, "w"], [11, 10, "e"], [9, 11, "b"], [10, 11, "b"], [11, 11, "b"], [16, 9, "e"], [17, 9, "e"], [18, 9, "e"], [16, 10, "e"], [17, 10, "w"], [18, 10, "e"], [16, 11, "b"], [17, 11, "b"], [18, 11, "b"]]
  };
  var W = BASE[0].length, H = BASE.length;
  function rows(face) {
    var r = BASE.map(function (l) { return l.split(''); });
    (FACES[face] || FACES.idle).forEach(function (p) { r[p[1]][p[0]] = p[2]; });
    return r.map(function (l) { return l.join(''); });
  }

  /* ---------- the dock: Byte peeks over the top of the code panel ---------- */
  var panel = area.closest('.lab-panel');
  var dock = document.createElement('div'); dock.className = 'lab-mascot';
  dock.innerHTML = '<p class="lab-mascot-say" id="labMascotSay" role="status" aria-live="polite"></p>' +
    '<button type="button" class="lab-mascot-poke" aria-label="Poke Byte for a tip"><canvas class="lab-mascot-art" width="' + (W + 8) + '" height="' + (H + 6) + '" aria-hidden="true"></canvas></button>';
  panel.appendChild(dock); panel.classList.add('has-mascot');
  var cv = dock.querySelector('canvas'), ctx = cv.getContext('2d'), say = $('labMascotSay');

  var mood = 'idle', moodUntil = 0, hop = 0, sparks = [], raf = 0, last = 0, blinkAt = 0;
  function draw(t) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    var eyes = mood === 'idle' && t < blinkAt + 140 && t > blinkAt ? 'blink' : mood === 'idle' ? 'idle' : mood;
    var lift = Math.round(hop), r = rows(eyes);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var c = PAL[r[y].charAt(x)]; if (!c) continue;
      ctx.fillStyle = c; ctx.fillRect(x + 4, y + 4 - lift, 1, 1);
    }
    sparks.forEach(function (s) { ctx.fillStyle = s.c; ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); });
  }
  function tick(t) {
    if (t - last < 1000 / 24) { raf = requestAnimationFrame(tick); return; }   // 24fps is plenty for pixel art
    last = t;
    if (moodUntil && t > moodUntil) { mood = 'idle'; moodUntil = 0; }
    hop = mood === 'happy' && !REDUCED ? Math.abs(Math.sin(t / 90)) * 3 : Math.max(0, hop - .6);
    sparks = sparks.filter(function (s) { s.x += s.vx; s.y += s.vy; s.vy += .05; return --s.life > 0; });
    draw(t);
    var busy = mood !== 'idle' || hop > 0 || sparks.length || (t > blinkAt && t < blinkAt + 160);
    raf = busy ? requestAnimationFrame(tick) : 0;
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  function blinkLoop() { blinkAt = performance.now(); wake(); setTimeout(blinkLoop, 2600 + Math.random() * 2600); }

  /* ---------- reactions ---------- */
  var sayTimer = 0;
  function react(m, text, ms, opts) {
    opts = opts || {};
    mood = m; moodUntil = performance.now() + (ms || 1600);
    if (opts.sparks && !REDUCED) for (var i = 0; i < 14; i++)
      sparks.push({ x: W / 2 + 4, y: 6, vx: (Math.random() - .5) * 1.4, vy: -Math.random() * 1.2 - .4, life: 22 + Math.random() * 10,
        c: ['#b2dd31', '#f2b63d', '#f4f3ed', '#7fd8c9'][i % 4] });
    dock.classList.remove('pop'); void dock.offsetWidth; dock.classList.add('pop');
    if (text) {
      say.textContent = text; dock.classList.add('talking');
      clearTimeout(sayTimer); sayTimer = setTimeout(function () { dock.classList.remove('talking'); }, opts.hold || 3200);
    }
    wake();
  }
  /* ---------- poke Byte: a tip that fits the lab and the moment, never the same twice in a row ---------- */
  var TS = !!$('tsErrors');
  var TIPS = {
    any: ['Interview tip: say the bug out loud before you fix it. They grade the thinking, not just the fix.',
      'Smallest change that makes the checks pass. Then make it nice.',
      'Elephants never forget. Typing it yourself is how you join the club.',
      'Undercover tip: explain your fix in one sentence. If you can, you understand it.',
      'Why do devs love dark mode? Light attracts bugs. Look at him over there.',
      'Stuck? Read the red check word by word. It is telling you the answer.'],
    react: ['State is a snapshot. That one idea fixes half the bugs in here.',
      'If an effect starts something, it should clean it up.',
      'Keys are identity, not decoration. Index keys lie when the list moves.',
      'Never change state in place. Make a new copy and React notices.'],
    ts: ['any switches TypeScript off. unknown makes you check first. Interviewers notice the difference.',
      'Let TypeScript infer the middle, and type the edges: inputs and outputs.',
      'A ! tells the compiler "trust me". Interviewers hear "I didn\'t check".',
      'Generics are just parameters for types. Same idea, one level up.'],
    spot: ['Read the brief, then find the one line that lies.'],
    why: ['Ask why before how. The fix is easy once the why clicks.'],
    fix: ['Change one thing, run the checks, repeat. Small steps win.'],
    pass: ['Bug down! The follow-up question is where the senior points are.']
  };
  var pokes = 0, lastPoke = 0, recentTips = [];
  function tip() {
    var step = document.body.getAttribute('data-lab-step') || 'spot';
    if (pokes === 4) return 'Okay, that tickles.';
    if (pokes === 8) return 'I\'m an elephant. I will remember this.';
    var pool = (TIPS[step] || []).concat(TIPS[TS ? 'ts' : 'react'], TIPS.any);
    var fresh = pool.filter(function (t) { return recentTips.indexOf(t) < 0; });
    var t = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
    recentTips.push(t); if (recentTips.length > 8) recentTips.shift();
    return t;
  }
  dock.querySelector('.lab-mascot-poke').addEventListener('click', function () {
    var now = Date.now(); if (now - lastPoke < 500) return;   // no machine-gun clicking
    lastPoke = now; pokes++;
    react(pokes === 4 || pokes === 8 ? 'oops' : 'happy', tip(), 900, { hold: 5200 });
  });

  window.TekiMascot = { react: react, tips: TIPS, mood: function () { return mood; }, said: function () { return say.textContent; } };

  var api = window.TekiLabApi || {};
  var typed = 0, streaks = 0, seniorSeen = false, idleTimer = 0, hintNudged = false;
  // How Byte talks, from the research: a mentor (knows the subject AND encourages) beat a pure expert or a pure
  // cheerleader for learning and motivation (Baylor & Kim 2005). Praise the process and the strategy, be specific,
  // don't inflate it or praise trivial things (Mueller & Dweck 1998; APA guidance on praise). Mistakes are clues.
  var STREAK = ['Steady typing. Writing it yourself is what makes it stick.', 'Good pace. Slow and correct beats fast and wrong.', 'Psst. This muscle memory is exactly what shows in a live interview.'];
  window.addEventListener('teki:lab', function (e) {
    var d = e.detail || {};
    switch (d.type) {
      case 'type':
        typed += d.n || 0;
        if (typed >= 60 && streaks < STREAK.length) { typed = 0; react('happy', STREAK[streaks++], 1200, { sparks: true }); }
        clearTimeout(idleTimer);
        idleTimer = setTimeout(function () {
          if (!hintNudged && document.body.getAttribute('data-lab-step') === 'fix') { hintNudged = true; react('think', 'Psst. Stuck is normal. Read the brief again, or take a hint: 15 XP is cheaper than 15 minutes.', 2500, { hold: 5000 }); }
        }, 75000);
        clearTimeout(seniorCheck); seniorCheck = setTimeout(checkSenior, 450);
        break;
      case 'paste':
        typed = 0;
        react('oops', d.capped ? "Pasted again. No more XP lost, but I'm watching."
          : d.penalty ? 'Copy-paste spotted. ' + d.penalty + ' XP. No shame, but typing it is how it sticks.'
          : 'Copy-paste spotted. No XP to lose yet, but typing it is how it sticks.', 2200, { hold: 4500 });
        break;
      case 'hint': react('think', 'Good strategy. Read it, then write the fix in your own words.', 1800); break;
      case 'fail': react('oops', 'Red checks are clues, not grades. Read the first one closely.', 1600); break;
      case 'pass': react('happy', 'Bug defeated. You traced it to the cause, not just the symptom.', 2600, { sparks: true, hold: 4200 }); break;
      case 'rank': react('happy', 'Bug defeated, and rank up: ' + (d.rank || '') + '. That is practice paying off.', 2600, { sparks: true, hold: 4200 }); break;
    }
  });
  var seniorCheck = 0;
  function checkSenior() {
    if (seniorSeen || !api.isSenior) return;
    if (api.isSenior(window.TekiEditor.get())) { seniorSeen = true; react('happy', "Psst. That's the senior move. Run the checks and see.", 2000, { sparks: true, hold: 4200 }); }
  }
  // A clean compile after an error: React shows errors in #labError, TypeScript lists them in #tsErrors.
  var hadError = false;
  function errorState() {
    var re = $('labError'), ts = $('tsErrors');
    if (re) return !re.hidden && !!re.textContent.trim();
    if (ts) return !!ts.querySelector('.bad');
    return false;
  }
  var watch = $('labError') || $('tsErrors');
  if (watch) new MutationObserver(function () {
    var now = errorState();
    if (hadError && !now && mood === 'idle') react('happy', 'Compiles again. Fix, check, repeat. That is the loop.', 1200);
    hadError = now;
  }).observe(watch, { attributes: true, childList: true, subtree: true, characterData: true });

  draw(0); blinkLoop();
  setTimeout(function () { react('happy', "Psst. I'm Byte, an undercover senior dev. Type the fix yourself, and I'll have your back.", 1300, { hold: 4500 }); }, 900);
})();
