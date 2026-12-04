#!/usr/bin/env python3
"""Editor and game-layer tests for both labs, done the way a person uses them (runs in CI, blocks the deploy).

Editor (CodeMirror): tapping or clicking a character puts the caret on it, on desktop and phone sizes;
real typing with auto-closing brackets, Enter indent, Backspace, Tab/Shift+Tab, Ctrl+/, Alt+Up, Ctrl+Z,
Ctrl+Enter to run, the phone key bar; typing stays smooth (no long main-thread tasks).
Game layer (lab-fx.js): Bug HP drops on a failed run and hits 0 on a pass, confetti fires on a pass and on a
right follow-up answer, and the TypeScript output shows as a game log.

Run locally:   cd source && TEKI_EMAIL=test@example.com python3 build.py && cd .. && python3 tests/editor_test.py
"""
import http.server, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "source", "dist")
sys.path.insert(0, os.path.join(ROOT, "tests"))
from lab_cases import CASES as REACT
from ts_lab_cases import CASES as TS

class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=DIST, **k)
    def log_message(self, *a): pass
server = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Quiet); server.daemon_threads = True
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_address[1]}/"

fails = []
def check(ok, label):
    print(("  PASS  " if ok else "  FAIL  ") + label)
    if not ok: fails.append(label)

def fix_for(cases, cid):
    passes = cases[cid]["passes"]
    return ([c for l, c in passes if l.startswith("SENIOR")] or [passes[-1][1]])[0]

QUIZ = {"triple-tap": 1, "forced-unwrap": 1}   # the right answer index in each lab's follow-up
LABS = [("react-interview-lab", "triple-tap", REACT), ("typescript-interview-lab", "forced-unwrap", TS)]
DEVICES = [("desktop", dict(viewport={"width": 1280, "height": 900})),
           ("phone", dict(viewport={"width": 384, "height": 800}, device_scale_factor=2.8, is_mobile=True, has_touch=True))]

def char_point(pg, line, ch):
    """Screen point of a character, after scrolling it into view like a person would."""
    pg.evaluate("([l, c]) => { const cm = TekiEditor.cm; cm.scrollIntoView({line: l, ch: c}, 80); const r = cm.charCoords({line: l, ch: c}, 'window'); if (r.top < 110 || r.bottom > innerHeight - 40) scrollBy(0, r.top - innerHeight / 2); }", [line, ch])
    pg.wait_for_timeout(250)
    return pg.evaluate("([l, c]) => { const r = TekiEditor.cm.charCoords({line: l, ch: c}, 'window'); return {x: r.left + 2, y: (r.top + r.bottom) / 2}; }", [line, ch])

def cursor(pg):
    return pg.evaluate("(() => { const c = TekiEditor.cm.getCursor(); return [c.line, c.ch]; })()")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    for dev, opts in DEVICES:
        for lab, cid, cases in LABS:
            print(f"== {dev} · {lab}")
            ctx = browser.new_context(**opts); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg.goto(BASE + lab + "/?c=" + cid); pg.wait_for_function("window.TekiEditor && window.TekiFx")
            pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_function("window.TekiEditor && window.TekiFx")
            pg.evaluate("document.querySelector('#cookieBanner')?.remove()")
            tap = (lambda x, y: pg.touchscreen.tap(x, y)) if dev == "phone" else (lambda x, y: pg.mouse.click(x, y))
            check(pg.locator(".CodeMirror").count() == 1, "CodeMirror editor is on the page")
            # 1. caret lands where you tap (first tap on a phone opens the keyboard, like a person)
            if dev == "phone":
                pt = char_point(pg, 1, 0); tap(pt["x"], pt["y"]); pg.wait_for_timeout(350)
            lines = pg.evaluate("TekiEditor.get()").split("\n")
            ok = True
            for ln, col in [(0, 3), (1, 8), (min(6, len(lines) - 1), 4), (len(lines) - 2, 1)]:
                col = min(col, max(0, len(lines[ln]) - 1))
                for _ in range(2):   # if the page scrolls under the finger, a person taps again
                    pt = char_point(pg, ln, col); tap(pt["x"], pt["y"]); pg.wait_for_timeout(250)
                    if cursor(pg) == [ln, col]: break
                if cursor(pg) != [ln, col]: ok = False; print(f"     tapped line {ln+1} col {col}, caret at {cursor(pg)}")
            check(ok, "tapping a character puts the caret on it")
            # 2. typing like a person: brackets close themselves, closers step over, indent is kept
            last = len(lines) - 2
            pt = char_point(pg, last, max(0, len(lines[last]) - 1)); tap(pt["x"], pt["y"]); pg.wait_for_timeout(150)   # tap the line, then End
            pg.keyboard.press("End")
            pg.evaluate("TekiEditor.cm.setCursor({line: %d, ch: %d})" % (last, len(lines[last])))
            pg.evaluate("""() => { window.__long = 0; try { new PerformanceObserver(l => { window.__long += l.getEntries().filter(e => e.duration > 80).length; }).observe({type: 'longtask', buffered: false}); } catch (e) {} }""")
            pg.keyboard.press("Enter"); pg.keyboard.type("const x = fn(a, [1, 2]);", delay=25)
            v = pg.evaluate("TekiEditor.get()")
            check("const x = fn(a, [1, 2]);" in v and "]);)" not in v and "2]]" not in v, "typing brackets: they close themselves and closers step over")
            check(pg.evaluate("window.__long") == 0, f"typing stays smooth (long tasks while typing: {pg.evaluate('window.__long')})")
            check(pg.inner_text("#labStatus") == "PATCHING", "status tag says PATCHING once you start typing")
            pg.keyboard.press("Enter"); pg.keyboard.type("if (x) {", delay=20); pg.keyboard.press("Enter")
            c = cursor(pg); here = pg.evaluate("TekiEditor.cm.getLine(%d)" % c[0]); below = pg.evaluate("TekiEditor.cm.getLine(%d)" % (c[0] + 1)); above = pg.evaluate("TekiEditor.cm.getLine(%d)" % (c[0] - 1))
            base = len(above) - len(above.lstrip())
            check(above.strip() == "if (x) {" and here == " " * (base + 2) and below == " " * base + "}", "Enter between braces opens an indented line with } below")
            ind = cursor(pg)[1]
            pg.keyboard.press("Backspace"); check(cursor(pg)[1] == ind - 2, "Backspace removes one indent level")
            pg.keyboard.press("Control+z"); pg.wait_for_timeout(80); check(cursor(pg)[1] == ind, "Ctrl+Z undoes it")
            # 3. Tab / Shift+Tab, Ctrl+/, Alt+Up
            pg.evaluate("(() => { const cm = TekiEditor.cm, l = cm.getValue().split('\\n').findIndex(s => s.includes('const x = fn')); cm.setSelection({line: l, ch: 2}, {line: l, ch: 7}); window.__l = l; })()")
            pg.keyboard.press("Tab"); check(pg.evaluate("TekiEditor.cm.getLine(window.__l)").startswith("    const x"), "Tab indents the selected line")
            pg.keyboard.press("Shift+Tab"); check(pg.evaluate("TekiEditor.cm.getLine(window.__l)").startswith("  const x"), "Shift+Tab outdents it")
            pg.keyboard.press("Control+/"); check(pg.evaluate("TekiEditor.cm.getLine(window.__l)").lstrip().startswith("// const x"), "Ctrl+/ comments the line")
            pg.keyboard.press("Control+/"); check(pg.evaluate("TekiEditor.cm.getLine(window.__l)").lstrip().startswith("const x"), "Ctrl+/ again uncomments it")
            pg.keyboard.press("Alt+ArrowUp"); check("const x" in pg.evaluate("TekiEditor.cm.getLine(window.__l - 1)"), "Alt+Up moves the line up")
            check(pg.evaluate("TekiEditor.get() === document.querySelector('#labCode').value"), "the lab sees exactly what's in the editor")
            # 4. phone key bar types into the editor
            if dev == "phone":
                before = pg.evaluate("TekiEditor.get().length")
                pg.evaluate("document.querySelector('.lab-keys [data-key]').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
                pg.locator(".lab-keys [data-key]").first.tap(); pg.wait_for_timeout(150)
                check(pg.evaluate("TekiEditor.get().length") > before, "the phone key bar types into the editor")
            # 5. a failed run hurts the bug a little; Ctrl+Enter runs the checks
            pg.evaluate("TekiEditor.cm.setValue(document.querySelector('#labCode').value); TekiEditor.set(TekiEditor.get())")
            pg.click("#labReset"); pg.wait_for_timeout(300)
            pg.evaluate("TekiEditor.cm.focus()"); pg.keyboard.press("Control+Enter")
            pg.wait_for_function("document.querySelector('#labVerdict').className.match(/\\b(ok|no)\\b/)", timeout=60000)
            hp = pg.inner_text("#labBossPct")
            check(hp != "0%" and pg.locator(".lab-boss-bar i").count() > 0, f"buggy code: Bug HP stays up ({hp}), Ctrl+Enter ran the checks")
            if "typescript" in lab:
                check(pg.locator(".lab-log li.bad").count() >= 1, "output log shows the crash as a CRASH entry")
            # 6. the fix: bug defeated, confetti
            pg.evaluate("c => TekiEditor.set(c)", fix_for(cases, cid)); pg.wait_for_timeout(300)
            pg.evaluate("document.querySelector('#labRun').click()")
            pg.wait_for_function("document.querySelector('#labVerdict').className.includes('ok')", timeout=60000)
            pg.wait_for_timeout(150)
            check(pg.inner_text("#labBossPct") == "0%" and "defeated" in pg.get_attribute(".lab-boss", "class"), "the fix: Bug HP hits 0% and the bug is defeated")
            check(pg.evaluate("TekiFx.count()") > 0, "confetti fires when every check passes")
            check(pg.inner_text("#labStatus") == "ALL CHECKS PASS", "status tag says ALL CHECKS PASS")
            # 7. right follow-up answer: more confetti
            pg.wait_for_timeout(2600)   # let the first burst finish
            pg.locator("#quizOptions .lab-option").nth(QUIZ[cid]).click(); pg.wait_for_timeout(150)
            check(pg.inner_text("#quizExplain").startswith("Correct") and pg.evaluate("TekiFx.count()") > 0, "a right follow-up answer fires confetti")
            # ---------- Sir Segfault, the bug ----------
            pg.evaluate("localStorage.removeItem('tk-nemesis-v1')"); pg.reload(); pg.wait_for_function("window.TekiNemesis")
            pg.evaluate("document.querySelector('#cookieBanner')?.remove()")
            check(pg.locator(".lab-boss .lab-nemesis-art").count() == 1, "Sir Segfault is in the Bug HP box")
            pg.wait_for_function("TekiNemesis.said().length > 0 && document.querySelector('#labNemesisSay').textContent === TekiNemesis.said()", timeout=8000)
            check(len(pg.inner_text("#labNemesisSay")) > 10, f"he introduces himself ({pg.evaluate('TekiNemesis.said()')})")
            pg.click("#labReset"); pg.wait_for_timeout(300)   # back to the buggy starter code
            said = set()
            prev = pg.evaluate("TekiNemesis.said()")
            for i in range(3):   # failing runs: he reacts every time, in context, and never says the same thing twice in a row
                pg.evaluate("document.querySelector('#labRun').click()")
                pg.wait_for_function("document.querySelector('#labVerdict').className.includes('no')", timeout=60000)
                pg.wait_for_function("p => TekiNemesis.said() !== p && document.querySelector('#labNemesisSay').textContent === TekiNemesis.said()", arg=prev, timeout=8000)
                line = pg.evaluate("TekiNemesis.said()")
                check(line and "{" not in line and line not in said, f"failed run {i + 1}: a fresh line, placeholders filled ({line})")
                said.add(line); prev = line
            pokes = [l for r in pg.evaluate("TekiNemesis.rules.filter(r => r.on === 'poke').map(r => r.say)") for l in r]
            pg.wait_for_timeout(600); pg.locator(".lab-nemesis-poke").click(); pg.wait_for_timeout(150)
            check(pg.evaluate("TekiNemesis.said()") in pokes, f"poking Sir Segfault gets a comeback ({pg.evaluate('TekiNemesis.said()')})")
            pg.evaluate("c => TekiEditor.set(c)", fix_for(cases, cid)); pg.wait_for_timeout(300)
            pg.evaluate("document.querySelector('#labRun').click()")
            pg.wait_for_function("document.querySelector('#labVerdict').className.includes('ok')", timeout=60000); pg.wait_for_timeout(2900)
            pg.locator(".lab-nemesis-poke").click(); pg.wait_for_timeout(150)
            check(pg.evaluate("TekiNemesis.said()") in pokes and pg.evaluate("TekiNemesis.face()") == "dead", f"poking him when he's beaten stays in character ({pg.evaluate('TekiNemesis.said()')})")
            check(pg.evaluate("TekiNemesis.face()") == "dead" and pg.evaluate("document.querySelector('.lab-nemesis-art').dataset.mood") == "dead" and pg.locator(".lab-boss.nemesis-down").count() == 1, "beating the bug flips him onto his back")
            check(pg.evaluate("JSON.parse(localStorage.getItem('tk-nemesis-v1')).defeats") == 1, "he remembers the defeat")
            pg.click("#labReset"); pg.wait_for_timeout(600)
            check("come back" in pg.evaluate("TekiNemesis.said()") and pg.evaluate("TekiNemesis.face()") != "dead", "Reset brings him back, in character")
            check(not errs, f"no JavaScript errors {errs}")
            ctx.close()
    # ---------- Byte the mascot, and the copy-paste rule ----------
    for dev, opts in DEVICES:
        for lab, cid, cases in LABS:
            print(f"== mascot and copy-paste · {dev} · {lab}")
            ctx = browser.new_context(**opts, permissions=["clipboard-read", "clipboard-write"]); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg.goto(BASE + lab + "/?c=" + cid); pg.wait_for_function("window.TekiMascot")
            pg.evaluate("localStorage.clear(); sessionStorage.clear()"); pg.reload(); pg.wait_for_function("window.TekiMascot")
            pg.evaluate("document.querySelector('#cookieBanner')?.remove()")
            check(pg.locator(".lab-mascot svg.tk-char").count() == 1, "Byte is on the page")
            pg.wait_for_timeout(1200); check("Byte" in pg.evaluate("TekiMascot.said()"), "Byte says hello")
            tips = pg.evaluate("Object.values(TekiMascot.tips).flat()")
            seen = []
            for i in range(3):
                pg.wait_for_timeout(600); pg.locator(".lab-mascot-poke").click() if i < 2 else (pg.focus(".lab-mascot-poke"), pg.keyboard.press("Enter"))
                pg.wait_for_timeout(150); seen.append(pg.evaluate("TekiMascot.said()"))
            check(all(t in tips for t in seen) and len(set(seen)) == 3, f"poking Byte gives fresh tips, by tap and by keyboard ({seen[-1]})")
            # earn some XP first (a pass), so a paste has something to cost
            pg.evaluate("c => TekiEditor.set(c)", fix_for(cases, cid)); pg.wait_for_timeout(300)
            pg.evaluate("document.querySelector('#labRun').click()")
            pg.wait_for_function("document.querySelector('#labVerdict').className.includes('ok')", timeout=60000); pg.wait_for_timeout(200)
            check(pg.evaluate("TekiMascot.mood()") == "happy" and pg.evaluate("document.querySelector('.lab-mascot-art').dataset.mood") == "happy" and "defeated" in pg.evaluate("TekiMascot.said()"), f"Byte celebrates the pass ({pg.evaluate('TekiMascot.said()')})")
            xp = lambda: int(pg.inner_text("#labXp").split()[0])
            start = xp()
            def paste(text, how):
                if how == "keys" and dev == "desktop":
                    pg.evaluate("t => navigator.clipboard.writeText(t)", text)
                    pg.evaluate("TekiEditor.cm.focus(); TekiEditor.cm.setCursor({line: 0, ch: 0})"); pg.keyboard.press("Control+V")
                else:   # phone long-press paste, drag and drop, and a keyboard clipboard chip all reach CodeMirror like this
                    origin = {"keys": "paste", "drop": "drop", "bulk": "+input"}[how]
                    pg.evaluate("([t, o]) => TekiEditor.cm.replaceRange(t, {line: 0, ch: 0}, {line: 0, ch: 0}, o)", [text, origin])
                pg.wait_for_timeout(200)
            paste("const fromTheWeb = copyThis(); // pasted", "keys")
            check(xp() == start - 5 and pg.evaluate("TekiMascot.mood()") == "oops", f"a paste costs 5 XP and Byte reacts ({start} -> {xp()})")
            paste("let dropped = 'dragged in from somewhere';", "drop")
            check(xp() == start - 10, "drag and drop counts as a paste")
            paste("const chip = 'from the phone keyboard clipboard';", "bulk")
            check(xp() == start - 15, "a big block from a phone keyboard counts as a paste")
            paste("const fourth = 'no more XP lost after three';", "keys")
            check(xp() == start - 15 and "Pasted again" in pg.evaluate("TekiMascot.said()"), "after three pastes, no more XP is lost")
            if dev == "desktop":   # copying and pasting your own code is free
                sessionStorage_reset = pg.evaluate("sessionStorage.clear()")
                before = xp()
                pg.evaluate("(() => { const cm = TekiEditor.cm; cm.focus(); cm.setSelection({line: 1, ch: 0}, {line: 1, ch: cm.getLine(1).length}); })()")
                pg.keyboard.press("Control+C"); pg.evaluate("TekiEditor.cm.setCursor({line: 0, ch: 0})"); pg.keyboard.press("Control+V"); pg.wait_for_timeout(200)
                check(xp() == before, "copying and pasting your own code is free")
            # real-time feedback while typing
            pg.click("#labReset"); pg.wait_for_timeout(300)
            if cid == "triple-tap":
                pg.evaluate("(() => { const cm = TekiEditor.cm, l = cm.getValue().split('\\n').findIndex(s => s.includes('setCharge(charge + 1)')); cm.focus(); cm.setCursor({line: l, ch: 0}); })()")
                pg.keyboard.type("    setCharge(prev => prev + 1);\n", delay=20); pg.wait_for_timeout(700)
                check("senior move" in pg.evaluate("TekiMascot.said()"), "Byte spots the senior move as you type it")
            pg.evaluate("(() => { const cm = TekiEditor.cm; cm.focus(); cm.setCursor({line: cm.lineCount() - 1, ch: 1}); })()")
            pg.keyboard.press("Enter"); pg.keyboard.type("// typing it out myself builds the muscle memory for interviews", delay=8); pg.wait_for_timeout(300)
            check(any(k in pg.evaluate("TekiMascot.said()") for k in ["Steady", "pace", "muscle memory"]), f"Byte cheers a typing streak ({pg.evaluate('TekiMascot.said()')})")
            check(not errs, f"no JavaScript errors {errs}")
            ctx.close()
    browser.close()
print("\nAll editor tests passed." if not fails else f"\n{len(fails)} editor test(s) failed.")
sys.exit(1 if fails else 0)
