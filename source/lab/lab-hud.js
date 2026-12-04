/* Teki Solves lab HUD: shared by the React Lab and the TypeScript Lab.
   - The editor is CodeMirror 5 (MIT, lab/vendor/codemirror): a proven editor that handles the caret,
     selection, phones, scrolling and undo. We add a brand theme, a small JS/TS/JSX mode and VS Code keys.
   - The lab's own <textarea id="labCode"> stays as the source of truth the lab scripts read and write,
     kept in sync both ways, so lab.js and ts-lab.js work unchanged.
   - Editor header with the file name and a live status tag, and the SPOT, WHY, FIX, PASS steps.
   Effects (confetti, Bug HP, output log) live in lab-fx.js. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var area = $('labCode'), verdict = $('labVerdict');
  if (!area || !verdict) return;
  var isTS = !!document.querySelector('script[src*="ts-lab.js"]');
  var CM = window.CodeMirror;
  // Lab events for the game layer and the mascot: window 'teki:lab' with detail.type.
  function emit(type, detail) { window.dispatchEvent(new CustomEvent('teki:lab', { detail: Object.assign({ type: type }, detail || {}) })); }

  /* ---------- a small JS / TS / JSX mode (CodeMirror 5 mode API) ---------- */
  var KW = ('function const let var return if else for while do switch case break continue new async await try catch finally throw ' +
    'import export default from class extends implements interface type enum keyof typeof instanceof in of as satisfies readonly infer ' +
    'public private protected static declare abstract namespace void never unknown any string number boolean bigint symbol object ' +
    'null undefined true false this super yield delete').split(' ');
  var kw = {}; KW.forEach(function (w) { kw[w] = 1; });
  if (CM) CM.defineMode('teki', function (config) {
    var unit = config.indentUnit || 2;
    function tokenBase(stream, state) {
      if (state.inBlock) { if (stream.skipTo('*/')) { stream.next(); stream.next(); state.inBlock = false; } else stream.skipToEnd(); return 'comment'; }
      if (state.inTpl) { return tokenTpl(stream, state); }
      if (stream.eatSpace()) return null;
      var ch = stream.peek();
      if (stream.match('//')) { stream.skipToEnd(); return 'comment'; }
      if (stream.match('/*')) { state.inBlock = true; return tokenBase(stream, state) || 'comment'; }
      if (ch === "'" || ch === '"') { stream.next(); var esc = false, c; while ((c = stream.next()) != null) { if (c === ch && !esc) break; esc = !esc && c === '\\'; } state.last = 'v'; return 'string'; }
      if (ch === '`') { stream.next(); state.inTpl = true; return tokenTpl(stream, state); }
      if (stream.match(/^\d[\d_.]*(e[+-]?\d+)?n?/i)) { state.last = 'v'; return 'number'; }
      if (ch === '<' && /[A-Za-z/]/.test(stream.string.charAt(stream.pos + 1)) && state.last !== 'v') {
        stream.next(); stream.eat('/'); stream.match(/^[\w.]+/); state.last = 'o'; return 'tag';
      }
      if (stream.match(/^[A-Za-z_$][\w$]*/)) {
        var w = stream.current(); state.last = 'v';
        if (kw[w]) { state.last = (w === 'return' || w === 'typeof' || w === 'in' || w === 'of' || w === 'case') ? 'o' : 'v'; return 'keyword'; }
        if (/^\s*\(/.test(stream.string.slice(stream.pos))) return 'def';
        if (/^[A-Z]/.test(w)) return 'type';
        return 'variable';
      }
      if (/[({[]/.test(ch)) { stream.next(); state.depth.push(ch); state.last = 'o'; return 'bracket'; }
      if (/[)}\]]/.test(ch)) { stream.next(); state.depth.pop(); state.last = ch === ')' || ch === ']' ? 'v' : 'o'; return 'bracket'; }
      if (stream.match(/^(=>|===|!==|==|!=|<=|>=|&&|\|\||\?\?|\?\.|\.\.\.|[=+\-*/%!?:<>&|^~])/)) { state.last = 'o'; return 'operator'; }
      stream.next(); state.last = /[;,]/.test(ch) ? 'o' : state.last; return 'punctuation';
    }
    function tokenTpl(stream, state) {
      var c, esc = false;
      while ((c = stream.next()) != null) { if (c === '`' && !esc) { state.inTpl = false; break; } esc = !esc && c === '\\'; }
      state.last = 'v'; return 'string';
    }
    return {
      startState: function () { return { depth: [], inBlock: false, inTpl: false, last: 'o' }; },
      copyState: function (s) { return { depth: s.depth.slice(), inBlock: s.inBlock, inTpl: s.inTpl, last: s.last }; },
      token: tokenBase,
      indent: function (state, textAfter) {
        if (state.inTpl) return CM.Pass;
        var d = state.depth.length; if (/^\s*[)}\]]/.test(textAfter)) d -= 1;
        return Math.max(0, d) * unit;
      },
      electricInput: /^\s*[)}\]]$/, lineComment: '//', closeBrackets: '()[]{}\'\'""``'
    };
  });

  /* ---------- header + editor ---------- */
  var wrap = document.createElement('div'); wrap.className = 'lab-code';
  var head = document.createElement('div'); head.className = 'lab-code-head';
  head.innerHTML = '<span class="lab-dots"><i></i><i></i><i></i></span><span class="lab-file" id="labFile"></span><span class="lab-status" id="labStatus">READY</span>';
  area.parentNode.insertBefore(wrap, area);
  wrap.appendChild(head);
  var cm = null, syncing = false;
  var proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');

  if (CM) {
    cm = CM(wrap, {
      value: area.value, mode: 'teki', theme: 'teki', lineNumbers: true, indentUnit: 2, tabSize: 2, indentWithTabs: false,
      smartIndent: true, electricChars: true, lineWrapping: false, viewportMargin: Infinity, autofocus: false,
      spellcheck: false, autocorrect: false, autocapitalize: false, screenReaderLabel: 'Your code',
      extraKeys: keymap()
    });
    wrap.appendChild(area);
    area.classList.add('lab-src'); area.setAttribute('tabindex', '-1'); area.setAttribute('aria-hidden', 'true');
    var label = document.querySelector('label[for="labCode"]');
    if (label) label.addEventListener('click', function (e) { e.preventDefault(); cm.focus(); });

    // CodeMirror -> textarea: the lab scripts listen for 'input' on the textarea.
    cm.on('changes', function () {
      if (syncing) return;
      userEdit = true;   // a real edit: the steps move to FIX
      proto.set.call(area, cm.getValue());
      area.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // textarea -> CodeMirror: labs (and tests) set area.value on load and reset.
    Object.defineProperty(area, 'value', {
      configurable: true,
      get: function () { return proto.get.call(area); },
      set: function (v) {
        proto.set.call(area, v);
        if (cm.getValue() !== v) { syncing = true; cm.setValue(v); cm.clearHistory(); syncing = false; }
      }
    });
    // The lab's key bar (phones): type into CodeMirror, not the hidden textarea.
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-key]');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var k = b.getAttribute('data-key');
      if (k === '  ') CM.commands.indentMore(cm); else cm.replaceSelection(k);
      cm.focus();
    }, true);
    // Bracket matching and the current line, the way VS Code shows them.
    var marks = [], activeLine = null;
    cm.on('cursorActivity', function () {
      marks.forEach(function (m) { m.clear(); }); marks = [];
      var c = cm.getCursor();
      if (activeLine !== null) cm.removeLineClass(activeLine, 'background', 'lab-cm-active');
      activeLine = cm.getSelection() ? null : cm.addLineClass(c.line, 'background', 'lab-cm-active');
      var m = matchBracket(c); if (m) marks = m.map(function (p) { return cm.markText(p, { line: p.line, ch: p.ch + 1 }, { className: 'lab-cm-match' }); });
    });
    cm.on('focus', function () { wrap.classList.add('focused'); });
    cm.on('blur', function () { wrap.classList.remove('focused'); });
    /* The copy-paste rule. Pasting is allowed, no shame, but typing is the point, so a paste costs a little XP.
       Caught: Ctrl/Cmd+V, Shift+Insert, right-click or Edit menu paste and phone long-press paste (all origin 'paste'),
       drag and drop (origin 'drop'), and a phone keyboard's clipboard chip or autofill that drops a big block in
       one go (one '+input' of 24+ characters). Moving your own code (copied or cut from this editor) is free. */
    var PASTE_XP = 5, PASTE_CAP = 3, ownClip = '', pkey = 'tk-paste-' + location.pathname + (new URLSearchParams(location.search).get('c') || '');
    var norm = function (t) { return String(t).replace(/\s+/g, ' ').trim(); };
    ['copy', 'cut'].forEach(function (ev) {
      cm.getWrapperElement().addEventListener(ev, function () { ownClip = cm.getSelection() || cm.getLine(cm.getCursor().line); }, true);
    });
    cm.on('change', function (c, ch) {
      if (syncing) return;
      var text = ch.text.join('\n'), how = ch.origin;
      var bulk = how === '+input' && text.length >= 24;
      if (how === 'paste' || how === 'drop' || bulk) {
        if (norm(text).length < 6 || (ownClip && norm(text) === norm(ownClip))) return;   // tiny or your own code: free
        var n = 0; try { n = +sessionStorage.getItem(pkey) || 0; sessionStorage.setItem(pkey, n + 1); } catch (e) {}
        var capped = n >= PASTE_CAP, api = window.TekiLabApi, lost = 0;
        if (!capped && api) lost = api.addXp(-PASTE_XP, '· Paste');   // XP never goes below 0, so this can be less
        emit('paste', { how: bulk ? 'bulk' : how, penalty: lost || 0, capped: capped, count: n + 1 });
      } else if (how === '+input' || how === '+delete') emit('type', { n: Math.max(1, text.length) });
    });
    window.TekiEditor = {   // used by the automated tests and lab-fx.js
      cm: cm,
      get: function () { return cm.getValue(); },
      set: function (v) { area.value = v; area.dispatchEvent(new Event('input', { bubbles: true })); }
    };
  }
  fileName();

  function fileName() {
    var v = area.value, m = v.match(/function\s+([A-Z][\w$]*)/);
    var n = ($('labNum') ? $('labNum').textContent.match(/\d+/) : null);
    $('labFile').textContent = isTS ? 'bug-hunt-' + (n ? n[0] : '01') + '.ts' : (m ? m[1] : 'Component') + '.jsx';
  }
  setTimeout(fileName, 0);

  /* ---------- VS Code keys ---------- */
  function keymap() {
    var PAIRS = { '(': ')', '[': ']', '{': '}', "'": "'", '"': '"', '`': '`' };
    var map = {
      'Tab': function (c) { if (c.somethingSelected()) CM.commands.indentMore(c); else c.replaceSelection('  '); },
      'Shift-Tab': function (c) { CM.commands.indentLess(c); },
      'Enter': function (c) {
        var p = c.getCursor(), line = c.getLine(p.line), before = line.charAt(p.ch - 1), after = line.charAt(p.ch);
        if (!c.somethingSelected() && PAIRS[before] && after === PAIRS[before] && /[({[]/.test(before)) {
          // between () {} or []: open an indented line, closer below (two real newlines, so indents are fresh)
          CM.commands.newlineAndIndent(c); var inner = c.getCursor();
          CM.commands.newlineAndIndent(c); c.indentLine(inner.line, 'smart', true);
          c.setCursor({ line: inner.line, ch: c.getLine(inner.line).length });
        } else CM.commands.newlineAndIndent(c);
      },
      'Backspace': function (c) {
        if (c.somethingSelected()) return CM.Pass;
        var p = c.getCursor(), line = c.getLine(p.line), before = line.charAt(p.ch - 1), after = line.charAt(p.ch);
        if (PAIRS[before] && after === PAIRS[before]) { c.replaceRange('', { line: p.line, ch: p.ch - 1 }, { line: p.line, ch: p.ch + 1 }); return; }
        var lead = line.slice(0, p.ch);
        if (p.ch > 0 && /^ +$/.test(lead) && p.ch % 2 === 0) { c.replaceRange('', { line: p.line, ch: p.ch - 2 }, p); return; }
        return CM.Pass;
      },
      'Ctrl-/': toggleComment, 'Cmd-/': toggleComment,
      'Alt-Up': function (c) { moveLine(c, -1); }, 'Alt-Down': function (c) { moveLine(c, 1); },
      'Ctrl-Enter': function () { var r = $('labRun'); if (r) r.click(); }, 'Cmd-Enter': function () { var r = $('labRun'); if (r) r.click(); }
    };
    Object.keys(PAIRS).forEach(function (open) {
      map["'" + open + "'"] = function (c) {
        var close = PAIRS[open], quote = open === close;
        if (c.somethingSelected()) { var s = c.getSelection(); c.replaceSelection(open + s + close, 'around'); return; }
        var p = c.getCursor(), line = c.getLine(p.line), before = line.charAt(p.ch - 1), after = line.charAt(p.ch);
        if (quote && after === open) { c.setCursor({ line: p.line, ch: p.ch + 1 }); return; }   // step over
        if ((quote && /[\w$]/.test(before)) || /[\w$]/.test(after)) return CM.Pass;              // don't pair inside words
        c.replaceSelection(open + close); c.setCursor({ line: p.line, ch: p.ch + 1 });
      };
    });
    [')', ']', '}'].forEach(function (close) {
      map["'" + close + "'"] = function (c) {
        var p = c.getCursor();
        if (!c.somethingSelected() && c.getLine(p.line).charAt(p.ch) === close) { c.setCursor({ line: p.line, ch: p.ch + 1 }); return; }
        return CM.Pass;
      };
    });
    return map;
  }
  function toggleComment(c) {
    var from = c.getCursor('from').line, to = c.getCursor('to').line, lines = [];
    for (var i = from; i <= to; i++) lines.push(c.getLine(i));
    var all = lines.every(function (l) { return !l.trim() || /^\s*\/\//.test(l); });
    c.operation(function () {
      for (var i = from; i <= to; i++) {
        var l = c.getLine(i); if (!l.trim()) continue;
        var nl = all ? l.replace(/^(\s*)\/\/ ?/, '$1') : l.replace(/^(\s*)/, '$1// ');
        c.replaceRange(nl, { line: i, ch: 0 }, { line: i, ch: l.length });
      }
    });
  }
  function moveLine(c, dir) {
    var p = c.getCursor(), other = p.line + dir;
    if (other < 0 || other >= c.lineCount()) return;
    var a = c.getLine(p.line), b = c.getLine(other);
    c.operation(function () {
      c.replaceRange(b, { line: p.line, ch: 0 }, { line: p.line, ch: a.length });
      c.replaceRange(a, { line: other, ch: 0 }, { line: other, ch: b.length });
      c.setCursor({ line: other, ch: p.ch });
    });
  }
  function matchBracket(pos) {
    var OPEN = '([{', CLOSE = ')]}';
    var line = cm.getLine(pos.line), at = null;
    [pos.ch - 1, pos.ch].forEach(function (ch) { if (at === null && ch >= 0 && (OPEN + CLOSE).indexOf(line.charAt(ch)) !== -1) at = ch; });
    if (at === null) return null;
    var c = line.charAt(at), fwd = OPEN.indexOf(c) !== -1, pair = fwd ? CLOSE.charAt(OPEN.indexOf(c)) : OPEN.charAt(CLOSE.indexOf(c));
    var depth = 0, l = pos.line, i = at, n = 0;
    while (l >= 0 && l < cm.lineCount() && n < 5000) {
      var text = cm.getLine(l);
      for (; fwd ? i < text.length : i >= 0; i += fwd ? 1 : -1, n++) {
        var t = cm.getTokenTypeAt({ line: l, ch: i + 1 });
        if (t === 'string' || t === 'comment') continue;
        if (text.charAt(i) === c) depth++;
        else if (text.charAt(i) === pair && --depth === 0) return [{ line: pos.line, ch: at }, { line: l, ch: i }];
      }
      l += fwd ? 1 : -1; if (l >= 0 && l < cm.lineCount()) i = fwd ? 0 : cm.getLine(l).length - 1;
    }
    return null;
  }

  /* ---------- steps and status ---------- */
  var STEPS = [
    ['spot', 'SPOT', 'Read the mission, then watch the result. What looks wrong?'],
    ['why', 'WHY', 'Find the line that breaks the rule. Stuck? A hint costs 15 XP.'],
    ['fix', 'FIX', 'Edit the code. The result updates as you type. Ctrl+Enter runs the checks.'],
    ['pass', 'PASS', 'Bug defeated. Answer the follow-up for bonus XP.']];
  var bar = document.createElement('div'); bar.className = 'lab-steps'; bar.setAttribute('aria-label', 'Your progress on this bug');
  bar.innerHTML = '<ol>' + STEPS.map(function (s, i) { return '<li data-step="' + s[0] + '"><b>0' + (i + 1) + '</b><span>' + s[1] + '</span></li>'; }).join('') +
    '</ol><p class="lab-steps-tip" id="labStepTip" aria-live="polite"></p>';
  var grid = document.querySelector('.lab-grid'); grid.parentNode.insertBefore(bar, grid);
  var step = 'spot';
  function setStep(s) {
    step = s; var at = STEPS.map(function (x) { return x[0]; }).indexOf(s);
    Array.prototype.forEach.call(bar.querySelectorAll('li'), function (li, i) { li.className = i < at ? 'done' : i === at ? 'on' : ''; });
    $('labStepTip').textContent = STEPS[at][2];
    document.body.setAttribute('data-lab-step', s);
    var st = $('labStatus'), m = { spot: ['READY', ''], why: ['BUG FOUND', 'bad'], fix: ['PATCHING', 'warn'], pass: ['ALL CHECKS PASS', 'ok'] };
    st.textContent = m[s][0]; st.className = 'lab-status ' + m[s][1];
  }
  var userEdit = false;
  area.addEventListener('input', function () { fileName(); if (userEdit && step !== 'fix') setStep('fix'); userEdit = false; });
  var hint = $('labHint'); if (hint) hint.addEventListener('click', function () { emit('hint'); if (step === 'spot') setStep('why'); });
  var reset = $('labReset'); if (reset) reset.addEventListener('click', function () { setTimeout(function () { setStep('spot'); }, 0); });
  new MutationObserver(function () {
    var c = verdict.className;
    if (/\bok\b/.test(c)) setStep('pass');
    else if (/\bno\b/.test(c)) setStep('why');
  }).observe(verdict, { attributes: true, attributeFilter: ['class'] });
  setStep('spot');
})();
