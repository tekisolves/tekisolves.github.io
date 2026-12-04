import json, sys, urllib.parse
from playwright.sync_api import sync_playwright
spec = json.load(open(sys.argv[1]))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(viewport={"width": 1080, "height": 1350})
    pg.goto("file:///home/claude/campaign/hud/card.html#" + urllib.parse.quote(json.dumps(spec))); pg.wait_for_timeout(600)
    if spec.get("reticle"):   # bracket the bug lines
        pg.evaluate("""(r)=>{const ls=[...document.querySelectorAll('.code .ln')];const a=ls[r[0]].getBoundingClientRect(),z=ls[r[1]].getBoundingClientRect();
          const el=document.createElement('div');el.className='ret';el.innerHTML='<i></i><i></i><i></i><i></i>';
          Object.assign(el.style,{left:(a.left+86)+'px',top:(a.top-8)+'px',width:(a.width-110)+'px',height:(z.bottom-a.top+16)+'px',opacity:1});document.body.appendChild(el)}""", spec["reticle"])
    pg.screenshot(path=spec["out"], type="jpeg", quality=92); b.close()
