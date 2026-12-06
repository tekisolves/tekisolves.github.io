"""Artwork for the Teki Solves Interview Bundle (React + TypeScript guides).
Renders HTML layouts over the bundle art with Playwright, in the same style as the two guide covers:
mono brand line top left, gold kicker, big white title, small outlined badges, elephant-style seal top right.
Run: python3 make.py  ->  out/*.png
"""
import os, pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).parent
OUT = HERE / "out"; OUT.mkdir(exist_ok=True)
ART = (HERE / "art.jpg").as_uri()
LOGO = (HERE / "logo-diamond.png").as_uri()
FONT = "file:///mnt/skills/examples/canvas-design/canvas-fonts/DMMono-Regular.ttf"

BASE = f"""
@font-face{{font-family:'DM Mono';src:url('{FONT}')}}
*{{margin:0;padding:0;box-sizing:border-box}}
:root{{--bg:#101311;--lime:#B2DD31;--gold:#F2B63D;--cream:#F4F3ED;--muted:#A9B1AA}}
body{{background:var(--bg);color:var(--cream);font-family:'Inter Display','Inter',sans-serif;overflow:hidden;position:relative}}
.art{{position:absolute;inset:0;background:url('{ART}') center/cover no-repeat}}
.brand{{position:absolute;display:flex;align-items:center;gap:14px;font:500 var(--bs,20px) 'DM Mono';letter-spacing:.16em;color:var(--cream)}}
.brand img{{height:1.5em}}
.brand i{{font-style:normal;color:var(--muted)}}
.kicker{{color:var(--gold);font-weight:500}}
h1{{font-weight:800;letter-spacing:-.01em;line-height:.95;text-transform:uppercase;text-shadow:0 4px 30px rgba(0,0,0,.6)}}
.badges{{display:flex;flex-wrap:wrap;gap:10px}}
.badges span{{font:500 var(--bb,14px) 'DM Mono';letter-spacing:.08em;padding:.45em .8em;border:1.5px solid rgba(244,243,237,.55);border-radius:4px;background:rgba(16,19,17,.72);text-transform:uppercase}}
.badges .l{{border-color:var(--lime);color:var(--lime)}}
.badges .g{{border-color:var(--gold);color:var(--gold)}}
/* the round seal, like the guide covers */
.seal{{position:absolute;border-radius:50%;background:rgba(16,19,17,.88);border:2px solid rgba(242,182,61,.8);box-shadow:0 0 0 6px rgba(16,19,17,.5)}}
.seal svg{{position:absolute;inset:0;width:100%;height:100%}}
.seal img{{position:absolute;left:50%;top:50%;width:34%;transform:translate(-50%,-50%);opacity:.92}}
"""

def seal(size):
    return f"""<div class="seal" style="width:{size}px;height:{size}px;{{pos}}"><svg viewBox="0 0 200 200">
<defs><path id="c" d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0"/></defs>
<text font-family="DM Mono" font-size="14" fill="#F2B63D"><textPath href="#c" textLength="446" lengthAdjust="spacing">TEKI SOLVES · KEEP IT SIMPLE · PROBLEM SOLVED ·</textPath></text></svg>
<img src="{LOGO}" alt=""></div>"""

def page(w, h, css, body):
    return f"<!doctype html><html><head><meta charset='utf-8'><style>{BASE}body{{width:{w}px;height:{h}px}}{css}</style></head><body>{body}</body></html>"

BADGES = '<div class="badges"><span class="l">React 19</span><span class="g">TypeScript 7</span><span>60 Q&amp;A + tested code</span><span>By an ex-Meta engineer</span></div>'
BRAND = '<div class="brand"><img src="{logo}" alt="">TEKI / SOLVES <i>·</i> INTERVIEW PREP</div>'.replace("{logo}", LOGO)

ASSETS = {
# 1. Main Gumroad cover (1280x720), same layout as the two guide covers
"cover-1280x720": (1280, 720, """
.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,12,11,.92) 0%,rgba(10,12,11,.72) 30%,rgba(10,12,11,0) 58%),linear-gradient(0deg,rgba(10,12,11,.9) 0%,rgba(10,12,11,0) 42%)}
.brand{left:48px;top:40px}
.copy{position:absolute;left:48px;bottom:46px;width:640px}
.kicker{font-size:30px;margin-bottom:12px}
h1{font-size:92px;margin-bottom:22px}
h1 small{display:block;font-size:40px;letter-spacing:.02em;color:var(--cream);opacity:.92;margin-top:10px}
""", """<div class="art"></div><div class="shade"></div>{brand}{seal}
<div class="copy"><p class="kicker">What interviewers actually want</p>
<h1>The Interview Bundle<small>React + TypeScript</small></h1>{badges}</div>""", 150, "right:40px;top:30px"),

# 2. Square thumbnail (600x600) for Gumroad listings and Discover
"thumbnail-600x600": (600, 600, """
.art{background-position:50% 30%;background-size:auto 112%}
.shade{position:absolute;inset:0;background:linear-gradient(0deg,rgba(10,12,11,.95) 0%,rgba(10,12,11,.55) 34%,rgba(10,12,11,0) 58%)}
.brand{--bs:14px;left:28px;top:24px}
.copy{position:absolute;left:28px;right:28px;bottom:28px}
.kicker{font-size:19px;margin-bottom:8px}
h1{font-size:54px;margin-bottom:14px}
.badges{--bb:12px;gap:7px}
""", """<div class="art"></div><div class="shade"></div>{brand}
<div class="copy"><p class="kicker">React + TypeScript</p><h1>The Interview<br>Bundle</h1>
<div class="badges"><span class="l">2 guides</span><span class="g">60 questions</span><span>20 free labs</span></div></div>""", 0, ""),

# 3. Second cover: what's inside (1280x720)
"inside-1280x720": (1280, 720, """
.art{filter:blur(2px) brightness(.38);transform:scale(1.04)}
.brand{left:48px;top:40px}
h1{position:absolute;left:48px;top:96px;font-size:58px}
.kicker{position:absolute;left:48px;top:170px;font-size:24px}
.cols{position:absolute;left:48px;right:48px;top:236px;display:grid;grid-template-columns:1fr 1fr;gap:28px}
.card{padding:26px 28px;border:1.5px solid rgba(178,221,49,.55);border-radius:12px;background:rgba(16,19,17,.78)}
.card.ts{border-color:rgba(242,182,61,.7)}
.card b{display:block;font:500 15px 'DM Mono';letter-spacing:.14em;color:var(--lime);margin-bottom:10px}
.card.ts b{color:var(--gold)}
.card h2{font-size:32px;font-weight:800;margin-bottom:14px}
.card li{list-style:none;font-size:20px;line-height:1.55;color:#DDE2DA}
.card li::before{content:'→ ';color:var(--lime)}
.card.ts li::before{color:var(--gold)}
.foot{position:absolute;left:48px;right:48px;bottom:40px;display:flex;justify-content:space-between;align-items:center}
.foot p{font:500 17px 'DM Mono';letter-spacing:.08em;color:var(--muted)}
""", """<div class="art"></div>{brand}{seal}
<h1>What's inside</h1><p class="kicker">Two complete guides. One download.</p>
<div class="cols">
<div class="card"><b>GUIDE 1 · REACT 19</b><h2>React Interview Questions</h2><ul>
<li>30 questions, broken down the way interviewers judge them</li><li>The common wrong answer and the follow-ups</li><li>React 19 section and the live coding round</li><li>52-page PDF · tested code · 10 free labs</li></ul></div>
<div class="card ts"><b>GUIDE 2 · TYPESCRIPT 7</b><h2>TypeScript Interview Questions</h2><ul>
<li>30 questions, from any vs unknown to infer</li><li>React with TypeScript, done properly</li><li>What changed in TypeScript 6 and 7</li><li>53-page PDF · type-checked code · 10 free labs</li></ul></div></div>
<div class="foot"><p>FREE UPDATES FOR LIFE · 30-DAY MONEY-BACK GUARANTEE</p><p>KEEP IT SIMPLE, PROBLEM SOLVED.</p></div>""", 118, "right:40px;top:30px"),

# 4. Share image for links (1200x630, Open Graph / X / Facebook)
"share-1200x630": (1200, 630, """
.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,12,11,.92) 0%,rgba(10,12,11,.7) 32%,rgba(10,12,11,0) 60%),linear-gradient(0deg,rgba(10,12,11,.88) 0%,rgba(10,12,11,0) 40%)}
.brand{left:44px;top:36px;--bs:18px}
.copy{position:absolute;left:44px;bottom:40px;width:600px}
.kicker{font-size:27px;margin-bottom:10px}
h1{font-size:82px;margin-bottom:20px}
h1 small{display:block;font-size:36px;margin-top:8px;opacity:.92}
""", """<div class="art"></div><div class="shade"></div>{brand}{seal}
<div class="copy"><p class="kicker">What interviewers actually want</p><h1>The Interview Bundle<small>React + TypeScript</small></h1>{badges}</div>""", 130, "right:36px;top:26px"),

# 5. Portrait post (1080x1350) for Instagram and Facebook feeds
"post-1080x1350": (1080, 1350, """
.art{background-size:auto 100%;background-position:50% 0;height:900px}
.fade{position:absolute;left:0;right:0;top:620px;height:300px;background:linear-gradient(0deg,var(--bg) 8%,rgba(16,19,17,0))}
.brand{left:56px;top:48px;--bs:22px}
.copy{position:absolute;left:56px;right:56px;top:900px}
.kicker{font-size:34px;margin-bottom:14px}
h1{font-size:104px;margin-bottom:26px}
.badges{--bb:18px}
.cta{position:absolute;left:56px;bottom:56px;font:500 22px 'DM Mono';letter-spacing:.12em;color:var(--lime)}
""", """<div class="art"></div><div class="fade"></div>{brand}{seal}
<div class="copy"><p class="kicker">React + TypeScript</p><h1>The Interview<br>Bundle</h1>{badges}</div>
<p class="cta">TRY 20 BUGS FREE FIRST · LINK IN BIO</p>""", 150, "right:44px;top:34px"),
}

with sync_playwright() as p:
    b = p.chromium.launch()
    for name, (w, h, css, body, seal_size, seal_pos) in ASSETS.items():
        html = page(w, h, css, body.replace("{brand}", BRAND).replace("{badges}", BADGES)
                    .replace("{seal}", seal(seal_size).replace("{pos}", seal_pos) if seal_size else ""))
        (OUT / f"{name}.html").write_text(html)
        pg = b.new_page(viewport={"width": w, "height": h})
        pg.goto((OUT / f"{name}.html").as_uri()); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / f"{name}.png")); pg.close()
        print("made", name)
    b.close()
