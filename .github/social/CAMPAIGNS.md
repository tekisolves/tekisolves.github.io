# Running a campaign (playbook)

First run: "fix the bug", 7-20 Dec 2026, React Lab then TypeScript Lab. Repeat it this way.

## Shape
- One goal, one link, 1-2 weeks. Example: get developers into the free lab; the guide is the soft next step, never an ad.
- One message in different forms: a HUD clip (reel/short), a code card, and a recap card. Three or four posts a week per platform, never the same text twice.
- Every link carries tracking. Buffer adds `utm_*` itself; for Metricool and X, add `utm_campaign=<name>` where the link has room.

## Art (house style)
- Use the bug-tracker HUD in `.github/social/hud/`: colour-coded code, a reticle that locks onto the bug, SPOT, WHY, FIX, PASS steps, XP and a badge. Calm pacing (about 3 seconds per step, no flashing).
- Code, fixes and check names must be the lab's own, and each fix must pass `tests/lab_cases.py` or `tests/ts_lab_cases.py`. The `honest:` line says it is an animated walkthrough.
- Clips are 1080x1920, 24fps, about 19 seconds. Cards are 1080x1350.

## Where it goes, and the limits
- Buffer (merged briefs in `content/social/`): Instagram, Facebook, YouTube. 10 queued per channel, so the engine queues 7 days ahead and tops up daily.
- Metricool (Claude schedules, then lists them in `metricool.json`): Bluesky (300 characters, link counts), TikTok (clips), Pinterest (needs the right board). 20 published a month, resets on the 1st.
- X: Khaya posts by hand. Claude gives him the texts.
- Facebook: at most 2 link posts a month. When they're used, say the link is "in the Page intro" and set the Page intro to the campaign link.
- Instagram: no clickable links. Say "link in bio". The bio link can only be changed in the Instagram mobile app, so Khaya does that.
- YouTube: no `<` or `>` in the title or description (Buffer rejects it). Write code like `=>` in words. The brand check catches this.

## Checklist
1. Before launch: the link works, the Page intro and the bio point to it, and the Gumroad content page links back to it.
2. Build the briefs and art, run `engine.py check` (0 failing), then open a PR. Khaya merges, which is the approval.
3. After the merge: check the "Social posts" run, schedule Metricool, and give Khaya the X texts.
4. Mid-campaign (Friday): lab visits, Gumroad views and sales by source. Keep what works.
5. After: write the results here and update the next campaign.

## Results log
- Fix the bug, week 1 (7-13 Dec 2026, React Lab): results due Fri 11 Dec.
