# Teki Solves website: notes for Claude

Owner: Teki Solves. No personal name anywhere on the site or in posts (owner's rule, 5 Dec 2026). Keep answers short. Correct grammar, no em-dashes, his voice: casual, warm, professional.

## How the site works
- Static site built by `source/build.py` (Python). Output goes to `source/dist/`, which is never committed.
- Build locally: `cd source && TEKI_EMAIL=test@example.com python3 build.py`. The real email comes from a repo secret, never hard-code it.
- Products live in `source/products.json`. Images live in `source/assets/`.
- Blog posts are Markdown in `source/blog/<slug>.md` with a front-matter header (see the top of the blog section in build.py). Posts marked `draft: true` are never published. Preview drafts with `BLOG_DRAFTS=1`.
- Private client pages (proposal decks) live in `source/clients/<slug>/` and are copied as-is to `/p/<slug>/`. They're noindex, out of the sitemap and IndexNow, and skipped by the SEO check. Use an unguessable slug. The repo is public, so only put in what the client may see (no speaker notes or internal tactics).
- Pages in sub-folders get their links rewritten by `relocate()`, so always write links relative to the site root (e.g. `retro-arsenal.html`, `assets/...`).

## Checks before any PR
- `python3 .github/seo-bot/seo_bot.py check --dist source/dist` must show 0 critical problems. The deploy is blocked otherwise.
- Titles 10-65 characters, meta descriptions 50-160, exactly one `<h1>`, alt text on every image.

## Workflow rules
- Work on a branch, open a PR with `gh api repos/tekisolves/tekisolves.github.io/pulls`. The owner merges PRs himself.
- Pushing to `main` deploys automatically (GitHub Actions to GitHub Pages).
- Bots in `.github/`: `seo-bot` (daily SEO news, Monday digest, IndexNow; never repeats anything it has emailed, see `fresh.py`; the deploy check also blocks duplicate titles, descriptions and pages that read 60%+ alike), `content-coach` (blog reminder emails, plan in `.github/content-coach/plan.json`). Both email via the `TEKI_EMAIL` and `GMAIL_APP_PASSWORD` secrets. `.github/social` is the social engine (briefs in `content/social/`, queued to Buffer after merge; Metricool posts listed in `.github/social/metricool.json`; daily 12:30 email when the calendar needs the owner). No paid services. AI (Gemini free tier) may draft, but every post passes the brand checks and the owner's approval before it publishes.
- `SEO-CHANGELOG.md` is appended automatically on each deploy.
- Planned: a private admin dashboard for anything that needs the owner's input (post approvals, SEO checks, reminders).

## Blog publishing process (the owner's rule, 29 Nov 2026)
- Publishing a post means both: live on the site AND cross-posted to dev.to with `canonical_url` pointing to the site (credit stays with the site). Set `devto:` in the front matter to the publish time; `.github/devto/devto.py` does the rest.
- The owner tests code when he's around. If he isn't there to test, publish anyway: don't hold the post as a draft. Claude tests the code itself (run it, or check it numerically) and the "made" note says honestly who tested what, e.g. "Tested by Claude (AI) with ..., not yet tested by the owner."
- The owner has said Claude may merge blog publishing PRs itself when he asks to push it now.
- Runs without Claude: merge a post with a future `date:` and it stays hidden (noindex, out of sitemap and feed). `blog-scheduler.yml` redeploys at 06:20 UTC on that date; dev.to follows at 09:00 UTC (or the `devto:` time, never before the site has it).
- Stay a week ahead: always keep at least one post scheduled in the next 7 days (weekly cadence). The 12:30 daily check emails the owner when there isn't one.
- Last line of defence: the deploy's SEO guard fails any public post with no canonical, og:image, Article data, author, published date, or "How this post was made" note, or under 600 words.

## Content rules (to stay on the right side of Google)
- One genuinely useful post at a time. Real, tested code. No mass-produced or auto-published AI posts.
- Every post names Teki Solves as author (never a personal name) and has an honest "How this post was made" note.
- Only claim what has actually been done or tested, and say who did it.
- Keep every link relevant to the post's topic. No forced plugs (the owner, 30 Nov 2026): link a product only when it fits, e.g. Retro Arsenal in game dev posts, and say plainly that Teki Solves made it.

## TypeScript Lab (typescript-interview-lab/)
- Ten "fix the bug" TypeScript challenges in `source/lab/ts-challenges.js`. The page is `ts_lab()` in build.py; the UI is `source/lab/ts-lab.js` and `ts-lab.css` (on top of the React Lab's `lab.css`).
- The real TypeScript compiler runs in a web worker (`ts-worker.js` + `ts-engine.js`), so typing stays smooth on phones and an infinite loop can be stopped. It uses TypeScript 6 (`ts-compiler.js`, `ts-lib.js`): TypeScript 7 is native code with no browser build, and type-checks the same way.
- Rebuild the compiler files with `node lab-src/ts-build.mjs` (needs esbuild and typescript@6 on NODE_PATH). Don't hand-edit them.
- To add a challenge: add it to ts-challenges.js, then add passing and failing fixes to `tests/ts_lab_cases.py`. `tests/ts_lab_test.py` runs in CI and blocks the deploy, like the React Lab tests.
- The paid guide's source (content, builder, code tests) is private. Keep it out of this repo.

## Navigation and the Labs section
- `LABS` and `NAV` in build.py are the one source of truth. `nav_html()` builds the desktop and mobile menus from NAV; Labs is a group (a disclosure menu: hover/focus opens it, the caret button for touch and keyboard, Escape closes). Add a new lab by adding it to LABS: the menu, the Labs hub (`labs/`) and its schema pick it up.
- Lab pages show Home / Labs / <lab> breadcrumbs (`breadcrumbs()`, with BreadcrumbList data). `tests/nav_test.py` checks the menu, breadcrumbs and hub like a person and blocks the deploy.

## Lab HUD (both labs)
- Editor: CodeMirror 5.65.1 (MIT), vendored in `source/lab/vendor/codemirror/` (npm installs are blocked here, so not CodeMirror 6). `source/lab/lab-hud.js` sets it up: a small JS/TS/JSX mode, the `teki` brand theme, VS Code keys (auto-closing brackets and quotes, Enter indent, Backspace outdent, Tab/Shift+Tab, Ctrl+/, Alt+Up/Down, Ctrl+Enter runs the checks), bracket match and current line.
- The lab's own `<textarea id="labCode">` stays as the source of truth and is synced both ways, so lab.js and ts-lab.js are untouched. Tests set code with `TekiEditor.set(code)`, not `page.fill`.
- Also in lab-hud.js: the file header with a live status tag, and the SPOT, WHY, FIX, PASS steps.
- `source/lab/lab-fx.js` is the game layer: brand confetti (one canvas, stops when idle, reduced motion respected) on a pass, a senior badge, a right follow-up and a rank up; Bug HP (a boss bar, each passing check is a hit); TypeScript output as a game log.
- `tests/editor_test.py` uses the labs like a person (taps, typing, shortcuts, desktop and phone) and checks the game layer. It blocks the deploy.
- Character art: `source/lab/lab-art.js` holds both characters as inked vector SVG in the brand's comic style (like the guardian art) plus a tiny rig (`mood`, `talk`, `look`, `burst`, blinks). Moods are CSS on `data-mood` (lab.css), transform-only animation, paused off-screen, reduced motion respected. Commented source art: `.github/social/hud/characters/`. Edit there, then re-embed.
- `source/lab/lab-mascot.js` is Byte, the lab mascot: an undercover senior dev, the guardian's "guy in the chair" (hoodie, headset, gold Teki pin). His lines follow the research: mentor role (Baylor & Kim 2005), process praise (Mueller & Dweck 1998), mistakes as clues on the "Your code" panel. Byte reacts to `teki:lab` events (type, paste, hint, fail, pass, rank) and spots the senior move and a clean compile live. `window.TekiLabApi` (in lab.js and ts-lab.js) gives it `addXp` and `isSenior`.
- `source/lab/lab-nemesis.js` is Sir Segfault, the bug: a posh cockroach in a top hat and gold monocle in the Bug HP box. His "AI" is a free, offline dialogue director: rules (event + condition + priority) pick the most specific line, no repeats back to back, {placeholders} filled from the run (hits, checks left, the failed check, run number). One taunt per challenge in `TAUNT`. He remembers defeats in localStorage (`tk-nemesis-v1`), flips onto his back when beaten, respawns on Reset, and Byte answers back now and then. Add lines in `RULES`.
- Both characters are buttons: poke Byte for a tip that fits the lab and the step (`TIPS` in lab-mascot.js); poke Sir Segfault for a comeback (`on: 'poke'` rules, which escalate with repeat pokes and change when he's beaten).
- Copy-paste rule (lab-hud.js): pasting is allowed, no shame, but costs 5 XP, at most 3 times per challenge. Caught: keyboard, menu and long-press paste, drag and drop, and big one-go inserts from phone keyboards. Moving your own code is free.
- Scrollbars are styled site-wide in `style.css` (thin, lime thumb). Don't add default-looking scroll areas.
- Float and react: `lab-art.js` wraps each character in `.tk-motion` and adds `.tk-floaty` on tap. Hover, focus or a tap lifts and bobs them (lab.css); each mood plays a body move (hop, wobble, lean, smug, flinch, jitter). Eyes follow a mouse pointer (not touch).
- Lab pages and the Labs hub skip the first-visit splash, so campaign clicks land straight on the bug.

## Lab console (both labs)
- `source/lab/lab-ds.js` + `lab-ds.css` turn each Lab into a one-screen, two-screen handheld (result, mission and checks on top; steps on the hinge; code and controls below). Follow `.github/LAB-UI-STANDARD.md` for any Lab change.
- Title menu (Levels, Your run, Settings), phone full-screen play mode (✕ exits), keyboard-aware layout, settings `tk-ds-settings-v1`, run stats `tk-run-v1`.
- Save code `?run=TEKI-...` holds XP and cleared ids only and merges, never overwrites. Share card is a 1200x630 canvas.
- 7 Bugs of Christmas (19-25 Dec): `unlock`/`xmas` fields on a challenge lock it until 06:00 Irish time that day. Plan and list: `.github/CHRISTMAS-BUGS-PLAN.md`. Lab totals live in `LABS` in lab-ds.js (update when adding challenges).

## Explore and earn (see `.github/GROWTH-PLAN.md`)
- One page per open lab challenge, built from the lab files by `lab-src/export-challenges.cjs` (needs node). Christmas bugs get theirs on their day (blog-scheduler.yml redeploys).
- Series get Previous / Next and "X of Y" (`.pager`). Every page ends with `next_missions()` cards. No dead ends.
- `subscribe_strip()`: Bug of the week sign-up on Gumroad's subscribe page. Store and sign-up clicks are counted by the beacon.

## Services page (services.html)
- "Never lose a high-value enquiry": free Enquiry Health Check, WhatsApp Enquiry Kit €750, Instant First Reply €450, Enquiry Tracking €350, Enquiry Rescue bundle €1,350. Data in `SERVICES`, `BUNDLE` and `LEAKS` in build.py.
- Every number on it comes from our own checks (logged in the Outreach Tracker, Signals tab) or a linked source. Never name the businesses we checked. No client results until a client has really had them.
- Morphs use same-page view transitions (`document.startViewTransition`, plain state change without it); the enquiry orbit is CSS 3D, paused off-screen and still for reduced motion.

## Analytics
- Cloudflare Web Analytics on every page, plus the cookie-free engagement beacon (`source/beacon.js` + `.github/beacon/`, setup in its README). On only when the repo variable `BEACON_URL` is set. Results on the admin dashboard. GPC and DNT switch it off; the privacy policy describes it.
- Home links are always `/` or `../`, never `index.html` (`clean_home_links()` in build.py), so analytics counts the homepage as one page.

## Site touches
- Shooting stars: `script.js` adds a `.sky` (2 to 3 rare streaks) to the home hero, `.lab-hero`, the 404 hero and the footer. CSS in style.css; off for reduced motion.
- On phones the cookie banner is a thin bar (text and buttons only) so it never hides the page's main button.

## Campaigns
- Read `.github/social/CAMPAIGNS.md` before planning one. The HUD art generator is in `.github/social/hud/`. New bug reels use `.github/social/reel/` (v2, with sound).
