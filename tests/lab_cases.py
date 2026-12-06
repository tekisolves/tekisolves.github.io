"""Test cases for every React Lab challenge (used by tests/lab_test.py).

Each challenge in source/lab/lab.js needs an entry here, or the tests fail on purpose.
  passes: full solutions that must pass, with the badge they should earn
          ("JUNIOR FIX", "SENIOR BADGE", or "CLEAN FIX" for challenges with one tier)
  fails:  realistic wrong fixes that must NOT pass (the starter code is always tested too)
  quiz:   index of the right follow-up answer
"""

CASES = {
"triple-tap": {
    "passes": [
        ("JUNIOR FIX", """function ShieldCharger() {
  const [charge, setCharge] = useState(0);
  function boost() { setCharge(charge + 3); }
  return (<div className="panel"><div className="big">{charge} / 12</div><button onClick={boost}>Boost +3</button></div>);
}"""),
        ("SENIOR BADGE", """function ShieldCharger() {
  const [charge, setCharge] = useState(0);
  function boost() {
    setCharge(prev => prev + 1);
    setCharge(prev => prev + 1);
    setCharge(prev => prev + 1);
  }
  return (<div className="panel"><div className="big">{charge} / 12</div><button onClick={boost}>Boost +3</button></div>);
}"""),
    ],
    "fails": [
        ("adds 2", """function ShieldCharger() {
  const [charge, setCharge] = useState(0);
  return (<div className="panel"><div className="big">{charge}</div><button onClick={() => setCharge(c => c + 2)}>Boost</button></div>);
}"""),
        ("no button", """function ShieldCharger() {
  const [charge] = useState(0);
  return <div className="panel"><div className="big">{charge}</div></div>;
}"""),
    ],
    "quiz": 1,
},
"frozen-clock": {
    "passes": [
        ("JUNIOR FIX", """function Uptime() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => { setSeconds(seconds + 1); }, TICK);
    return () => clearInterval(id);
  }, [seconds]);
  return <div className="panel"><div className="big">{seconds}s</div></div>;
}"""),
        ("SENIOR BADGE", """function Uptime() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => { setSeconds(s => s + 1); }, TICK);
    return () => clearInterval(id);
  }, []);
  return <div className="panel"><div className="big">{seconds}s</div></div>;
}"""),
    ],
    "fails": [
        ("counts but never clears its timer", """function Uptime() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    setInterval(() => { setSeconds(s => s + 1); }, TICK);
  }, []);
  return <div className="panel"><div className="big">{seconds}s</div></div>;
}"""),
    ],
    "quiz": 1,
},
"ghost-listener": {
    "passes": [
        ("CLEAN FIX", """function RadarPanel() {
  const [pings, setPings] = useState(0);
  useEffect(() => {
    return radar.subscribe(() => { setPings(p => p + 1); });
  }, []);
  return <div className="panel"><div className="big">{pings}</div></div>;
}"""),
        ("CLEAN FIX", """function RadarPanel() {
  const [pings, setPings] = useState(0);
  useEffect(() => {
    const off = radar.subscribe(() => setPings(p => p + 1));
    return () => off();
  }, []);
  return <div className="panel"><div className="big">{pings}</div></div>;
}"""),
    ],
    "fails": [
        ("empty cleanup", """function RadarPanel() {
  const [pings, setPings] = useState(0);
  useEffect(() => {
    radar.subscribe(() => setPings(p => p + 1));
    return () => {};
  }, []);
  return <div className="panel"><div className="big">{pings}</div></div>;
}"""),
    ],
    "quiz": 1,
},
"squad-keys": {
    "passes": [
        ("SENIOR BADGE", """function Squad() {
  const [players, setPlayers] = useState(START);
  function addRookie() { setPlayers([{ id: nextId(), name: 'Rookie' }, ...players]); }
  return (<div className="panel"><button onClick={addRookie}>Add rookie to top</button>
    <ul className="list">{players.map(p => (<li key={p.id}><span>{p.name}</span><input placeholder="Role" /></li>))}</ul></div>);
}"""),
    ],
    "fails": [
        ("random keys", """function Squad() {
  const [players, setPlayers] = useState(START);
  function addRookie() { setPlayers([{ id: nextId(), name: 'Rookie' }, ...players]); }
  return (<div className="panel"><button onClick={addRookie}>Add rookie to top</button>
    <ul className="list">{players.map(p => (<li key={Math.random()}><span>{p.name}</span><input placeholder="Role" /></li>))}</ul></div>);
}"""),
    ],
    "quiz": 1,
},
"overheating-engine": {
    "passes": [
        ("JUNIOR FIX", """function Engine() {
  const [mode, setMode] = useState('eco');
  const [starts, setStarts] = useState(0);
  const settings = useMemo(() => ({ mode, power: mode === 'eco' ? 40 : 90 }), [mode]);
  useEffect(() => { setStarts(engine.start(settings)); }, [settings]);
  return (<div className="panel"><span className="label">Engine: {settings.mode}</span><div className="big">{settings.power}%</div>
    <button onClick={() => setMode(m => (m === 'eco' ? 'boost' : 'eco'))}>Switch mode</button></div>);
}"""),
        ("SENIOR BADGE", """function Engine() {
  const [mode, setMode] = useState('eco');
  const [starts, setStarts] = useState(0);
  const power = mode === 'eco' ? 40 : 90;
  useEffect(() => {
    setStarts(engine.start({ mode, power: mode === 'eco' ? 40 : 90 }));
  }, [mode]);
  return (<div className="panel"><span className="label">Engine: {mode}</span><div className="big">{power}%</div>
    <button onClick={() => setMode(m => (m === 'eco' ? 'boost' : 'eco'))}>Switch mode</button></div>);
}"""),
    ],
    "fails": [
        ("no dependency array at all", """function Engine() {
  const [mode, setMode] = useState('eco');
  const [starts, setStarts] = useState(0);
  useEffect(() => { setStarts(engine.start({ mode })); });
  return (<div className="panel"><span className="label">Engine: {mode}</span><div className="big">{starts}</div>
    <button onClick={() => setMode(m => (m === 'eco' ? 'boost' : 'eco'))}>Switch mode</button></div>);
}"""),
        ("empty array: never restarts on switch", """function Engine() {
  const [mode, setMode] = useState('eco');
  const [starts, setStarts] = useState(0);
  useEffect(() => { setStarts(engine.start({ mode })); }, []);
  return (<div className="panel"><span className="label">Engine: {mode}</span><div className="big">{starts}</div>
    <button onClick={() => setMode(m => (m === 'eco' ? 'boost' : 'eco'))}>Switch mode</button></div>);
}"""),
    ],
    "quiz": 1,
},
"callsign": {
    "passes": [
        ("CLEAN FIX", """function Callsign() {
  const [name, setName] = useState('');
  return (<div className="panel">
    <input aria-label="Callsign" value={name} onChange={e => setName(e.target.value.toUpperCase())} />
    <div className="big">{name || 'NONE'}</div>
    <button onClick={() => setName('')}>Clear</button></div>);
}"""),
    ],
    "fails": [
        ("no capitals", """function Callsign() {
  const [name, setName] = useState('');
  return (<div className="panel">
    <input aria-label="Callsign" value={name} onChange={e => setName(e.target.value)} />
    <div className="big">{name || 'NONE'}</div>
    <button onClick={() => setName('')}>Clear</button></div>);
}"""),
        ("uncontrolled: Clear can't empty the box", """function Callsign() {
  const [name, setName] = useState('');
  return (<div className="panel">
    <input aria-label="Callsign" defaultValue={name} onChange={e => setName(e.target.value.toUpperCase())} />
    <div className="big">{name || 'NONE'}</div>
    <button onClick={() => setName('')}>Clear</button></div>);
}"""),
    ],
    "quiz": 1,
},
"loot-bag": {
    "passes": [
        ("JUNIOR FIX", """function LootBag() {
  const [items, setItems] = useState(START_ITEMS);
  function pickUp() { setItems([...items, 'Gem']); }
  return (<div className="panel"><div className="big">{items.length} items</div>
    <ul className="list">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
    <button onClick={pickUp}>Pick up gem</button></div>);
}"""),
        ("SENIOR BADGE", """function LootBag() {
  const [items, setItems] = useState(START_ITEMS);
  function pickUp() { setItems(prev => [...prev, 'Gem']); }
  return (<div className="panel"><div className="big">{items.length} items</div>
    <ul className="list">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
    <button onClick={pickUp}>Pick up gem</button></div>);
}"""),
    ],
    "fails": [
        ("mutates, then copies", """function LootBag() {
  const [items, setItems] = useState(START_ITEMS);
  function pickUp() { items.push('Gem'); setItems([...items]); }
  return (<div className="panel"><div className="big">{items.length} items</div>
    <ul className="list">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
    <button onClick={pickUp}>Pick up gem</button></div>);
}"""),
    ],
    "quiz": 1,
},
"signal-scanner": {
    "passes": [
        ("CLEAN FIX", """function Scanner() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  useEffect(() => {
    if (!query) return;
    const id = setTimeout(() => setResults(scanner.search(query)), DELAY);
    return () => clearTimeout(id);
  }, [query]);
  return (<div className="panel"><input value={query} onChange={e => setQuery(e.target.value)} />
    <ul className="list">{results.map(r => <li key={r}>{r}</li>)}</ul></div>);
}"""),
    ],
    "fails": [
        ("timer without cleanup", """function Scanner() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  useEffect(() => {
    if (!query) return;
    setTimeout(() => setResults(scanner.search(query)), DELAY);
  }, [query]);
  return (<div className="panel"><input value={query} onChange={e => setQuery(e.target.value)} />
    <ul className="list">{results.map(r => <li key={r}>{r}</li>)}</ul></div>);
}"""),
    ],
    "quiz": 1,
},
"weather-relay": {
    "passes": [
        ("JUNIOR FIX", """function Relay() {
  const [city, setCity] = useState('Cairo');
  const [report, setReport] = useState('Loading...');
  useEffect(() => {
    let ignore = false;
    setReport('Loading...');
    fetchForecast(city).then(text => { if (!ignore) setReport(text); });
    return () => { ignore = true; };
  }, [city]);
  return (<div className="panel"><div className="row">{['Cairo', 'Oslo', 'Lima'].map(c => <button key={c} onClick={() => setCity(c)}>{c}</button>)}</div>
    <div className="big report">{report}</div></div>);
}"""),
        ("SENIOR BADGE", """function Relay() {
  const [city, setCity] = useState('Cairo');
  const [report, setReport] = useState('Loading...');
  useEffect(() => {
    const controller = new AbortController();
    setReport('Loading...');
    fetchForecast(city, { signal: controller.signal })
      .then(text => setReport(text))
      .catch(err => { if (err.name !== 'AbortError') setReport('Error'); });
    return () => controller.abort();
  }, [city]);
  return (<div className="panel"><div className="row">{['Cairo', 'Oslo', 'Lima'].map(c => <button key={c} onClick={() => setCity(c)}>{c}</button>)}</div>
    <div className="big report">{report}</div></div>);
}"""),
    ],
    "fails": [
        ("aborts but never catches the AbortError", """function Relay() {
  const [city, setCity] = useState('Cairo');
  const [report, setReport] = useState('Loading...');
  useEffect(() => {
    const controller = new AbortController();
    fetchForecast(city, { signal: controller.signal }).then(text => setReport(text));
    return () => controller.abort();
  }, [city]);
  return (<div className="panel"><div className="row">{['Cairo', 'Oslo', 'Lima'].map(c => <button key={c} onClick={() => setCity(c)}>{c}</button>)}</div>
    <div className="big report">{report}</div></div>);
}"""),
    ],
    "quiz": 1,
},
"optimistic-upvote": {
    "passes": [
        ("JUNIOR FIX", """function Upvote() {
  const [votes, setVotes] = useState(server.count);
  async function vote() {
    setVotes(v => v + 1);
    try { const saved = await server.upvote(); setVotes(saved); }
    catch { setVotes(v => v - 1); }
  }
  return (<div className="panel"><div className="big">{votes}</div><button onClick={vote}>Upvote</button></div>);
}"""),
        ("SENIOR BADGE", """function Upvote() {
  const [votes, setVotes] = useState(server.count);
  const [optimisticVotes, addVote] = useOptimistic(votes, (current, n) => current + n);
  const [saving, startSaving] = useTransition();
  function vote() {
    startSaving(async () => {
      addVote(1);
      try {
        const saved = await server.upvote();
        startTransition(() => setVotes(saved));
      } catch {
        // failed: the optimistic +1 disappears on its own
      }
    });
  }
  return (<div className="panel"><div className="big">{optimisticVotes}</div><button onClick={vote}>Upvote</button>
    <span className="chip">{saving ? 'Saving...' : 'Saved'}</span></div>);
}"""),
    ],
    "fails": [
        ("optimistic but no rollback", """function Upvote() {
  const [votes, setVotes] = useState(server.count);
  async function vote() {
    setVotes(v => v + 1);
    try { await server.upvote(); } catch {}
  }
  return (<div className="panel"><div className="big">{votes}</div><button onClick={vote}>Upvote</button></div>);
}"""),
    ],
    "quiz": 1,
},
"xmas-sleigh": {
    "passes": [
        ("JUNIOR FIX", """const Sleigh = memo(function Sleigh({ route }) {
  track();
  return <p className="label">Route: {route.from} to {route.to}</p>;
});
function Workshop() {
  const [elves, setElves] = useState(0);
  const route = useMemo(() => ({ from: 'North Pole', to: 'Dublin' }), []);
  return (<div className="panel"><div className="big">{elves}</div>
    <button onClick={() => setElves(elves + 1)}>Add elf</button><Sleigh route={route} /></div>);
}"""),
        ("SENIOR BADGE", """const Sleigh = memo(function Sleigh({ route }) {
  track();
  return <p className="label">Route: {route.from} to {route.to}</p>;
});
const route = { from: 'North Pole', to: 'Dublin' };
function Workshop() {
  const [elves, setElves] = useState(0);
  return (<div className="panel"><div className="big">{elves}</div>
    <button onClick={() => setElves(elves + 1)}>Add elf</button><Sleigh route={route} /></div>);
}"""),
    ],
    "fails": [
        ("memo removed", """function Sleigh({ route }) {
  track();
  return <p className="label">Route: {route.from} to {route.to}</p>;
}
const route = { from: 'North Pole', to: 'Dublin' };
function Workshop() {
  const [elves, setElves] = useState(0);
  return (<div className="panel"><div className="big">{elves}</div>
    <button onClick={() => setElves(elves + 1)}>Add elf</button><Sleigh route={route} /></div>);
}"""),
        ("useMemo with elves as a dependency", """const Sleigh = memo(function Sleigh({ route }) {
  track();
  return <p className="label">Route: {route.from} to {route.to}</p>;
});
function Workshop() {
  const [elves, setElves] = useState(0);
  const route = useMemo(() => ({ from: 'North Pole', to: 'Dublin' }), [elves]);
  return (<div className="panel"><div className="big">{elves}</div>
    <button onClick={() => setElves(elves + 1)}>Add elf</button><Sleigh route={route} /></div>);
}"""),
    ],
    "quiz": 1,
},
"xmas-bell": {
    "passes": [
        ("JUNIOR FIX", """function BellRinger() {
  const rings = useRef(0);
  const [shown, setShown] = useState(0);
  function ring() { rings.current = rings.current + 1; setShown(rings.current); }
  return (<div className="panel"><div className="big">{shown}</div><button onClick={ring}>Ring</button></div>);
}"""),
        ("SENIOR BADGE", """function BellRinger() {
  const [rings, setRings] = useState(0);
  return (<div className="panel"><div className="big">{rings}</div><button onClick={() => setRings(r => r + 1)}>Ring</button></div>);
}"""),
    ],
    "fails": [
        ("still only a ref", """function BellRinger() {
  const rings = useRef(0);
  function ring() { rings.current += 1; }
  return (<div className="panel"><div className="big">{rings.current}</div><button onClick={ring}>Ring</button></div>);
}"""),
        ("plain variable", """function BellRinger() {
  let rings = 0;
  function ring() { rings = rings + 1; }
  return (<div className="panel"><div className="big">{rings}</div><button onClick={ring}>Ring</button></div>);
}"""),
    ],
    "quiz": 1,
},
"xmas-elf": {
    "passes": [
        ("JUNIOR FIX", """const LightsContext = createContext('plain');
function Elf() { const lights = useContext(LightsContext); return <div className="big">{lights}</div>; }
function ElfWorkshop() {
  const [lights, setLights] = useState('festive');
  return (<div className="panel"><LightsContext.Provider value={lights}><Elf /></LightsContext.Provider>
    <button onClick={() => setLights(lights === 'festive' ? 'night' : 'festive')}>Switch lights</button></div>);
}"""),
        ("SENIOR BADGE", """const LightsContext = createContext('plain');
function Elf() { const lights = useContext(LightsContext); return <div className="big">{lights}</div>; }
function ElfWorkshop() {
  const [lights, setLights] = useState('festive');
  return (<LightsContext value={lights}><div className="panel"><Elf />
    <button onClick={() => setLights(lights === 'festive' ? 'night' : 'festive')}>Switch lights</button></div></LightsContext>);
}"""),
    ],
    "fails": [
        ("fixed value in the provider", """const LightsContext = createContext('plain');
function Elf() { const lights = useContext(LightsContext); return <div className="big">{lights}</div>; }
function ElfWorkshop() {
  const [lights, setLights] = useState('festive');
  return (<div className="panel"><LightsContext.Provider value="festive"><Elf /></LightsContext.Provider>
    <button onClick={() => setLights(lights === 'festive' ? 'night' : 'festive')}>Switch lights</button></div>);
}"""),
        ("changed the default instead", """const LightsContext = createContext('festive');
function Elf() { const lights = useContext(LightsContext); return <div className="big">{lights}</div>; }
function ElfWorkshop() {
  const [lights, setLights] = useState('festive');
  return (<div className="panel"><Elf />
    <button onClick={() => setLights(lights === 'festive' ? 'night' : 'festive')}>Switch lights</button></div>);
}"""),
    ],
    "quiz": 1,
},
"xmas-wishlist": {
    "passes": [
        ("JUNIOR FIX", """function Wishlist({ wishes }) {
  const [items, setItems] = useState(wishes);
  useEffect(() => { setItems(wishes); }, [wishes]);
  return <ul>{items.map(w => <li key={w}>{w}</li>)}</ul>;
}
function Grotto() {
  const [wishes, setWishes] = useState(['Gift 1']);
  return (<div className="panel"><div className="big">{wishes.length}</div><Wishlist wishes={wishes} />
    <button onClick={() => setWishes([...wishes, 'Gift ' + (wishes.length + 1)])}>Add wish</button></div>);
}"""),
        ("SENIOR BADGE", """function Wishlist({ wishes }) {
  return <ul>{wishes.map(w => <li key={w}>{w}</li>)}</ul>;
}
function Grotto() {
  const [wishes, setWishes] = useState(['Gift 1']);
  return (<div className="panel"><div className="big">{wishes.length}</div><Wishlist wishes={wishes} />
    <button onClick={() => setWishes(w => [...w, 'Gift ' + (w.length + 1)])}>Add wish</button></div>);
}"""),
    ],
    "fails": [
        ("pushes into the prop", """function Wishlist({ wishes }) {
  const [items] = useState(wishes);
  return <ul>{items.map(w => <li key={w}>{w}</li>)}</ul>;
}
function Grotto() {
  const [wishes, setWishes] = useState(['Gift 1']);
  return (<div className="panel"><div className="big">{wishes.length}</div><Wishlist wishes={wishes} />
    <button onClick={() => { wishes.push('Gift ' + (wishes.length + 1)); setWishes(wishes); }}>Add wish</button></div>);
}"""),
    ],
    "quiz": 1,
},
"xmas-boss": {
    "passes": [
        ("JUNIOR FIX", """function reducer(state, action) {
  switch (action.type) {
    case 'wrap': return { ...state, wrapped: state.wrapped + 1 };
    case 'deliver': return { delivered: state.delivered + state.wrapped, wrapped: 0 };
    case 'reset': return { wrapped: 0, delivered: 0 };
  }
}
function SantaHQ() {
  const [hq, dispatch] = useReducer(reducer, { wrapped: 0, delivered: 0 });
  return (<div className="panel"><span className="label">Wrapped: {hq.wrapped}</span><div className="big">{hq.delivered}</div>
    <button onClick={() => dispatch({ type: 'wrap' })}>Wrap</button>
    <button onClick={() => dispatch({ type: 'deliver' })}>Deliver</button>
    <button onClick={() => dispatch({ type: 'reset' })}>Reset</button></div>);
}"""),
        ("SENIOR BADGE", """const START = { wrapped: 0, delivered: 0 };
function reducer(state, action) {
  switch (action.type) {
    case 'wrap': return { ...state, wrapped: state.wrapped + 1 };
    case 'deliver': return { delivered: state.delivered + state.wrapped, wrapped: 0 };
    case 'reset': return START;
    default: return state;
  }
}
function SantaHQ() {
  const [hq, dispatch] = useReducer(reducer, START);
  return (<div className="panel"><span className="label">Wrapped: {hq.wrapped}</span><div className="big">{hq.delivered}</div>
    <button onClick={() => dispatch({ type: 'wrap' })}>Wrap</button>
    <button onClick={() => dispatch({ type: 'deliver' })}>Deliver</button>
    <button onClick={() => dispatch({ type: 'reset' })}>Reset</button></div>);
}"""),
    ],
    "fails": [
        ("default hides the missing reset", """function reducer(state, action) {
  switch (action.type) {
    case 'wrap': return { ...state, wrapped: state.wrapped + 1 };
    case 'deliver': return { delivered: state.delivered + state.wrapped, wrapped: 0 };
    default: return state;
  }
}
function SantaHQ() {
  const [hq, dispatch] = useReducer(reducer, { wrapped: 0, delivered: 0 });
  return (<div className="panel"><span className="label">Wrapped: {hq.wrapped}</span><div className="big">{hq.delivered}</div>
    <button onClick={() => dispatch({ type: 'wrap' })}>Wrap</button>
    <button onClick={() => dispatch({ type: 'deliver' })}>Deliver</button>
    <button onClick={() => dispatch({ type: 'reset' })}>Reset</button></div>);
}"""),
        ("reset added, deliver still mutates", """function reducer(state, action) {
  switch (action.type) {
    case 'wrap': return { ...state, wrapped: state.wrapped + 1 };
    case 'deliver': state.delivered += state.wrapped; state.wrapped = 0; return state;
    case 'reset': return { wrapped: 0, delivered: 0 };
    default: return state;
  }
}
function SantaHQ() {
  const [hq, dispatch] = useReducer(reducer, { wrapped: 0, delivered: 0 });
  return (<div className="panel"><span className="label">Wrapped: {hq.wrapped}</span><div className="big">{hq.delivered}</div>
    <button onClick={() => dispatch({ type: 'wrap' })}>Wrap</button>
    <button onClick={() => dispatch({ type: 'deliver' })}>Deliver</button>
    <button onClick={() => dispatch({ type: 'reset' })}>Reset</button></div>);
}"""),
    ],
    "quiz": 1,
},
}
