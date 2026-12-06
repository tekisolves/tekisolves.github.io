# Engagement beacon

Free, cookie-free reading time and scroll depth, plus Lab moments. Cloudflare Web Analytics counts visits; this tells us whether people actually read and play.

**How it works**
- `source/beacon.js` (on every page when `BEACON_URL` is set) sends one tiny message when a page is hidden or closed: path, seconds visible, scroll %, device class. On the Labs it also sends start, pass, fail and hint per challenge.
- `worker.js` checks the origin, drops query strings, clamps the numbers and writes one data point to Workers Analytics Engine (dataset `teki_engagement`).
- The admin dashboard reads the last 7 days with the Analytics Engine SQL API ("Engagement" section).
- Nothing personal: no cookies, no storage, no IP, no ids. Global Privacy Control and Do Not Track switch it off. The privacy policy says so.

**Cost:** Workers free plan (100k requests a day) and Analytics Engine free tier. No card needed.

**One-time setup (owner)**
1. Cloudflare dashboard > My Profile > API Tokens > edit the existing token. Add: Account > Workers Scripts > Edit, and Account > Account Analytics > Read.
2. GitHub > Actions > "Engagement beacon" > Run workflow. The log ends with the URL, like `https://teki-beacon.<name>.workers.dev`.
3. GitHub > Settings > Secrets and variables > Actions > Variables > New: `BEACON_URL` = that URL.
4. The next site deploy adds the script. Data shows on the dashboard within a few hours.

**When the site moves to its own domain:** add the new origin to `ORIGINS` in `worker.js`.
