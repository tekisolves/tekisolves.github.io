/* Teki Solves React Lab: free "fix the bug" React interview challenges.
   - The reader edits real React 19 code. It compiles in the browser (lab-runtime.js) and renders live.
   - Each challenge has a small fake "world" (timers, servers, radars) so bugs can be tested for real.
   - Hidden checks run the reader's component in an off-screen copy and decide pass or fail.
   - XP, rank and progress are saved on the device. No accounts, no servers, no paid services.
   To add a challenge: add an object to CHALLENGES, then add its fixes to tests/lab_cases.py. */
(function () {
  'use strict';
  var Lab = window.TekiLab, R = Lab.React, h = R.createElement;
  var GUIDE = 'https://tekisolve.gumroad.com/l/react-interview-questions';
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var lines = function (a) { return a.join('\n'); };
  // Does the code call setX with an updater function, e.g. setX(prev => prev + 1)?
  var updater = function (setter) { return new RegExp(setter + '\\(\\s*\\(?\\s*[A-Za-z_$][\\w$]*\\s*\\)?\\s*=>'); };
  var num = function (s) { var m = String(s).match(/-?\d+/); return m ? Number(m[0]) : NaN; };

  /* =====================================================================
     CHALLENGES
     world(mode): fresh fake services for one run. mode is 'preview' (human speed) or 'test' (fast).
     Keys starting with _ stay hidden from the reader's code.
     checks: async (t) => true/false, run in order on one mounted copy.
     senior(code): optional. If present, passing without it is a Junior fix.
     ===================================================================== */
  var CHALLENGES = [
  {
    id: 'triple-tap', num: '01', title: 'The Triple Tap', component: 'ShieldCharger',
    topic: 'useState and batched updates',
    brief: 'Each tap on Boost should add 3 to the shield. Right now it only adds 1. Fix it so one tap gives +3.',
    starter: lines([
      'function ShieldCharger() {',
      '  const [charge, setCharge] = useState(0);',
      '',
      '  function boost() {',
      '    // Each tap should add 3 charge',
      '    setCharge(charge + 1);',
      '    setCharge(charge + 1);',
      '    setCharge(charge + 1);',
      '  }',
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Shield</span>',
      '      <div className="meter">',
      "        <i style={{ width: Math.min(charge, 12) / 12 * 100 + '%' }} />",
      '      </div>',
      '      <div className="big">{charge} / 12</div>',
      '      <button onClick={boost}>Boost +3</button>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'Look at the value of charge inside boost(). Does it change between the three calls, or is it the same number each time?',
      'setCharge can take a function instead of a value: setCharge(prev => prev + 1). React passes it the latest state.'],
    checks: [
      { label: 'Renders and starts at 0', run: function (t) { return num(t.text('.big')) === 0; } },
      { label: 'One tap adds 3', run: async function (t) { await t.click('button'); return num(t.text('.big')) === 3; } },
      { label: 'Three taps reach 9', run: async function (t) { await t.click('button'); await t.click('button'); return num(t.text('.big')) === 9; } }],
    senior: function (c) { return updater('setCharge').test(c); },
    seniorNote: 'You used an updater function, so each call builds on the latest value. That is the answer interviewers listen for, and it stays correct when updates come from timers or effects.',
    juniorNote: 'It works, but setCharge(charge + 3) still reads the value from this render. Interviewers usually push for the updater form: setCharge(prev => prev + 1). Try it for the Senior badge.',
    quiz: { q: 'Why did three setCharge(charge + 1) calls only add 1?',
      options: ['React ignores repeated state updates in the same click.',
        'Each call used the same charge value from that render, so all three set it to 1.',
        'useState only allows one update per event.'],
      answer: 1,
      explain: 'State is a snapshot for each render. All three calls saw charge = 0, so each asked React to set it to 1. React batches them and the result is 1.' }
  },
  {
    id: 'frozen-clock', num: '02', title: 'The Frozen Clock', component: 'Uptime',
    topic: 'useEffect and stale closures',
    brief: 'The uptime counter should go up by 1 every tick. It reaches 1, then freezes. Make it keep counting, and make sure the timer stops when the panel is removed.',
    world: function (mode) {
      var active = new Set();
      return {
        TICK: mode === 'test' ? 40 : 1000,
        setInterval: function (fn, ms) { var id = window.setInterval(fn, ms); active.add(id); return id; },
        clearInterval: function (id) { window.clearInterval(id); active.delete(id); },
        _active: active,
        _stop: function () { active.forEach(function (id) { window.clearInterval(id); }); active.clear(); }
      };
    },
    starter: lines([
      'function Uptime() {',
      '  const [seconds, setSeconds] = useState(0);',
      '',
      '  useEffect(() => {',
      '    const id = setInterval(() => {',
      '      setSeconds(seconds + 1);',
      '    }, TICK);',
      '    return () => clearInterval(id);',
      '  }, []);',
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Reactor uptime</span>',
      '      <div className="big">{seconds}s</div>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'The interval callback was created once, on the first render. Which value of seconds does it remember?',
      'Either give the effect [seconds] as a dependency, or keep [] and use setSeconds(s => s + 1) so the callback never needs the old value.'],
    stat: function (w) { return 'Timers running: ' + w._active.size; },
    controls: [{ label: 'Remove / add panel', toggle: true }],
    checks: [
      { label: 'Renders and starts at 0s', run: function (t) { return num(t.text('.big')) === 0; } },
      { label: 'Keeps counting past 1', run: async function (t) { await wait(t.world.TICK * 6.5); return num(t.text('.big')) >= 4; } },
      { label: 'Stops its timer when removed', run: async function (t) { t.unmount(); await t.settle(); return t.world._active.size === 0; } }],
    senior: function (c) { return updater('setSeconds').test(c) && /\}\s*,\s*\[\s*\]\s*\)/.test(c); },
    seniorNote: 'One interval for the life of the component, and an updater that always reads the latest value. No timer is torn down and rebuilt every second.',
    juniorNote: 'It works, but with [seconds] the effect clears and creates a new interval every tick. Keep [] and use setSeconds(s => s + 1) for the Senior badge.',
    quiz: { q: 'Why did the clock freeze at 1 with an empty dependency array?',
      options: ['setInterval only runs once inside React.',
        'The callback closed over seconds = 0 from the first render, so it kept setting 0 + 1.',
        'React blocks state updates that come from timers.'],
      answer: 1,
      explain: 'The effect ran once, so its callback captured the first render’s seconds, which was 0. Every tick set 0 + 1 = 1. An updater function or the right dependency fixes the stale value.' }
  },
  {
    id: 'ghost-listener', num: '03', title: 'The Ghost Listener', component: 'RadarPanel',
    topic: 'useEffect cleanup',
    brief: 'The radar panel subscribes to pings. Close and reopen it a few times and the old listeners keep running in the background. Clean up the subscription when the panel closes.',
    world: function (mode) {
      var listeners = new Set(), timer = null;
      var radar = {
        subscribe: function (fn) { listeners.add(fn); return function () { listeners.delete(fn); }; },
        count: function () { return listeners.size; },
        emit: function () { Array.from(listeners).forEach(function (fn) { fn(); }); }
      };
      if (mode === 'preview') timer = window.setInterval(radar.emit, 1500);
      return { radar: radar, _stop: function () { if (timer) window.clearInterval(timer); listeners.clear(); } };
    },
    starter: lines([
      'function RadarPanel() {',
      '  const [pings, setPings] = useState(0);',
      '',
      '  useEffect(() => {',
      '    radar.subscribe(() => {',
      '      setPings(p => p + 1);',
      '    });',
      '  }, []);',
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Radar pings</span>',
      '      <div className="big">{pings}</div>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'radar.subscribe(...) returns a function that unsubscribes. What happens to it right now?',
      'An effect can return a cleanup function. React calls it when the component is removed: return radar.subscribe(...).'],
    stat: function (w) { return 'Listeners attached: ' + w.radar.count(); },
    controls: [{ label: 'Close / open panel', toggle: true }, { label: 'Send ping', run: function (w) { w.radar.emit(); } }],
    checks: [
      { label: 'Renders with 0 pings', run: function (t) { return num(t.text('.big')) === 0; } },
      { label: 'Counts a ping', run: async function (t) { t.world.radar.emit(); await t.settle(); return num(t.text('.big')) === 1; } },
      { label: 'Removes its listener when closed', run: async function (t) { t.unmount(); await t.settle(); return t.world.radar.count() === 0; } },
      { label: 'Reopening gives exactly one listener', run: async function (t) { t.mount(); await t.settle(); t.world.radar.emit(); await t.settle(); return t.world.radar.count() === 1 && num(t.text('.big')) === 1; } }],
    seniorNote: 'The effect now returns its cleanup, so each panel removes exactly what it added. This is the leak interviewers expect you to spot in any subscription, socket or event listener.',
    quiz: { q: 'When does React run the cleanup function an effect returns?',
      options: ['Only when the page reloads.',
        'Before the effect runs again and when the component is removed.',
        'Never, unless you call it yourself.'],
      answer: 1,
      explain: 'React calls the cleanup before re-running the effect (when dependencies change) and when the component unmounts. In development, Strict Mode also mounts twice on purpose to surface missing cleanups.' }
  },
  {
    id: 'squad-keys', num: '04', title: 'The Shuffled Squad', component: 'Squad',
    topic: 'Keys in lists',
    brief: 'Give Ava a role, then add a rookie to the top. The role jumps to the wrong player. Fix the list so each role stays with its player.',
    world: function () {
      var next = 4;
      return {
        START: [{ id: 1, name: 'Ava' }, { id: 2, name: 'Kai' }, { id: 3, name: 'Zed' }],
        nextId: function () { return next++; }
      };
    },
    starter: lines([
      'function Squad() {',
      '  const [players, setPlayers] = useState(START);',
      '',
      '  function addRookie() {',
      "    setPlayers([{ id: nextId(), name: 'Rookie' }, ...players]);",
      '  }',
      '',
      '  return (',
      '    <div className="panel">',
      '      <button onClick={addRookie}>Add rookie to top</button>',
      '      <ul className="list">',
      '        {players.map((p, i) => (',
      '          <li key={i}>',
      '            <span>{p.name}</span>',
      '            <input aria-label={p.name + " role"} placeholder="Role" />',
      '          </li>',
      '        ))}',
      '      </ul>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'React matches list items between renders by their key. With key={i}, which item gets key 0 after a rookie is added at the top?',
      'Use something that belongs to the player and never changes, like p.id.'],
    checks: [
      { label: 'Renders the squad', run: function (t) { return t.all('li').length === 3; } },
      { label: 'Role stays with Ava', run: async function (t) {
        await t.type(t.row('Ava', 'input'), 'Captain'); await t.click('button');
        var ava = t.row('Ava', 'input'); return t.all('li').length === 4 && !!ava && ava.value === 'Captain'; } },
      { label: 'Still right after a second rookie', run: async function (t) {
        await t.click('button'); var rows = t.all('li'), ava = t.row('Ava', 'input');
        return rows.length === 5 && !!ava && ava.value === 'Captain' && rows[0].querySelector('input').value === ''; } }],
    senior: function (c) { return /key=\{\s*[A-Za-z_$][\w$]*\.id\s*\}/.test(c); },
    seniorNote: 'A stable, unique id as the key. React now moves each row instead of reusing the wrong one, so input state follows the right player.',
    juniorNote: 'It passes, but names can repeat (two rookies). Use the id for the Senior badge: key={p.id}.',
    quiz: { q: 'Why is key={index} risky when items can be added at the top?',
      options: ['Index keys are slower to render.',
        'The same index now points at a different item, so React reuses the wrong row and its state.',
        'React does not allow numbers as keys.'],
      answer: 1,
      explain: 'Keys tell React which item is which. After an insert at the top, index 0 is a new player, so React keeps the old row (with Ava’s input) and gives it to the rookie.' }
  },
  {
    id: 'overheating-engine', num: '05', title: 'The Overheating Engine', component: 'Engine',
    topic: 'Effect dependencies and infinite loops',
    brief: 'The engine should start once on load and once each time you switch mode. Instead it restarts over and over until it overheats. Stop the loop.',
    world: function () {
      var engine = { starts: 0, recent: [] };
      engine.start = function (settings) {
        var now = Date.now();
        engine.recent = engine.recent.filter(function (t) { return now - t < 1000; });
        engine.recent.push(now); engine.starts += 1;
        if (engine.recent.length > 25) throw new Error('Engine overheated: the effect ran 25 times in a row. Check the dependency array.');
        return engine.starts;
      };
      return { engine: engine };
    },
    starter: lines([
      'function Engine() {',
      "  const [mode, setMode] = useState('eco');",
      '  const [starts, setStarts] = useState(0);',
      "  const settings = { mode, power: mode === 'eco' ? 40 : 90 };",
      '',
      '  useEffect(() => {',
      '    setStarts(engine.start(settings));',
      '  }, [settings]);',
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Engine: {settings.mode}</span>',
      '      <div className="big">{settings.power}%</div>',
      '      <span className="chip">Engine starts: {starts}</span>',
      "      <button onClick={() => setMode(m => (m === 'eco' ? 'boost' : 'eco'))}>Switch mode</button>",
      '    </div>',
      '  );',
      '}']),
    hints: [
      'A new settings object is created on every render. Is it ever equal to the previous one?',
      'Depend on the value that actually changes, [mode], and build the settings inside the effect. useMemo also works.'],
    stat: function (w) { return 'Engine starts: ' + w.engine.starts; },
    checks: [
      { label: 'Starts exactly once on load', run: async function (t) { await wait(150); return t.alive() && t.world.engine.starts === 1; } },
      { label: 'Restarts once per mode switch', run: async function (t) { await t.click('button'); await wait(150); return t.alive() && t.world.engine.starts === 2 && /boost/.test(t.text('.label')); } },
      { label: 'Stays cool', run: async function (t) { await wait(200); return t.alive() && t.world.engine.starts === 2; } }],
    senior: function (c) { return !/useMemo/.test(c) && /\[\s*(mode|settings\.mode)\s*\]/.test(c); },
    seniorNote: 'You depend on the primitive that actually changes. No memo needed, nothing to keep in sync, and the loop is gone.',
    juniorNote: 'useMemo works, but it is extra machinery. Depending on [mode] and building the object inside the effect is simpler. Try it for the Senior badge.',
    quiz: { q: 'Why did [settings] cause an endless loop?',
      options: ['Objects are not allowed in dependency arrays.',
        'A new object is created every render, so React sees a changed dependency every time and runs the effect again.',
        'setStarts always triggers two renders.'],
      answer: 1,
      explain: 'React compares dependencies with Object.is. A fresh object is never equal to the last one, so the effect runs, sets state, re-renders, creates a new object and runs again.' }
  },
  {
    id: 'callsign', num: '06', title: 'The Frozen Callsign', component: 'Callsign',
    topic: 'Controlled inputs',
    brief: 'You can’t type in the callsign box. Make it work, keep it in capital letters as you type, and make Clear empty it.',
    starter: lines([
      'function Callsign() {',
      "  const [name, setName] = useState('');",
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Callsign (capital letters)</span>',
      '      <input aria-label="Callsign" value={name} placeholder="Type a callsign" />',
      "      <div className=\"big\">{name || 'NONE'}</div>",
      "      <button onClick={() => setName('')}>Clear</button>",
      '    </div>',
      '  );',
      '}']),
    hints: [
      'The input’s value comes from state, but nothing ever updates that state when you type.',
      'Add onChange={e => setName(e.target.value.toUpperCase())}.'],
    checks: [
      { label: 'Renders', run: function (t) { return !!t.q('input') && t.text('.big') === 'NONE'; } },
      { label: 'You can type a callsign', run: async function (t) { await t.type(t.q('input'), 'NOVA'); return t.q('input').value === 'NOVA' && t.text('.big') === 'NOVA'; } },
      { label: 'Always capital letters', run: async function (t) { await t.type(t.q('input'), 'orion'); return t.q('input').value === 'ORION' && t.text('.big') === 'ORION'; } },
      { label: 'Clear empties the box', run: async function (t) { await t.click('button'); return t.q('input').value === '' && t.text('.big') === 'NONE'; } }],
    seniorNote: 'A properly controlled input: React state is the single source of truth, so formatting and clearing both just work.',
    quiz: { q: 'What makes an input "controlled" in React?',
      options: ['It has an id and a label.',
        'Its value comes from state and every change goes through onChange back into that state.',
        'It uses defaultValue instead of value.'],
      answer: 1,
      explain: 'With value set from state, React owns the input. Without onChange the state never changes, so the box looks frozen. defaultValue makes it uncontrolled, which is why Clear would stop working.' }
  },
  {
    id: 'loot-bag', num: '07', title: 'The Invisible Loot', component: 'LootBag',
    topic: 'Immutable state updates',
    brief: 'Tapping Pick up should add a gem to the bag. Nothing shows up. Fix it without changing the old state.',
    world: function () { return { START_ITEMS: ['Map'] }; },
    starter: lines([
      'function LootBag() {',
      '  const [items, setItems] = useState(START_ITEMS);',
      '',
      '  function pickUp() {',
      "    items.push('Gem');",
      '    setItems(items);',
      '  }',
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Loot bag</span>',
      '      <div className="big">{items.length} items</div>',
      '      <ul className="list">',
      '        {items.map((item, i) => <li key={i}>{item}</li>)}',
      '      </ul>',
      '      <button onClick={pickUp}>Pick up gem</button>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'push changes the same array. When you pass React the same array back, does it see a change?',
      "Create a new array instead: setItems(prev => [...prev, 'Gem'])."],
    checks: [
      { label: 'Renders with 1 item', run: function (t) { return t.all('li').length === 1; } },
      { label: 'Picking up shows the gem', run: async function (t) { await t.click('button'); return t.all('li').length === 2 && num(t.text('.big')) === 2; } },
      { label: 'Two pick-ups give 3 items', run: async function (t) { await t.click('button'); return t.all('li').length === 3; } },
      { label: 'Old state is never changed', run: function (t) { return t.world.START_ITEMS.length === 1; } }],
    senior: function (c) { return updater('setItems').test(c) && !/\.push\(/.test(c); },
    seniorNote: 'A new array every time, built from the latest state. React sees the change, and nothing that held the old array is affected.',
    juniorNote: 'It works, but reading items directly can go stale if updates batch up. Use setItems(prev => [...prev, \'Gem\']) for the Senior badge.',
    quiz: { q: 'Why did the gem not appear after items.push + setItems(items)?',
      options: ['push is not allowed in React.',
        'It was the same array, so React compared old and new, saw no change and skipped the render.',
        'setItems only accepts strings.'],
      answer: 1,
      explain: 'React compares state with Object.is. A mutated array is still the same object, so React bails out. Always pass a new array or object.' }
  },
  {
    id: 'signal-scanner', num: '08', title: 'The Greedy Scanner', component: 'Scanner',
    topic: 'Debouncing with useEffect',
    brief: 'Every scan costs energy, and the scanner fires on every keystroke. Only scan once the user stops typing for DELAY milliseconds.',
    world: function (mode) {
      var stars = ['Orion', 'Vega', 'Sirius', 'Rigel', 'Altair', 'Polaris', 'Deneb', 'Antares'];
      var scanner = { calls: 0, search: function (q) { scanner.calls += 1; return stars.filter(function (s) { return s.toLowerCase().indexOf(q.toLowerCase()) !== -1; }); } };
      var active = new Set();
      return {
        DELAY: mode === 'test' ? 60 : 400, scanner: scanner,
        setTimeout: function (fn, ms) { var id = window.setTimeout(function () { active.delete(id); fn(); }, ms); active.add(id); return id; },
        clearTimeout: function (id) { window.clearTimeout(id); active.delete(id); },
        _stop: function () { active.forEach(function (id) { window.clearTimeout(id); }); }
      };
    },
    starter: lines([
      'function Scanner() {',
      "  const [query, setQuery] = useState('');",
      '  const [results, setResults] = useState([]);',
      '',
      '  useEffect(() => {',
      '    if (!query) return;',
      '    setResults(scanner.search(query));',
      '  }, [query]);',
      '',
      '  return (',
      '    <div className="panel">',
      '      <input aria-label="Search stars" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search stars" />',
      '      <ul className="list">',
      '        {results.map(r => <li key={r}>{r}</li>)}',
      '      </ul>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'Wrap the search in setTimeout(..., DELAY). What should happen to the previous timer when the user types again?',
      'Return a cleanup from the effect: const id = setTimeout(...); return () => clearTimeout(id);'],
    stat: function (w) { return 'Scans used: ' + w.scanner.calls; },
    checks: [
      { label: 'Renders', run: function (t) { return !!t.q('input'); } },
      { label: 'Waits while you type', run: async function (t) {
        var inp = t.q('input'), word = 'orion';
        for (var i = 1; i <= word.length; i++) { await t.type(inp, word.slice(0, i)); await wait(12); }
        return t.world.scanner.calls === 0; } },
      { label: 'Scans once after the pause', run: async function (t) { await wait(t.world.DELAY * 2.5); return t.world.scanner.calls === 1 && /Orion/.test(t.text('ul')); } },
      { label: 'A new search scans again', run: async function (t) { await t.type(t.q('input'), 'vega'); await wait(t.world.DELAY * 2.5); return t.world.scanner.calls === 2 && /Vega/.test(t.text('ul')); } }],
    seniorNote: 'A clean debounce: each keystroke cancels the previous timer, so the scanner only fires once the typing stops. Same pattern you would wrap in a useDebounce hook.',
    quiz: { q: 'In a debounce effect, why is the clearTimeout cleanup essential?',
      options: ['Without it the timer never fires.',
        'Each keystroke would leave an old timer running, so every one of them would still search.',
        'React throws an error if a timer is not cleared.'],
      answer: 1,
      explain: 'The cleanup runs before the effect runs again. Clearing the pending timer there means only the last keystroke’s timer survives long enough to search.' }
  },
  {
    id: 'weather-relay', num: '09', title: 'The Crossed Signals', component: 'Relay',
    topic: 'Race conditions in data fetching',
    brief: 'Tap Oslo, then Cairo quickly. Oslo’s slow report arrives last and overwrites Cairo. Make sure only the latest city’s report is shown.',
    world: function (mode) {
      var fast = mode === 'test';
      var delays = fast ? { Cairo: 20, Oslo: 120, Lima: 60 } : { Cairo: 400, Oslo: 1800, Lima: 900 };
      var reports = { Cairo: 'Cairo: 31°C, clear skies', Oslo: 'Oslo: 2°C, light snow', Lima: 'Lima: 19°C, overcast' };
      var stats = { calls: 0, cancelled: 0 };
      function fetchForecast(city, options) {
        stats.calls += 1;
        var signal = options && options.signal;
        return new Promise(function (resolve, reject) {
          var id = window.setTimeout(function () { resolve(reports[city]); }, delays[city]);
          if (signal) signal.addEventListener('abort', function () {
            window.clearTimeout(id); stats.cancelled += 1;
            reject(new DOMException('The request was cancelled.', 'AbortError'));
          });
        });
      }
      return { fetchForecast: fetchForecast, _stats: stats };
    },
    starter: lines([
      'function Relay() {',
      "  const [city, setCity] = useState('Cairo');",
      "  const [report, setReport] = useState('Loading...');",
      '',
      '  useEffect(() => {',
      "    setReport('Loading...');",
      '    fetchForecast(city).then(text => {',
      '      setReport(text);',
      '    });',
      '  }, [city]);',
      '',
      '  return (',
      '    <div className="panel">',
      '      <div className="row">',
      "        {['Cairo', 'Oslo', 'Lima'].map(c => (",
      '          <button key={c} onClick={() => setCity(c)} aria-pressed={c === city}>{c}</button>',
      '        ))}',
      '      </div>',
      '      <span className="label">Showing: {city}</span>',
      '      <div className="big report">{report}</div>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'When the city changes, the old request is still running. What should happen to its answer when it finally arrives?',
      'In the effect: let ignore = false; only setReport if !ignore; return () => { ignore = true; }. Or pass an AbortController signal: fetchForecast(city, { signal }).'],
    stat: function (w) { return 'Requests: ' + w._stats.calls + ' · cancelled: ' + w._stats.cancelled; },
    checks: [
      { label: 'Loads Cairo', run: async function (t) { await wait(80); return /^Cairo/.test(t.text('.report')); } },
      { label: 'Fast taps: the last city wins', run: async function (t) { await t.click('Oslo'); await t.click('Cairo'); await wait(220); return /^Cairo/.test(t.text('.report')); } },
      { label: 'Works again with Lima', run: async function (t) { await t.click('Oslo'); await t.click('Lima'); await wait(220); return /^Lima/.test(t.text('.report')); } },
      { label: 'No unhandled errors', run: async function (t) { await wait(20); return t.rejections === 0; } }],
    senior: function (c) { return /AbortController/.test(c) && /signal/.test(c); },
    seniorNote: 'You cancel the old request with AbortController, so stale data never lands and the network work stops too. That is what interviewers hope to hear for real fetch calls.',
    juniorNote: 'The ignore flag works and is what the React docs show. Going further, AbortController also cancels the request itself. Try it for the Senior badge: fetchForecast(city, { signal: controller.signal }).',
    quiz: { q: 'What causes the wrong city to show?',
      options: ['React renders buttons in the wrong order.',
        'Two requests are in flight and the slower one finishes last, overwriting the newer result.',
        'useEffect does not re-run when city changes.'],
      answer: 1,
      explain: 'Responses can arrive in any order. Without ignoring or cancelling the previous request in the cleanup, whichever finishes last wins, even if it is out of date.' }
  },
  {
    id: 'optimistic-upvote', num: '10', title: 'The Laggy Upvote', component: 'Upvote',
    topic: 'React 19: useOptimistic',
    brief: 'Upvotes feel laggy: the count only changes after the server replies. Show +1 instantly, settle on the server’s number, and roll back if the vote fails.',
    world: function (mode) {
      var server = { count: 41, failNext: false, delay: mode === 'test' ? 80 : 1200 };
      server.upvote = function () {
        return new Promise(function (resolve, reject) {
          window.setTimeout(function () {
            if (server.failNext) { server.failNext = false; reject(new Error('Vote failed')); }
            else { server.count += 1; resolve(server.count); }
          }, server.delay);
        });
      };
      return { server: server };
    },
    starter: lines([
      'function Upvote() {',
      '  const [votes, setVotes] = useState(server.count);',
      '  const [saving, setSaving] = useState(false);',
      '',
      '  async function vote() {',
      '    setSaving(true);',
      '    try {',
      '      setVotes(await server.upvote());',
      '    } catch {',
      '      // The vote failed: keep the old count',
      '    }',
      '    setSaving(false);',
      '  }',
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Upvotes</span>',
      '      <div className="big">{votes}</div>',
      '      <button onClick={vote}>Upvote</button>',
      "      <span className=\"chip\">{saving ? 'Saving...' : 'Saved'}</span>",
      '    </div>',
      '  );',
      '}']),
    hints: [
      'React 19 has a hook for this: const [optimisticVotes, addVote] = useOptimistic(votes, (current, n) => current + n). Show optimisticVotes.',
      'Call addVote(1) inside startTransition(async () => { ... }), then await the server and set the real votes. If it fails, the optimistic +1 disappears on its own.'],
    stat: function (w) { return 'Server count: ' + w.server.count + (w.server.failNext ? ' · next vote will fail' : ''); },
    controls: [{ label: 'Make next vote fail', run: function (w) { w.server.failNext = true; } }],
    checks: [
      { label: 'Shows 41', run: function (t) { return num(t.text('.big')) === 41; } },
      { label: 'Counts +1 instantly', run: async function (t) { t.q('button').click(); await t.settle(); return num(t.text('.big')) === 42; } },
      { label: 'Matches the server after saving', run: async function (t) { await wait(t.world.server.delay * 2); return num(t.text('.big')) === 42; } },
      { label: 'Rolls back if the vote fails', run: async function (t) {
        t.world.server.failNext = true; t.q('button').click(); await t.settle();
        var instant = num(t.text('.big')); await wait(t.world.server.delay * 2);
        return instant === 43 && num(t.text('.big')) === 42; } },
      { label: 'No unhandled errors', run: async function (t) { await wait(20); return t.rejections === 0 && t.alive(); } }],
    senior: function (c) { return /useOptimistic\s*\(/.test(c); },
    seniorNote: 'useOptimistic shows the expected result straight away and drops it automatically when the action finishes or fails. No manual rollback code to get wrong.',
    juniorNote: 'Manual optimistic updates work, but you have to write the rollback yourself. React 19’s useOptimistic does it for you. Try it for the Senior badge.',
    quiz: { q: 'What happens to an optimistic value from useOptimistic when the action fails?',
      options: ['It stays on screen until the page reloads.',
        'It is dropped when the action ends, so the UI goes back to the real state.',
        'React retries the action automatically.'],
      answer: 1,
      explain: 'The optimistic value only lives while the action (transition) is pending. When it ends, React renders the real state again, so a failed vote simply disappears.' }
  },

  /* ---------- 7 Bugs of Christmas (React days). Each unlocks at 06:00 Irish time on its date. ---------- */
  {
    id: 'xmas-sleigh', num: 'X1', title: 'The Sleigh That Re-renders', component: 'Workshop', unlock: '2026-12-19', xmas: true,
    topic: 'React.memo and stable props',
    brief: 'The Sleigh is wrapped in memo so it only redraws when its route changes. The route never changes, yet every new elf makes the sleigh redraw. Stop the wasted renders.',
    world: function (mode) {
      var w = { renders: 0 };
      w.track = function () {
        w.renders += 1;
        if (mode === 'preview') { var el = document.getElementById('labStat'); if (el) el.textContent = 'Sleigh renders: ' + w.renders; }
      };
      return { track: w.track, _w: w };
    },
    starter: lines([
      'const Sleigh = memo(function Sleigh({ route }) {',
      '  track();   // counts how often the sleigh redraws',
      '  return <p className="label">Route: {route.from} to {route.to}</p>;',
      '});',
      '',
      'function Workshop() {',
      '  const [elves, setElves] = useState(0);',
      '  const route = { from: \'North Pole\', to: \'Dublin\' };',
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Elves on shift</span>',
      '      <div className="big">{elves}</div>',
      '      <button onClick={() => setElves(elves + 1)}>Add elf</button>',
      '      <Sleigh route={route} />',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'memo compares the old and new props with ===. Is route the same object on every render of Workshop, or a brand new one?',
      'A new object literal is made every render, so memo always sees a change. Keep one object: move route outside Workshop (it never changes), or wrap it in useMemo.'],
    stat: function (w) { return 'Sleigh renders: ' + w._w.renders; },
    checks: [
      { label: 'Shows the route', run: function (t) { return /North Pole/.test(t.text('.panel')) && num(t.text('.big')) === 0; } },
      { label: 'Add elf still counts', run: async function (t) { await t.click('Add elf'); return num(t.text('.big')) === 1; } },
      { label: 'Sleigh drew once after 3 new elves', run: async function (t) { await t.click('Add elf'); await t.click('Add elf'); return num(t.text('.big')) === 3 && t.world._w.renders === 1; } }],
    senior: function (c) { var r = c.search(/const\s+route\s*=\s*\{/), wk = c.search(/function\s+Workshop/); return r >= 0 && wk >= 0 && r < wk; },
    seniorNote: 'The route never changes, so it lives outside the component: one object for the life of the app, nothing to memoise. Interviewers like it when you remove work instead of caching it.',
    juniorNote: 'useMemo works. But the route never changes, so it can simply live outside Workshop as a constant. No hook needed. Try it for the Senior badge.',
    quiz: { q: 'Why did memo not stop the sleigh from redrawing?',
      options: ['memo only works on class components.',
        'route was a new object on every render, so memo saw a different prop each time.',
        'memo is switched off when state changes in a parent.'],
      answer: 1,
      explain: 'memo compares each prop with ===. Two objects with the same contents are still different objects, so a literal made during render breaks memo every time.' }
  },
  {
    id: 'xmas-bell', num: 'X2', title: 'The Silent Bell', component: 'BellRinger', unlock: '2026-12-20', xmas: true,
    topic: 'useRef vs useState',
    brief: 'Ring the bell and nothing happens on screen, even though the count goes up behind the scenes. Make every ring show straight away.',
    starter: lines([
      'function BellRinger() {',
      '  const rings = useRef(0);',
      '',
      '  function ring() {',
      '    rings.current = rings.current + 1;',
      '  }',
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Bell rings</span>',
      '      <div className="big">{rings.current}</div>',
      '      <button onClick={ring}>Ring</button>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'Changing rings.current updates the value, but does it tell React to draw the screen again?',
      'A ref is for values the screen does not show. A value the screen shows belongs in state: const [rings, setRings] = useState(0).'],
    checks: [
      { label: 'Starts at 0', run: function (t) { return num(t.text('.big')) === 0; } },
      { label: 'One ring shows 1', run: async function (t) { await t.click('Ring'); return num(t.text('.big')) === 1; } },
      { label: 'Three rings show 3', run: async function (t) { await t.click('Ring'); await t.click('Ring'); return num(t.text('.big')) === 3; } }],
    senior: function (c) { return !/useRef/.test(c) && updater('setRings').test(c); },
    seniorNote: 'State for what the screen shows, and an updater so every ring builds on the latest count. That is the rule interviewers want: refs for values that should not trigger a render, state for everything else.',
    juniorNote: 'It works. Two small upgrades: drop the ref completely, and use the updater form setRings(r => r + 1). Try it for the Senior badge.',
    quiz: { q: 'When is useRef the right choice instead of useState?',
      options: ['Whenever you want faster renders.',
        'For values that must survive renders but should not redraw the screen, like a timer id or a DOM node.',
        'For numbers. Strings and objects go in state.'],
      answer: 1,
      explain: 'Changing ref.current never triggers a render. That is perfect for timer ids, DOM nodes and previous values, and wrong for anything the user needs to see.' }
  },
  {
    id: 'xmas-elf', num: 'X3', title: 'The Lost Elf', component: 'ElfWorkshop', unlock: '2026-12-21', xmas: true,
    topic: 'Context providers',
    brief: 'The workshop lights switch between festive and night, but the elf is stuck on "plain" and never hears about it. Get the elf the current lights.',
    starter: lines([
      'const LightsContext = createContext(\'plain\');',
      '',
      'function Elf() {',
      '  const lights = useContext(LightsContext);',
      '  return <div className="big">{lights}</div>;',
      '}',
      '',
      'function ElfWorkshop() {',
      '  const [lights, setLights] = useState(\'festive\');',
      '  const flip = () => setLights(lights === \'festive\' ? \'night\' : \'festive\');',
      '',
      '  return (',
      '    <div className="panel">',
      '      <LightsContext.Provider value={lights}>',
      '        <span className="label">Workshop lights</span>',
      '      </LightsContext.Provider>',
      '      <Elf />',
      '      <button onClick={flip}>Switch lights</button>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'useContext reads the nearest Provider above the component. Where is Elf compared to the Provider?',
      'Elf sits outside the Provider, so it gets the default value "plain". Move Elf inside it (in React 19 you can write <LightsContext value={lights}> too).'],
    checks: [
      { label: 'Elf sees festive lights', run: function (t) { return t.text('.big') === 'festive'; } },
      { label: 'Switching reaches the elf', run: async function (t) { await t.click('Switch lights'); return t.text('.big') === 'night'; } },
      { label: 'And back again', run: async function (t) { await t.click('Switch lights'); return t.text('.big') === 'festive'; } }],
    senior: function (c) { return /<LightsContext\s+value=/.test(c); },
    seniorNote: 'You used the React 19 form, <LightsContext value={...}>, which replaces .Provider. Knowing what changed in React 19 is a strong signal in interviews.',
    juniorNote: 'Fixed: the elf is inside the Provider now. In React 19 the context itself is the provider: <LightsContext value={lights}>. Try it for the Senior badge.',
    quiz: { q: 'What does useContext return for a component with no matching Provider above it?',
      options: ['undefined, always.',
        'The default value passed to createContext.',
        'It throws an error.'],
      answer: 1,
      explain: 'Without a Provider above it, useContext returns the default from createContext. No error, which is why this bug hides so well.' }
  },
  {
    id: 'xmas-wishlist', num: 'X4', title: 'The Stale Wishlist', component: 'Grotto', unlock: '2026-12-22', xmas: true,
    topic: 'Props vs state: no copying props into state',
    brief: 'The counter says more gifts are coming, but the wishlist never grows past the first one. Make the list show every wish.',
    starter: lines([
      'function Wishlist({ wishes }) {',
      '  const [items] = useState(wishes);',
      '  return <ul>{items.map(w => <li key={w}>{w}</li>)}</ul>;',
      '}',
      '',
      'function Grotto() {',
      '  const [wishes, setWishes] = useState([\'Gift 1\']);',
      '  const add = () => setWishes([...wishes, \'Gift \' + (wishes.length + 1)]);',
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Wishes</span>',
      '      <div className="big">{wishes.length}</div>',
      '      <Wishlist wishes={wishes} />',
      '      <button onClick={add}>Add wish</button>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'useState(wishes) only uses wishes on the first render. What happens to items when the prop changes later?',
      'Wishlist does not need its own copy at all. Map over the wishes prop directly.'],
    checks: [
      { label: 'Shows the first wish', run: function (t) { return t.all('li').length === 1 && num(t.text('.big')) === 1; } },
      { label: 'A new wish appears', run: async function (t) { await t.click('Add wish'); return t.all('li').length === 2; } },
      { label: 'List and count agree', run: async function (t) { await t.click('Add wish'); return t.all('li').length === 3 && num(t.text('.big')) === 3 && /Gift 3/.test(t.text('ul')); } }],
    senior: function (c) { var m = c.match(/function\s+Wishlist[\s\S]*?\n\}/); return !!m && !/useState|useEffect/.test(m[0]); },
    seniorNote: 'One source of truth: the list reads the prop directly, so it can never fall out of step. Interviewers call the bug you fixed "copying props into state".',
    juniorNote: 'Syncing with an effect works, but it renders twice and can still drift. Simply use the prop: wishes.map(...). Try it for the Senior badge.',
    quiz: { q: 'Why did the list stop at one wish?',
      options: ['Keys must be numbers.',
        'useState only used the prop as its starting value, so later changes to the prop were ignored.',
        'Arrays cannot be passed as props.'],
      answer: 1,
      explain: 'The argument to useState is only read on the first render. After that the copy lives on its own, so the list kept showing the first wish.' }
  },
  {
    id: 'xmas-boss', num: 'X7', title: 'The Final Boss', component: 'SantaHQ', unlock: '2026-12-25', xmas: true,
    topic: 'useReducer: immutable updates and every action handled',
    brief: 'Christmas Day. Sir Segfault has hidden two bugs in Santa\'s reducer: delivering does nothing on screen, and Reset crashes the whole HQ. Fix both.',
    starter: lines([
      'function reducer(state, action) {',
      '  switch (action.type) {',
      '    case \'wrap\':',
      '      return { ...state, wrapped: state.wrapped + 1 };',
      '    case \'deliver\':',
      '      state.delivered = state.delivered + state.wrapped;',
      '      state.wrapped = 0;',
      '      return state;',
      '  }',
      '}',
      '',
      'function SantaHQ() {',
      '  const [hq, dispatch] = useReducer(reducer, { wrapped: 0, delivered: 0 });',
      '',
      '  return (',
      '    <div className="panel">',
      '      <span className="label">Wrapped: {hq.wrapped}</span>',
      '      <div className="big">{hq.delivered}</div>',
      '      <button onClick={() => dispatch({ type: \'wrap\' })}>Wrap</button>',
      '      <button onClick={() => dispatch({ type: \'deliver\' })}>Deliver</button>',
      '      <button onClick={() => dispatch({ type: \'reset\' })}>Reset</button>',
      '    </div>',
      '  );',
      '}']),
    hints: [
      'Two clues. Deliver changes the old state object and returns the same one, so React sees no change. And which case handles reset?',
      'Return a new object for deliver: { delivered: state.delivered + state.wrapped, wrapped: 0 }. Add a reset case, and a default that returns state so an unknown action never returns undefined.'],
    checks: [
      { label: 'Wrapping counts', run: async function (t) { await t.click('Wrap'); await t.click('Wrap'); return /Wrapped: 2/.test(t.text('.label')); } },
      { label: 'Delivering shows on screen', run: async function (t) { await t.click('Deliver'); return num(t.text('.big')) === 2 && /Wrapped: 0/.test(t.text('.label')); } },
      { label: 'Reset clears everything, no crash', run: async function (t) { await t.click('Wrap'); await t.click('Reset'); return t.alive() && num(t.text('.big')) === 0 && /Wrapped: 0/.test(t.text('.label')); } },
      { label: 'HQ still works after reset', run: async function (t) { await t.click('Wrap'); await t.click('Deliver'); return t.alive() && num(t.text('.big')) === 1; } }],
    senior: function (c) { return /default\s*:/.test(c); },
    seniorNote: 'New objects for every change and a default case, so no action can ever return undefined. Interviewers love the default: it shows you design for the action you forgot.',
    juniorNote: 'Both bugs are fixed. Add a default case that returns state (or throws a clear error) so a future action can never return undefined. Try it for the Senior badge.',
    quiz: { q: 'Why did Deliver change nothing on screen?',
      options: ['useReducer ignores actions named deliver.',
        'The reducer changed the old object and returned it, so React saw the same state and skipped the render.',
        'Numbers in state must be strings.'],
      answer: 1,
      explain: 'React compares the old and new state with Object.is. Returning the same object, even after changing it, looks like "no change", so nothing redraws.' }

  }];

  /* ---------- saved progress (fails safely if storage is blocked) ---------- */
  var KEY = 'tk-react-lab-v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var state = load();
  state.xp = state.xp || 0; state.done = state.done || {}; state.code = state.code || {}; state.hints = state.hints || {};

  var RANKS = [[0, 'Intern'], [150, 'Junior'], [500, 'Mid-level'], [1000, 'Senior'], [1600, 'Staff']];
  function rank(xp) {
    var r = RANKS[0], next = null;
    for (var i = 0; i < RANKS.length; i++) { if (xp >= RANKS[i][0]) { r = RANKS[i]; next = RANKS[i + 1] || null; } }
    return { name: r[1], from: r[0], to: next ? next[0] : r[0], next: next ? next[1] : null };
  }

  /* ---------- pick the challenge (?c=<id>, default: first not yet cleared) ---------- */
  window.TekiLabChallenges = CHALLENGES.map(function (c) { return c.id; });   // used by the automated tests
  // Christmas bugs open at 06:00 Irish time (UTC in December) on their day. Automated tests see them all.
  function isOpen(c) { return !c.unlock || navigator.webdriver || Date.now() >= Date.parse(c.unlock + 'T06:00:00Z'); }
  function opensOn(c) { return new Date(c.unlock + 'T12:00:00Z').toLocaleDateString('en-IE', { day: 'numeric', month: 'short' }); }
  window.TekiLabOpen = CHALLENGES.filter(isOpen).map(function (c) { return c.id; });
  var wanted = new URLSearchParams(location.search).get('c');
  var ch = CHALLENGES.filter(function (c) { return c.id === wanted && isOpen(c); })[0] ||
    CHALLENGES.filter(function (c) { return isOpen(c) && !state.done[c.id]; })[0] || CHALLENGES[0];
  var idx = CHALLENGES.indexOf(ch);
  // Shared with lab-hud.js (copy-paste rule) and lab-mascot.js (live feedback). Kept small on purpose.
  window.TekiLabApi = { id: ch.id,
    addXp: function (n, why) { var before = state.xp; addXp(n, why); return state.xp - before; },   // the XP actually gained or lost
    isSenior: function (code) { return typeof ch.senior === 'function' && !!ch.senior(code); } };

  /* ---------- DOM ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var editor = $('labCode'), preview = $('labPreview'), errorBox = $('labError'), checksList = $('labChecks');

  function hud() {
    var r = rank(state.xp);
    $('labRank').textContent = r.name;
    $('labXp').textContent = state.xp + ' XP';
    $('labXpBar').style.width = (r.next ? Math.round((state.xp - r.from) / (r.to - r.from) * 100) : 100) + '%';
    $('labNext').textContent = r.next ? (r.to - state.xp) + ' XP to ' + r.next : 'Top rank';
    $('labCleared').textContent = Object.keys(state.done).length + ' / ' + CHALLENGES.filter(isOpen).length + ' cleared';   // locked Christmas bugs don't count yet
    map();
  }
  function map() {
    var box = $('labMap'); if (!box) return;
    box.innerHTML = '';
    CHALLENGES.forEach(function (c) {
      var d = state.done[c.id], open = isOpen(c), a = document.createElement(open ? 'a' : 'span');
      if (open) a.href = '?c=' + c.id;
      a.className = 'lab-node' + (c.xmas ? ' xmas' : '') + (open ? '' : ' locked') + (c === ch ? ' current' : '') + (d ? ' done' : '') + (d && (d.senior || !c.senior) ? ' star' : '');
      a.setAttribute('aria-label', c.num + ' ' + (open ? c.title + (d ? ', cleared' : '') : 'Christmas bug, opens ' + opensOn(c)));
      if (c === ch) a.setAttribute('aria-current', 'page');
      a.innerHTML = '<b></b><span></span>';
      a.firstChild.textContent = c.num; a.lastChild.textContent = open ? c.title.replace(/^The /, '') : 'Opens ' + opensOn(c);
      box.appendChild(a);
      if (c === ch) requestAnimationFrame(function () { box.scrollLeft = Math.max(0, a.offsetLeft - box.offsetLeft - 12); });   // keep the current mission in view
    });
  }
  function addXp(n, why) {
    state.xp = Math.max(0, state.xp + n); save(); hud();
    var f = document.createElement('span');
    f.className = 'lab-float' + (n < 0 ? ' neg' : '');
    f.textContent = (n > 0 ? '+' : '') + n + ' XP ' + (why || '');
    $('labHud').appendChild(f);
    setTimeout(function () { f.remove(); }, 1600);
  }

  /* ---------- errors ---------- */
  function friendly(e) {
    var m = String(e && e.message || e);
    if (/Unexpected token|Unterminated|Expected|Unexpected character/.test(m)) return 'Syntax error: ' + m + '. Check your brackets, quotes and tags.';
    if (/Too many re-renders|Maximum update depth/.test(m)) return 'Too many re-renders: something keeps setting state in a loop.';
    if (/is not defined/.test(m)) return m + '. Check the spelling, or that you declared it.';
    return m;
  }
  function showError(e) { errorBox.hidden = !e; errorBox.textContent = e ? friendly(e) : ''; }
  // Errors thrown by the reader's own click handlers or timers.
  window.addEventListener('error', function (e) { if (e.error) showError(e.error); });
  var activeTest = null;
  window.addEventListener('unhandledrejection', function (e) {
    if (activeTest) { activeTest.rejections += 1; e.preventDefault(); }
  });

  // Error boundary: a broken component shows a message instead of taking the page down.
  function Boundary(p) { R.Component.call(this, p); this.state = { err: null }; }
  Boundary.prototype = Object.create(R.Component.prototype);
  Boundary.getDerivedStateFromError = function (err) { return { err: err }; };
  Boundary.prototype.componentDidCatch = function (err) { if (this.props.onError) this.props.onError(err); };
  Boundary.prototype.render = function () { return this.state.err ? null : this.props.children; };

  function scopeOf(world) {
    var s = {};
    Object.keys(world || {}).forEach(function (k) { if (k.charAt(0) !== '_') s[k] = world[k]; });
    return s;
  }

  /* ---------- live preview ---------- */
  var pv = { root: null, world: null, Comp: null, shown: true, timer: null, key: 0 };
  function renderPreview() {
    if (!pv.root) pv.root = Lab.createRoot(preview);
    var kids = pv.shown && pv.Comp ? h(Boundary, { key: pv.key, onError: showError }, h(pv.Comp)) : h('p', { className: 'lab-closed' }, pv.Comp ? 'Panel removed' : 'Fix the error to see the result');
    pv.root.render(kids);
    stat();
  }
  function rebuild() {
    var code = editor.value;
    state.code[ch.id] = code; save();
    if (pv.world && pv.world._stop) pv.world._stop();
    pv.world = ch.world ? ch.world('preview') : {};
    try { pv.Comp = Lab.makeComponent(code, ch.component, scopeOf(pv.world)); showError(null); }
    catch (e) { pv.Comp = null; showError(e); }
    pv.key += 1; pv.shown = true;
    renderPreview();
  }
  function scheduleRebuild() { clearTimeout(pv.timer); pv.timer = setTimeout(rebuild, 500); }
  function stat() { var el = $('labStat'); if (el) el.textContent = ch.stat && pv.world ? ch.stat(pv.world) : ''; }
  function controls() {
    var box = $('labControls'); box.innerHTML = '';
    (ch.controls || []).forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn btn-outline btn-sm'; b.textContent = c.label;
      b.addEventListener('click', function () {
        if (c.toggle) { pv.shown = !pv.shown; if (pv.shown) pv.key += 1; renderPreview(); }
        else { c.run(pv.world); stat(); }
      });
      box.appendChild(b);
    });
    box.hidden = !(ch.controls || []).length;
  }

  /* ---------- hidden test run ---------- */
  function harness(code) {
    var world = ch.world ? ch.world('test') : {};
    var host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.className = 'lab-test-host';   // off-screen, same styles as the arena
    document.body.appendChild(host);
    var root = null, Comp = null;
    var t = { host: host, world: world, rejections: 0, crashed: null };
    try { Comp = Lab.makeComponent(code, ch.component, scopeOf(world)); } catch (e) { t.crashed = e; showError(e); }
    t.compiled = !!Comp;
    var onError = function (e) { t.crashed = e; showError(e); };
    t.settle = function () { return wait(0).then(function () { return wait(0); }); };
    t.mount = function () {
      if (!Comp) return;
      root = Lab.createRoot(host);
      try { Lab.flushSync(function () { root.render(h(Boundary, { onError: onError }, h(Comp))); }); }
      catch (e) { onError(e); }
    };
    t.unmount = function () { if (root) { root.unmount(); root = null; } };
    t.alive = function () { return !t.crashed && host.childElementCount > 0; };
    t.q = function (s) { return host.querySelector(s); };
    t.all = function (s) { return Array.prototype.slice.call(host.querySelectorAll(s)); };
    t.text = function (s) { var el = t.q(s); return el ? el.textContent.trim() : ''; };
    // The control inside the list row whose name is label.
    t.row = function (label, sel) {
      var li = t.all('li').filter(function (l) { var s = l.querySelector('span'); return s && s.textContent.trim() === label; })[0];
      return li ? li.querySelector(sel) : null;
    };
    // Click the first button ('button') or the button with this exact text.
    t.click = function (target) {
      var el = target === 'button' ? t.q('button') : t.all('button').filter(function (b) { return b.textContent.trim() === target; })[0];
      if (el) el.click();
      return t.settle();
    };
    // Set an input's value the way typing does, so React's onChange fires.
    var setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    t.type = function (el, value) {
      if (!el) return t.settle();
      setter.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return t.settle();
    };
    t.cleanup = function () { t.unmount(); host.remove(); if (world._stop) world._stop(); };
    t.mount();
    return t;
  }

  function runChecks() {
    var t = harness(editor.value);
    activeTest = t;
    var items = ch.checks.map(function (c) { var li = document.createElement('li'); li.textContent = c.label; return li; });
    checksList.innerHTML = ''; items.forEach(function (li) { checksList.appendChild(li); });
    var results = [], chain = t.settle();
    ch.checks.forEach(function (c, i) {
      chain = chain.then(function () {
        if (!t.compiled) return false;   // broken code: nothing can pass
        return Promise.resolve().then(function () { return c.run(t); }).catch(function () { return false; });
      }).then(function (pass) { results.push(!!pass); items[i].className = pass ? 'pass' : 'fail'; });
    });
    return chain.then(function () {
      t.cleanup(); activeTest = null;
      return results.length === ch.checks.length && results.every(Boolean);
    });
  }

  /* ---------- win flow ---------- */
  function win() {
    var code = editor.value, prev = state.done[ch.id] || {}, first = !state.done[ch.id];
    var tiered = typeof ch.senior === 'function', senior = tiered ? ch.senior(code) : true;
    var gained = 0;
    if (first) gained += 100;
    if (tiered && senior && !prev.senior) gained += 50;
    state.done[ch.id] = { senior: senior || !!prev.senior, quiz: !!prev.quiz };
    if (gained) addXp(gained, tiered && senior && !prev.senior ? '· Senior fix' : '· Bug squashed');
    save(); hud();
    $('winTitle').textContent = !tiered ? 'Clean fix. Bug squashed.' : senior ? 'Senior fix. Bug squashed.' : 'Bug squashed.';
    $('winBadge').textContent = !tiered ? 'CLEAN FIX' : senior ? 'SENIOR BADGE' : 'JUNIOR FIX';
    $('winBadge').className = 'lab-badge' + (senior ? ' gold' : '');
    $('winNote').textContent = senior ? ch.seniorNote : ch.juniorNote;
    buildQuiz();
    var next = CHALLENGES[idx + 1];
    $('labNextLink').hidden = !next;
    if (next) { $('labNextLink').href = '?c=' + next.id; $('labNextLink').textContent = 'Next: ' + next.num + ' ' + next.title; }
    $('labWin').hidden = false;
    $('labWin').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function buildQuiz() {
    var q = ch.quiz, box = $('quizOptions');
    $('quizQ').textContent = 'Interview follow-up: ' + q.q; $('quizExplain').hidden = true; box.innerHTML = '';
    q.options.forEach(function (o, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lab-option'; b.textContent = o;
      b.onclick = function () {
        Array.prototype.forEach.call(box.children, function (x) { x.disabled = true; });
        var right = i === q.answer;
        b.classList.add(right ? 'right' : 'wrong');
        box.children[q.answer].classList.add('right');
        $('quizExplain').hidden = false;
        $('quizExplain').textContent = (right ? 'Correct. ' : 'Not quite. ') + q.explain;
        if (right && !state.done[ch.id].quiz) { state.done[ch.id].quiz = true; save(); addXp(50, '· Follow-up'); }
      };
      box.appendChild(b);
    });
  }

  /* ---------- wire up ---------- */
  $('labNum').textContent = 'BUG HUNT ' + ch.num + ' / ' + CHALLENGES.length;
  $('labTitle').textContent = ch.title;
  $('labTopic').textContent = ch.topic;
  $('labBrief').textContent = ch.brief;
  editor.value = state.code[ch.id] || ch.starter;
  editor.addEventListener('input', scheduleRebuild);
  editor.addEventListener('keydown', function (e) { if (e.key === 'Tab') { e.preventDefault(); insert('  '); } });
  function insert(text) {
    var s = editor.selectionStart, e = editor.selectionEnd;
    editor.setRangeText(text, s, e, 'end'); editor.focus(); scheduleRebuild();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-key]'), function (b) {
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the editor focused
    b.addEventListener('click', function () { insert(b.getAttribute('data-key')); });
  });
  $('labRun').addEventListener('click', function () {
    var btn = this; btn.disabled = true;
    clearTimeout(pv.timer); rebuild();
    $('labVerdict').textContent = 'Running checks...'; $('labVerdict').className = 'lab-verdict';
    runChecks().then(function (pass) {
      btn.disabled = false;
      $('labVerdict').textContent = pass ? 'All checks passed.' : 'Not yet. Check the red items, then try again.';
      $('labVerdict').className = 'lab-verdict ' + (pass ? 'ok' : 'no');
      if (pass) win();
    });
  });
  $('labReset').addEventListener('click', function () {
    editor.value = ch.starter; rebuild();
    checksList.innerHTML = ''; $('labVerdict').textContent = '';
  });
  var hintBox = $('labHintText');
  function showHints() {
    var used = state.hints[ch.id] || 0;
    hintBox.innerHTML = '';
    for (var i = 0; i < used; i++) { var p = document.createElement('p'); p.textContent = 'Hint ' + (i + 1) + ': ' + ch.hints[i]; hintBox.appendChild(p); }
    $('labHint').textContent = used < ch.hints.length ? 'Hint (−15 XP)' : 'No more hints';
    $('labHint').disabled = used >= ch.hints.length;
  }
  $('labHint').addEventListener('click', function () {
    var used = state.hints[ch.id] || 0;
    if (used >= ch.hints.length) return;
    state.hints[ch.id] = used + 1; save();
    if (!state.done[ch.id]) addXp(-15, '· Hint');
    showHints();
  });
  $('labGuide').href = GUIDE;
  setInterval(stat, 300);
  controls(); showHints(); hud(); rebuild();
})();
