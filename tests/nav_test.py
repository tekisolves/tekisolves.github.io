#!/usr/bin/env python3
"""Navigation and Labs hub tests, done the way a person uses them (runs in CI, blocks the deploy).

- Desktop: hovering Labs shows React Lab and TypeScript Lab; the caret opens it for touch and
  keyboard; Escape closes it and returns focus; a click elsewhere closes it; links go to the labs.
- Phone: the menu shows Labs with both labs under it.
- Every page has the same main menu; lab pages mark Labs as current and show breadcrumbs.
- The Labs hub lists every lab, shows saved progress, has one <h1>, and has no sideways scroll on a phone.

Run locally:   cd source && TEKI_EMAIL=test@example.com python3 build.py && cd .. && python3 tests/nav_test.py
"""
import http.server, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "source", "dist")
class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=DIST, **k)
    def log_message(self, *a): pass
class Server(socketserver.ThreadingTCPServer):
    daemon_threads = True
    def handle_error(self, *a): pass   # browsers drop connections mid-file all the time; not a test failure
server = Server(("127.0.0.1", 0), Quiet)
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_address[1]}/"

fails = []
def check(ok, label):
    print(("  PASS  " if ok else "  FAIL  ") + label)
    if not ok: fails.append(label)

def visible(pg, sel):
    return pg.evaluate("s => { const e = document.querySelector(s); if (!e) return false; const c = getComputedStyle(e); return c.visibility === 'visible' && +c.opacity > 0.9; }", sel)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    def page(**opts):
        ctx = b.new_context(**opts); pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
        return ctx, pg, errs

    print("Desktop menu")
    ctx, pg, errs = page(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    pg.goto(BASE + "index.html"); pg.evaluate("document.querySelector('#cookieBanner')?.remove(); document.documentElement.classList.remove('splash')")
    check(not visible(pg, ".nav-sub"), "Labs menu starts closed")
    pg.hover(".nav-parent"); pg.wait_for_timeout(250)
    check(visible(pg, ".nav-sub"), "hovering Labs opens it")
    names = pg.eval_on_selector_all(".nav-sub a b", "els => els.map(e => e.textContent)")
    check(names == ["React Lab", "TypeScript Lab"], f"it lists both labs {names}")
    pg.hover(".nav-sub a >> nth=1"); pg.wait_for_timeout(150)
    check(visible(pg, ".nav-sub"), "moving the mouse down into the menu keeps it open")
    pg.mouse.move(640, 600); pg.wait_for_timeout(300)
    check(not visible(pg, ".nav-sub"), "moving away closes it")
    pg.click(".nav-caret"); pg.wait_for_timeout(250)
    check(visible(pg, ".nav-sub") and pg.get_attribute(".nav-caret", "aria-expanded") == "true", "the caret opens it (touch and keyboard), aria-expanded true")
    pg.keyboard.press("Tab"); check(pg.evaluate("document.activeElement.closest('.nav-sub') !== null"), "Tab moves into the menu")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(250)
    check(pg.evaluate("document.activeElement.classList.contains('nav-caret')") and pg.get_attribute(".nav-caret", "aria-expanded") == "false", "Escape closes it and puts focus back on the caret")
    pg.click(".nav-caret"); pg.mouse.click(640, 600); pg.wait_for_timeout(250)
    check(pg.get_attribute(".nav-caret", "aria-expanded") == "false", "a click elsewhere closes it")
    pg.hover(".nav-parent"); pg.wait_for_timeout(200); pg.click(".nav-sub a >> nth=1"); pg.wait_for_load_state()
    check(pg.url.endswith("/typescript-interview-lab/"), "the TypeScript Lab link opens the TypeScript Lab")
    check("is-current" in (pg.get_attribute(".nav-group", "class") or ""), "on a lab page, Labs is marked as current")
    check(pg.locator(".crumbs [aria-current]").text_content() == "TypeScript Lab" and pg.locator(".crumbs a").count() == 2, "lab page shows Home / Labs / TypeScript Lab breadcrumbs")
    pg.click(".crumbs a >> nth=1"); pg.wait_for_load_state()
    check(pg.url.endswith("/labs/"), "the Labs breadcrumb opens the Labs hub")
    check(not errs, f"no JavaScript errors {errs}")
    ctx.close()

    print("Every page has the same menu")
    ctx, pg, errs = page(viewport={"width": 1280, "height": 900})
    for path in ["index.html", "products.html", "blog/", "about.html", "contact.html", "labs/", "react-interview-lab/", "typescript-interview-lab/"]:
        pg.goto(BASE + path)
        hrefs = pg.eval_on_selector_all(".nav .nav-sub a", "els => els.map(e => e.getAttribute('href'))")
        ok = len(hrefs) == 2 and all(pg.evaluate(f"fetch({h!r}).then(r => r.ok)") for h in hrefs)
        check(ok, f"{path}: Labs menu present and both links work")
    ctx.close()

    print("Labs hub")
    for dev, opts in [("desktop", dict(viewport={"width": 1280, "height": 900})),
                      ("phone", dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True))]:
        ctx, pg, errs = page(**opts)
        pg.goto(BASE + "labs/")
        check(pg.locator("h1").count() == 1, f"{dev}: exactly one <h1>")
        check(pg.locator(".lab-card").count() == 2, f"{dev}: both labs have a card")
        check(pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{dev}: no sideways scrolling")
        pg.evaluate("localStorage.setItem('tk-react-lab-v1', JSON.stringify({done: {a: {}, b: {}, c: {}}}))"); pg.reload()
        prog = pg.locator(".lab-card >> nth=0").locator("[data-lab-progress]")
        total = prog.get_attribute("data-total")  # grows as the Christmas bugs unlock, so read it from the page
        check(prog.text_content() == f"3 / {total} cleared", f"{dev}: saved progress shows on the card ({prog.text_content()})")
        check(pg.locator(".lab-card >> nth=0").locator("[data-lab-cta]").inner_text() == "Continue", f"{dev}: the button says Continue once you've started")
        if dev == "phone":
            pg.click("#menuButton"); pg.wait_for_timeout(150)
            subs = pg.eval_on_selector_all("#mobileNav .mobile-sub a", "els => els.map(e => e.textContent)")
            check(subs == ["React Lab", "TypeScript Lab"], f"phone menu shows Labs with both labs under it {subs}")
            check(pg.get_attribute("#mobileNav .mobile-group > a", "aria-current") == "page", "phone menu marks Labs as current on the hub")
        check(not errs, f"{dev}: no JavaScript errors {errs}")
        ctx.close()
    b.close()

print("\nAll navigation tests passed." if not fails else f"\n{len(fails)} navigation test(s) failed.")
sys.exit(1 if fails else 0)
