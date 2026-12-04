/* Byte, the Teki Solves lab mascot: a pixel elephant in the brand's lime visor, with the gold Teki diamond.
   Byte watches the lab and reacts in real time: typing streaks, a clean compile, the senior move, a pass,
   a failed run, a hint, a paste. Drawn on a tiny canvas from the pixel map below (no images, no libraries).
   It listens for 'teki:lab' events (from lab-hud.js and lab-fx.js) and reads the page; it never changes the lab. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var area = $('labCode');
  if (!area || !window.TekiEditor) return;
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the sprite: 23 x 18 pixels ---------- */
  var PAL = { o: '#0b0e0c', b: '#c9cfc9', s: '#8e978f', v: '#b2dd31', V: '#78a014', e: '#101311', w: '#f4f3ed',
    t: '#f4f3ed', g: '#f2b63d', p: '#ff968c', c: '#7fd8c9' };
  var BASE = [
    ".......................",
    ".........oooo..........",
    ".......oobbbboo........",
    ".oooo.obbbbgbbbbo.oooo.",
    "obsssoobbbgbgbbboosssbo",
    "obsssobbbbbgbbbbbosssbo",
    "obssssovvvvvvvvvossssbo",
    "obssssvvwevvvwevvssssbo",
    "obsssoVVVVVVVVVVVosssbo",
    ".obssobbbbbbbbbbbossbo.",
    "..oooobbpbbbbbpbboooo..",
    ".....obbtobbbotbbo.....",
    "......obtobbbotbo......",
    ".......oobbbbboo.......",
    ".........obbbo.........",
    ".........obbbo.........",
    "..........obbbo........",
    "...........ooo........."
  ];
  var EYES = {
    idle: ["vweevvvweev", "VVeeVVVVeeV"],
    blink: ["vvvvvvvvvvv", "VVeeVVVVeeV"],
    happy: ["vveevvvveev", "VeVVeVVeVVe"],
    oops: ["vwwwvvvwwwv", "VweVVVVweVV"],
    think: ["veevvvveevv", "VVVVVVVVVVV"]
  };
  var W = BASE[0].length, H = BASE.length;
  function rows(eyes, drop) {
    var r = BASE.slice(), e = EYES[eyes] || EYES.idle;
    r[7] = r[7].slice(0, 6) + e[0] + r[7].slice(17);
    r[8] = r[8].slice(0, 6) + e[1] + r[8].slice(17);
    if (drop) { r[4] = r[4].slice(0, 19) + 'c' + r[4].slice(20); r[5] = r[5].slice(0, 19) + 'c' + r[5].slice(20); }
    return r;
  }

  /* ---------- the dock: Byte peeks over the top of the code panel ---------- */
  var panel = area.closest('.lab-panel');
  var dock = document.createElement('div'); dock.className = 'lab-mascot';
  dock.innerHTML = '<p class="lab-mascot-say" id="labMascotSay" role="status" aria-live="polite"></p>' +
    '<button type="button" class="lab-mascot-poke" aria-label="Poke Byte for a tip"><canvas class="lab-mascot-art" width="' + (W + 8) + '" height="' + (H + 6) + '" aria-hidden="true"></canvas></button>';
  panel.appendChild(dock); panel.classList.add('has-mascot');
  var cv = dock.querySelector('canvas'), ctx = cv.getContext('2d'), say = $('labMascotSay');

  var mood = 'idle', moodUntil = 0, hop = 0, drop = false, sparks = [], raf = 0, last = 0, blinkAt = 0;
  function draw(t) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    var eyes = mood === 'idle' && t < blinkAt + 140 && t > blinkAt ? 'blink' : mood === 'idle' ? 'idle' : mood;
    var lift = Math.round(hop), r = rows(eyes, drop);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var c = PAL[r[y].charAt(x)]; if (!c) continue;
      ctx.fillStyle = c; ctx.fillRect(x + 4, y + 4 - lift, 1, 1);
    }
    sparks.forEach(function (s) { ctx.fillStyle = s.c; ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); });
  }
  function tick(t) {
    if (t - last < 1000 / 24) { raf = requestAnimationFrame(tick); return; }   // 24fps is plenty for pixel art
    last = t;
    if (moodUntil && t > moodUntil) { mood = 'idle'; moodUntil = 0; drop = false; }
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
    mood = m; moodUntil = performance.now() + (ms || 1600); drop = !!opts.drop;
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
  var STREAK = ['Nice rhythm. Typing it is how it sticks.', "You're in the zone.", 'Look at those fingers go.'];
  window.addEventListener('teki:lab', function (e) {
    var d = e.detail || {};
    switch (d.type) {
      case 'type':
        typed += d.n || 0;
        if (typed >= 60 && streaks < STREAK.length) { typed = 0; react('happy', STREAK[streaks++], 1200, { sparks: true }); }
        clearTimeout(idleTimer);
        idleTimer = setTimeout(function () {
          if (!hintNudged && document.body.getAttribute('data-lab-step') === 'fix') { hintNudged = true; react('think', 'Stuck? A hint costs 15 XP, and it might save you 15 minutes.', 2500, { hold: 5000 }); }
        }, 75000);
        clearTimeout(seniorCheck); seniorCheck = setTimeout(checkSenior, 450);
        break;
      case 'paste':
        typed = 0;
        react('oops', d.capped ? "Pasted again. No more XP lost, but I'm watching."
          : d.penalty ? 'Copy-paste spotted. ' + d.penalty + ' XP. No shame, but typing it is how it sticks.'
          : 'Copy-paste spotted. No XP to lose yet, but typing it is how it sticks.', 2200, { drop: true, hold: 4500 });
        break;
      case 'hint': react('think', 'Good call. Read it, then try it yourself.', 1800); break;
      case 'fail': react('oops', 'Close. Check the red ones and go again.', 1600); break;
      case 'pass': react('happy', 'Bug defeated! You did that.', 2600, { sparks: true, hold: 4200 }); break;
      case 'rank': react('happy', 'Bug defeated, and rank up! ' + (d.rank || '') + '. Look at you.', 2600, { sparks: true, hold: 4200 }); break;
    }
  });
  var seniorCheck = 0;
  function checkSenior() {
    if (seniorSeen || !api.isSenior) return;
    if (api.isSenior(window.TekiEditor.get())) { seniorSeen = true; react('happy', "Ooh, that's the senior move. Run the checks!", 2000, { sparks: true, hold: 4200 }); }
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
    if (hadError && !now && mood === 'idle') react('happy', 'Compiles again. Nice.', 1200);
    hadError = now;
  }).observe(watch, { attributes: true, childList: true, subtree: true, characterData: true });

  draw(0); blinkLoop();
  setTimeout(function () { react('happy', "Hi, I'm Byte. Type the fix yourself and I'll cheer you on.", 1300, { hold: 4500 }); }, 900);
})();
