/* Teki Solves TypeScript Lab engine.
   Type-checks the reader's code with the real TypeScript compiler, runs the hidden type tests,
   checks the house rules (no any, no casts...) and runs the runtime tests.
   Used by ts-worker.js in the browser and by the automated tests in Node.
   It never touches the page, so a broken or looping answer can't freeze the lab. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TekiTsEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var OPTIONS = null;   // compiler options, built once we have ts
  var libFile = null;   // parsed lib, reused between runs (the slow part)

  function options(ts) {
    if (!OPTIONS) {
      OPTIONS = {
        strict: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
        noLib: true, skipLibCheck: true, noEmit: true, isolatedModules: false,
        types: [], allowUnreachableCode: true
      };
    }
    return OPTIONS;
  }

  function lineOf(text, pos) {
    var n = 0;
    for (var i = 0; i < pos && i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
    return n;
  }

  // Build the file the compiler sees: reader's code, then every type test in its own block.
  function assemble(code, tests, prelude) {
    var parts = [code, '', '// ---- hidden type tests ----'];
    if (prelude) parts.push(prelude);
    var ranges = [];
    var text = parts.join('\n') + '\n';
    (tests || []).forEach(function (t) {
      var start = text.length;
      text += '{\n' + t.code + '\n}\n';
      ranges.push([start, text.length]);
    });
    return { text: text, userEnd: code.length, ranges: ranges };
  }

  function flatten(ts, msg) { return ts.flattenDiagnosticMessageText(msg, '\n'); }

  // Walk the reader's part of the file for the house rules.
  function ruleScan(ts, checker, sf, userEnd, code) {
    var found = { any: [], cast: [], nonNull: [] };
    function visit(node) {
      if (node.pos >= userEnd) return;
      var k = node.kind;
      if (k === ts.SyntaxKind.AnyKeyword) found.any.push(node);
      if (k === ts.SyntaxKind.AsExpression) {
        var tn = node.type;
        var isConst = tn && tn.kind === ts.SyntaxKind.TypeReference && tn.typeName && tn.typeName.escapedText === 'const';
        if (!isConst) found.cast.push(node);
      }
      if (k === ts.SyntaxKind.TypeAssertionExpression) found.cast.push(node);
      if (k === ts.SyntaxKind.NonNullExpression) found.nonNull.push(node);
      // Values that silently became any (e.g. const data = JSON.parse(raw)).
      if ((k === ts.SyntaxKind.VariableDeclaration || k === ts.SyntaxKind.Parameter) && node.name && node.name.kind === ts.SyntaxKind.Identifier) {
        try {
          var type = checker.getTypeAtLocation(node.name);
          if (type && (type.flags & ts.TypeFlags.Any)) found.any.push(node);
        } catch (e) { /* ignore */ }
      }
      ts.forEachChild(node, visit);
    }
    visit(sf);
    found.ignore = /@ts-(ignore|expect-error|nocheck)/.test(code);
    return found;
  }

  // Show what TypeScript infers for the names a challenge cares about.
  function shown(ts, checker, sf, userEnd, names) {
    var out = [];
    (names || []).forEach(function (name) {
      var hit = null;
      (function find(node) {
        if (hit || node.pos >= userEnd) return;
        if ((node.kind === ts.SyntaxKind.TypeAliasDeclaration || node.kind === ts.SyntaxKind.VariableDeclaration ||
             node.kind === ts.SyntaxKind.FunctionDeclaration) && node.name && node.name.escapedText === name) hit = node;
        ts.forEachChild(node, find);
      })(sf);
      if (!hit) { out.push({ name: name, type: '(not found)' }); return; }
      var t;
      try {
        if (hit.kind === ts.SyntaxKind.TypeAliasDeclaration) {
          t = checker.typeToString(checker.getTypeAtLocation(hit.name), undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias);
        } else {
          t = checker.typeToString(checker.getTypeAtLocation(hit.name), undefined, ts.TypeFormatFlags.NoTruncation);
        }
      } catch (e) { t = '?'; }
      out.push({ name: name, type: t });
    });
    return out;
  }

  /* Type-check one answer. Returns everything the page needs:
       errors: problems in the reader's own code (line numbers count from 1)
       tests:  pass/fail for each hidden type test
       rules:  what the house-rule scan found
       shown:  inferred types for the challenge's chosen names
       js:     the compiled JavaScript, ready to run */
  function check(ts, lib, ch, code) {
    var opts = options(ts);
    if (!libFile || libFile.text !== lib) libFile = ts.createSourceFile('lib.d.ts', lib, ts.ScriptTarget.ES2022, true);
    var file = assemble(code, ch.typeTests, ch.prelude);
    var main = ts.createSourceFile('main.ts', file.text, ts.ScriptTarget.ES2022, true);
    var host = {
      getSourceFile: function (name) { return name === 'main.ts' ? main : name === 'lib.d.ts' ? libFile : undefined; },
      getDefaultLibFileName: function () { return 'lib.d.ts'; },
      writeFile: function () {}, getCurrentDirectory: function () { return '/'; },
      getDirectories: function () { return []; }, fileExists: function (n) { return n === 'main.ts' || n === 'lib.d.ts'; },
      readFile: function () { return undefined; }, getCanonicalFileName: function (n) { return n; },
      useCaseSensitiveFileNames: function () { return true; }, getNewLine: function () { return '\n'; }
    };
    var program = ts.createProgram(['lib.d.ts', 'main.ts'], opts, host);
    var checker = program.getTypeChecker();
    var diags = program.getSyntacticDiagnostics(main).concat(program.getSemanticDiagnostics(main));
    var syntaxBroken = program.getSyntacticDiagnostics(main).some(function (d) { return d.start < file.userEnd; });

    var errors = [], testDiags = file.ranges.map(function () { return []; });
    diags.forEach(function (d) {
      var start = d.start || 0;
      if (start < file.userEnd) { errors.push({ line: lineOf(file.text, start) + 1, code: d.code, message: flatten(ts, d.messageText) }); return; }
      file.ranges.forEach(function (r, i) { if (start >= r[0] && start < r[1]) testDiags[i].push(d); });
    });
    var tests = (ch.typeTests || []).map(function (t, i) {
      if (syntaxBroken) return false;
      return t.expect === 'error' ? testDiags[i].length > 0 : testDiags[i].length === 0;
    });
    var rules = ruleScan(ts, checker, main, file.userEnd, code);
    var js = null;
    try {
      var src = code.replace(/^\s*import[^;\n]*;?\s*$/gm, '').replace(/\bexport\s+default\s+/g, '').replace(/\bexport\s+(?=(async\s+)?(function|const|let|var|class|type|interface|enum)\b)/g, '');
      js = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }, reportDiagnostics: false }).outputText;
    } catch (e) { js = null; }
    return {
      errors: errors, tests: tests, syntaxBroken: syntaxBroken,
      rules: { any: rules.any.length, cast: rules.cast.length, nonNull: rules.nonNull.length, ignore: rules.ignore },
      shown: shown(ts, checker, main, file.userEnd, ch.show), js: js
    };
  }

  // Run the compiled answer plus the runtime tests (and the demo for the Output panel).
  function run(js, runtime, demo) {
    var logs = [];
    var fake = {
      log: function () { logs.push(Array.prototype.map.call(arguments, show).join(' ')); },
      error: function () { logs.push('Error: ' + Array.prototype.map.call(arguments, show).join(' ')); }
    };
    fake.warn = fake.log; fake.info = fake.log;
    function show(v) {
      if (typeof v === 'string') return v;
      if (v === undefined) return 'undefined';
      if (typeof v === 'function') return '[function]';
      try { return JSON.stringify(v); } catch (e) { return String(v); }
    }
    var quiet = { log: function () {}, error: function () {}, warn: function () {}, info: function () {} };
    // Each runtime test gets a fresh copy of the answer, so one test can't leak state into the next.
    function instance(con, inner) {
      return new Function('console', '"use strict";\n' + js + '\n;return async function () { ' + inner + '\n };')(con);
    }
    var results = [], crashed = null;
    var chain = Promise.resolve();
    (runtime || []).forEach(function (r) {
      chain = chain.then(function () {
        var fn;
        try { fn = instance(quiet, r.js); } catch (e) { crashed = crashed || String(e && e.message || e); return false; }
        return fn();
      }).then(function (v) { results.push(v === true); }, function () { results.push(false); });
    });
    return chain.then(function () {
      if (!demo) return { crashed: crashed, results: results, logs: logs };
      var fn;
      try { fn = instance(fake, demo); }
      catch (e) { logs.push('Uncaught ' + (e && e.name ? e.name + ': ' : '') + (e && e.message ? e.message : String(e))); return { crashed: crashed || String(e && e.message || e), results: results, logs: logs }; }
      return Promise.resolve().then(fn).then(function () {}, function (e) {
        logs.push('Uncaught ' + (e && e.name ? e.name + ': ' : '') + (e && e.message ? e.message : String(e)));
      }).then(function () { return { crashed: crashed, results: results, logs: logs }; });
    });
  }

  var RULES = {
    any: 'No any, written or inferred',
    cast: 'No as casts (as const is fine)',
    nonNull: 'No ! non-null assertions',
    ignore: 'No @ts-ignore or @ts-expect-error'
  };

  // Turn a check + run into the list of checks the reader sees, in order.
  function grade(ch, code, c, r) {
    var out = [];
    out.push({ label: 'Compiles with no type errors', pass: !c.syntaxBroken && c.errors.length === 0 });
    (ch.rules || []).forEach(function (k) {
      var bad = k === 'ignore' ? c.rules.ignore : c.rules[k] > 0;
      out.push({ label: RULES[k], pass: !bad });
    });
    (ch.forbid || []).forEach(function (f) { out.push({ label: f[1], pass: !new RegExp(f[0]).test(code) }); });
    (ch.typeTests || []).forEach(function (t, i) { out.push({ label: t.label, pass: !!c.tests[i] }); });
    (ch.runtime || []).forEach(function (t, i) { out.push({ label: t.label, pass: !!(r && r.results && r.results[i]) }); });
    var pass = out.every(function (x) { return x.pass; });
    var senior = pass && (!ch.senior || new RegExp(ch.senior).test(code));
    return { checks: out, pass: pass, senior: senior, tiered: !!ch.senior };
  }

  // One full evaluation: type-check, then (if it compiled to JS) run the tests and the demo.
  function evaluate(ts, lib, ch, code, withTests) {
    var c = check(ts, lib, ch, code);
    var runIt = c.js && !c.syntaxBroken;
    var p = runIt ? run(c.js, withTests ? ch.runtime : [], ch.demo) : Promise.resolve({ crashed: null, results: [], logs: [] });
    return p.then(function (r) {
      return { errors: c.errors, shown: c.shown, logs: r.logs, crashed: r.crashed, grade: withTests ? grade(ch, code, c, r) : null };
    });
  }

  return { check: check, run: run, grade: grade, evaluate: evaluate, assemble: assemble };
});
