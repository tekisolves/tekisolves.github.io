# Bug-tracker HUD (campaign art)

Calm, gamified art for the "fix the bug" campaign: colour-coded code, a reticle that locks onto the bug, SPOT, WHY, FIX, PASS steps, XP and a badge.

- `make.py <spec>.json` renders a 1080x1920 clip (24fps, ffmpeg). Add times after the spec to render stills instead.
- `card.py <spec>.json` renders a 1080x1350 card.
- Specs hold the exact lab code, the bug lines, the fix and the lab's own check names. Keep them true to the lab: the fix must pass `tests/lab_cases.py` or `tests/ts_lab_cases.py`.
- Characters: `chars.js` draws Byte and Sir Segfault from `characters/` (same moods as the labs). Clip specs take `taunt` and `win` (Sir Segfault's lines). Card specs take `chars`: a list of `{kind: "seg" or "byte", mood, x, y, size, flip, say, bx, by, bw, tail}`.
- Output: set `OUT=/path/file` to choose where the clip or card is written.
- Run locally (needs Chrome, Playwright, ffmpeg and the DM Mono and Inter Display fonts). The output goes in `source/assets/social/<brief id>/`. The scripts find their files relative to themselves, so they run from any checkout.
