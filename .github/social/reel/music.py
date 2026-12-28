# Scores a bug reel with real recorded instruments (no synths): kalimba, marimba, cajon, shaker, woodblock, bass drum, triangle, glockenspiel.
# Samples: Versilian Community Sample Library (CC0, free for any use), github.com/sgossner/VCSL. Put the WAVs in SMP.
# python3 music.py <squad|relay> out.wav     120 bpm, B major pentatonic, cues match T in reel.html.
import glob, os, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, fftconvolve, butter, sosfilt
SMP = os.environ.get("SMP", "/tmp/w/smp"); SR, END = 48000, 18
name, out = sys.argv[1], sys.argv[2]; rng = np.random.default_rng(7 if name == "squad" else 11)
NOTE = {n: i for i, n in enumerate("C C# D D# E F F# G G# A A# B".split())}
hz = lambda n: 440 * 2 ** ((NOTE[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
def load(f):
    sr, x = wavfile.read(f); x = x.astype(np.float64) / (32768 if x.dtype == np.int16 else 2147483648)
    if x.ndim == 1: x = np.stack([x, x], 1)
    if sr != SR: x = resample_poly(x, 160, 147) if sr == 44100 else x
    on = np.argmax(np.abs(x).max(1) > np.abs(x).max() * .04); return x[max(0, on - 60):] / np.abs(x).max()
def f0(x, guess):   # strongest partial within a semitone and a half of the labelled note
    s = np.abs(np.fft.rfft(x[2000:50000, 0] * np.hanning(len(x[2000:50000])), 2 ** 19)); f = np.fft.rfftfreq(2 ** 19, 1 / SR)
    m = (f > guess * .917) & (f < guess * 1.09); return f[m][np.argmax(s[m])]
def pitch(x, r): i = np.arange(0, len(x) - 1, r); return np.stack([np.interp(i, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
KAL = {}
for f in glob.glob(SMP + "/Mbira6*"):
    n = f.split("_")[3]
    if n not in KAL: x = load(f); g = f0(x, hz(n)); KAL[n] = (x, g)
MAR = {n: load(f"{SMP}/Marimba_hit_Outrigger_{n}_med_01.wav") for n in ("F1", "C2", "G2", "B2", "F3", "C4")}
near = lambda bank, n: min(bank, key=lambda k: abs(np.log(hz(k) / hz(n))))
def kal(n): k = near(KAL, n); x, g = KAL[k]; return 1.5 * pitch(x, hz(n) / g)  # retuned so it sits with the marimba
def mar(n):                                                                 # damped like a hand on the bar, so the low end stays clean on phones
    k = near(MAR, n); x = pitch(MAR[k], hz(n) / hz(k)); return .62 * x * np.exp(-np.arange(len(x)) / SR * 2.6)[:, None]
S = lambda f: load(f"{SMP}/{f}.wav")
cj = {"lo": [S("Cajon_hit1_mp_rr1"), S("Cajon_hit1_mp_rr2")], "hi": [S("Cajon_hit2_mp_rr1"), S("Cajon_hit2_mp_rr2")], "gh": [S("Cajon_hit3_p_rr1"), S("Cajon_hit3_p_rr2")]}
sh = [S("Mid_ShakerLowFaster_Down_rr1"), S("Mid_ShakerLowFaster_Up_rr1"), S("Mid_ShakerLowFaster_Down_rr2"), S("Mid_ShakerLowFaster_Up_rr2")]
wood, click = S("wood_click_f_rr1"), [S("wood_click_pp_rr1"), S("wood_click_pp_rr2"), S("wood_click_pp_rr3")]
drum, tri, gl = S("bassdrum_hit_mf1"), S("Triangle3_Hit_v1_rr1_Mid"), S("glock_soft_C6_01")
dry, wet = np.zeros((SR * (END + 3), 2)), np.zeros((SR * (END + 3), 2))
def put(x, t, g, pan=0, send=.2, human=.006):
    i = max(0, int((t + rng.uniform(-human, human)) * SR)); y = x * g * rng.uniform(.9, 1.06) * np.array([1 - max(0, pan), 1 + min(0, pan)]); y = y[:len(dry) - i]
    dry[i:i + len(y)] += y; wet[i:i + len(y)] += y * send
# ---- melody: a small question in the hook, thinned out for the quiz, answered on the pass ----
MEL = {"squad": ["F#4 . D#4 B3 . C#4 D#4 .", "B3 . F#3 G#3 . B3 C#4 ."], "relay": ["D#4 . F#4 . C#4 B3 . G#3", "C#4 . B3 . G#3 F#3 . B3"]}[name]
ANS = {"squad": ["B3 D#4 F#4 . B4 . F#4 D#4", "C#4 . F#4 . D#4 C#4 B3 ."], "relay": ["F#3 B3 D#4 . F#4 . D#4 F#4", "G#3 B3 C#4 . F#4 D#4 C#4 ."]}[name]
def bar(line, t, g):
    for i, n in enumerate(line.split()):
        if n != ".": put(kal(n), t + i * .25, g * (1.12 if i % 4 == 0 else .9), pan=-.18 + .09 * (i % 5), send=.34)
def groove(t, g=1, full=True):
    for b, k in ((0, "lo"), (.75, "gh"), (1, "hi"), (1.5, "lo"), (1.75, "gh")): put(cj[k][int(b * 4) % 2], t + b, g * {"lo": .5, "hi": .34, "gh": .16}[k], send=.1)
    for i in range(8): put(sh[i % 4], t + i * .25, g * (.11 if i % 2 else .17) * (1 if full else .6), pan=.3, send=.08)
bar(MEL[0], 0, .42); groove(0, .8, False); bar(MEL[1].replace("C#4 .", ". ."), 2, .3)
wrong = .65 if name == "squad" else .9
put(drum, wrong, .55, send=.3, human=0); put(mar("C2"), wrong, .5, send=.3, human=0); put(mar("F#2"), wrong + .01, .3, send=.3)   # the wrong result lands: a sour low interval
for i, t in enumerate((3.5, 4.5, 5.5)):                      # 3, 2, 1
    put(wood, t, .42, human=0, send=.3); put(cj["lo"][i % 2], t, .3, human=0); put(cj["gh"][0], t + .5, .2); put(mar(("B2", "A2", "G#2")[i]), t, .3, send=.25)
for i in range(6): put(sh[i % 4], 5 + i * .25, .06 + .02 * i, pan=.3)
put(drum, 6.5, .6, human=0, send=.35); put(mar("G#2"), 6.5, .5, human=0, send=.3); put(tri, 6.5, .07, send=.5)
for t, n in ((7, "B3"), (7.25, "D#4"), (7.75, "C#4"), (8.25, "B3"), (8.5, "G#3")): put(kal(n), t, .33, send=.4)
for t in (7, 8): put(cj["gh"][0], t, .22); put(cj["hi"][0], t + .5, .16)
for i in range(11): put(click[i % 3], 9.15 + i * .092, .16 + .05 * (i % 2), pan=.1, human=.012, send=.05)     # typing the fix
for i in range(6): put(sh[i % 4], 9 + i * .25, .13, pan=.3)
put(mar("F#2"), 9, .42, send=.25); put(mar("C#3"), 9.75, .3, send=.25)
put(wood, 10.5, .22, human=0)
ok = 11.0 if name == "squad" else 12.3                       # the right result: a rising answer
for i, n in enumerate(("B3", "D#4", "F#4", "B4")): put(kal(n), ok - .36 + i * .12, .34 + .05 * i, pan=-.2 + .13 * i, send=.45, human=.003)
put(drum, ok, .42, send=.3, human=0); put(tri, ok, .1, send=.6); put(pitch(gl, hz("B5") / hz("C6")), ok, .1, send=.5)
if name == "relay": bar("F#3 . B3 . C#4 .", 10.75, .26)
else: bar("F#4 . D#4 .", 11.5, .28)
for i, r in enumerate(("B2", "G#2", "B2")): t = 12.5 + i * 2 - 0; put(mar(r), t, .5, send=.25); put(mar("F#3"), t + .75, .24, send=.25); (groove(t, .95) if t < 16 else None)
bar(ANS[0], 12.5, .4); bar(ANS[1], 14.5, .4)
bar("B3 D#4 F#4 .", 16.5, .34); put(kal("B4"), 17.25, .4, send=.5); put(mar("B2"), 17.25, .4, send=.3); put(tri, 17.25, .06, send=.6)
# ---- room: a short, warm, natural-sounding space, then gentle glue and a fade ----
n = int(1.5 * SR); ir = rng.standard_normal((n, 2)) * np.exp(-np.arange(n) / SR * 5.2)[:, None]; ir = sosfilt(butter(2, [220, 5200], "band", fs=SR, output="sos"), ir, axis=0); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
mix = dry + .5 * np.stack([fftconvolve(wet[:, c], ir[:, c])[:len(dry)] for c in (0, 1)], 1)
mix = sosfilt(butter(2, 38, "high", fs=SR, output="sos"), mix, axis=0)[:SR * END]; mix = np.tanh(mix * 1.15)
mix[-int(.45 * SR):] *= np.linspace(1, 0, int(.45 * SR))[:, None] ** 1.5
wavfile.write(out, SR, (mix / np.abs(mix).max() * .89 * 32767).astype(np.int16))
print(name, "kalimba tuning (cents off label):", {k: round(1200 * np.log2(v[1] / hz(k))) for k, v in sorted(KAL.items())})
