/* Teki Solves lab HUD: shared by the React Lab and the TypeScript Lab.
   - Colour-coded code: a highlighted copy sits under the (transparent) editor, so typing is unchanged.
   - Editor header with the file name and a live status tag.
   - SPOT, WHY, FIX, PASS steps that show where to look next.
   It only watches the page (editor input, hint button, verdict), so each lab's own logic stays as it is. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var editor = $('labCode'), verdict = $('labVerdict');
  if (!editor || !verdict) return;
  var isTS = !!document.querySelector('script[src*="ts-lab.js"]');

  /* ---------- colour-coded code ---------- */
  var KW = ('function const let var return if else for while do switch case break continue new async await try catch finally throw ' +
    'import export default from class extends implements interface type enum keyof typeof instanceof in of as satisfies readonly infer ' +
    'public private protected static declare abstract namespace void never unknown any string number boolean bigint symbol object ' +
    'null undefined true false this super yield delete').split(' ');
  var kw = {}; KW.forEach(function (w) { kw[w] = 1; });
  var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var span = function (c, s) { return '<span class="' + c + '">' + esc(s) + '</span>'; };
  function highlight(src) {
    var out = '', i = 0, m, r;
    while (i < src.length) {
      r = src.slice(i);
      if ((m = r.match(/^\/\/[^\n]*/)) || (m = r.match(/^\/\*[\s\S]*?(\*\/|$)/))) out += span('hl-c', m[0]);
      else if ((m = r.match(/^'(?:\\.|[^'\\\n])*'?/)) || (m = r.match(/^"(?:\\.|[^"\\\n])*"?/)) || (m = r.match(/^`(?:\\.|[^`\\])*`?/))) out += span('hl-s', m[0]);
      else if ((m = r.match(/^\d[\d_.]*(e[+-]?\d+)?n?/i))) out += span('hl-n', m[0]);
      else if ((m = r.match(/^<\/?[A-Za-z][\w.]*/)) && /[\s>/]/.test(src.charAt(i + m[0].length) || '>') && !/[\w)\]]\s*$/.test(src.slice(Math.max(0, i - 2), i))) {
        out += span('hl-p', m[0].charAt(1) === '/' ? '</' : '<') + span('hl-t', m[0].replace(/^<\/?/, ''));
      }
      else if ((m = r.match(/^[A-Za-z_$][\w$]*/))) {
        var w = m[0], after = src.slice(i + w.length);
        out += kw[w] ? span('hl-k', w) : /^\s*\(/.test(after) ? span('hl-f', w) : /^[A-Z]/.test(w) ? span('hl-y', w) : esc(w);
      }
      else if ((m = r.match(/^(=>|===|!==|==|!=|<=|>=|&&|\|\||\?\?|\?\.|\.\.\.|[=+\-*/%!?:<>&|])/))) out += span('hl-o', m[0]);
      else if ((m = r.match(/^[{}()[\];,.]/))) out += span('hl-p', m[0]);
      else { m = [r.charAt(0)]; out += esc(m[0]); }
      i += m[0].length;
    }
    return out + '\n';   // keeps the last empty line the same height as the editor's
  }
  var wrap = document.createElement('div'); wrap.className = 'lab-code';
  var head = document.createElement('div'); head.className = 'lab-code-head';
  head.innerHTML = '<span class="lab-dots"><i></i><i></i><i></i></span><span class="lab-file" id="labFile"></span><span class="lab-status" id="labStatus">READY</span>';
  var pre = document.createElement('pre'); pre.className = 'lab-hl'; pre.setAttribute('aria-hidden', 'true');
  editor.parentNode.insertBefore(wrap, editor);
  wrap.appendChild(head); var body = document.createElement('div'); body.className = 'lab-code-body';
  wrap.appendChild(body); body.appendChild(pre); body.appendChild(editor);
  editor.classList.add('lab-editor-hl');
  function paint() { pre.innerHTML = highlight(editor.value); sync(); fileName(); }
  function sync() { pre.scrollTop = editor.scrollTop; pre.scrollLeft = editor.scrollLeft; pre.style.height = editor.offsetHeight + 'px'; }
  function fileName() {
    var m = editor.value.match(/function\s+([A-Z][\w$]*)/) || editor.value.match(/(?:type|interface|function)\s+([A-Za-z_$][\w$]*)/);
    var n = ($('labNum') ? $('labNum').textContent.match(/\d+/) : null);
    $('labFile').textContent = isTS ? 'bug-hunt-' + (n ? n[0] : '01') + '.ts' : (m ? m[1] : 'Component') + '.jsx';
  }
  editor.addEventListener('input', paint);
  editor.addEventListener('scroll', sync);
  if (window.ResizeObserver) new ResizeObserver(sync).observe(editor);
  // Labs and tests set editor.value directly (reset, saved code), so repaint when the value changes without an input event.
  var last = null; setInterval(function () { if (editor.value !== last) { last = editor.value; paint(); } }, 150);

  /* ---------- steps and status ---------- */
  var STEPS = [
    ['spot', 'SPOT', 'Read the mission, then watch the live result. What looks wrong?'],
    ['why', 'WHY', 'Find the line that breaks the rule. Stuck? A hint costs 15 XP.'],
    ['fix', 'FIX', 'Edit the code. The result updates as you type, then run the checks.'],
    ['pass', 'PASS', 'All checks passed. Answer the follow-up for bonus XP.']];
  var bar = document.createElement('div'); bar.className = 'lab-steps'; bar.setAttribute('aria-label', 'Your progress on this bug');
  bar.innerHTML = '<ol>' + STEPS.map(function (s, i) { return '<li data-step="' + s[0] + '"><b>0' + (i + 1) + '</b><span>' + s[1] + '</span></li>'; }).join('') +
    '</ol><p class="lab-steps-tip" id="labStepTip" aria-live="polite"></p>';
  var grid = document.querySelector('.lab-grid'); grid.parentNode.insertBefore(bar, grid);
  var step = 'spot', ran = false;
  function setStep(s) {
    step = s; var at = STEPS.map(function (x) { return x[0]; }).indexOf(s);
    Array.prototype.forEach.call(bar.querySelectorAll('li'), function (li, i) {
      li.className = i < at ? 'done' : i === at ? 'on' : '';
    });
    $('labStepTip').textContent = STEPS[at][2];
    document.body.setAttribute('data-lab-step', s);   // CSS lights the panel to look at
    var st = $('labStatus'), map = { spot: ['READY', ''], why: ['BUG FOUND', 'bad'], fix: ['PATCHING', 'warn'], pass: ['ALL CHECKS PASS', 'ok'] };
    st.textContent = map[s][0]; st.className = 'lab-status ' + map[s][1];
  }
  editor.addEventListener('input', function () { if (step !== 'fix') setStep('fix'); });
  var hint = $('labHint'); if (hint) hint.addEventListener('click', function () { if (step === 'spot') setStep('why'); });
  var reset = $('labReset'); if (reset) reset.addEventListener('click', function () { setTimeout(function () { setStep('spot'); }, 0); });
  new MutationObserver(function () {
    var c = verdict.className;
    if (/\bok\b/.test(c)) setStep('pass');
    else if (/\bno\b/.test(c)) { ran = true; setStep('why'); }
  }).observe(verdict, { attributes: true, attributeFilter: ['class'] });
  setStep('spot'); paint();
})();
