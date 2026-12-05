"""The "Any questions for us? / What's useMemo?" meme, made by the owner on imgflip.

Builds two files from the three panels in this folder (imgflip mark already trimmed off):
  fb.jpg     1080x1350 stacked meme for Facebook and Instagram
  short.mp4  1080x1920 vertical clip for YouTube Shorts, Reels and TikTok

Run: python3 make.py <output folder>
Needs Pillow, numpy and ffmpeg. The boom is made here from a sine sweep, so there is no licensed audio in it.
"""
import os, sys, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else HERE
FONTS = "/mnt/skills/examples/canvas-design/canvas-fonts"
MONO = os.path.join(FONTS, "DMMono-Regular.ttf")
INTER = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
LIME, INK, WHITE = (178, 221, 49), (16, 19, 17), (255, 255, 255)
panels = [Image.open(os.path.join(HERE, f)).convert("RGB") for f in ("1-you-acing.jpg", "2-interviewer.jpg", "3-usememo.jpg")]


def watermark(img, x_right, y_bottom, size=26, dark=True):
    """Small TEKI / SOLVES mark, like a meme page's handle."""
    d = ImageDraw.Draw(img); f = ImageFont.truetype(MONO, size)
    a, b, c = "TEKI ", "/", " SOLVES"
    col = (60, 64, 60) if dark else (230, 230, 225)
    wa, wb, wc = (d.textlength(t, font=f) for t in (a, b, c))
    x = x_right - (wa + wb + wc); y = y_bottom - size
    d.text((x, y), a, font=f, fill=col); d.text((x + wa, y), b, font=f, fill=LIME if not dark else (120, 160, 20)); d.text((x + wa + wb, y), c, font=f, fill=col)


def fit(img, w, h):
    s = min(w / img.width, h / img.height)
    return img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)


# ---------- Facebook / Instagram: one stacked image, 4:5 ----------
def make_still():
    W, H, gap, top = 1080, 1350, 10, 20
    row = (H - top - 60 - gap * 2) // 3
    can = Image.new("RGB", (W, H), WHITE); d = ImageDraw.Draw(can); y = top
    for i, p in enumerate(panels):
        q = fit(p, W - 40, row); can.paste(q, ((W - q.width) // 2, y))
        y += row
        if i < 2: d.line([(40, y + gap // 2), (W - 40, y + gap // 2)], fill=(225, 225, 225), width=2); y += gap
    watermark(can, W - 30, H - 22)
    can.save(os.path.join(OUT, "fb.jpg"), quality=92)


# ---------- Short: the comedy is in the timing ----------
FPS = 30
T_INT, T_DERP, T_ZOOM, T_END, T_DONE = 2.0, 4.4, 5.4, 7.8, 9.2   # cut points in seconds


def boom(path, at, total):
    """A deep 'vine boom' style hit made from scratch: 85 to 38 Hz sweep, fast attack, long decay, a soft click on top."""
    sr = 44100; n = int(total * sr); out = np.zeros(n)
    L = int(1.1 * sr); t = np.arange(L) / sr
    freq = 38 + 47 * np.exp(-t * 6); phase = 2 * np.pi * np.cumsum(freq) / sr
    env = np.minimum(t / 0.004, 1) * np.exp(-t * 3.2)
    hit = np.tanh(2.2 * np.sin(phase)) * env * 0.9
    click = np.random.default_rng(1).normal(0, 1, int(0.012 * sr)) * np.linspace(1, 0, int(0.012 * sr)) * 0.25
    hit[:len(click)] += click
    s = int(at * sr); out[s:s + L] += hit[:max(0, min(L, n - s))]
    pcm = (np.clip(out, -1, 1) * 32000).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())


def frame(t):
    W, H = 1080, 1920
    if t >= T_END: return end_card(t)
    can = Image.new("RGB", (W, H), WHITE)
    if t < T_INT:            # 1. you, acing it: a slow, confident push in
        p, z = panels[0], 1 + 0.04 * (t / T_INT)
    elif t < T_DERP:         # 2. the question, then an awkward beat of silence
        p, z = panels[1], 1 + 0.03 * ((t - T_INT) / (T_DERP - T_INT))
    else:                    # 3. the answer: hold so it can be read, then snap zoom on the boom
        p = panels[2]
        k = min(max((t - T_ZOOM) / 0.12, 0), 1)
        z = 1 + 0.45 * (1 - (1 - k) ** 3)
    base = fit(p, W, H * 0.62)
    q = base.resize((round(base.width * z), round(base.height * z)), Image.LANCZOS)
    cx, cy = W // 2, H // 2
    if p is panels[2] and t >= T_ZOOM:   # aim the zoom at the eyes, with a tiny shake on impact
        shake = 10 * np.sin((t - T_ZOOM) * 90) * max(0, 1 - (t - T_ZOOM) / 0.25)
        k = min(max((t - T_ZOOM) / 0.12, 0), 1)   # ease the aim in with the zoom
        cx += int(-0.06 * q.width * k + shake); cy += int(0.04 * q.height * k)
    can.paste(q, (cx - q.width // 2, cy - q.height // 2))
    watermark(can, W - 40, H - 70, size=30)
    return can


def end_card(t):
    W, H = 1080, 1920
    can = Image.new("RGB", (W, H), (14, 17, 15)); d = ImageDraw.Draw(can)
    a = min((t - T_END) / 0.25, 1)
    big, mid, mono = ImageFont.truetype(INTER, 92), ImageFont.truetype(INTER, 46), ImageFont.truetype(MONO, 34)
    def centre(y, s, f, col):
        d.text(((W - d.textlength(s, font=f)) / 2, y), s, font=f, fill=col)
    col = tuple(int(c * a + 14 * (1 - a)) for c in (244, 243, 237))
    centre(720, "Know it before", big, col); centre(830, "they ask.", big, tuple(int(c * a + 14 * (1 - a)) for c in LIME))
    centre(990, "Free React Lab. Real interview bugs.", mid, col)
    lab = "tekisolves.github.io/react-interview-lab"
    wl = d.textlength(lab, font=mono); x = (W - wl) / 2
    d.rounded_rectangle([x - 24, 1110, x + wl + 24, 1180], 14, fill=tuple(int(c * a + 14 * (1 - a)) for c in LIME))
    d.text((x, 1124), lab, font=mono, fill=INK)
    watermark(can, W - 40, H - 70, size=30, dark=False)
    return can


def make_short():
    tmp = "/tmp/usememo-frames"; os.makedirs(tmp, exist_ok=True)
    n = int(T_DONE * FPS)
    for i in range(n): frame(i / FPS).save(f"{tmp}/{i:04d}.png")
    boom("/tmp/usememo-boom.wav", T_ZOOM, T_DONE)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{tmp}/%04d.png", "-i", "/tmp/usememo-boom.wav",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k",
                    "-shortest", "-movflags", "+faststart", os.path.join(OUT, "short.mp4")], check=True)


if __name__ == "__main__":
    make_still(); make_short(); print("done:", OUT)
