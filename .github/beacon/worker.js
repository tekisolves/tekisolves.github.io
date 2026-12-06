// Teki Solves engagement beacon: a free Cloudflare Worker that stores anonymous page totals
// in Workers Analytics Engine (free plan: 100k data points a day, kept 3 months).
//
// What one data point holds: page path, kind ("page", a lab event, or a click to a store or the sign-up page), device class (phone/tablet/desktop),
// seconds the page was actually visible, and how far down it was scrolled (0-100).
// What it never holds: IP address, cookies, user agent, referrer, or any id that links visits together.
// The admin dashboard reads the totals with the Analytics Engine SQL API.

const ORIGINS = ['https://tekisolves.github.io'];          // add the custom domain here when it moves
const KINDS = new Set(['page', 'lab-start', 'lab-pass', 'lab-fail', 'lab-hint', 'buy-click', 'subscribe-click']);

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0], 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' } });
    if (req.method !== 'POST' || !ORIGINS.includes(origin)) return new Response(null, { status: 204, headers: cors });

    const text = await req.text();
    if (text.length > 600) return new Response(null, { status: 204, headers: cors });   // tiny payloads only
    let d; try { d = JSON.parse(text); } catch { return new Response(null, { status: 204, headers: cors }); }

    const path = String(d.p || '').slice(0, 120).replace(/[?#].*$/, '');   // never keep query strings (save codes live there)
    const kind = KINDS.has(d.k) ? d.k : 'page';
    const dev = ['phone', 'tablet', 'desktop'].includes(d.d) ? d.d : 'desktop';
    const item = String(d.i || '').slice(0, 40).replace(/[^a-z0-9-]/gi, '');   // lab challenge id, if any
    const secs = Math.max(0, Math.min(3600, Number(d.t) || 0));
    const scroll = Math.max(0, Math.min(100, Number(d.s) || 0));
    if (!path.startsWith('/')) return new Response(null, { status: 204, headers: cors });

    env.BEACON.writeDataPoint({ blobs: [path, kind, dev, item], doubles: [secs, scroll], indexes: [path] });
    return new Response(null, { status: 204, headers: cors });
  },
};
