"""Test cases for every TypeScript Lab challenge (used by tests/ts_lab_test.py).

Each challenge in source/lab/ts-challenges.js needs an entry here, or the tests fail on purpose.
  passes: full solutions that must pass, with the badge they should earn
          ("JUNIOR FIX", "SENIOR BADGE", or "CLEAN FIX" for challenges with one tier)
  fails:  realistic wrong fixes that must NOT pass (the starter code is always tested too)
  quiz:   index of the right follow-up answer
"""

CASES = {
"unknown-signal": {
    "passes": [
        ("JUNIOR FIX", """type Signal = { callsign: string; strength: number };

function parseSignal(raw: string): Signal | null {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (typeof data === 'object' && data !== null && 'callsign' in data && 'strength' in data
      && typeof data.callsign === 'string' && typeof data.strength === 'number') {
    return { callsign: data.callsign.toUpperCase(), strength: data.strength };
  }
  return null;
}"""),
        ("SENIOR BADGE", """type Signal = { callsign: string; strength: number };

function isSignal(value: unknown): value is Signal {
  return typeof value === 'object' && value !== null
    && 'callsign' in value && typeof value.callsign === 'string'
    && 'strength' in value && typeof value.strength === 'number';
}

function parseSignal(raw: string): Signal | null {
  try {
    const data: unknown = JSON.parse(raw);
    return isSignal(data) ? { callsign: data.callsign.toUpperCase(), strength: data.strength } : null;
  } catch {
    return null;
  }
}"""),
    ],
    "fails": [
        ("implicit any from JSON.parse", """type Signal = { callsign: string; strength: number };
function parseSignal(raw: string): Signal | null {
  try {
    const data = JSON.parse(raw);
    if (typeof data?.callsign !== 'string' || typeof data?.strength !== 'number') return null;
    return { callsign: data.callsign.toUpperCase(), strength: data.strength };
  } catch { return null; }
}"""),
        ("cast instead of checking", """type Signal = { callsign: string; strength: number };
function parseSignal(raw: string): Signal | null {
  try {
    const data = JSON.parse(raw) as Signal;
    return { callsign: data.callsign.toUpperCase(), strength: data.strength };
  } catch { return null; }
}"""),
        ("no try/catch", """type Signal = { callsign: string; strength: number };
function parseSignal(raw: string): Signal | null {
  const data: unknown = JSON.parse(raw);
  if (typeof data === 'object' && data !== null && 'callsign' in data && 'strength' in data
      && typeof data.callsign === 'string' && typeof data.strength === 'number') {
    return { callsign: data.callsign.toUpperCase(), strength: data.strength };
  }
  return null;
}"""),
        ("forgets to check strength", """type Signal = { callsign: string; strength: number };
function parseSignal(raw: string): Signal | null {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (typeof data === 'object' && data !== null && 'callsign' in data && typeof data.callsign === 'string') {
    return { callsign: data.callsign.toUpperCase(), strength: 0 };
  }
  return null;
}"""),
    ],
    "quiz": 1,
},
"missing-case": {
    "passes": [
        ("JUNIOR FIX", """type Alert =
  | { kind: 'hull'; damage: number }
  | { kind: 'fire'; deck: number }
  | { kind: 'intruder'; count: number };

function describe(alert: Alert): string {
  switch (alert.kind) {
    case 'hull':
      return `Hull damage: ${alert.damage}%`;
    case 'fire':
      return `Fire on deck ${alert.deck}`;
    case 'intruder':
      return `Intruders detected: ${alert.count}`;
  }
}"""),
        ("SENIOR BADGE", """type Alert =
  | { kind: 'hull'; damage: number }
  | { kind: 'fire'; deck: number }
  | { kind: 'intruder'; count: number };

function describe(alert: Alert): string {
  switch (alert.kind) {
    case 'hull':
      return `Hull damage: ${alert.damage}%`;
    case 'fire':
      return `Fire on deck ${alert.deck}`;
    case 'intruder':
      return `Intruders detected: ${alert.count}`;
    default: {
      const unhandled: never = alert;
      throw new Error('Unknown alert: ' + JSON.stringify(unhandled));
    }
  }
}"""),
    ],
    "fails": [
        ("empty fallback string", """type Alert =
  | { kind: 'hull'; damage: number }
  | { kind: 'fire'; deck: number }
  | { kind: 'intruder'; count: number };
function describe(alert: Alert): string {
  switch (alert.kind) {
    case 'hull': return `Hull damage: ${alert.damage}%`;
    case 'fire': return `Fire on deck ${alert.deck}`;
  }
  return '';
}"""),
        ("wrong wording", """type Alert =
  | { kind: 'hull'; damage: number }
  | { kind: 'fire'; deck: number }
  | { kind: 'intruder'; count: number };
function describe(alert: Alert): string {
  switch (alert.kind) {
    case 'hull': return `Hull damage: ${alert.damage}%`;
    case 'fire': return `Fire on deck ${alert.deck}`;
    case 'intruder': return `Intruders: ${alert.count}`;
  }
}"""),
    ],
    "quiz": 1,
},
"loose-lookup": {
    "passes": [
        ("CLEAN FIX", """type Ship = { name: string; speed: number; docked: boolean };

function read<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const ship: Ship = { name: 'Nova', speed: 9, docked: false };
const shipSpeed = read(ship, 'speed');"""),
    ],
    "fails": [
        ("keyof but union result", """type Ship = { name: string; speed: number; docked: boolean };
function read<T>(obj: T, key: keyof T): T[keyof T] {
  return obj[key];
}
const ship: Ship = { name: 'Nova', speed: 9, docked: false };
const shipSpeed = read(ship, 'speed');"""),
        ("any escape hatch", """type Ship = { name: string; speed: number; docked: boolean };
function read(obj: any, key: string): any {
  return obj[key];
}
const ship: Ship = { name: 'Nova', speed: 9, docked: false };
const shipSpeed = read(ship, 'speed');"""),
    ],
    "quiz": 1,
},
"overwritten-id": {
    "passes": [
        ("JUNIOR FIX", """type Crew = { id: number; name: string; role: string; deck: number };

function updateCrew(crew: Crew, patch: { name?: string; role?: string; deck?: number }): Crew {
  return { ...crew, ...patch };
}

const ava: Crew = { id: 1, name: 'Ava', role: 'Pilot', deck: 2 };"""),
        ("SENIOR BADGE", """type Crew = { id: number; name: string; role: string; deck: number };

function updateCrew(crew: Crew, patch: Partial<Omit<Crew, 'id'>>): Crew {
  return { ...crew, ...patch };
}

const ava: Crew = { id: 1, name: 'Ava', role: 'Pilot', deck: 2 };"""),
    ],
    "fails": [
        ("Partial alone lets id change", """type Crew = { id: number; name: string; role: string; deck: number };
function updateCrew(crew: Crew, patch: Partial<Crew>): Crew {
  return { ...crew, ...patch };
}
const ava: Crew = { id: 1, name: 'Ava', role: 'Pilot', deck: 2 };"""),
        ("mutates the original", """type Crew = { id: number; name: string; role: string; deck: number };
function updateCrew(crew: Crew, patch: Partial<Omit<Crew, 'id'>>): Crew {
  return Object.assign(crew, patch);
}
const ava: Crew = { id: 1, name: 'Ava', role: 'Pilot', deck: 2 };"""),
    ],
    "quiz": 1,
},
"widened-config": {
    "passes": [
        ("JUNIOR FIX", """type Channel = 'alpha' | 'beta' | 'gamma';
type Route = { channel: Channel; retries: number };

const routes = {
  dock: { channel: 'alpha', retries: 3 },
  hangar: { channel: 'beta', retries: 1 },
} as const;

function retriesFor(key: keyof typeof routes): number {
  return routes[key].retries;
}"""),
        ("SENIOR BADGE", """type Channel = 'alpha' | 'beta' | 'gamma';
type Route = { channel: Channel; retries: number };

const routes = {
  dock: { channel: 'alpha', retries: 3 },
  hangar: { channel: 'beta', retries: 1 },
} satisfies Record<string, Route>;

function retriesFor(key: keyof typeof routes): number {
  return routes[key].retries;
}"""),
    ],
    "fails": [
        ("annotation removed, literals widen", """type Channel = 'alpha' | 'beta' | 'gamma';
type Route = { channel: Channel; retries: number };
const routes = {
  dock: { channel: 'alpha', retries: 3 },
  hangar: { channel: 'beta', retries: 1 },
};
function retriesFor(key: keyof typeof routes): number {
  return routes[key].retries;
}"""),
        ("cast to a record", """type Channel = 'alpha' | 'beta' | 'gamma';
type Route = { channel: Channel; retries: number };
const routes = {
  dock: { channel: 'alpha', retries: 3 },
  hangar: { channel: 'beta', retries: 1 },
} as Record<'dock' | 'hangar', Route>;
function retriesFor(key: keyof typeof routes): number {
  return routes[key].retries;
}"""),
    ],
    "quiz": 1,
},
"forced-unwrap": {
    "passes": [
        ("CLEAN FIX", """type Pilot = { id: number; name: string; ship?: { name: string } };

const roster: Pilot[] = [
  { id: 1, name: 'Ava', ship: { name: 'Nova' } },
  { id: 2, name: 'Kai' },
];

function shipOf(id: number): string {
  return roster.find(p => p.id === id)?.ship?.name ?? 'No ship';
}"""),
        ("CLEAN FIX", """type Pilot = { id: number; name: string; ship?: { name: string } };

const roster: Pilot[] = [
  { id: 1, name: 'Ava', ship: { name: 'Nova' } },
  { id: 2, name: 'Kai' },
];

function shipOf(id: number): string {
  const pilot = roster.find(p => p.id === id);
  if (!pilot || !pilot.ship) return 'No ship';
  return pilot.ship.name;
}"""),
    ],
    "fails": [
        ("keeps one assertion", """type Pilot = { id: number; name: string; ship?: { name: string } };
const roster: Pilot[] = [
  { id: 1, name: 'Ava', ship: { name: 'Nova' } },
  { id: 2, name: 'Kai' },
];
function shipOf(id: number): string {
  const pilot = roster.find(p => p.id === id)!;
  return pilot.ship?.name ?? 'No ship';
}"""),
        ("empty string fallback", """type Pilot = { id: number; name: string; ship?: { name: string } };
const roster: Pilot[] = [
  { id: 1, name: 'Ava', ship: { name: 'Nova' } },
  { id: 2, name: 'Kai' },
];
function shipOf(id: number): string {
  return roster.find(p => p.id === id)?.ship?.name ?? '';
}"""),
    ],
    "quiz": 1,
},
"two-faced-scanner": {
    "passes": [
        ("CLEAN FIX", """function scan(input: number): number;
function scan(input: number[]): number[];
function scan(input: number | number[]): number | number[] {
  return Array.isArray(input) ? input.map(id => id * 10) : input * 10;
}

const one = scan(4);
const many = scan([1, 2]);"""),
    ],
    "fails": [
        ("generic with a cast", """function scan<T extends number | number[]>(input: T): T extends number[] ? number[] : number {
  return (Array.isArray(input) ? input.map(id => id * 10) : (input as number) * 10) as T extends number[] ? number[] : number;
}
const one = scan(4);
const many = scan([1, 2]);"""),
        ("only the array overload", """function scan(input: number[]): number[];
function scan(input: number | number[]): number | number[] {
  return Array.isArray(input) ? input.map(id => id * 10) : input * 10;
}
const many = scan([1, 2]);"""),
    ],
    "quiz": 1,
},
"sorted-sabotage": {
    "passes": [
        ("CLEAN FIX", """type Score = { pilot: string; points: number };

function topThree(scores: readonly Score[]): Score[] {
  return [...scores].sort((a, b) => b.points - a.points).slice(0, 3);
}"""),
        ("CLEAN FIX", """type Score = { pilot: string; points: number };

function topThree(scores: readonly Score[]): Score[] {
  return scores.toSorted((a, b) => b.points - a.points).slice(0, 3);
}"""),
    ],
    "fails": [
        ("copies but keeps a mutable parameter", """type Score = { pilot: string; points: number };
function topThree(scores: Score[]): Score[] {
  return [...scores].sort((a, b) => b.points - a.points).slice(0, 3);
}"""),
        ("readonly but still sorts in place", """type Score = { pilot: string; points: number };
function topThree(scores: readonly Score[]): Score[] {
  return (scores as Score[]).sort((a, b) => b.points - a.points).slice(0, 3);
}"""),
    ],
    "quiz": 1,
},
"crossed-wires": {
    "passes": [
        ("CLEAN FIX", """type Events = {
  dock: { bay: number };
  launch: { ship: string; countdown: number };
  alert: { level: 'low' | 'high' };
};

const handlers: { [K in keyof Events]: Array<(payload: Events[K]) => void> } = {
  dock: [], launch: [], alert: [],
};

function on<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): void {
  handlers[event].push(handler);
}

function emit<K extends keyof Events>(event: K, payload: Events[K]): void {
  handlers[event].forEach(h => h(payload));
}"""),
    ],
    "fails": [
        ("typed names, untyped payloads", """type Events = {
  dock: { bay: number };
  launch: { ship: string; countdown: number };
  alert: { level: 'low' | 'high' };
};
const handlers: Partial<Record<keyof Events, Array<(payload: unknown) => void>>> = {};
function on(event: keyof Events, handler: (payload: unknown) => void): void {
  (handlers[event] ??= []).push(handler);
}
function emit(event: keyof Events, payload: unknown): void {
  (handlers[event] ?? []).forEach(h => h(payload));
}"""),
    ],
    "quiz": 1,
},
"nested-cargo": {
    "passes": [
        ("CLEAN FIX", """type Unwrap<T> = T extends Promise<infer U> ? Unwrap<U> : T;

type A = Unwrap<Promise<string>>;
type B = Unwrap<Promise<Promise<number>>>;
type C = Unwrap<boolean>;"""),
    ],
    "fails": [
        ("only one layer", """type Unwrap<T> = T extends Promise<infer U> ? U : T;
type A = Unwrap<Promise<string>>;"""),
        ("built-in Awaited", """type Unwrap<T> = Awaited<T>;
type A = Unwrap<Promise<string>>;"""),
    ],
    "quiz": 1,
},
"xmas-gift-tags": {
    "passes": [
        ("JUNIOR FIX", """function tagGift(tag: `gift-${number}`): string {
  return 'Tagged ' + tag;
}
const label = tagGift('gift-7');"""),
        ("SENIOR BADGE", """type GiftTag = `gift-${number}`;
function tagGift(tag: GiftTag): string {
  return 'Tagged ' + tag;
}
const label = tagGift('gift-7');"""),
    ],
    "fails": [
        ("prefix only", """function tagGift(tag: `gift-${string}`): string {
  return 'Tagged ' + tag;
}
const label = tagGift('gift-7');"""),
        ("runtime check only", """function tagGift(tag: string): string {
  if (!/^gift-\\d+$/.test(tag)) throw new Error('bad tag');
  return 'Tagged ' + tag;
}
const label = tagGift('gift-7');"""),
    ],
    "quiz": 1,
},
"xmas-sleigh-load": {
    "passes": [
        ("JUNIOR FIX", """function useSleighLoad() {
  let count = 0;
  const load = (gifts: number) => { count += gifts; return count; };
  return [count, load] as const;
}
const [count, load] = useSleighLoad();
const total: number = count;
load(3);"""),
        ("SENIOR BADGE", """function useSleighLoad(): [number, (gifts: number) => number] {
  let count = 0;
  const load = (gifts: number) => { count += gifts; return count; };
  return [count, load];
}
const [count, load] = useSleighLoad();
const total: number = count;
load(3);"""),
    ],
    "fails": [
        ("returns an object instead", """function useSleighLoad() {
  let count = 0;
  const load = (gifts: number) => { count += gifts; return count; };
  return { count, load };
}
const { count, load } = useSleighLoad();
const total: number = count;
load(3);"""),
        ("loose array type", """function useSleighLoad(): (number | ((gifts: number) => number))[] {
  let count = 0;
  const load = (gifts: number) => { count += gifts; return count; };
  return [count, load];
}"""),
    ],
    "quiz": 1,
},
}
