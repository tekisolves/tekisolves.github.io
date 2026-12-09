# Teki Lab UI standard

The Labs are a game, a lesson and a web page at once. No single guideline covers that, so this is our own standard, built on the sources below. Every Lab change should meet it. Tests: `tests/editor_test.py`, `lab_test.py`, `ts_lab_test.py`, `nav_test.py`.

## Sources
- Game Accessibility Guidelines (gameaccessibilityguidelines.com): basic, intermediate, advanced.
- Xbox Accessibility Guidelines (learn.microsoft.com/gaming/accessibility): XAG 101 text size, XAG 102 contrast.
- Apple Human Interface Guidelines, Designing for games.
- WCAG 2.2 (target size, focus visible, reduced motion).

## 1. One screen, like a handheld
- Each Lab is a two-screen console (`lab-ds.js`, `lab-ds.css`): top screen shows the result, the mission and the checks; the hinge shows the SPOT, WHY, FIX, PASS steps; the bottom screen is the code and the controls.
- Portrait stacks the screens. Landscape and desktop put them side by side.
- Nothing scrolls sideways on the page. Only the code and the key row scroll inside themselves.
- Phones: Press start (or tapping the console) goes full screen. The ✕ button always gets you back to the page.
- While the phone keyboard is open, the top screen folds away so the code has room.

## 2. Start fast, learn by playing
- Land on the bug, never on a menu (changed 9 Dec 2026: with a title screen first, visitors left within 20 seconds and none started a bug). The menu (Levels, Your run, Settings) is one tap away, and its button glows on a first visit.
- No account, no sign-up. Progress saves in the browser.
- Byte teaches in context (mentor role, process praise). Mistakes are clues, never shame.

## 3. Touch and reading
- Main controls at least 44x44 px; Run checks at least 48 px tall. Small extras never under 28 px (Apple HIG).
- Body text at least 16 px equivalent by default. Text size setting: A, A+, A++ (XAG 101).
- Contrast at least 4.5:1 for text, 3:1 for large text and UI; High contrast mode aims for 7:1 (XAG 102).
- Visible focus on every control (3 px lime outline).

## 4. Motion and sound
- Calm mode turns off background motion, confetti and character bobbing. `prefers-reduced-motion` does the same automatically.
- Sound is off by default and has its own switch. Short square-wave blips only, never music.
- Animations use transform and opacity only and pause off-screen.

## 5. Settings and saves
- Settings are saved (`tk-ds-settings-v1`) and apply at once.
- Your run: XP, rank, cleared count, streak, best times (`tk-run-v1`).
- Save code / link (`?run=TEKI-...`): XP and cleared list only, checksummed, merged (never overwrites better progress).
- Share card: a 1200x630 brand image, shared or downloaded. No data leaves the device unless the player sends it.

## 6. Measure, kindly
- Engagement comes from the cookie-free beacon (`.github/beacon`): reading time, scroll, and per challenge start, pass and hint counts. GPC and DNT switch it off.
- Read it as design feedback: a low pass rate with many hints means the challenge or its hint needs work.

## 7. Brand
- Dark metal shell, lime power LED, lime for action, gold for rank. Display font for headings, mono for code and labels.
- Characters stay inked vector art (`lab-art.js`). Byte helps, Sir Segfault taunts, both are buttons.
