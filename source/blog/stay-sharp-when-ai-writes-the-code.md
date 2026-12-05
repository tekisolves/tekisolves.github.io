---
title: How to Stay Sharp When AI Writes Most of Your Code
seo_title: Stay Sharp When AI Writes Your Code: 10 Minutes a Day
description: AI makes us faster, but research shows it can quietly weaken the skills we need to check its work. A simple daily habit to keep your coding sharp, for free.
date: 2026-12-10
updated: 2026-12-10
devto: 2026-12-10T09:00:00Z
devto_tags: ai, react, career, webdev
image: assets/blog/stay-sharp-ai/og.png
image_alt: Card reading Stay sharp when AI writes the code, with a short React fix underneath
made: Written by Claude (AI) for Teki Solves, from the author's brief and his own view on keeping skills sharp. The research figures were checked against the original Anthropic and METR papers by Claude (AI). The lab details describe the live labs as they are today. Not yet reviewed by the author.
---

I use AI to write code every day. It's genuinely good at it, and I'm not going to pretend otherwise. It drafts the boring parts, explains error messages, and gets me unstuck faster than a search engine ever did.

But there's a quiet cost that's easy to miss. You can read code an AI wrote, nod along, ship it, and still not be able to explain *why* it works. Most days that doesn't matter. Then one day it does: a bug in production that the AI keeps "fixing" the wrong way, a code review where someone asks a simple question, or an interview where there's no AI in the room at all.

This post is about keeping the skill underneath the tool. Not instead of AI, alongside it.

## What the research actually says

Two studies are worth knowing about, because they measure this properly instead of guessing.

In January 2026, researchers at Anthropic ran a randomised controlled trial with developers learning a Python library they hadn't used before. Half could use an AI assistant, half coded by hand. The AI group finished slightly faster, but the difference wasn't statistically significant. On a quiz straight afterwards, though, the AI group averaged 50% and the hand-coding group 67%. That's a 17% gap, and the biggest gap was on **debugging** questions.

The detail I find most useful is this one: how people used the AI mattered. The developers who asked follow-up questions and used the assistant to understand the code kept far more than the ones who let it write and debug for them.

The second study is from METR in 2025. Experienced open-source developers worked on real issues in projects they knew well, with and without AI tools. Before starting, they expected AI to make them 24% faster. Afterwards, they believed it had made them about 20% faster. When the timings were measured, they had actually been 19% *slower*.

Put those together and you get an uncomfortable picture: the feeling of progress isn't the same as progress, and the skill most at risk is the one you need most when AI gets something wrong.

## The skill that matters more now, not less

When AI writes more of the code, your job shifts towards reading it, checking it and fixing it. And the bugs that slip through aren't the obvious ones. The obvious ones throw an error and the AI fixes them in seconds.

The dangerous ones look fine. In React, they're the classics:

- A button that should add 3 but only adds 1, because three `setCount(count + 1)` calls all read the same value.
- A list that never updates, because something called `push` on state and handed React the same array back.
- A timer frozen at 1, because an effect captured a value once and never saw it change.

No error, no crash, just wrong. Interviewers love these bugs for exactly that reason: you can't fix them by pattern-matching. You have to understand how React thinks.

## A small habit that works: 10 minutes, no AI

You don't need a course or a weekend project to stay sharp. You need short, regular practice on exactly this kind of bug, with your own hands on the keyboard. Here's the routine I'd suggest:

1. **Pick one small broken component.** Ten minutes, no more.
2. **Turn the AI off.** Read the code and predict what's wrong before you touch anything.
3. **Say the why out loud** in one sentence. If you can't, that's the gap, and now you know where it is.
4. **Fix it by hand** and run the checks.
5. **Then use AI the way the research suggests:** ask it follow-up questions. Why is the updater form safer? What would break if this ran twice? Use it to deepen the understanding, not to skip it.

That last step is the important one. AI is a brilliant study partner when you've done the thinking first.

## The labs, built for exactly this

That's why we built the Labs at Teki Solves. They're free, there's no sign-up, and they work on a phone, so you can do one on the bus.

The **[React Lab](react-interview-lab/)** has ten real interview bugs, including all three above, plus effects that never stop, keys that lose state, slow requests that overwrite fast ones and React 19's `useOptimistic`. The **[TypeScript Lab](typescript-interview-lab/)** has ten more, with the real TypeScript compiler running in your browser: unchecked JSON, a `!` that lies, a switch that misses a case.

Each challenge is a small broken component. You edit the code, run it, and the checks tell you straight away whether you've fixed it. There are hints when you're stuck and a "senior" badge when you use the fix interviewers are hoping for. You can paste if you really want to, but it costs you some XP, which is a gentle nudge to type the fix yourself. That's the whole point: the practice is in your hands, not in your clipboard.

If you prepare for interviews, they'll help. If you just want to keep your edge while the tools get better every month, they'll help with that too.

## Use the tools. Keep the skill.

AI isn't going anywhere, and it shouldn't. But the developers who'll do best with it are the ones who can still tell when it's wrong, and say why. That skill doesn't stay sharp on its own. Ten minutes a day keeps it there.

Pick one bug from the **[Labs](labs/)** today and fix it without help. You'll know within a minute whether you're as sharp as you think.

## Sources

- Judy Hanwen Shen and Alex Tamkin, *How AI Impacts Skill Formation*, Anthropic, January 2026. [Paper](https://arxiv.org/abs/2601.20245) and [summary](https://www.anthropic.com/research/AI-assistance-coding-skills).
- Joel Becker, Nate Rush, Elizabeth Barnes and David Rein, *Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity*, METR, July 2025. [Paper](https://arxiv.org/abs/2507.09089) and [summary](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/).
