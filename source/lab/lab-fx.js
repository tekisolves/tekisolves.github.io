/* Teki Solves lab effects: the small game layer on top of both labs.
   - Brand confetti (one canvas, requestAnimationFrame, stops when idle, respects reduced motion).
   - Bug HP: a boss bar in the Checks panel. Each passing check is a hit; all checks pass = bug defeated.
   - Output log: console output shown as a game log (TypeScript Lab).
   - Rank up: a shower and a banner when the rank changes.
   It only watches the page (verdict, checks, win card, quiz, rank), so the labs' logic is untouched. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var verdict = $('labVerdict'), checks = $('labChecks');
  if (!verdict || !checks) return;
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COLORS = ['#B2DD31', '#E4F58A', '#F2B63D', '#F4F3ED', '#7FD8C9'];
  function emit(type, detail) { window.dispatchEvent(new CustomEvent('teki:lab', { detail: Object.assign({ type: type }, detail || {}) })); }

  /* ---------- confetti ---------- */
  var canvas = null, ctx = null, parts = [], raf = 0, dpr = 1;
  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas'); canvas.className = 'lab-confetti'; canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas); ctx = canvas.getContext('2d'); size();
    window.addEventListener('resize', size);
  }
  function size() { dpr = Math.min(2, window.devicePixelRatio || 1); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; }
  // burst from a point on screen (x, y in CSS pixels). opts: count, spread, power, colors
  function burst(x, y, opts) {
    opts = opts || {};
    var n = REDUCED ? Math.min(14, opts.count || 80) : (opts.count || 80), cols = opts.colors || COLORS;
    ensureCanvas();
    for (var i = 0; i < n; i++) {
      var a = (opts.angle == null ? -Math.PI / 2 : opts.angle) + (Math.random() - .5) * (opts.spread || 1.6);
      var v = (opts.power || 9) * (.55 + Math.random() * .6) * (REDUCED ? .5 : 1);
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .22 + Math.random() * .12, d: .985,
        w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - .5) * .35,
        c: cols[(Math.random() * cols.length) | 0], life: 0, max: 90 + Math.random() * 60, shape: Math.random() < .25 ? 'c' : 'r' });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function shower(count) {   // falls from the top edge, for a rank up
    for (var i = 0; i < 6; i++) burst(innerWidth * (i + .5) / 6, -10, { count: Math.round((count || 120) / 6), angle: Math.PI / 2, spread: 1.2, power: 3 });
  }
  function tick() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(function (p) {
      p.vx *= p.d; p.vy = p.vy * p.d + p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life++;
      var fade = p.life > p.max - 25 ? Math.max(0, (p.max - p.life) / 25) : 1;
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      if (p.shape === 'c') { ctx.beginPath(); ctx.arc(0, 0, p.h / 1.6, 0, 6.283); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life * .12)) + 1);   // flutter
      ctx.restore();
      return p.life < p.max && p.y < innerHeight + 40;
    });
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  // The win: two confetti cannons from the bottom corners, aimed in and up. Always on screen, whatever scrolls.
  function cannons() {
    var w = innerWidth, h = innerHeight, power = Math.min(19, 11 + h / 120);
    burst(0, h, { count: 90, angle: -Math.PI / 3.2, spread: .7, power: power });
    burst(w, h, { count: 90, angle: -Math.PI + Math.PI / 3.2, spread: .7, power: power });
    setTimeout(function () { burst(w / 2, h * .38, { count: 50, spread: 6.28, power: 7 }); }, 260);
  }
  function center(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 40) }; }
  window.TekiFx = { burst: burst, shower: shower, cannons: cannons, count: function () { return parts.length; } };   // tests read count()

  /* ---------- Bug HP (boss bar in the Checks panel) ---------- */
  var boss = document.createElement('div'); boss.className = 'lab-boss'; boss.setAttribute('aria-live', 'polite');
  boss.innerHTML = '<div class="lab-boss-top"><span class="lab-boss-name">BUG HP</span><span class="lab-boss-pct" id="labBossPct">100%</span></div>' +
    '<div class="lab-boss-bar" id="labBossBar"></div><p class="lab-boss-note" id="labBossNote">Every check you pass lands a hit.</p>';
  checks.parentNode.insertBefore(boss, checks);
  var segBox = $('labBossBar'), lastHp = 1;
  segBox.innerHTML = '<i></i>';   // full health until the first run says how many checks there are
  function segments(n) {
    if (segBox.children.length === n) return;
    segBox.innerHTML = ''; for (var i = 0; i < n; i++) { var s = document.createElement('i'); segBox.appendChild(s); }
  }
  function hp(pass, total) {
    total = Math.max(1, total); segments(total);
    var left = total - pass, pct = Math.round(left / total * 100);
    Array.prototype.forEach.call(segBox.children, function (s, i) {
      var dead = i >= left;
      if (dead && !s.classList.contains('hit')) { s.style.transitionDelay = (REDUCED ? 0 : (i - left) * 90) + 'ms'; s.classList.add('hit'); }
      if (!dead) { s.classList.remove('hit'); s.style.transitionDelay = '0ms'; }
    });
    $('labBossPct').textContent = pct + '%';
    boss.classList.toggle('defeated', left === 0);
    $('labBossNote').textContent = left === 0 ? 'Bug defeated.' : pass ? pass + ' hit' + (pass > 1 ? 's' : '') + '. ' + left + ' check' + (left > 1 ? 's' : '') + ' still failing.' : 'No hits yet. Read the red checks.';
    if (pct < lastHp * 100 && !REDUCED) { boss.classList.remove('shake'); void boss.offsetWidth; boss.classList.add('shake'); }
    lastHp = left / total;
  }
  function results() {
    var lis = Array.prototype.slice.call(checks.querySelectorAll('li'));
    var done = lis.filter(function (l) { return /\b(pass|fail)\b/.test(l.className); });
    return { pass: done.filter(function (l) { return /\bpass\b/.test(l.className); }).length, total: lis.length, done: done.length };
  }
  var won = false;
  new MutationObserver(function () {
    var c = verdict.className, r = results();
    if (/\b(ok|no)\b/.test(c) && r.total) hp(r.pass, r.total);
    var failed = checks.querySelector('li.fail'), info = { pass: r.pass, total: r.total, failed: failed ? failed.textContent.trim() : '' };
    if (/\bno\b/.test(c)) emit('fail', info);
    if (/\bok\b/.test(c) && !won) {
      won = true; emit('pass', info);
      cannons();
    }
    if (/\bno\b/.test(c)) won = false;
  }).observe(verdict, { attributes: true, attributeFilter: ['class'] });
  // Reset puts the bug back to full health.
  var reset = $('labReset'); if (reset) reset.addEventListener('click', function () { emit('reset'); won = false; lastHp = 1; hp(0, Math.max(1, segBox.children.length || 3)); $('labBossNote').textContent = 'Every check you pass lands a hit.'; $('labBossPct').textContent = '100%'; });

  /* ---------- win card: senior badge and the follow-up ---------- */
  var win = $('labWin'), badge = $('winBadge');
  if (win && badge) new MutationObserver(function () {
    if (!win.hidden && /SENIOR/.test(badge.textContent)) setTimeout(function () {
      var p = center(badge); burst(p.x, p.y, { count: 70, colors: ['#F2B63D', '#FFD978', '#F4F3ED'], power: 9 });
    }, 650);   // after the card has scrolled into view
  }).observe(win, { attributes: true, attributeFilter: ['hidden'] });
  var explain = $('quizExplain');
  if (explain) new MutationObserver(function () {
    if (!explain.hidden && /^Correct/.test(explain.textContent)) { var p = center(explain); burst(p.x, p.y, { count: 45, power: 7 }); }
  }).observe(explain, { attributes: true, childList: true, characterData: true, subtree: true });

  /* ---------- rank up ---------- */
  var rank = $('labRank'), lastRank = rank ? rank.textContent : '';
  if (rank) new MutationObserver(function () {
    var now = rank.textContent;
    if (now && lastRank && now !== lastRank && now !== 'Intern') {
      shower(140); emit('rank', { rank: now });
      var b = document.createElement('div'); b.className = 'lab-rankup'; b.setAttribute('role', 'status');
      b.innerHTML = '<small>RANK UP</small><b></b>'; b.lastChild.textContent = now;
      document.body.appendChild(b); setTimeout(function () { b.classList.add('out'); }, 2200); setTimeout(function () { b.remove(); }, 2800);
    }
    lastRank = now;
  }).observe(rank, { childList: true, characterData: true, subtree: true });

  /* ---------- output as a game log (TypeScript Lab) ---------- */
  var out = $('tsOutput');
  if (out) {
    var log = document.createElement('ol'); log.className = 'lab-log'; log.setAttribute('aria-hidden', 'true');
    out.parentNode.insertBefore(log, out.nextSibling); out.classList.add('lab-log-src');
    var render = function () {
      var lines = out.textContent.split('\n').filter(function (l) { return l.length; });
      log.innerHTML = '';
      lines.forEach(function (l, i) {
        var li = document.createElement('li'), bad = /^(Uncaught|Crashed|Error|TypeError|ReferenceError)/.test(l) || /stopped/i.test(l);
        li.className = bad ? 'bad' : /^(\(no output\)|undefined|null)$/.test(l) ? 'meh' : 'ok';
        li.style.animationDelay = (REDUCED ? 0 : i * 70) + 'ms';
        li.innerHTML = '<span class="lab-log-tag"></span><span class="lab-log-text"></span>';
        li.firstChild.textContent = bad ? 'CRASH' : li.className === 'meh' ? 'EMPTY' : 'OUT ' + (i + 1);
        li.lastChild.textContent = l;
        log.appendChild(li);
      });
    };
    new MutationObserver(render).observe(out, { childList: true, characterData: true, subtree: true });
    render();
  }
})();
