#!/usr/bin/env python3
"""Automated tests for the React Lab (runs in GitHub Actions, no Claude needed).

What it checks, in a real headless Chrome:
  1. The JSX compiler turns tricky JSX into the right HTML.
  2. Every challenge: buggy code fails, wrong fixes fail, the junior and senior fixes pass,
     the senior badge only goes to the senior fix, and the follow-up quiz pays XP.
  3. The page: one <h1>, friendly syntax errors, progress survives a reload,
     no sideways scrolling on a phone, no JavaScript errors.
  4. The runtime file stays small enough for low-end phones.

Run locally:   cd source && TEKI_EMAIL=test@example.com python3 build.py && cd .. && python3 tests/lab_test.py
Needs:         pip install playwright && python3 -m playwright install chromium
"""
import gzip, http.server, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "source", "dist")
sys.path.insert(0, os.path.join(ROOT, "tests"))
from lab_cases import CASES
RUNTIME_GZIP_BUDGET = 150_000          # bytes; keeps the lab quick on low-end phones
failures = []

def check(ok, label):
    print(("  PASS  " if ok else "  FAIL  ") + label)
    if not ok:
        failures.append(label)

# ---------- serve the built site on a free local port ----------
class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=DIST, **k)
    def log_message(self, *a): pass
server = socketserver.TCPServer(("127.0.0.1", 0), Quiet)
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_address[1]}/react-interview-lab/"

# ---------- 4. runtime size ----------
print("Runtime size")
size = len(gzip.compress(open(os.path.join(DIST, "lab", "lab-runtime.js"), "rb").read()))
check(size < RUNTIME_GZIP_BUDGET, f"lab-runtime.js is {size // 1000} KB gzipped (budget {RUNTIME_GZIP_BUDGET // 1000} KB)")

def open_page(browser, url, mobile=False):
    opts = dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True) if mobile else dict(viewport={"width": 1280, "height": 900})
    page = browser.new_page(**opts)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    # Block outside requests (fonts, analytics) so the test only depends on our files.
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    page.goto(url)
    page.wait_for_function("window.TekiLab && window.TekiLabChallenges")
    return page, errors

def apply(code, replaces):
    for old, new in replaces:
        assert old in code, f"test case text not found in starter code: {old[:40]!r}"
        code = code.replace(old, new)
    return code

def run(page, code):
    page.evaluate("c => TekiEditor.set(c)", code)
    page.evaluate("document.querySelector('#labRun').click()")   # a real tap; avoids the cookie banner covering it
    page.wait_for_function("(() => { const v = document.querySelector('#labVerdict').textContent; return v.length > 0 && !/Running/.test(v) && !document.querySelector('#labRun').disabled; })()", timeout=15000)
    return "All checks passed" in page.inner_text("#labVerdict")

with sync_playwright() as p:
    browser = p.chromium.launch()

    # ---------- 1. JSX compiler ----------
    print("JSX compiler")
    page, errors = open_page(browser, BASE)
    samples = [
        ("fragment and text", "function T(){return <><b>Hi</b> there</>}", "<b>Hi</b> there"),
        ("JSX inside an expression", "function T(){const xs=[1,2];return <ul>{xs.map(x => <li key={x}>{x}</li>)}</ul>}", "<ul><li>1</li><li>2</li></ul>"),
        ("attributes and spread", "function T(){const p={id:'a'};return <div className=\"c\" {...p} hidden={false}>x</div>}", '<div class="c" id="a">x</div>'),
        ("multi-line text", "function T(){return <p>\n  one\n  two\n</p>}", "<p>one two</p>"),
        ("component and boolean prop", "function I({on}){return <i>{on ? 'y' : 'n'}</i>}\nfunction T(){return <I on />}", "<i>y</i>"),
        ("template literal and optional chaining", "function T(){const o={a:{b:2}};return <span title={`v${o?.a?.b}`}>{o?.a?.b ?? 0}</span>}", '<span title="v2">2</span>'),
    ]
    for label, src, want in samples:
        got = page.evaluate("""([src]) => {
            const C = TekiLab.makeComponent(src, 'T'); const el = document.createElement('div');
            const root = TekiLab.createRoot(el); TekiLab.flushSync(() => root.render(TekiLab.React.createElement(C)));
            const html = el.innerHTML; root.unmount(); return html; }""", [src])
        check(got == want, f"{label}: {got!r}")
    page.close()

    # ---------- 2. every challenge ----------
    page, errors = open_page(browser, BASE)
    ids = page.evaluate("window.TekiLabChallenges")
    page.close()
    check(len(ids) == len(CASES), f"{len(ids)} challenges on the page, {len(CASES)} in tests/lab_cases.py")
    for cid in ids:
        print(f"Challenge: {cid}")
        case = CASES.get(cid)
        check(case is not None, f"{cid} has test cases in tests/lab_cases.py")
        if not case:
            continue
        page, errors = open_page(browser, BASE + "?c=" + cid)
        page.evaluate("localStorage.clear()"); page.reload(); page.wait_for_function("window.TekiLab && window.TekiLabChallenges")
        page.click("#labReset")
        starter = page.input_value("#labCode")
        check(not run(page, starter), "starter (buggy) code fails the checks")
        for why, code in case["fails"]:
            check(not run(page, code), f"wrong fix fails: {why}")
        xp, earned = page.inner_text("#labXp"), set()
        for i, (badge, code) in enumerate(case["passes"]):
            ok = run(page, code)
            check(ok, f"fix {i + 1} passes")
            check(page.inner_text("#winBadge") == badge, f"fix {i + 1} earns {badge} (got {page.inner_text('#winBadge')})")
            if badge not in earned:   # XP is paid once per badge, never twice
                check(page.inner_text("#labXp") != xp, f"fix {i + 1} pays XP")
            else:
                check(page.inner_text("#labXp") == xp, f"fix {i + 1} doesn't pay XP twice")
            earned.add(badge); xp = page.inner_text("#labXp")
        page.locator("#quizOptions button").nth(case["quiz"]).click()
        check(page.inner_text("#labXp") != xp and page.is_visible("#quizExplain"), "right follow-up answer pays XP and explains")
        check(not errors, f"no JavaScript errors {errors[:1]}")
        page.close()

    # ---------- 3. page behaviour ----------
    print("Page")
    page, errors = open_page(browser, BASE, mobile=True)
    check(page.locator("h1").count() == 1, "exactly one <h1>")
    # Lab HUD (lab-hud.js): CodeMirror editor with colour-coded code, and the SPOT/WHY/FIX/PASS steps.
    page.wait_for_function("document.querySelector('.CodeMirror .cm-keyword')", timeout=5000)
    check(page.locator(".lab-steps li").count() == 4, "HUD shows the four steps")
    check(page.evaluate("document.querySelector('.lab-steps li.on').dataset.step") == "spot", "HUD starts on SPOT")
    check(page.evaluate("TekiEditor.get() === document.querySelector('#labCode').value"), "the code editor and the lab's code stay in sync")
    page.evaluate("c => TekiEditor.set(c)", "function ShieldCharger() { return <div> }")
    page.wait_for_timeout(900)
    check(page.is_visible("#labError") and "Syntax error" in page.inner_text("#labError"), "syntax errors show a friendly message")
    page.click("#labReset"); page.wait_for_timeout(700)
    check(not page.is_visible("#labError"), "error clears after reset")
    check(page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), "no sideways scrolling on a phone")
    check(page.locator("#labMap a").count() == len(ids), "mission map lists every challenge")
    page.evaluate("localStorage.setItem('tk-react-lab-v1', JSON.stringify({xp: 260, done: {'triple-tap': {senior: true}}, code: {}, hints: {}}))")
    page.reload(); page.wait_for_function("window.TekiLab && window.TekiLabChallenges"); page.wait_for_timeout(300)
    check(page.inner_text("#labXp") == "260 XP" and page.inner_text("#labRank") == "Junior", "progress survives a reload")
    check("frozen" in page.inner_text("#labTitle").lower(), "opens the first challenge not yet cleared")
    check(not errors, f"no JavaScript errors ({errors[:1]})")
    browser.close()

server.shutdown()
print()
if failures:
    print(f"{len(failures)} test(s) failed:")
    for f in failures: print("  - " + f)
    sys.exit(1)
print("All React Lab tests passed.")
