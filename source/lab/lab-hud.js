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
  var gutter = document.createElement('div'); gutter.className = 'lab-gutter'; gutter.setAttribute('aria-hidden', 'true');
  var active = document.createElement('div'); active.className = 'lab-active-line'; active.setAttribute('aria-hidden', 'true');
  editor.parentNode.insertBefore(wrap, editor);
  wrap.appendChild(head); var body = document.createElement('div'); body.className = 'lab-code-body';
  wrap.appendChild(body); body.appendChild(active); body.appendChild(pre); body.appendChild(gutter); body.appendChild(editor);
  editor.classList.add('lab-editor-hl');
  editor.setAttribute('wrap', 'off');   // never soft-wrap, so the coloured copy and the caret always share the same lines
  var lineCount = 0;
  function paint() {
    pre.innerHTML = highlight(editor.value);
    var n = editor.value.split('\n').length;
    if (n !== lineCount) { lineCount = n; var g = ''; for (var i = 1; i <= n; i++) g += i + '\n'; gutter.textContent = g; }
    sync(); fileName(); caretLine();
  }
  function sync() {
    pre.scrollTop = editor.scrollTop; pre.scrollLeft = editor.scrollLeft;
    pre.style.height = editor.offsetHeight + 'px'; gutter.style.height = editor.offsetHeight + 'px';
    gutter.scrollTop = editor.scrollTop; caretLine();
  }
  // VS Code-style current line: a soft bar behind the line the caret is on, and its number lit.
  var cs = getComputedStyle(editor), padTop = parseFloat(cs.paddingTop), lh = parseFloat(cs.lineHeight);
  var lastLine = -1;
  function caretLine() {
    var line = editor.value.slice(0, editor.selectionStart).split('\n').length - 1;
    var focused = document.activeElement === editor;
    active.style.display = focused ? 'block' : 'none';
    active.style.transform = 'translateY(' + (padTop + line * lh - editor.scrollTop) + 'px)';
    if (line !== lastLine || !focused) { lastLine = line; gutter.setAttribute('data-line', focused ? line + 1 : ''); highlightGutter(focused ? line : -1); }
  }
  function highlightGutter(i) {
    // Rebuild the gutter with one lit number (cheap: at most a few dozen lines).
    var n = lineCount, h = '';
    for (var k = 1; k <= n; k++) h += (k - 1 === i ? '<b>' + k + '</b>' : k) + '\n';
    gutter.innerHTML = h;
  }
  ['keyup', 'click', 'focus', 'blur', 'select'].forEach(function (ev) { editor.addEventListener(ev, caretLine); });
  document.addEventListener('selectionchange', function () { if (document.activeElement === editor) caretLine(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { cs = getComputedStyle(editor); padTop = parseFloat(cs.paddingTop); lh = parseFloat(cs.lineHeight); sync(); });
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

  /* ---------- VS Code-style keys ----------
     Runs in the capture phase on the wrapper, so it goes before each lab's own Tab handler.
     Edits go through execCommand('insertText') where possible, so Ctrl+Z still undoes them. */
  var PAIRS = { '(': ')', '[': ']', '{': '}', "'": "'", '"': '"', '`': '`' };
  var CLOSERS = { ')': 1, ']': 1, '}': 1, "'": 1, '"': 1, '`': 1 };
  function put(text, selStart, selEnd) {
    editor.focus();
    if (selStart != null) editor.setSelectionRange(selStart, selEnd);
    var ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) {}
    if (!ok) {   // fallback (no undo history), then tell the lab the code changed
      var a = editor.selectionStart, b = editor.selectionEnd;
      editor.setRangeText(text, a, b, 'end');
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  function lineStart(pos) { return editor.value.lastIndexOf('\n', pos - 1) + 1; }
  function indentOf(pos) { var ls = lineStart(pos); return editor.value.slice(ls).match(/^[ \t]*/)[0]; }
  wrap.addEventListener('keydown', function (e) {
    if (e.target !== editor || e.isComposing || e.altKey) return;
    var v = editor.value, a = editor.selectionStart, b = editor.selectionEnd, prev = v.charAt(a - 1), next = v.charAt(a);
    var mod = e.ctrlKey || e.metaKey, handled = true;
    if (e.key === 'Tab' && !mod) {
      if (a === b && !e.shiftKey) put('  ');
      else {   // indent or outdent every selected line
        var ls = lineStart(a), block = v.slice(ls, b), lines = block.split('\n');
        var out = lines.map(function (l) { return e.shiftKey ? l.replace(/^ {1,2}/, '') : '  ' + l; }).join('\n');
        put(out, ls, b);
        editor.setSelectionRange(ls, ls + out.length);
      }
    } else if (e.key === 'Enter' && !mod && !e.shiftKey) {
      var ind = indentOf(a), extra = /[{[(]\s*$/.test(v.slice(lineStart(a), a)) || /=>\s*$/.test(v.slice(lineStart(a), a)) ? '  ' : '';
      if (extra && PAIRS[prev] && next === PAIRS[prev]) {   // between {} : open a new indented line, closer on its own line
        put('\n' + ind + extra + '\n' + ind);
        var c = editor.selectionStart - 1 - ind.length; editor.setSelectionRange(c, c);
      } else put('\n' + ind + extra);
    } else if (e.key === 'Backspace' && a === b && PAIRS[prev] && next === PAIRS[prev] && !mod) {
      put('', a - 1, a + 1);   // delete an empty pair in one go
    } else if (e.key === 'Backspace' && a === b && !mod && /^ +$/.test(v.slice(lineStart(a), a)) && (a - lineStart(a)) % 2 === 0 && a > lineStart(a)) {
      put('', a - 2, a);       // backspace removes one indent level
    } else if (CLOSERS[e.key] && a === b && next === e.key && !mod) {
      editor.setSelectionRange(a + 1, a + 1);   // typing a closer that's already there just steps over it
    } else if (PAIRS[e.key] && !mod) {
      var quote = e.key === "'" || e.key === '"' || e.key === '`';
      if (a !== b) { var sel = v.slice(a, b); put(e.key + sel + PAIRS[e.key]); editor.setSelectionRange(a + 1, a + 1 + sel.length); }
      else if (quote && /[\w$]/.test(prev)) handled = false;   // don't pair the apostrophe in don't
      else if (/[\w$]/.test(next)) handled = false;           // don't pair right before a word
      else { put(e.key + PAIRS[e.key]); editor.setSelectionRange(a + 1, a + 1); }
    } else if (e.key === '/' && mod) {   // toggle // comments on the selected lines
      var s0 = lineStart(a), e0 = v.indexOf('\n', b); if (e0 === -1) e0 = v.length;
      var ls2 = v.slice(s0, e0).split('\n'), all = ls2.every(function (l) { return !l.trim() || /^\s*\/\//.test(l); });
      var res = ls2.map(function (l) { return !l.trim() ? l : all ? l.replace(/^(\s*)\/\/ ?/, '$1') : l.replace(/^(\s*)/, '$1// '); }).join('\n');
      put(res, s0, e0); editor.setSelectionRange(s0, s0 + res.length);
    } else handled = false;
    if (handled) { e.preventDefault(); e.stopPropagation(); sync(); }
  }, true);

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
