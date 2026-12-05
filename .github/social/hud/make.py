# Renders a calm "bug tracker" HUD clip (1080x1920, 24fps) for one React Lab challenge.
import json, sys, subprocess, urllib.parse, os
HERE = os.path.dirname(os.path.abspath(__file__))   # works from any checkout
# Byte and Sir Segfault, handed to the page before it loads (chars.js draws them)
CHARS = {k: open(os.path.join(HERE, "characters", k + ".svg")).read() for k in ("byte", "segfault")}
INIT = "window.CHARS=" + json.dumps(CHARS) + ";"
from playwright.sync_api import sync_playwright
FPS = 24
def render(spec, out, still=None):
    url = "file://" + HERE + "/hud.html#" + urllib.parse.quote(json.dumps(spec))
    fdir = f"/tmp/hud-frames-{spec['id']}"; os.makedirs(fdir, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = b.new_page(viewport={"width": 1080, "height": 1920}); pg.add_init_script(INIT)
        pg.goto(url); pg.wait_for_timeout(500)
        if still is not None:
            for t, path in still: pg.evaluate(f"render({t})"); pg.screenshot(path=path)
            b.close(); return
        n = int(spec["times"]["end"] * FPS)
        for i in range(n):
            pg.evaluate(f"render({i / FPS})"); pg.screenshot(path=f"{fdir}/{i:04d}.png", type="png")
        b.close()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{fdir}/%04d.png", "-vf", "format=yuv420p",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-movflags", "+faststart", out], check=True)
if __name__ == "__main__":
    spec = json.load(open(sys.argv[1]))
    if len(sys.argv) > 2:
        render(spec, None, still=[(float(t), f"/tmp/still-{spec['id']}-{t}.png") for t in sys.argv[2:]])
    else:
        render(spec, os.environ.get("OUT", f"/tmp/{spec['id']}.mp4"))
