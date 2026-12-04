/* Byte, the Teki Solves lab mascot: an undercover senior dev, the guardian's "guy in the chair". Hoodie, headset, gold Teki pin.
   Byte watches the lab and reacts in real time: typing streaks, a clean compile, the senior move, a pass,
   a failed run, a hint, a paste. The art and its animation rig live in lab-art.js (vector, no images, no libraries).
   It listens for 'teki:lab' events (from lab-hud.js and lab-fx.js) and reads the page; it never changes the lab. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var area = $('labCode');
  if (!area || !window.TekiEditor) return;
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the dock: Byte sits on the top edge of the code panel ----------
     The art is lab-art.js: a human dev in a lime-trimmed hoodie and headset, inked in the brand's comic style.
     Cute, friendly faces help people slow down and focus (Nittono et al., PLOS ONE 2012). */
  var panel = area.closest('.lab-panel');
  var dock = document.createElement('div'); dock.className = 'lab-mascot';
  dock.innerHTML = '<p class="lab-mascot-say" id="labMascotSay" role="status" aria-live="polite"></p>' +
    '<button type="button" class="lab-mascot-poke" aria-label="Poke Byte for a tip"></button>';
  panel.appendChild(dock); panel.classList.add('has-mascot');
  var say = $('labMascotSay'), poke = dock.querySelector('.lab-mascot-poke');
  var art = window.TekiArt.rig('byte', poke);
  art.el.classList.add('lab-mascot-art'); art.el.setAttribute('aria-hidden', 'true');

  var mood = 'idle', moodTimer = 0;
  function setMood(m, ms) {
    mood = m; art.mood(m); clearTimeout(moodTimer);
    if (m !== 'idle') moodTimer = setTimeout(function () { mood = 'idle'; art.mood('idle'); }, ms || 1600);
  }

  /* ---------- reactions ---------- */
  var sayTimer = 0;
  function react(m, text, ms, opts) {
    opts = opts || {};
    setMood(m, ms);
    if (opts.sparks) art.burst();
    dock.classList.remove('pop'); void dock.offsetWidth; dock.classList.add('pop');
    if (text) {
      say.textContent = text; dock.classList.add('talking'); art.talk(text.length * 45);
      clearTimeout(sayTimer); sayTimer = setTimeout(function () { dock.classList.remove('talking'); }, opts.hold || 3200);
    }
  }
  /* ---------- poke Byte: a tip that fits the lab and the moment, never the same twice in a row ---------- */
  var TS = !!$('tsErrors');
  var TIPS = {
    any: ['Interview tip: say the bug out loud before you fix it. They grade the thinking, not just the fix.',
      'Smallest change that makes the checks pass. Then make it nice.',
      'Typing it yourself is how it sticks. Copy-paste skips the part your brain needs.',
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
    if (pokes === 8) return 'Careful, I bruise. Ask me for a tip instead.';
    var pool = (TIPS[step] || []).concat(TIPS[TS ? 'ts' : 'react'], TIPS.any);
    var fresh = pool.filter(function (t) { return recentTips.indexOf(t) < 0; });
    var t = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
    recentTips.push(t); if (recentTips.length > 8) recentTips.shift();
    return t;
  }
  poke.addEventListener('click', function () {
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
        typed += d.n || 0; art.look(-1.4, 1.8, 1500);   // eyes on your code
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

  setTimeout(function () { react('happy', "Psst. I'm Byte, an undercover senior dev. Type the fix yourself, and I'll have your back.", 1300, { hold: 4500 }); }, 900);
})();
