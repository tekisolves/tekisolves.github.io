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
}
