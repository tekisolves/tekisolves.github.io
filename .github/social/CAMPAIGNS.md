# Running a campaign (playbook)

First run: "fix the bug", 7-20 Dec 2026, React Lab then TypeScript Lab. Repeat it this way.

## Shape
- One goal, one link, 1-2 weeks. Example: get developers into the free lab; the guide is the soft next step, never an ad.
- One message in different forms: a HUD clip (reel/short), a code card, a recap card and a meme. Three or four posts a week per platform, never the same text twice.
- Every link carries tracking. Buffer adds `utm_*` itself; for Metricool and X, add `utm_campaign=<name>` where the link has room.

## Art (house style)
- Use the bug-tracker HUD in `.github/social/hud/`: colour-coded code, a reticle that locks onto the bug, SPOT, WHY, FIX, PASS steps, XP and a badge. Calm pacing (about 3 seconds per step, no flashing).
- Code, fixes and check names must be the lab's own, and each fix must pass `tests/lab_cases.py` or `tests/ts_lab_cases.py`. The `honest:` line says it is an animated walkthrough.
- Clips are 1080x1920, 24fps, about 19 seconds. Cards are 1080x1350.
- Cast: off. The owner stopped featuring Byte and Sir Segfault in posts and product art on 6 Dec 2026, because the characters aren't finished. `hud.html` hides them unless a spec sets `"cast": true`, and cards only draw them if a spec lists `chars`. Don't turn them back on until he says so.

## Memes (what the owner actually laughs at, 5 Dec 2026)
- First try (our characters acting out TikTok trends with explained captions) was rejected as corny. What works: a real, classic meme image people already know, a joke you get in one second, very few words, and never explaining the joke.
- Relatable beats clever. Humour from everyday life (an interview going wrong) lands better than inside jokes or tech puns.
- Keep it clean: a small TEKI / SOLVES mark only, like meme pages do. No ad frame. The lab link goes in the caption or a one-second end card.
- Video edit that works: hold, question, a beat of awkward silence, then a hard cut with a snap zoom and a deep boom (made from scratch, so it's free). Example: `hud/memes/usememo/make.py`.
- Facebook: no "tag a friend" lines (Meta treats it as engagement bait).
- Humour helps attention and liking (Eisend 2009), but jokes that make people feel bad hurt the brand (Warren and McGraw 2016): laugh with the reader, never at them.

## Where it goes, and the limits
- Buffer (merged briefs in `content/social/`): Instagram, Facebook, YouTube. 10 queued per channel, so the engine queues 7 days ahead and tops up daily.
- Metricool (Claude schedules, then lists them in `metricool.json`): Bluesky (300 characters, link counts), TikTok (clips), Pinterest (needs the right board). 20 published a month, resets on the 1st.
- X: The owner posts by hand. Claude gives him the texts.
- Facebook: at most 2 link posts a month. When they're used, say the link is "in the Page intro" and set the Page intro to the campaign link.
- Instagram: no clickable links. Say "link in bio". The bio link can only be changed in the Instagram mobile app, so the owner does that.
- YouTube: no `<` or `>` in the title or description (Buffer rejects it). Write code like `=>` in words. The brand check catches this.

## Checklist
1. Before launch: the link works, the Page intro and the bio point to it, and the Gumroad content page links back to it.
2. Build the briefs and art, run `engine.py check` (0 failing), then open a PR. The owner merges, which is the approval.
3. After the merge: check the "Social posts" run, schedule Metricool, and give the owner the X texts.
4. Mid-campaign (Friday): lab visits, Gumroad views and sales by source. Keep what works.
5. After: write the results here and update the next campaign.

## What the data says (9 Dec 2026)
- Visitors are developers preparing for interviews, mostly on desktop (about 84%), from Ireland and the US. The labs are the top pages.
- Facebook is the only social channel sending visits (all to /labs/). Instagram reels get views but no clicks. dev.to sent nothing yet, despite 1,600 followers.
- Best post so far: the Triple Tap reel (179 views); 58% swiped away in the first 3 seconds, so show the broken result first.
- Mentoring angle (from a career coach, 6 Dec): pitch the labs to mentors, bootcamps, societies and careers teams as something people practise with.

## Bug reel v2 (28 Dec 2026, use this for new reels)
Generator: `.github/social/reel/`. Why it changed: the December clips had no sound, small code (27 to 33px) and an almost empty panel in the first second.
- The bug happens inside the first second. Story first ("I tapped Cairo. Why is it snowing?"), code second.
- 3 seconds to find the line yourself, then why, fix, and the same tap again with the right result.
- One line to say in the interview, so there's a reason to save it. Then one call to action.
- Safe zone: nothing vital in the top 220px or bottom 400px.
- Real recorded instruments only (CC0 samples). Kalimba is the lead sound.
- Compare with the December reels (Instagram average about 130 views). Look at 3-second hold, saves and lab visits.

## Results log
- Fix the bug, 7-19 Dec 2026 (checked 28 Dec): Instagram's 5 reels averaged about 130 views, image posts since 30 Nov averaged about 3. YouTube's 6 December Shorts got 521 views, best was missing-case (203). Facebook had no reactions. Gumroad (29 Nov to 28 Dec): 67 product views, 0 sales. Lab visits not checked (Cloudflare was signed out).
- 7 Bugs of Christmas: the teaser went out on 13 Dec but no daily briefs were written for 19 to 25 Dec, so the bugs opened in the labs without posts.
