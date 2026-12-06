/* Teki Solves TypeScript Lab: the ten challenges.
   Each one is a real TypeScript interview question turned into a bug to fix.
     starter:   the buggy code the reader starts with
     rules:     house rules checked on the reader's code (any, cast, nonNull, ignore)
     forbid:    extra things the answer may not use, as [regex source, label]
     typeTests: hidden code appended after the answer. expect 'ok' = must compile, 'error' = must be rejected
     runtime:   JavaScript run against the compiled answer. Each must return true
     show:      names whose inferred type is shown live in the "What TypeScript sees" panel
     demo:      JavaScript run live for the Output panel
     senior:    optional regex. If present, passing without it is a Junior fix
   To add a challenge: add an object here, then add its fixes to tests/ts_lab_cases.py. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TekiTsChallenges = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var lines = function (a) { return a.join('\n'); };
  var EQUAL = 'type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2) ? true : false;\ntype Expect<T extends true> = T;';

  return [
  {
    id: 'unknown-signal', num: '01', title: 'The Unknown Signal',
    topic: 'any vs unknown, and type guards',
    brief: 'Radio messages arrive as JSON text, and some are junk. Right now junk crashes the parser. Make parseSignal return null for anything that is not a valid signal, without using any.',
    starter: lines([
      'type Signal = { callsign: string; strength: number };',
      '',
      '// Messages arrive as JSON text. Some of them are junk.',
      'function parseSignal(raw: string): Signal | null {',
      '  const data: any = JSON.parse(raw);',
      '  return { callsign: data.callsign.toUpperCase(), strength: data.strength };',
      '}']),
    rules: ['any', 'cast', 'ignore'],
    show: ['parseSignal'],
    typeTests: [
      { label: 'Still returns Signal | null', expect: 'ok', code: 'const s: Signal | null = parseSignal(\'{}\');' }],
    runtime: [
      { label: 'Reads a valid signal', js: 'var s = parseSignal(\'{"callsign":"echo","strength":7}\'); return !!s && s.callsign === "ECHO" && s.strength === 7;' },
      { label: 'Wrong types give null', js: 'return parseSignal(\'{"callsign":42,"strength":"high"}\') === null;' },
      { label: 'Missing fields give null', js: 'return parseSignal(\'{"callsign":"echo"}\') === null;' },
      { label: 'Not an object gives null', js: 'return parseSignal(\'"hello"\') === null && parseSignal("null") === null && parseSignal("[1,2]") === null;' },
      { label: 'Broken JSON gives null, no crash', js: 'return parseSignal("{oops") === null;' }],
    demo: lines([
      'console.log(parseSignal(\'{"callsign":"echo","strength":7}\'));',
      'console.log(parseSignal(\'{"callsign":42}\'));',
      'console.log(parseSignal("{oops"));']),
    hints: [
      'JSON.parse can return anything: a number, null, an array, or an object with the wrong fields. Treat the result as unknown, not any.',
      'With unknown, TypeScript makes you check before you touch it: typeof data === "object" && data !== null && "callsign" in data && typeof data.callsign === "string". Wrap JSON.parse in try/catch for broken text.'],
    senior: /\)\s*:\s*[A-Za-z_$][\w$]*\s+is\s+[A-Za-z_$]/.source,
    seniorNote: 'You wrote a type guard (value is Signal), so the check is reusable and TypeScript narrows the type wherever you call it. That is what interviewers hope to see at an API boundary.',
    juniorNote: 'It works and it is safe. Interviewers often push one step further: move the checks into a type guard, function isSignal(v: unknown): v is Signal, so you can reuse it. Try it for the Senior badge.',
    quiz: { q: 'What is the real difference between any and unknown?',
      options: ['unknown is just an alias for any.',
        'any switches type checking off. unknown accepts any value but makes you check it before you use it.',
        'unknown only works with JSON.'],
      answer: 1,
      explain: 'Both accept any value. any lets you do anything with it, so mistakes reach runtime. unknown forces a check first (typeof, in, a type guard), so the compiler catches the mistake instead.' }
  },
  {
    id: 'missing-case', num: '02', title: 'The Missing Case',
    topic: 'Discriminated unions and exhaustive checks',
    brief: 'Intruder alerts fall through the switch and the compiler is complaining. Handle the intruder case so it returns "Intruders detected: 3" (with the real count), and make sure every alert gets a message.',
    starter: lines([
      'type Alert =',
      '  | { kind: \'hull\'; damage: number }',
      '  | { kind: \'fire\'; deck: number }',
      '  | { kind: \'intruder\'; count: number };',
      '',
      'function describe(alert: Alert): string {',
      '  switch (alert.kind) {',
      '    case \'hull\':',
      '      return `Hull damage: ${alert.damage}%`;',
      '    case \'fire\':',
      '      return `Fire on deck ${alert.deck}`;',
      '  }',
      '}']),
    rules: ['any', 'cast', 'ignore'],
    show: [],
    typeTests: [
      { label: 'Still returns a string for every alert', expect: 'ok', code: 'const m: string = describe({ kind: \'intruder\', count: 1 });' },
      { label: 'Rejects an alert that does not exist', expect: 'error', code: 'describe({ kind: \'flood\', deck: 2 });' }],
    runtime: [
      { label: 'Intruders: "Intruders detected: 3"', js: 'return describe({ kind: "intruder", count: 3 }) === "Intruders detected: 3";' },
      { label: 'Hull and fire still work', js: 'return describe({ kind: "hull", damage: 40 }) === "Hull damage: 40%" && describe({ kind: "fire", deck: 2 }) === "Fire on deck 2";' }],
    demo: lines([
      'console.log(describe({ kind: "hull", damage: 40 }));',
      'console.log(describe({ kind: "intruder", count: 3 }));']),
    hints: [
      'kind is the tag that tells the alerts apart. Inside case \'intruder\', TypeScript knows alert has a count.',
      'Add the missing case. For the Senior badge, add a default branch that assigns alert to a variable of type never: if someone adds a new alert kind later, the compiler points straight at this switch.'],
    senior: /default\s*:[\s\S]*\bnever\b/.source,
    seniorNote: 'The never check turns "I forgot a case" into a compile error the day someone adds a new alert kind. That exhaustiveness trick is exactly what interviewers look for with discriminated unions.',
    juniorNote: 'Fixed. Interviewers usually ask: how do you stop this happening again? Add default: { const unhandled: never = alert; ... } so a new kind fails to compile. Try it for the Senior badge.',
    quiz: { q: 'Why does "const unhandled: never = alert" in the default branch help?',
      options: ['It makes the switch run faster.',
        'If every kind is handled, alert is never there. Add a new kind and it no longer fits never, so the compiler flags the switch.',
        'It catches runtime errors from bad JSON.'],
      answer: 1,
      explain: 'After every case is handled, TypeScript narrows alert to never. When a new member is added to the union, alert in the default branch has that new type, which is not assignable to never, so you get a compile error right where the missing case is.' }
  },
  {
    id: 'loose-lookup', num: '03', title: 'The Loose Lookup',
    topic: 'Generics, keyof and indexed access types',
    brief: 'read(ship, "nmae") compiles, and read(ship, "speed") comes back as unknown. Make read generic so the key must exist on the object and the result has the right type.',
    starter: lines([
      'type Ship = { name: string; speed: number; docked: boolean };',
      '',
      'function read(obj: Record<string, unknown>, key: string): unknown {',
      '  return obj[key];',
      '}',
      '',
      'const ship: Ship = { name: \'Nova\', speed: 9, docked: false };',
      'const shipSpeed = read(ship, \'speed\');']),
    rules: ['any', 'cast', 'ignore'],
    show: ['shipSpeed'],
    typeTests: [
      { label: 'read(ship, "speed") is a number', expect: 'ok', code: 'const n: number = read(ship, \'speed\');' },
      { label: 'read(ship, "name") is a string', expect: 'ok', code: 'const s: string = read(ship, \'name\');' },
      { label: 'Rejects the typo "nmae"', expect: 'error', code: 'read(ship, \'nmae\');' },
      { label: 'Exact type, not a union', expect: 'error', code: 'const wrong: number = read(ship, \'name\');' },
      { label: 'Works with any object', expect: 'ok', code: 'const d: boolean = read({ docked: true, bay: 4 }, \'docked\');' }],
    runtime: [
      { label: 'Returns the value', js: 'return read({ speed: 9 }, "speed") === 9;' }],
    demo: 'console.log(read({ name: "Nova", speed: 9 }, "name"));',
    hints: [
      'Give read two type parameters: T for the object and K for the key. Which keys are allowed? Only the keys of T.',
      '<T, K extends keyof T>(obj: T, key: K): T[K]. T[K] is an indexed access type: "the type of property K on T".'],
    seniorNote: 'K extends keyof T plus T[K] is the textbook answer: typos fail to compile and every result is precisely typed. It is the pattern behind lodash.get, form libraries and typed APIs.',
    quiz: { q: 'In <T, K extends keyof T>(obj: T, key: K): T[K], what does T[K] mean?',
      options: ['An array of T with K items.',
        'The type of the property named K on T, for example number when K is "speed".',
        'Either T or K.'],
      answer: 1,
      explain: 'T[K] is an indexed access type. With T = Ship and K = "speed" it resolves to number, so the caller gets the exact property type instead of unknown or a union.' }
  },
  {
    id: 'overwritten-id', num: '04', title: 'The Overwritten ID',
    topic: 'Utility types: Partial, Omit and friends',
    brief: 'The edit form only sends the fields that changed, like { deck: 4 }, but updateCrew demands a whole crew member. Let patch be any subset of the fields, except id, which must never change.',
    starter: lines([
      'type Crew = { id: number; name: string; role: string; deck: number };',
      '',
      '// Apply a patch from the edit form.',
      'function updateCrew(crew: Crew, patch: Crew): Crew {',
      '  return { ...crew, ...patch };',
      '}',
      '',
      'const ava: Crew = { id: 1, name: \'Ava\', role: \'Pilot\', deck: 2 };']),
    rules: ['any', 'cast', 'ignore'],
    show: [],
    typeTests: [
      { label: 'Accepts { deck: 4 }', expect: 'ok', code: 'updateCrew(ava, { deck: 4 });' },
      { label: 'Accepts an empty patch', expect: 'ok', code: 'updateCrew(ava, {});' },
      { label: 'Accepts several fields', expect: 'ok', code: 'updateCrew(ava, { name: \'Ava K\', role: \'Captain\' });' },
      { label: 'Rejects changing the id', expect: 'error', code: 'updateCrew(ava, { id: 99 });' },
      { label: 'Rejects the wrong type', expect: 'error', code: 'updateCrew(ava, { deck: \'four\' });' },
      { label: 'Still returns a full Crew', expect: 'ok', code: 'const c: Crew = updateCrew(ava, { deck: 4 });' }],
    runtime: [
      { label: 'Applies the patch', js: 'var a = { id: 1, name: "Ava", role: "Pilot", deck: 2 }; var b = updateCrew(a, { deck: 4 }); return b.deck === 4 && b.name === "Ava" && b.id === 1;' },
      { label: 'Leaves the original alone', js: 'var a = { id: 1, name: "Ava", role: "Pilot", deck: 2 }; updateCrew(a, { deck: 4 }); return a.deck === 2;' }],
    demo: 'console.log(updateCrew({ id: 1, name: "Ava", role: "Pilot", deck: 2 }, { deck: 4 }));',
    hints: [
      'TypeScript has built-in utility types for this. One makes every field optional. Another removes fields from a type.',
      'patch: Partial<Omit<Crew, \'id\'>>. Omit removes id, Partial makes the rest optional.'],
    senior: /(Partial\s*<\s*Omit\s*<|Omit\s*<\s*Partial\s*<|Partial\s*<\s*Pick\s*<)/.source,
    seniorNote: 'Partial<Omit<Crew, \'id\'>> stays in sync with Crew forever: add a field and the patch type picks it up. Composing utility types like this is what senior TypeScript looks like.',
    juniorNote: 'It works, but a hand-written patch type drifts when Crew changes. Build it from Crew with utility types: Partial<Omit<Crew, \'id\'>>. Try it for the Senior badge.',
    quiz: { q: 'What does Partial<Omit<Crew, \'id\'>> produce?',
      options: ['Crew with every field required, including id.',
        'Crew without id, and every remaining field optional.',
        'Only the id field.'],
      answer: 1,
      explain: 'Omit<Crew, \'id\'> removes id. Partial<...> makes every remaining field optional. Together they describe "any subset of the editable fields", which is exactly a patch.' }
  },
  {
    id: 'widened-config', num: '05', title: 'The Widened Config',
    topic: 'satisfies, as const and literal types',
    brief: 'The route table is annotated as Record<string, Route>, so the keys are lost: retriesFor("hanger") compiles and crashes. Keep the shape check, but let TypeScript remember the exact keys and values.',
    starter: lines([
      'type Channel = \'alpha\' | \'beta\' | \'gamma\';',
      'type Route = { channel: Channel; retries: number };',
      '',
      'const routes: Record<string, Route> = {',
      '  dock: { channel: \'alpha\', retries: 3 },',
      '  hangar: { channel: \'beta\', retries: 1 },',
      '};',
      '',
      'function retriesFor(key: keyof typeof routes): number {',
      '  return routes[key].retries;',
      '}']),
    rules: ['any', 'cast', 'ignore'],
    show: ['routes'],
    typeTests: [
      { label: 'retriesFor("dock") compiles', expect: 'ok', code: 'retriesFor(\'dock\');' },
      { label: 'Rejects the typo "hanger"', expect: 'error', code: 'retriesFor(\'hanger\');' },
      { label: 'Remembers dock is on "alpha"', expect: 'ok', code: 'const c: \'alpha\' = routes.dock.channel;' },
      { label: 'Each route is still a Route', expect: 'ok', code: 'const r: Route = routes.hangar;' }],
    runtime: [
      { label: 'retriesFor("hangar") is 1', js: 'return retriesFor("hangar") === 1;' }],
    demo: 'console.log(retriesFor("dock"), retriesFor("hangar"));',
    hints: [
      'An annotation (const routes: X) replaces what TypeScript inferred with X. You want TypeScript to check the object against Record<string, Route> but keep its own, more precise type.',
      'Remove the annotation and write } satisfies Record<string, Route>; after the object. satisfies checks the shape without widening the type.'],
    senior: /\bsatisfies\b/.source,
    seniorNote: 'satisfies is the modern answer: the object is checked against Record<string, Route> (so a typo like \'alpah\' fails) while TypeScript keeps the exact keys and literal values.',
    juniorNote: 'as const keeps the keys and literals, but nothing checks that each route is a valid Route any more. A typo like channel: \'alpah\' would slip through. Add satisfies Record<string, Route> for the Senior badge.',
    quiz: { q: 'What is the difference between const x: T = {...} and const x = {...} satisfies T?',
      options: ['None, they are the same.',
        'Both check against T, but the annotation makes x\'s type T, while satisfies keeps the more precise inferred type.',
        'satisfies skips the check.'],
      answer: 1,
      explain: 'Both report an error if the object does not fit T. With an annotation, x becomes exactly T and the extra detail (keys, literal values) is lost. With satisfies, x keeps its inferred type, so you get the check and the precision.' }
  },
  {
    id: 'forced-unwrap', num: '06', title: 'The Forced Unwrap',
    topic: 'strictNullChecks and the non-null assertion',
    brief: 'shipOf(2) crashes because Kai has no ship, and shipOf(9) crashes because there is no pilot 9. The ! marks told TypeScript to stop worrying. Remove them and return "No ship" in both cases.',
    starter: lines([
      'type Pilot = { id: number; name: string; ship?: { name: string } };',
      '',
      'const roster: Pilot[] = [',
      '  { id: 1, name: \'Ava\', ship: { name: \'Nova\' } },',
      '  { id: 2, name: \'Kai\' },',
      '];',
      '',
      'function shipOf(id: number): string {',
      '  const pilot = roster.find(p => p.id === id)!;',
      '  return pilot.ship!.name;',
      '}']),
    rules: ['any', 'cast', 'nonNull', 'ignore'],
    show: [],
    typeTests: [
      { label: 'Still returns a string', expect: 'ok', code: 'const s: string = shipOf(1);' }],
    runtime: [
      { label: 'shipOf(1) is "Nova"', js: 'return shipOf(1) === "Nova";' },
      { label: 'No ship: "No ship"', js: 'return shipOf(2) === "No ship";' },
      { label: 'No pilot: "No ship"', js: 'return shipOf(9) === "No ship";' }],
    demo: lines(['console.log(shipOf(1));', 'console.log(shipOf(2));', 'console.log(shipOf(9));']),
    hints: [
      'roster.find(...) returns Pilot | undefined, and ship is optional. Each ! hid one of those undefined cases.',
      'Optional chaining and a fallback do it in one line: roster.find(p => p.id === id)?.ship?.name ?? \'No ship\'.'],
    seniorNote: 'No more assertions: every missing value is handled, and the compiler can prove it. Interviewers often ask when ! is acceptable. The honest answer: rarely, and only when you can prove the value exists.',
    quiz: { q: 'What does the ! in roster.find(...)! actually do at runtime?',
      options: ['It throws a clear error if the value is undefined.',
        'Nothing. It only tells the compiler "trust me, this is not null", and is removed from the output.',
        'It converts undefined to an empty object.'],
      answer: 1,
      explain: 'The non-null assertion is a type-only instruction. It disappears when TypeScript compiles to JavaScript, so if the value really is undefined you crash later, far from the cause.' }
  },
  {
    id: 'two-faced-scanner', num: '07', title: 'The Two-Faced Scanner',
    topic: 'Function overloads',
    brief: 'scan(4) and scan([1, 2]) both come back as number | number[], so every caller has to check. Callers already know what they passed in. Make scan(4) return number and scan([1, 2]) return number[], without changing what it does at runtime.',
    starter: lines([
      '// Pass one id, get one reading. Pass a list, get a list.',
      'function scan(input: number | number[]): number | number[] {',
      '  return Array.isArray(input) ? input.map(id => id * 10) : input * 10;',
      '}',
      '',
      'const one = scan(4);',
      'const many = scan([1, 2]);']),
    rules: ['any', 'cast', 'ignore'],
    show: ['one', 'many'],
    typeTests: [
      { label: 'scan(4) is a number', expect: 'ok', code: 'const a: number = scan(4);' },
      { label: 'scan([1, 2]) is number[]', expect: 'ok', code: 'const b: number[] = scan([1, 2]);' },
      { label: 'scan(4) is not an array', expect: 'error', code: 'const c: number[] = scan(4);' },
      { label: 'Rejects a string', expect: 'error', code: 'scan(\'4\');' }],
    runtime: [
      { label: 'scan(4) is 40', js: 'return scan(4) === 40;' },
      { label: 'scan([1, 2]) is [10, 20]', js: 'return JSON.stringify(scan([1, 2])) === "[10,20]";' }],
    demo: 'console.log(scan(4), scan([1, 2]));',
    hints: [
      'TypeScript lets one function have several signatures: write them above the real implementation, without bodies.',
      'function scan(input: number): number;\nfunction scan(input: number[]): number[];\nthen keep the original implementation underneath.'],
    seniorNote: 'Overload signatures give each call the precise return type while one implementation does the work. Interviewers like it when you also mention the alternative: a generic with a conditional return type, which needs a cast inside.',
    quiz: { q: 'Why isn\'t the implementation signature visible to callers when you write overloads?',
      options: ['It is a bug in TypeScript.',
        'Callers only see the overload signatures. The implementation signature just has to be compatible with all of them.',
        'Because it has a body.'],
      answer: 1,
      explain: 'With overloads, only the bodiless signatures are public. The implementation signature (number | number[]) is internal and must be general enough to cover every overload.' }
  },
  {
    id: 'sorted-sabotage', num: '08', title: 'The Sorted Sabotage',
    topic: 'readonly arrays and immutability',
    brief: 'topThree sorts the season log in place, so after one call the log is scrambled. Mark the parameter readonly so TypeScript blocks in-place changes, and return the top three without touching the original.',
    starter: lines([
      'type Score = { pilot: string; points: number };',
      '',
      'function topThree(scores: Score[]): Score[] {',
      '  return scores.sort((a, b) => b.points - a.points).slice(0, 3);',
      '}']),
    rules: ['any', 'cast', 'ignore'],
    show: [],
    typeTests: [
      { label: 'Accepts a readonly list', expect: 'ok', code: 'const frozen: readonly Score[] = [{ pilot: \'Ava\', points: 2 }];\ntopThree(frozen);' },
      { label: 'Returns a list of scores', expect: 'ok', code: 'const top = topThree([]);\nconst first: Score | undefined = top[0];' }],
    runtime: [
      { label: 'Returns the top three in order', js: 'var log = [{ pilot: "Ava", points: 20 }, { pilot: "Zed", points: 10 }, { pilot: "Kai", points: 30 }, { pilot: "Ivy", points: 5 }]; return topThree(log).map(function (s) { return s.pilot; }).join() === "Kai,Ava,Zed";' },
      { label: 'Leaves the log in its original order', js: 'var log = [{ pilot: "Ava", points: 20 }, { pilot: "Zed", points: 10 }, { pilot: "Kai", points: 30 }, { pilot: "Ivy", points: 5 }]; topThree(log); return log.map(function (s) { return s.pilot; }).join() === "Ava,Zed,Kai,Ivy";' }],
    demo: lines([
      'const log = [{ pilot: "Ava", points: 20 }, { pilot: "Zed", points: 10 }, { pilot: "Kai", points: 30 }];',
      'console.log("top:", topThree(log).map(s => s.pilot).join(", "));',
      'console.log("log after:", log.map(s => s.pilot).join(", "));']),
    hints: [
      'sort() changes the array you call it on. Change the parameter to readonly Score[] and see what the compiler says about sort.',
      'Copy before sorting: [...scores].sort(...), or use scores.toSorted(...), which returns a new array.'],
    seniorNote: 'readonly in the signature is a promise to every caller: "I won\'t change your array", and the compiler enforces it. toSorted and the spread copy keep the function pure.',
    quiz: { q: 'What does readonly Score[] guarantee?',
      options: ['The array is frozen at runtime.',
        'The compiler stops you calling mutating methods like push and sort through that reference. It does nothing at runtime.',
        'Each Score object becomes immutable too.'],
      answer: 1,
      explain: 'readonly is a compile-time check on that reference: push, sort and assignment by index are not allowed. It does not freeze anything at runtime, and it is shallow: the objects inside can still change.' }
  },
  {
    id: 'crossed-wires', num: '09', title: 'The Crossed Wires',
    topic: 'A typed event emitter: generics and mapped types',
    brief: 'on("dokc", ...) compiles, and emit("dock", { bay: "three" }) compiles too. Use the Events map so event names and payloads are checked, and handlers get the right payload type. No any.',
    starter: lines([
      'type Events = {',
      '  dock: { bay: number };',
      '  launch: { ship: string; countdown: number };',
      '  alert: { level: \'low\' | \'high\' };',
      '};',
      '',
      'type Handler = (payload: any) => void;',
      'const handlers: Record<string, Handler[]> = {};',
      '',
      'function on(event: string, handler: Handler): void {',
      '  (handlers[event] ??= []).push(handler);',
      '}',
      '',
      'function emit(event: string, payload: unknown): void {',
      '  (handlers[event] ?? []).forEach(h => h(payload));',
      '}']),
    rules: ['any', 'cast', 'ignore'],
    show: [],
    typeTests: [
      { label: 'Handlers get the right payload', expect: 'ok', code: 'on(\'dock\', p => { const bay: number = p.bay; });' },
      { label: 'Rejects the event "dokc"', expect: 'error', code: 'on(\'dokc\', () => {});' },
      { label: 'Rejects a bad payload', expect: 'error', code: 'emit(\'dock\', { bay: \'three\' });' },
      { label: 'Accepts a good payload', expect: 'ok', code: 'emit(\'launch\', { ship: \'Nova\', countdown: 3 });' },
      { label: 'Knows level is \'low\' | \'high\'', expect: 'error', code: 'emit(\'alert\', { level: \'medium\' });' },
      { label: 'Handler payload is not any', expect: 'error', code: 'on(\'alert\', p => { const n: number = p.level; });' }],
    runtime: [
      { label: 'emit calls the matching handler', js: 'var got = null; on("dock", function (p) { got = p; }); emit("dock", { bay: 3 }); return !!got && got.bay === 3;' },
      { label: 'Other events don\'t trigger it', js: 'var calls = 0; on("dock", function () { calls++; }); emit("launch", { ship: "Nova", countdown: 3 }); return calls === 0;' }],
    demo: lines([
      'on("dock", p => console.log("docking at bay", p.bay));',
      'emit("dock", { bay: 3 });']),
    hints: [
      'Make on and emit generic over the event name: <K extends keyof Events>. Then the payload type is Events[K].',
      'Store handlers per event: const handlers: { [K in keyof Events]: Array<(payload: Events[K]) => void> } = { dock: [], launch: [], alert: [] }; then on<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void) can push straight into handlers[event].'],
    seniorNote: 'One Events map now drives everything: valid names, payload checks and handler types. A typed event emitter is one of the most common live TypeScript tasks, and the mapped type for the handler store is the part people get stuck on.',
    quiz: { q: 'In emit<K extends keyof Events>(event: K, payload: Events[K]), why does emit("dock", { bay: "three" }) fail?',
      options: ['Because "dock" is not a string.',
        'K is inferred as "dock", so payload must be Events["dock"], which is { bay: number }.',
        'Because emit returns void.'],
      answer: 1,
      explain: 'TypeScript infers K from the first argument. Once K is "dock", the second parameter becomes Events["dock"], so a string bay is rejected. The event name drives the payload type.' }
  },
  {
    id: 'nested-cargo', num: '10', title: 'The Nested Cargo',
    topic: 'Conditional types and infer',
    brief: 'Cargo arrives wrapped in Promises, sometimes Promises inside Promises. Write Unwrap<T> so it peels off every Promise layer and leaves anything else alone. Don\'t use the built-in Awaited.',
    starter: lines([
      '// Unwrap<T> should give the type inside, however deep.',
      'type Unwrap<T> = T;',
      '',
      'type A = Unwrap<Promise<string>>;           // should be string',
      'type B = Unwrap<Promise<Promise<number>>>;  // should be number',
      'type C = Unwrap<boolean>;                   // should stay boolean']),
    rules: ['any', 'cast', 'ignore'],
    forbid: [[/\bAwaited\b/.source, 'Doesn\'t use the built-in Awaited']],
    prelude: EQUAL,
    show: ['A', 'B', 'C'],
    typeTests: [
      { label: 'Promise<string> becomes string', expect: 'ok', code: 'type T1 = Expect<Equal<Unwrap<Promise<string>>, string>>;' },
      { label: 'Two layers become number', expect: 'ok', code: 'type T2 = Expect<Equal<Unwrap<Promise<Promise<number>>>, number>>;' },
      { label: 'Three layers deep still works', expect: 'ok', code: 'type T3 = Expect<Equal<Unwrap<Promise<Promise<Promise<\'deep\'>>>>, \'deep\'>>;' },
      { label: 'Non-promises stay the same', expect: 'ok', code: 'type T4 = Expect<Equal<Unwrap<boolean>, boolean>>;' },
      { label: 'Unions inside stay unions', expect: 'ok', code: 'type T5 = Expect<Equal<Unwrap<Promise<string | number>>, string | number>>;' }],
    runtime: [],
    hints: [
      'A conditional type asks a question about T: T extends Promise<...> ? yes : no. infer lets you name the type inside.',
      'type Unwrap<T> = T extends Promise<infer U> ? Unwrap<U> : T; The recursion handles any number of layers.'],
    seniorNote: 'Conditional types with infer, plus recursion: this is exactly how the built-in Awaited works. Interviewers use it to separate people who use utility types from people who can write them.',
    quiz: { q: 'In T extends Promise<infer U> ? U : T, what does infer U do?',
      options: ['It creates a runtime variable called U.',
        'It captures the type inside the Promise so the true branch can use it.',
        'It forces T to be a Promise.'],
      answer: 1,
      explain: 'infer declares a type variable inside the condition. If T matches Promise<something>, U becomes that something and is available in the true branch. Nothing happens at runtime.' }
  },

  /* ---------- 7 Bugs of Christmas (TypeScript days). Each unlocks at 06:00 Irish time on its date. ---------- */
  {
    id: 'xmas-gift-tags', num: 'X5', title: 'The Gift Tag Typos', unlock: '2026-12-23', xmas: true,
    topic: 'Template literal types',
    brief: 'Every gift tag must look like gift-<number>, for example gift-42. Right now tagGift("gfit-8") compiles and a present goes missing. Make the compiler reject any tag that is not gift- followed by a number.',
    starter: lines([
      '// Every gift tag looks like gift-<number>, for example gift-42.',
      'function tagGift(tag: string): string {',
      '  return \'Tagged \' + tag;',
      '}',
      '',
      'const label = tagGift(\'gift-7\');']),
    rules: ['any', 'cast', 'ignore'],
    show: ['tagGift'],
    typeTests: [
      { label: 'Accepts gift-7', expect: 'ok', code: 'tagGift(\'gift-7\');' },
      { label: 'Rejects the typo gfit-8', expect: 'error', code: 'tagGift(\'gfit-8\');' },
      { label: 'Rejects gift-abc', expect: 'error', code: 'tagGift(\'gift-abc\');' },
      { label: 'Rejects a plain string', expect: 'error', code: 'const s: string = \'gift-1\';\ntagGift(s);' },
      { label: 'Accepts a built tag', expect: 'ok', code: 'const n: number = 12;\ntagGift(`gift-${n}`);' }],
    runtime: [
      { label: 'Still tags the gift', js: 'return tagGift("gift-7") === "Tagged gift-7";' }],
    demo: 'console.log(tagGift("gift-7"));',
    hints: [
      'string accepts any text at all. TypeScript can describe the shape of a string, the same way a template literal builds one.',
      'type GiftTag = `gift-${number}`; then tag: GiftTag. ${number} only matches digits, so "gift-abc" fails.'],
    senior: /type\s+[A-Za-z_$][\w$]*\s*=\s*`[^`]*\$\{\s*number\s*\}/.source,
    seniorNote: 'A named template literal type: one place to change the rule, and every function that takes a tag shares it. This is how typed routes, CSS units and event names are built.',
    juniorNote: 'It works. Give the pattern a name, type GiftTag = `gift-${number}`, so other functions can reuse it. Try it for the Senior badge.',
    quiz: { q: 'What does the type `gift-${number}` accept?',
      options: ['Any string that starts with gift.',
        'Strings like gift-7 or gift-42: the text gift- followed by something that reads as a number.',
        'Only the number part, as a number.'],
      answer: 1,
      explain: 'Template literal types describe a pattern. ${number} matches text that parses as a number, so gift-7 passes and gift-abc or gfit-8 are rejected at compile time.' }
  },
  {
    id: 'xmas-sleigh-load', num: 'X6', title: 'The Tangled Sleigh Load', unlock: '2026-12-24', xmas: true,
    topic: 'Tuples vs arrays',
    brief: 'useSleighLoad returns the load and a function to add gifts, like useState does. But after destructuring, count is "number or function" and load cannot be called. Make each slot keep its own type.',
    starter: lines([
      'function useSleighLoad() {',
      '  let count = 0;',
      '  const load = (gifts: number) => { count += gifts; return count; };',
      '  return [count, load];',
      '}',
      '',
      'const [count, load] = useSleighLoad();',
      'const total: number = count;',
      'load(3);']),
    rules: ['any', 'cast', 'ignore'],
    show: ['count', 'load'],
    typeTests: [
      { label: 'First slot is a number', expect: 'ok', code: 'const [a] = useSleighLoad();\nconst n: number = a;' },
      { label: 'Second slot is callable', expect: 'ok', code: 'const [, add] = useSleighLoad();\nconst m: number = add(2);' },
      { label: 'Rejects add("3")', expect: 'error', code: 'const [, add2] = useSleighLoad();\nadd2(\'3\');' },
      { label: 'Rejects calling the count', expect: 'error', code: 'const [c] = useSleighLoad();\nc(1);' }],
    runtime: [
      { label: 'Returns the count and a loader', js: 'var r = useSleighLoad(); return r[0] === 0 && typeof r[1] === "function" && r[1](3) === 3;' }],
    demo: lines([
      'const [start, add] = useSleighLoad();',
      'console.log(start, add(5));']),
    hints: [
      'Hover the return value: TypeScript reads [count, load] as an array where every item could be a number or a function. You want a fixed-length list with a type for each slot.',
      'That is a tuple. Annotate the return type, (): [number, (gifts: number) => number], or end with return [count, load] as const.'],
    senior: /\)\s*:\s*(readonly\s+)?\[\s*number\s*,/.source,
    seniorNote: 'An explicit tuple return type documents the contract and catches mistakes inside the function too. It is exactly how useState is typed.',
    juniorNote: 'as const works. Writing the return type, (): [number, (gifts: number) => number], states the contract and checks the inside of the function as well. Try it for the Senior badge.',
    quiz: { q: 'Why did TypeScript treat [count, load] as (number | function)[]?',
      options: ['Arrays can only hold one type.',
        'Array literals are inferred as arrays, not tuples, so every slot gets the union of all the item types.',
        'Destructuring always loses types.'],
      answer: 1,
      explain: 'TypeScript assumes an array literal can grow, so it infers T[] with T as the union of the items. A tuple type or as const keeps the length and the type of each position.' }

  }];
});
