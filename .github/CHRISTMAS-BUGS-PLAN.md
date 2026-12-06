# The 7 Bugs of Christmas (approved 6 Dec 2026)

One new bug a day, 19 to 25 December 2026. Free, no sign-up, inside the normal labs.

**How it works**
- Each bug has `unlock: 'YYYY-MM-DD'` and `xmas: true` in `source/lab/lab.js` or `source/lab/ts-challenges.js`. It opens at 06:00 Irish time on that day (checked in the browser, nothing to deploy). Before that it shows on the map as "Opens 19 Dec" and a direct link falls back to the next open bug. Automated tests see every bug.
- They count toward normal XP. Clearing all 7 puts a gold "7 Bugs of Christmas" badge on the share card (`lab-ds.js`).
- All topics are new: none repeats an existing challenge.

| Day | Bug | Lab | Topic |
|---|---|---|---|
| 19 Dec | X1 The Sleigh That Re-renders | React | React.memo and stable props |
| 20 Dec | X2 The Silent Bell | React | useRef vs useState |
| 21 Dec | X3 The Lost Elf | React | Context providers (React 19 form for Senior) |
| 22 Dec | X4 The Stale Wishlist | React | Copying props into state |
| 23 Dec | X5 The Gift Tag Typos | TypeScript | Template literal types |
| 24 Dec | X6 The Tangled Sleigh Load | TypeScript | Tuples vs arrays |
| 25 Dec | X7 The Final Boss | React | useReducer: immutable updates, every action handled |

**Still to do (by 15 Dec):** one social brief a day for 19 to 25 Dec in `content/social/`, linking to `?c=<id>`, in the house style from `.github/social/CAMPAIGNS.md`.
