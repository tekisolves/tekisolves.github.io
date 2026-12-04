#!/usr/bin/env python3
"""Automated tests for the TypeScript Lab (runs in GitHub Actions, no Claude needed).

What it checks, in a real headless Chrome, with the real TypeScript compiler:
  1. Every challenge: buggy code fails, wrong fixes fail, the junior and senior fixes pass,
     the senior badge only goes to the senior fix, and the follow-up quiz pays XP.
  2. The page: one <h1>, type errors show live with line numbers, an infinite loop is stopped,
     progress survives a reload, no sideways scrolling on a phone, no JavaScript errors.
  3. The compiler files stay within budget (they load once, in the background).

Run locally:   cd source && TEKI_EMAIL=test@example.com python3 build.py && cd .. && python3 tests/ts_lab_test.py
Needs:         pip install playwright && python3 -m playwright install chromium
"""
import gzip, http.server, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "source", "dist")
sys.path.insert(0, os.path.join(ROOT, "tests"))
from ts_lab_cases import CASES
COMPILER_GZIP_BUDGET = 1_150_000   # bytes; TypeScript itself. Loaded once, off the main thread.
failures = []

def check(ok, label):
    print(("  PASS  " if ok else "  FAIL  ") + label)
    if not ok:
        failures.append(label)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=DIST, **k)
    def log_message(self, *a): pass
server = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Quiet)
server.daemon_threads = True
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_address[1]}/typescript-interview-lab/"

print("Compiler size")
for name in ("ts-compiler.js", "ts-lib.js"):
    size = len(gzip.compress(open(os.path.join(DIST, "lab", name), "rb").read()))
    budget = COMPILER_GZIP_BUDGET if name == "ts-compiler.js" else 60_000
    check(size < budget, f"{name} is {size // 1000} KB gzipped (budget {budget // 1000} KB)")

READY = "window.TekiTsLabChallenges && /is checking your code/.test(document.querySelector('#tsStatus').textContent)"

def open_page(browser, url, mobile=False):
    opts = dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True) if mobile else dict(viewport={"width": 1280, "height": 900})
    page = browser.new_page(**opts)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    page.goto(url)
    page.wait_for_function(READY, timeout=60000)
    return page, errors

def run(page, code):
    page.evaluate("c => TekiEditor.set(c)", code)
    page.evaluate("document.querySelector('#labRun').click()")
    page.wait_for_function("(() => { const v = document.querySelector('#labVerdict').textContent; return v.length > 0 && !/Running/.test(v) && !document.querySelector('#labRun').disabled; })()", timeout=30000)
    return "All checks passed" in page.inner_text("#labVerdict")

with sync_playwright() as p:
    browser = p.chromium.launch()

    # ---------- 1. every challenge ----------
    page, errors = open_page(browser, BASE)
    ids = page.evaluate("window.TekiTsLabChallenges")
    page.close()
    check(len(ids) == len(CASES), f"{len(ids)} challenges on the page, {len(CASES)} in tests/ts_lab_cases.py")
    for cid in ids:
        print(f"Challenge: {cid}")
        case = CASES.get(cid)
        check(case is not None, f"{cid} has test cases in tests/ts_lab_cases.py")
        if not case:
            continue
        page, errors = open_page(browser, BASE + "?c=" + cid)
        page.evaluate("localStorage.clear()"); page.reload(); page.wait_for_function(READY, timeout=60000)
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
            if badge not in earned:
                check(page.inner_text("#labXp") != xp, f"fix {i + 1} pays XP")
            else:
                check(page.inner_text("#labXp") == xp, f"fix {i + 1} doesn't pay XP twice")
            earned.add(badge); xp = page.inner_text("#labXp")
        page.locator("#quizOptions button").nth(case["quiz"]).click()
        check(page.inner_text("#labXp") != xp and page.is_visible("#quizExplain"), "right follow-up answer pays XP and explains")
        check(not errors, f"no JavaScript errors {errors[:1]}")
        page.close()

    # ---------- 2. page behaviour ----------
    print("Page")
    page, errors = open_page(browser, BASE + "?c=missing-case", mobile=True)
    check(page.locator("h1").count() == 1, "exactly one <h1>")
    # Lab HUD (lab-hud.js): CodeMirror editor with colour-coded code, and the SPOT/WHY/FIX/PASS steps.
    page.wait_for_function("document.querySelector('.CodeMirror .cm-keyword')", timeout=5000)
    check(page.locator(".lab-steps li").count() == 4, "HUD shows the four steps")
    check(page.evaluate("document.querySelector('.lab-steps li.on').dataset.step") == "spot", "HUD starts on SPOT")
    check(page.evaluate("TekiEditor.get() === document.querySelector('#labCode').value"), "the code editor and the lab's code stay in sync")
    page.wait_for_function("document.querySelector('#tsErrors').textContent.length > 0", timeout=30000)
    check("Line 6" in page.inner_text("#tsErrors"), "the starter's type error shows live, with its line number")
    page.evaluate("c => TekiEditor.set(c)", "function describe(alert: { kind: string }): string { return alert.kind }")
    page.wait_for_function("/No type errors/.test(document.querySelector('#tsErrors').textContent)", timeout=30000)
    check(True, "fixing the code clears the live error")
    page.evaluate("c => TekiEditor.set(c)", "function describe(): string { while (true) {} }")
    page.evaluate("document.querySelector('#labRun').click()")
    page.wait_for_function("!document.querySelector('#labRun').disabled && /infinite loop/.test(document.querySelector('#labChecks').textContent)", timeout=40000)
    check(True, "an infinite loop is stopped with a clear message")
    page.wait_for_function(READY, timeout=60000)
    check(run(page, CASES["missing-case"]["passes"][0][1]), "the lab works again after stopping a loop")
    check(page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), "no sideways scrolling on a phone")
    check(page.locator("#labMap a").count() == len(ids), "mission map lists every challenge")
    page.goto(BASE); page.wait_for_function(READY, timeout=60000)
    page.evaluate("localStorage.setItem('tk-ts-lab-v1', JSON.stringify({xp: 260, done: {'unknown-signal': {senior: true}}, code: {}, hints: {}}))")
    page.reload(); page.wait_for_function(READY, timeout=60000)
    check(page.inner_text("#labXp") == "260 XP" and page.inner_text("#labRank") == "Junior", "progress survives a reload")
    check("missing case" in page.inner_text("#labTitle").lower(), "opens the first challenge not yet cleared")
    check(not errors, f"no JavaScript errors ({errors[:1]})")
    browser.close()

server.shutdown()
print()
if failures:
    print(f"{len(failures)} test(s) failed:")
    for f in failures: print("  - " + f)
    sys.exit(1)
print("All TypeScript Lab tests passed.")
