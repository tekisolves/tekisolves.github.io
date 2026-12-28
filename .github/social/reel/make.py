# Bug reel renderer: python3 make.py <squad|relay> [times for stills]. 1080x1920, 30fps. Music comes from music.py.
import functools, http.server, os, subprocess, sys, threading
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); FPS, END = 30, 18
FONT = os.environ.get("DM_MONO", "/mnt/skills/examples/canvas-design/canvas-fonts/DMMono-Regular.ttf")
class H(http.server.SimpleHTTPRequestHandler):       # serves this folder plus the code font
    def translate_path(self, p): return FONT if p.startswith("/dm.ttf") else super().translate_path(p)
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=HERE)); threading.Thread(target=srv.serve_forever, daemon=True).start()
name, stills = sys.argv[1], sys.argv[2:]
out = os.environ.get("OUT", f"/tmp/w/{name}-silent.mp4")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome"); pg = b.new_page(viewport={"width": 1080, "height": 1920})
    pg.on("pageerror", lambda e: print("PAGE ERROR", e))
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/reel.html#{name}"); pg.evaluate("render(0)"); pg.evaluate("document.fonts.load('36px \"DM Mono\"')"); pg.wait_for_timeout(300)
    if stills:
        for t in stills: pg.evaluate(f"render({t})"); pg.screenshot(path=f"/tmp/w/{name}-{t}.png")
    else:
        ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-movflags", "+faststart", out + ".part.mp4"], stdin=subprocess.PIPE)
        for i in range(END * FPS): pg.evaluate(f"render({i / FPS})"); ff.stdin.write(pg.screenshot(type="jpeg", quality=93))
        ff.stdin.close(); assert ff.wait() == 0; os.replace(out + ".part.mp4", out)
    b.close()
