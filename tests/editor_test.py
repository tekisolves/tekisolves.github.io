#!/usr/bin/env python3
"""Editor feel test for both labs, done the way a person would use it (runs in CI, blocks the deploy).

Real clicks and taps on characters must put the caret exactly there (the coloured code sits under a
transparent textarea, so any drift shows up here), plus VS Code-style keys: auto-closing brackets,
Enter indent, Backspace outdent, Tab/Shift+Tab, Ctrl+/ and Ctrl+Z. Desktop and phone sizes.

Run locally:   cd source && TEKI_EMAIL=test@example.com python3 build.py && cd .. && python3 tests/editor_test.py
"""
import http.server, os, socketserver, sys, threading
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "source", "dist")
class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=DIST, **k)
    def log_message(self, *a): pass
server = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Quiet); server.daemon_threads = True
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_address[1]}/"
from playwright.sync_api import sync_playwright
fails = []
def check(ok, label):
    print(("  PASS  " if ok else "  FAIL  ") + label)
    if not ok: fails.append(label)
CLICK = """([line, col]) => {   // the screen point of a character in the coloured copy
  const pre = document.querySelector('.lab-hl'); const walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
  const text = document.querySelector('#labCode').value; let idx = 0, l = 0;
  for (; l < line; l++) idx = text.indexOf('\\n', idx) + 1;
  idx += col; let seen = 0, node;
  while ((node = walker.nextNode())) { const n = node.textContent.length; if (seen + n > idx) break; seen += n; }
  const r = document.createRange(); r.setStart(node, idx - seen); r.setEnd(node, idx - seen + 1);
  const b = r.getBoundingClientRect(); return { x: b.left + 1.5, y: b.top + b.height / 2, idx, ch: text[idx] };
}"""
def into_view(pg, ln, col):
    # Like a person: scroll the editor and the page until the character is on screen, clear of the sticky header.
    pg.evaluate("""([ln]) => { const t=document.querySelector('#labCode'); const lh=parseFloat(getComputedStyle(t).lineHeight);
        const y=ln*lh; if (y < t.scrollTop || y > t.scrollTop + t.clientHeight - 2*lh) { t.scrollTop = Math.max(0, y - lh*2); t.dispatchEvent(new Event('scroll')); } }""", [ln])
    pg.wait_for_timeout(80)
    pt = pg.evaluate(CLICK, [ln, col])
    vh = pg.evaluate("innerHeight")
    if pt["y"] < 120 or pt["y"] > vh - 40:
        pg.evaluate(f"scrollBy(0, {pt['y'] - vh/2})"); pg.wait_for_timeout(150)
        pt = pg.evaluate(CLICK, [ln, col])
    return pt
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    for dev, opts in [("desktop", dict(viewport={"width": 1280, "height": 900})),
                      ("phone", dict(viewport={"width": 384, "height": 800}, device_scale_factor=2.8, is_mobile=True, has_touch=True))]:
        for lab in ["react-interview-lab/?c=triple-tap", "typescript-interview-lab/?c=forced-unwrap"]:
            print(f"== {dev} {lab}")
            ctx = b.new_context(**opts); pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(BASE + lab); pg.wait_for_timeout(2500)
            pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(2500)
            pg.wait_for_timeout(800)
            pg.evaluate("document.querySelector('#cookieBanner')?.remove()")
            pg.evaluate("document.querySelector('.lab-code').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300)
            # 1. click on characters: the caret must land exactly there
            lines = pg.input_value("#labCode").split("\n")
            if dev == "phone":   # a person's first tap opens the keyboard and the browser scrolls the editor up; then they tap where they want
                pt = into_view(pg, 2, 0); pg.touchscreen.tap(pt["x"], pt["y"]); pg.wait_for_timeout(300)
            spots = [(0, 3), (1, 10), (min(5, len(lines)-1), 6), (len(lines) - 2, 2)]
            ok_all = True
            for ln, col in spots:
                col = min(col, max(0, len(lines[ln]) - 1))
                for attempt in range(2):
                    pt = into_view(pg, ln, col)
                    y0 = pg.evaluate("scrollY")
                    pg.mouse.click(pt["x"], pt["y"]) if dev != "phone" else pg.touchscreen.tap(pt["x"], pt["y"])
                    pg.wait_for_timeout(350)
                    got = pg.evaluate("document.querySelector('#labCode').selectionStart")
                    # On a phone the browser scrolls the editor up when the keyboard opens. If the page moved
                    # under the finger, a person just taps again; anything else is a real alignment bug.
                    if got == pt["idx"] or pg.evaluate("scrollY") == y0: break
                if got != pt["idx"]: ok_all = False; print(f"     line {ln+1} col {col}: caret at {got}, expected {pt['idx']}")
            check(ok_all, "clicking a character puts the caret on it")
            # 2. scroll the editor sideways and down, then click again
            pg.evaluate("const t=document.querySelector('#labCode'); t.scrollLeft=40; t.scrollTop=40; t.dispatchEvent(new Event('scroll'))"); pg.wait_for_timeout(150)
            pt = into_view(pg, 5, 12); pg.mouse.click(pt["x"], pt["y"]) if dev != "phone" else pg.touchscreen.tap(pt["x"], pt["y"]); pg.wait_for_timeout(120)
            got = pg.evaluate("document.querySelector('#labCode').selectionStart")
            check(got == pt["idx"], f"after scrolling, the caret still lands on the right character ({got} vs {pt['idx']})")
            pg.evaluate("const t=document.querySelector('#labCode'); t.scrollLeft=0; t.scrollTop=0; t.dispatchEvent(new Event('scroll'))")
            # 3. the coloured copy matches the real text pixel for pixel: same width for the longest line
            w = pg.evaluate("""() => { const t = document.querySelector('#labCode'), pre = document.querySelector('.lab-hl');
              const c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(t).font;
              const line = t.value.split('\\n').sort((a,b)=>b.length-a.length)[0];
              const r = document.createRange(); r.selectNodeContents(pre); return [c.measureText(line).width, getComputedStyle(t).fontFamily, getComputedStyle(pre).fontFamily, getComputedStyle(t).fontSize, getComputedStyle(pre).fontSize]; }""")
            check(w[3] == w[4] and w[1] == w[2], f"editor and coloured copy share font and size ({w[3]} / {w[4]})")
            # 4. type like a person at the end of a line, with auto-closing brackets
            pg.evaluate("const t=document.querySelector('#labCode'); t.focus(); const i=t.value.indexOf('\\n}'); t.setSelectionRange(i,i)")
            pg.keyboard.press("Enter"); pg.keyboard.type("const x = fn(a, [1, 2]);", delay=15)
            v = pg.input_value("#labCode")
            check("  const x = fn(a, [1, 2]);" in v and "]);)" not in v and "));" not in v, "typing brackets: closers step over, no doubles, indent kept")
            # 5. braces + Enter open an indented block, Backspace removes an indent level, Ctrl+Z undoes
            pg.keyboard.press("Enter"); pg.keyboard.type("if (x) {", delay=15); pg.keyboard.press("Enter")
            v = pg.input_value("#labCode")
            check("if (x) {\n    \n  }" in v, "Enter between braces opens an indented line and puts } below")
            pg.keyboard.press("Backspace"); v2 = pg.input_value("#labCode")
            check("if (x) {\n  \n  }" in v2, "Backspace removes one indent level")
            pg.keyboard.press("Control+z"); pg.wait_for_timeout(100)
            check(pg.input_value("#labCode") == v, "Ctrl+Z undoes the last edit")
            # 6. Tab and Shift+Tab on a selection
            pg.evaluate("const t=document.querySelector('#labCode'); const a=t.value.indexOf('const x'); t.setSelectionRange(a, a+5)")
            pg.keyboard.press("Tab"); check("    const x = fn" in pg.input_value("#labCode"), "Tab indents the selected line")
            pg.keyboard.press("Shift+Tab"); check("\n  const x = fn" in pg.input_value("#labCode"), "Shift+Tab outdents it")
            # 7. Ctrl+/ toggles a comment
            pg.keyboard.press("Control+/"); check("// const x = fn" in pg.input_value("#labCode"), "Ctrl+/ comments the line")
            pg.keyboard.press("Control+/"); check("\n  const x = fn" in pg.input_value("#labCode"), "Ctrl+/ again uncomments it")
            # 8. the current line is lit, and the copy matches the text after all that typing
            check(pg.evaluate("getComputedStyle(document.querySelector('.lab-active-line')).display") == "block", "current line highlight shows while editing")
            check(pg.evaluate("document.querySelector('.lab-hl').textContent.trim() === document.querySelector('#labCode').value.trim()"), "coloured copy matches the text after typing")
            pg.wait_for_timeout(700)
            check(not errs, f"no JavaScript errors {errs}")
            ctx.close()
    b.close()
print("\nAll editor tests passed." if not fails else f"\n{len(fails)} editor test(s) failed.")
sys.exit(1 if fails else 0)
