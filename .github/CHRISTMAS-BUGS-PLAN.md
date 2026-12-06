# The 12 Bugs of Christmas (plan, needs owner approval)

One new bug a day, 14 to 25 December 2026. Free, no sign-up, in the Lab console.

**How it runs**
- A "Christmas" level set in the Levels menu. Each bug unlocks at 06:00 Irish time on its day (checked in the browser, nothing to deploy daily). Past bugs stay open.
- Clearing all 12 gives a gold "12 Bugs" badge on the share card.
- One short social post a day through the existing engine, linking straight to that bug (`?c=`).
- Beacon data shows which bugs people finish and where they need hints.

**Draft bug list** (React and TypeScript mixed, each a real interview topic)
1. 14 Dec: Lights that never turn off (useEffect without cleanup, interval leak)
2. 15 Dec: The double-counted gifts (StrictMode double effect, non-idempotent effect)
3. 16 Dec: Santa's stale list (stale closure in an event handler)
4. 17 Dec: Wrapping paper keys (index as key, inputs swap)
5. 18 Dec: The elf with `any` (any hides a crash; use unknown and narrow)
6. 19 Dec: Naughty or nice union (non-exhaustive switch; never check)
7. 20 Dec: The sleigh that re-renders (new object prop every render; useMemo)
8. 21 Dec: Chimney race (fetch race condition; ignore stale responses)
9. 22 Dec: Optional reindeer (optional chaining vs non-null assertion)
10. 23 Dec: The frozen snowman (mutating state directly)
11. 24 Dec: Present type that lies (type assertion `as` hiding wrong data)
12. 25 Dec: The final boss (Sir Segfault in a Santa hat; a mix of three bugs)

**Needs from the owner:** a yes to the list (or swaps), and whether the 12 count toward normal XP.
**Build time:** about one session for the level set and unlock, then the 12 challenges with tests.
