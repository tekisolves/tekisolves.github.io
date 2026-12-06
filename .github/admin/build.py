#!/usr/bin/env python3
"""Builds the private Teki Solves admin dashboard: one page with everything that needs the owner.

Runs in GitHub Actions (admin.yml) and is deployed straight to Cloudflare Pages, which sits
behind Cloudflare Access (only tekisolutions2@gmail.com can open it). Nothing here is
committed or published on the public site, and no secrets go into the page.

Local preview:  python3 .github/admin/build.py --seo /tmp/seo.txt   (writes admin-dist/index.html)
"""
import argparse, datetime as dt, glob, html, json, os, re, sys, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, os.path.join(ROOT, ".github", "social"))
import engine  # noqa: E402  (shares the calendar and the "needs you" checks with the daily email)

E = lambda s: html.escape(str(s))
REPO = os.environ.get("GITHUB_REPOSITORY", "tekisolves/tekisolves.github.io")
GH = f"https://github.com/{REPO}"


def gh(path):
    """GitHub REST call with the workflow's own token. Returns None if unavailable."""
    tok = os.environ.get("GH_TOKEN")
    if not tok:
        return None
    req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/{path}",
                                 headers={"Authorization": f"Bearer {tok}", "Accept": "application/vnd.github+json"})
    try:
        return json.load(urllib.request.urlopen(req, timeout=30))
    except Exception as e:
        print("github api:", path, e)
        return None


def blog_posts(today):
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, "source", "blog", "*.md"))):
        raw = open(f).read()
        head = raw.split("---")[1] if raw.startswith("---") else ""
        meta = dict(re.findall(r"^(\w+):\s*(.*)$", head, re.M))
        slug = os.path.splitext(os.path.basename(f))[0]
        if meta.get("draft", "").lower() in ("true", "yes", "1"):
            state = "draft"
        elif meta.get("date", "") > today:
            state = "scheduled"
        else:
            state = "live"
        out.append({"slug": slug, "title": meta.get("title", slug), "date": meta.get("date", "?"), "state": state,
                    "made": meta.get("made", "")})
    return sorted(out, key=lambda p: p["date"], reverse=True)


# Scheduled jobs and how often each should run. If one goes quiet, the dashboard says so.
JOBS = {
    "deploy.yml": ("Site deploy", None),
    "seo-bot.yml": ("SEO bot", 26),
    "content-coach.yml": ("Content coach", 26),
    "devto.yml": ("dev.to cross-post", 3),
    "social.yml": ("Social queue top-up", 26),
    "social-remind.yml": ("12:30 daily check", 26),
    "blog-scheduler.yml": ("Blog scheduler", 26),
    "admin.yml": ("This dashboard", 7),
}


def job_health(now):
    rows = []
    for wf, (label, every_h) in JOBS.items():
        runs = (gh(f"actions/workflows/{wf}/runs?per_page=1") or {}).get("workflow_runs") or []
        if not runs:
            rows.append((label, "no runs yet", "warn", None)); continue
        r = runs[0]
        when = dt.datetime.fromisoformat(r["created_at"].replace("Z", "+00:00"))
        age_h = (now - when).total_seconds() / 3600
        bad = r.get("conclusion") not in ("success", None, "skipped")
        stale = every_h and age_h > every_h
        state = "bad" if bad else ("warn" if stale else "ok")
        note = f"{r.get('conclusion') or r.get('status')}, {age_h:.0f}h ago" + (" (late)" if stale else "")
        rows.append((label, note, state, r.get("html_url")))
    return rows


def cf_sql(query):
    """Analytics Engine SQL API (free). Returns rows, or None without Cloudflare secrets."""
    tok, acc = os.environ.get("CF_TOKEN"), os.environ.get("CF_ACCOUNT")
    if not tok or not acc:
        return None
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{acc}/analytics_engine/sql",
                                 data=query.encode(), headers={"Authorization": f"Bearer {tok}"})
    try:
        return json.load(urllib.request.urlopen(req, timeout=30)).get("data", [])
    except Exception as e:
        print("analytics engine:", e)
        return None


def engagement():
    """Last 7 days from the beacon: reading time and scroll per page, and how each Lab challenge is going."""
    w = "timestamp > NOW() - INTERVAL '7' DAY"
    pages = cf_sql(f"""SELECT blob1 AS path, SUM(_sample_interval) AS views,
        SUM(_sample_interval * double1) / SUM(_sample_interval) AS secs,
        SUM(_sample_interval * double2) / SUM(_sample_interval) AS scroll
        FROM teki_engagement WHERE blob2 = 'page' AND {w}
        GROUP BY path ORDER BY views DESC LIMIT 15 FORMAT JSON""")
    devices = cf_sql(f"""SELECT blob3 AS device, SUM(_sample_interval) AS views FROM teki_engagement
        WHERE blob2 = 'page' AND {w} GROUP BY device ORDER BY views DESC FORMAT JSON""")
    lab = cf_sql(f"""SELECT blob4 AS item, blob2 AS kind, SUM(_sample_interval) AS n FROM teki_engagement
        WHERE blob2 LIKE 'lab-%' AND blob4 != '' AND {w} GROUP BY item, kind FORMAT JSON""")
    clicks = cf_sql(f"""SELECT blob2 AS kind, blob4 AS item, blob1 AS path, SUM(_sample_interval) AS n FROM teki_engagement
        WHERE blob2 IN ('buy-click', 'subscribe-click') AND {w} GROUP BY kind, item, path ORDER BY n DESC LIMIT 15 FORMAT JSON""")
    if pages is None:
        return "<p class='muted'>No engagement data yet. It appears once the beacon Worker is live and BEACON_URL is set (see .github/beacon/README.md).</p>"
    if not pages:
        return "<p class='muted'>The beacon is live but nothing came in during the last 7 days.</p>"
    rows = "".join(f"<tr><td>{E(r['path'])}</td><td>{int(float(r['views']))}</td><td>{float(r['secs']):.0f}s</td><td>{float(r['scroll']):.0f}%</td></tr>" for r in pages)
    out = "<table><tr><td class='muted'>Page</td><td class='muted'>Views</td><td class='muted'>Read time</td><td class='muted'>Scrolled</td></tr>" + rows + "</table>"
    if devices:
        out += "<p class='muted'>Devices: " + ", ".join(f"{E(d['device'])} {int(float(d['views']))}" for d in devices) + "</p>"
    if lab:
        by = {}
        for r in lab:
            by.setdefault(r["item"], {})[r["kind"]] = int(float(r["n"]))
        out += "<table><tr><td class='muted'>Challenge</td><td class='muted'>Started</td><td class='muted'>Passed</td><td class='muted'>Hints</td><td class='muted'>Pass rate</td></tr>"
        for item, k in sorted(by.items(), key=lambda x: -x[1].get("lab-start", 0)):
            st, ps = k.get("lab-start", 0), k.get("lab-pass", 0)
            out += f"<tr><td>{E(item)}</td><td>{st}</td><td>{ps}</td><td>{k.get('lab-hint', 0)}</td><td>{(100 * ps // st) if st else 0}%</td></tr>"
        out += "</table><p class='muted'>A low pass rate with many hints means the challenge is too hard or the hint is unclear.</p>"
    if clicks:
        out += "<table><tr><td class='muted'>Click</td><td class='muted'>Product</td><td class='muted'>From page</td><td class='muted'>Count</td></tr>"
        out += "".join(f"<tr><td>{'Buy' if r['kind'] == 'buy-click' else 'Sign-up'}</td><td>{E(r['item'])}</td><td>{E(r['path'])}</td><td>{int(float(r['n']))}</td></tr>" for r in clicks)
        out += "</table><p class='muted'>Compare buy clicks with Gumroad sales to see which pages actually sell.</p>"
    return out


def seo_summary(path):
    if not path or not os.path.exists(path):
        return None, [], []
    text = open(path).read()
    crit = [l[9:].strip() for l in text.splitlines() if l.startswith("CRITICAL")]
    warn = [l[9:].strip() for l in text.splitlines() if l.startswith("warning")]
    m = re.search(r"(\d+) pages checked", text)
    return (m.group(1) if m else "?"), crit, warn


CSS = """*{box-sizing:border-box}body{margin:0;background:#101311;color:#F4F3ED;font:16px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif}
main{max-width:860px;margin:0 auto;padding:24px 18px 60px}
h1{font-size:26px;margin:0 0 4px}h2{font-size:15px;letter-spacing:.12em;text-transform:uppercase;color:#B2DD31;margin:34px 0 10px;font-weight:600}
.sub{color:#A9B1AA;font-size:14px;margin:0}
.card{background:#1A201C;border:1px solid rgba(244,243,237,.1);border-radius:14px;padding:14px 16px;margin:8px 0}
.need{border-left:4px solid #F2B63D}.good{border-left:4px solid #B2DD31}
table{width:100%;border-collapse:collapse;font-size:14px}td{padding:7px 6px;border-bottom:1px solid rgba(244,243,237,.08);vertical-align:top}
.tag{display:inline-block;font:600 11px/1 monospace;letter-spacing:.06em;padding:5px 7px;border-radius:6px;text-transform:uppercase}
.ok{background:rgba(178,221,49,.15);color:#B2DD31}.warn{background:rgba(242,182,61,.15);color:#F2B63D}.bad{background:rgba(255,90,90,.15);color:#FF7A7A}
.live{background:rgba(178,221,49,.15);color:#B2DD31}.scheduled{background:rgba(120,170,255,.15);color:#9BB8FF}.draft{background:rgba(244,243,237,.1);color:#C9CFC9}
a{color:#B2DD31}.muted{color:#A9B1AA}.btn{display:inline-block;background:#B2DD31;color:#101311;font-weight:700;padding:8px 14px;border-radius:999px;text-decoration:none;margin-top:6px}"""


def build(seo_path, out_dir):
    now = dt.datetime.now(engine.TZ)
    today = now.date().isoformat()
    needs, _ = engine.needs_report(now)
    cal, _ = engine.calendar()
    upcoming = [c for c in cal if now <= c[0] <= now + dt.timedelta(days=14)]
    pages, crit, warn = seo_summary(seo_path)
    prs = gh("pulls?state=open&per_page=20") or []
    jobs = job_health(dt.datetime.now(dt.timezone.utc))
    posts = blog_posts(today)
    plan = json.load(open(os.path.join(ROOT, ".github", "content-coach", "plan.json")))
    todo = [t for t in plan["tasks"] if t.get("done_when") and not os.path.exists(os.path.join(ROOT, t["done_when"]))][:3]

    # Everything that needs a decision goes at the top.
    actions = [f"<div class='card need'>{E(n)}</div>" for n in needs]
    actions += [f"<div class='card need'>Pull request waiting for you: <a href='{E(p['html_url'])}'>#{p['number']} {E(p['title'])}</a></div>" for p in prs]
    actions += [f"<div class='card need'>SEO critical: {E(c)}</div>" for c in crit]
    actions += [f"<div class='card need'>Job needs a look: {E(l)} ({E(n)})" + (f" <a href='{E(u)}'>open</a>" if u else "") + "</div>"
                for l, n, st, u in jobs if st == "bad"]
    if not actions:
        actions = ["<div class='card good'>Nothing needs you right now. Everything is scheduled and passing.</div>"]

    cal_rows = "".join(f"<tr><td>{c[0]:%a %d %b %H:%M}</td><td>{E(c[1])}</td><td>{E(c[2])}</td><td class='muted'>{E(c[3])}</td></tr>" for c in upcoming) \
        or "<tr><td class='muted'>Nothing scheduled in the next 14 days.</td></tr>"
    blog_rows = "".join(
        f"<tr><td><span class='tag {p['state']}'>{p['state']}</span></td><td>{E(p['date'])}</td><td>"
        + (f"<a href='{engine.SITE}/blog/{p['slug']}/'>{E(p['title'])}</a>" if p["state"] == "live" else E(p["title"]))
        + "</td></tr>" for p in posts)
    job_rows = "".join(f"<tr><td>{E(l)}</td><td><span class='tag {st}'>{st}</span></td><td class='muted'>{E(n)}</td></tr>" for l, n, st, u in jobs)
    seo_block = ("<p class='muted'>No SEO results in this build.</p>" if pages is None else
                 f"<p>{pages} pages checked: <span class='tag {'bad' if crit else 'ok'}'>{len(crit)} critical</span> "
                 f"<span class='tag {'warn' if warn else 'ok'}'>{len(warn)} warnings</span></p>"
                 + ("<table>" + "".join(f"<tr><td class='muted'>{E(w)}</td></tr>" for w in warn[:12]) + "</table>" if warn else ""))
    plan_rows = "".join(f"<div class='card'><b>{E(t['title'])}</b> <span class='muted'>due {E(t['due'])}</span><br><span class='muted'>First step: {E(t['first_step'])}</span></div>" for t in todo)

    page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Teki Solves admin</title><style>{CSS}</style></head><body><main>
<h1>Teki Solves admin</h1><p class="sub">Updated {now:%a %d %b %Y, %H:%M} (Irish time). Private: Cloudflare Access, your Google account only.</p>
<h2>Needs you</h2>{''.join(actions)}
<h2>Next 14 days</h2><div class="card"><table>{cal_rows}</table></div>
<h2>Blog</h2><div class="card"><table>{blog_rows}</table></div>
<h2>Content plan</h2>{plan_rows or "<div class='card good'>Plan complete.</div>"}
<h2>Engagement (7 days)</h2><div class="card">{engagement()}</div>
<h2>SEO check</h2><div class="card">{seo_block}</div>
<h2>Automations</h2><div class="card"><table>{job_rows}</table></div>
<h2>Shortcuts</h2><div class="card">
<a class="btn" href="{GH}/pulls">Pull requests</a> <a class="btn" href="{GH}/actions">Actions</a>
<a class="btn" href="https://publish.buffer.com">Buffer</a> <a class="btn" href="https://app.metricool.com">Metricool</a>
<a class="btn" href="{engine.SITE}">Live site</a></div>
</main></body></html>"""
    os.makedirs(out_dir, exist_ok=True)
    pw = os.environ.get("ADMIN_PASSPHRASE", "")
    if pw:
        if len(pw) < 20:
            sys.exit("ADMIN_PASSPHRASE is too short: use 20+ characters (a random 6-word phrase is ideal).")
        page = encrypt_page(page, pw)
        print("page encrypted")
    elif os.environ.get("GITHUB_ACTIONS"):
        sys.exit("ADMIN_PASSPHRASE is not set: refusing to publish the dashboard unencrypted.")
    open(os.path.join(out_dir, "index.html"), "w").write(page)
    # Belt and braces: never let a search engine or a cache keep a copy.
    open(os.path.join(out_dir, "_headers"), "w").write("/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n")
    print("wrote", os.path.join(out_dir, "index.html"), f"({len(actions)} action items)")


# ---------- encryption: the page is locked before it leaves GitHub ----------
ITER = 600_000   # PBKDF2-SHA256 rounds (OWASP 2023 guidance); makes passphrase guessing slow


def encrypt_page(page, passphrase):
    """AES-256-GCM with a key from PBKDF2. Cloudflare only ever stores this scrambled text."""
    import base64, secrets
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    # Fixed, public salt (unique to this app) so a remembered key keeps working across rebuilds.
    # The IV is fresh every build, which is what AES-GCM needs.
    salt, iv = b"tekisolves-admin-v1", secrets.token_bytes(12)
    key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(passphrase.encode())
    ct = AESGCM(key).encrypt(iv, page.encode(), None)
    b = lambda x: base64.b64encode(x).decode()
    return LOCK_PAGE.replace("__SALT__", b(salt)).replace("__IV__", b(iv)).replace("__CT__", b(ct)).replace("__ITER__", str(ITER))


LOCK_PAGE = """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Teki Solves admin</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#101311;color:#F4F3ED;font:16px/1.5 system-ui,sans-serif}
form{width:min(360px,90vw);background:#1A201C;border:1px solid rgba(244,243,237,.1);border-radius:16px;padding:26px}
h1{font-size:20px;margin:0 0 4px}p{color:#A9B1AA;font-size:14px;margin:0 0 18px}
input[type=password]{width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid rgba(244,243,237,.2);background:#101311;color:#F4F3ED;font-size:16px}
label{display:flex;gap:8px;align-items:center;font-size:14px;color:#C9CFC9;margin:14px 0}
button{width:100%;padding:12px;border:0;border-radius:999px;background:#B2DD31;color:#101311;font-weight:700;font-size:16px}
#err{color:#FF7A7A;font-size:14px;min-height:20px;margin-top:10px}</style></head><body>
<form id="f" autocomplete="on"><h1>Teki Solves admin</h1><p>Locked. Enter your passphrase.</p>
<input type="text" name="username" value="tekisolves-admin" autocomplete="username" hidden>
<input id="pw" type="password" name="password" autocomplete="current-password" placeholder="Passphrase" required autofocus>
<label><input id="rem" type="checkbox"> Remember on this device</label>
<button>Unlock</button><div id="err"></div></form>
<script>
const SALT="__SALT__", IV="__IV__", CT="__CT__", ITER=__ITER__;
const u8 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function keyFrom(pw) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: u8(SALT), iterations: ITER, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, true, ["decrypt"]);
}
async function open_(key) {
  const html = new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u8(IV) }, key, u8(CT)));
  document.open(); document.write(html); document.close();
}
// "Remember" keeps the derived key on this device (never the passphrase). Untick it on shared devices.
(async () => {
  const saved = localStorage.getItem("tk-admin-key");
  if (!saved) return;
  try {
    const key = await crypto.subtle.importKey("jwk", JSON.parse(saved), "AES-GCM", true, ["decrypt"]);
    await open_(key);
  } catch (e) { localStorage.removeItem("tk-admin-key"); }
})();
document.getElementById("f").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = document.getElementById("err"); err.textContent = "Unlocking...";
  try {
    const key = await keyFrom(document.getElementById("pw").value);
    await crypto.subtle.decrypt({ name: "AES-GCM", iv: u8(IV) }, key, u8(CT));   // throws if wrong
    if (document.getElementById("rem").checked)
      localStorage.setItem("tk-admin-key", JSON.stringify(await crypto.subtle.exportKey("jwk", key)));
    await open_(key);
  } catch (x) { err.textContent = "Wrong passphrase."; }
});
</script></body></html>"""


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--seo", help="file with the SEO check output")
    ap.add_argument("--out", default=os.path.join(ROOT, "admin-dist"))
    a = ap.parse_args()
    build(a.seo, a.out)
