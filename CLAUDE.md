# Teki Solves website: notes for Claude

Owner: Khaya (Teki Solves). Keep answers short. Correct grammar, no em-dashes, his voice: casual, warm, professional.

## How the site works
- Static site built by `source/build.py` (Python). Output goes to `source/dist/`, which is never committed.
- Build locally: `cd source && TEKI_EMAIL=test@example.com python3 build.py`. The real email comes from a repo secret, never hard-code it.
- Products live in `source/products.json`. Images live in `source/assets/`.
- Blog posts are Markdown in `source/blog/<slug>.md` with a front-matter header (see the top of the blog section in build.py). Posts marked `draft: true` are never published. Preview drafts with `BLOG_DRAFTS=1`.
- Pages in sub-folders get their links rewritten by `relocate()`, so always write links relative to the site root (e.g. `retro-arsenal.html`, `assets/...`).

## Checks before any PR
- `python3 .github/seo-bot/seo_bot.py check --dist source/dist` must show 0 critical problems. The deploy is blocked otherwise.
- Titles 10-65 characters, meta descriptions 50-160, exactly one `<h1>`, alt text on every image.

## Workflow rules
- Work on a branch, open a PR with `gh api repos/tekisolves/tekisolves.github.io/pulls`. Khaya merges PRs himself.
- Pushing to `main` deploys automatically (GitHub Actions to GitHub Pages).
- Bots in `.github/`: `seo-bot` (daily SEO news, Monday digest, IndexNow), `content-coach` (blog reminder emails, plan in `.github/content-coach/plan.json`). Both email via the `TEKI_EMAIL` and `GMAIL_APP_PASSWORD` secrets. `.github/social` is the social engine (briefs in `content/social/`, queued to Buffer after merge; Metricool posts listed in `.github/social/metricool.json`; daily 12:30 email when the calendar needs Khaya). No paid services. AI (Gemini free tier) may draft, but every post passes the brand checks and Khaya's approval before it publishes.
- `SEO-CHANGELOG.md` is appended automatically on each deploy.
- Planned: a private admin dashboard for anything that needs Khaya's input (post approvals, SEO checks, reminders).

## Blog publishing process (Khaya's rule, 29 Nov 2026)
- Publishing a post means both: live on the site AND cross-posted to dev.to with `canonical_url` pointing to the site (credit stays with the site). Set `devto:` in the front matter to the publish time; `.github/devto/devto.py` does the rest.
- Khaya tests code when he's around. If he isn't there to test, publish anyway: don't hold the post as a draft. Claude tests the code itself (run it, or check it numerically) and the "made" note says honestly who tested what, e.g. "Tested by Claude (AI) with ..., not yet tested by Khaya."
- Khaya has said Claude may merge blog publishing PRs itself when he asks to push it now.
- Runs without Claude: merge a post with a future `date:` and it stays hidden (noindex, out of sitemap and feed). `blog-scheduler.yml` redeploys at 06:20 UTC on that date; dev.to follows at 09:00 UTC (or the `devto:` time, never before the site has it).
- Stay a week ahead: always keep at least one post scheduled in the next 7 days (weekly cadence). The 12:30 daily check emails Khaya when there isn't one.
- Last line of defence: the deploy's SEO guard fails any public post with no canonical, og:image, Article data, author, published date, or "How this post was made" note, or under 600 words.

## Content rules (to stay on the right side of Google)
- One genuinely useful post at a time. Real, tested code. No mass-produced or auto-published AI posts.
- Every post names Khaya as author and has an honest "How this post was made" note.
- Only claim what has actually been done or tested, and say who did it.
- Keep every link relevant to the post's topic. No forced plugs (Khaya, 30 Nov 2026): link a product only when it fits, e.g. Retro Arsenal in game dev posts, and say plainly that he made it.

## TypeScript Lab (typescript-interview-lab/)
- Ten "fix the bug" TypeScript challenges in `source/lab/ts-challenges.js`. The page is `ts_lab()` in build.py; the UI is `source/lab/ts-lab.js` and `ts-lab.css` (on top of the React Lab's `lab.css`).
- The real TypeScript compiler runs in a web worker (`ts-worker.js` + `ts-engine.js`), so typing stays smooth on phones and an infinite loop can be stopped. It uses TypeScript 6 (`ts-compiler.js`, `ts-lib.js`): TypeScript 7 is native code with no browser build, and type-checks the same way.
- Rebuild the compiler files with `node lab-src/ts-build.mjs` (needs esbuild and typescript@6 on NODE_PATH). Don't hand-edit them.
- To add a challenge: add it to ts-challenges.js, then add passing and failing fixes to `tests/ts_lab_cases.py`. `tests/ts_lab_test.py` runs in CI and blocks the deploy, like the React Lab tests.
- The paid guide's source (content, builder, code tests) is private. Keep it out of this repo.

## Lab HUD (both labs)
- `source/lab/lab-hud.js` adds the colour-coded editor (a highlighted copy under a transparent textarea), the file header with a live status tag, and the SPOT, WHY, FIX, PASS steps. It only watches the page (editor input, hint, verdict), so the labs' own logic is untouched. Both lab tests check it.
- The editor should feel like VS Code: line numbers, current line, auto-closing brackets and quotes, Enter keeps indent, Tab/Shift+Tab, Backspace outdent, Ctrl+/ and Ctrl+Z (edits go through execCommand so undo works). Keys are handled in the capture phase in lab-hud.js.
- The coloured copy and the textarea must stay pixel-matched (same box, same font settings, `text-size-adjust:none`, no italics). `tests/editor_test.py` taps and clicks real characters on desktop and phone sizes and checks the caret lands on them, and it blocks the deploy.
- Scrollbars are styled site-wide in `style.css` (thin, lime thumb). Don't add default-looking scroll areas.

## Campaigns
- Read `.github/social/CAMPAIGNS.md` before planning one. The HUD art generator is in `.github/social/hud/`.
