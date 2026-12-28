# Bug reel v2 (from 28 Dec 2026)

Replaces the HUD clip in `../hud/` for new reels. 1080x1920, 30fps, 18 seconds, with music.

1. `python3 make.py <squad|relay>` films `reel.html` (add times, e.g. `0 5 7.5`, for stills only).
2. `python3 music.py <squad|relay> out.wav` scores it. Set `SMP` to a folder of WAVs from the Versilian Community Sample Library (CC0, github.com/sgossner/VCSL).
3. Join them with ffmpeg at about -14 LUFS. The clip goes in `source/assets/social/<brief id>/clip.mp4`.

New bug: add a scene object in `reel.html` (`tag`, `code`, `hit`, `fixed`, `heads`, `why`, `say`, `cta`, `taps`, `app(t)`) and a melody in `music.py`. Run the exact on-screen fix in the real lab before posting.
