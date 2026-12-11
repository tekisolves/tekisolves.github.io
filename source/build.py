#!/usr/bin/env python3
"""Teki Solves static site builder.
Run:  python3 build.py        -> writes the finished site to ./dist
Edit products in products.json, copy in the page functions below, set SITE_URL once the domain is final.
"""
import json, os, re, shutil, html

SITE_URL = "https://tekisolves.github.io"   # change if you move to a custom domain
EMAIL = os.environ.get("TEKI_EMAIL", "")   # set before building:  TEKI_EMAIL=you@example.com python3 build.py
if not EMAIL:
    raise SystemExit("Set TEKI_EMAIL first, e.g.  TEKI_EMAIL=you@example.com python3 build.py")
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "dist")
LEGACY = os.environ.get("LEGACY_DIR", os.path.join(HERE, "..", "Teki-Solves-Landing-Page-main"))
products = json.load(open(os.path.join(HERE, "products.json")))
esc = html.escape
import hashlib
def asset_ver(name):
    """Short content hash so browsers fetch the new file after every change (no stale CSS)."""
    return hashlib.sha1(open(os.path.join(HERE, name), "rb").read()).hexdigest()[:8]
CSS_V, JS_V = asset_ver("style.css"), asset_ver("script.js")
# Engagement beacon (.github/beacon): cookie-free time-on-page and scroll depth. Off unless BEACON_URL is set.
BEACON_URL = os.environ.get("BEACON_URL", "").strip()
BEACON_TAG = (f'<script src="beacon.js?v={asset_ver("beacon.js")}" data-url="{html.escape(BEACON_URL)}" defer></script>'
              if BEACON_URL.startswith("https://") else "")

def has(path):
    return os.path.exists(os.path.join(HERE, path))

# ---------- original artwork (vector, original to Teki Solves) ----------
def arch_svg(p, cls="breathe"):
    leaves = [(28,284,-120,"#5E9E45"),(30,258,-30,"#8CBF2A"),(30,228,-150,"#5E9E45"),(26,198,-20,"#8CBF2A"),
              (26,170,-160,"#5E9E45"),(32,140,-30,"#8CBF2A"),(42,108,-140,"#5E9E45"),(56,80,-50,"#8CBF2A"),
              (80,52,-150,"#5E9E45"),(106,32,-40,"#8CBF2A")]
    lv = "".join(f'<use href="#{p}lf" fill="{c}" transform="translate({x} {y}) rotate({r}) scale(1.2)"/>' for x,y,r,c in leaves)
    return f'''<svg class="{cls}" viewBox="0 0 280 320" aria-hidden="true" focusable="false">
<defs>
<pattern id="{p}d" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1" fill="#1F3D2F" fill-opacity=".35"/><circle cx="4.5" cy="4.5" r="1" fill="#1F3D2F" fill-opacity=".35"/></pattern>
<path id="{p}lf" d="M0 0 C3 -7 12 -8 17 -3 C13 3 5 5 0 0Z"/>
<clipPath id="{p}c"><path d="M40 296 V120 A100 100 0 0 1 240 120 V296 Z"/></clipPath>
</defs>
<path d="M30 306 V120 A110 110 0 0 1 250 120 V306" fill="none" stroke="#F4F3ED" stroke-opacity=".3"/>
<path d="M40 296 V120 A100 100 0 0 1 240 120 V296 Z" fill="#FBEBBF"/>
<g clip-path="url(#{p}c)">
<circle class="sun-ring" cx="140" cy="130" r="64" fill="none" stroke="#F2B63D" stroke-opacity=".6"/>
<circle class="sun-ring" cx="140" cy="130" r="49" fill="none" stroke="#F2B63D" stroke-opacity=".85"/>
<circle cx="140" cy="130" r="34" fill="#F2B63D"/>
<rect x="180" y="80" width="11" height="11" fill="#F6F1E3" stroke="#1F3D2F" transform="rotate(45 185.5 85.5)"/>
<path d="M40 220 Q92 178 146 205 T240 186 V296 H40Z" fill="#BBD5A4"/>
<path d="M40 250 Q110 212 180 240 T240 232 V296 H40Z" fill="#7FAE74"/>
<path d="M40 250 Q110 212 180 240 T240 232 V296 H40Z" fill="url(#{p}d)"/>
<g stroke="#1F3D2F" stroke-width="2.4" stroke-linecap="round"><line x1="78" y1="240" x2="78" y2="216"/><line x1="140" y1="236" x2="140" y2="206"/><line x1="208" y1="238" x2="208" y2="226"/></g>
<g fill="#2F5E63" stroke="#1F3D2F" stroke-width=".9" stroke-linejoin="round"><polygon points="60,217 96,206 98,215 62,226"/><polygon points="118,206 162,192 165,202 121,215"/><polygon points="192,225 226,214 228,222 194,233"/></g>
<g stroke="#B2DD31" stroke-width="1.1"><line x1="62" y1="221.5" x2="97" y2="210.5"/><line x1="120" y1="210.5" x2="163.5" y2="197"/><line x1="194" y1="229" x2="227" y2="218"/></g>
<path d="M40 290 Q130 262 240 278 V296 H40Z" fill="#2F5B3E"/>
<g fill="#4C8A3A"><circle cx="70" cy="288" r="8"/><circle cx="86" cy="291" r="6"/><circle cx="212" cy="284" r="9"/><circle cx="230" cy="288" r="6"/></g>
</g>
<path d="M40 296 V120 A100 100 0 0 1 240 120 V296 Z" fill="none" stroke="#F4F3ED" stroke-opacity=".85" stroke-width="1.6"/>
<path d="M30 308 C20 262 36 236 26 190 C18 152 30 122 44 96 C60 62 84 38 118 24" fill="none" stroke="#5E9E45" stroke-width="1.6" stroke-linecap="round"/>
{lv}
</svg>'''

def diamond_line():
    return '<svg class="diamond-line" viewBox="0 0 140 20" aria-hidden="true" focusable="false"><path d="M0 10H52L60 10 70 1 80 10 70 19 60 10M80 10H140"/></svg>'


def signature_loader(cls, sub="", extra=""):
    """Teki Solves signature loader: the gold logo diamond turning, the name beneath, a thin gold progress line."""
    layers = "".join(f'<i style="--z:{z}"></i>' for z in range(6))
    sub_html = f'<span class="tk-sub">{sub}</span>' if sub else ""
    return (f'<div class="tk-loader {cls}" aria-hidden="{"true" if cls == "tk-splash" else "false"}"><div class="tk-dia"><div class="tk-dia-body">{layers}</div></div>'
            f'<span class="tk-name">TEKI SOLVES</span>{sub_html}<span class="tk-bar"><i></i></span>{extra}</div>')

# ---------- shared shell ----------
def page_url(path):
    return f'{SITE_URL}/{path[:-len("index.html")] if path.endswith("index.html") else path}'

def canon(path):
    return f'<link rel="canonical" href="{page_url(path)}">' if SITE_URL else ""

DEFAULT_OG_IMAGE = "assets/og-retro-arsenal.png"   # share image for pages that don't set their own
ITCH_PROFILE = "https://tekisolves.itch.io"
SOCIALS = [  # name, url, Simple Icons path (CC0)
    ('Instagram', 'https://www.instagram.com/tekisolves/', 'M7.03.084c-1.277.06-2.149.264-2.91.563a5.9 5.9 0 0 0-2.124 1.388 5.9 5.9 0 0 0-1.38 2.127C.321 4.926.12 5.8.064 7.076s-.069 1.688-.063 4.947.021 3.667.083 4.947c.061 1.277.264 2.149.563 2.911.308.789.72 1.457 1.388 2.123a5.9 5.9 0 0 0 2.129 1.38c.763.295 1.636.496 2.913.552 1.278.056 1.689.069 4.947.063s3.668-.021 4.947-.082c1.28-.06 2.147-.265 2.91-.563a5.9 5.9 0 0 0 2.123-1.388 5.9 5.9 0 0 0 1.38-2.129c.295-.763.496-1.636.551-2.912.056-1.28.07-1.69.063-4.948-.006-3.258-.02-3.667-.081-4.947-.06-1.28-.264-2.148-.564-2.911a5.9 5.9 0 0 0-1.387-2.123 5.86 5.86 0 0 0-2.128-1.38C19.074.322 18.202.12 16.924.066 15.647.009 15.236-.006 11.977 0S8.31.021 7.03.084m.14 21.693c-1.17-.05-1.805-.245-2.228-.408a3.7 3.7 0 0 1-1.382-.895 3.7 3.7 0 0 1-.9-1.378c-.165-.423-.363-1.058-.417-2.228-.06-1.264-.072-1.644-.08-4.848-.006-3.204.006-3.583.061-4.848.05-1.169.246-1.805.408-2.228.216-.561.477-.96.895-1.382a3.7 3.7 0 0 1 1.379-.9c.423-.165 1.057-.361 2.227-.417 1.265-.06 1.644-.072 4.848-.08 3.203-.006 3.583.006 4.85.062 1.168.05 1.804.244 2.227.408.56.216.96.475 1.382.895s.681.817.9 1.378c.165.422.362 1.056.417 2.227.06 1.265.074 1.645.08 4.848.005 3.203-.006 3.583-.061 4.848-.051 1.17-.245 1.805-.408 2.23-.216.56-.477.96-.896 1.38a3.7 3.7 0 0 1-1.378.9c-.422.165-1.058.362-2.226.418-1.266.06-1.645.072-4.85.079s-3.582-.006-4.848-.06m9.783-16.192a1.44 1.44 0 1 0 1.437-1.442 1.44 1.44 0 0 0-1.437 1.442M5.839 12.012a6.161 6.161 0 1 0 12.323-.024 6.162 6.162 0 0 0-12.323.024M8 12.008A4 4 0 1 1 12.008 16 4 4 0 0 1 8 12.008'),
    ('TikTok', 'https://www.tiktok.com/@tekisolves', 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07'),
    ('YouTube', 'https://www.youtube.com/channel/UCIvCxzsub6_d4h0KcBXAAig', 'M23.498 6.186a3.02 3.02 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.02 3.02 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.02 3.02 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.02 3.02 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814M9.545 15.568V8.432L15.818 12z'),
    ('Facebook', 'https://www.facebook.com/tekisolves', 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a9 9 0 0 1 1.141.195v3.325a9 9 0 0 0-.653-.036 27 27 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.7 1.7 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647'),
    ('X', 'https://x.com/tekisolves', 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z'),
    ('Pinterest', 'https://www.pinterest.com/tekisolves/', 'M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026z'),
    ('Bluesky', 'https://bsky.app/profile/tekisolves.bsky.social', 'M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026'),
    ('itch.io', 'https://tekisolves.itch.io', 'M3.13 1.338C2.08 1.96.02 4.328 0 4.95v1.03c0 1.303 1.22 2.45 2.325 2.45 1.33 0 2.436-1.102 2.436-2.41 0 1.308 1.07 2.41 2.4 2.41 1.328 0 2.362-1.102 2.362-2.41 0 1.308 1.137 2.41 2.466 2.41h.024c1.33 0 2.466-1.102 2.466-2.41 0 1.308 1.034 2.41 2.363 2.41 1.33 0 2.4-1.102 2.4-2.41 0 1.308 1.106 2.41 2.435 2.41C22.78 8.43 24 7.282 24 5.98V4.95c-.02-.62-2.082-2.99-3.13-3.612-3.253-.114-5.508-.134-8.87-.133-3.362 0-7.945.053-8.87.133m6.376 6.477a2.7 2.7 0 0 1-.468.602c-.5.49-1.19.795-1.947.795a2.79 2.79 0 0 1-1.95-.795 2.6 2.6 0 0 1-.446-.59 2.8 2.8 0 0 1-.486.59 2.8 2.8 0 0 1-1.95.795.8.8 0 0 1-.264-.052 40 40 0 0 0-.168 2.95v.005l-.006 1.167c.02 2.334-.23 7.564 1.03 8.85 1.952.454 5.545.662 9.15.663 3.605 0 7.198-.21 9.15-.664 1.26-1.284 1.01-6.514 1.03-8.848l-.006-1.167v-.004a40 40 0 0 0-.168-2.95.9.9 0 0 1-.263.052 2.8 2.8 0 0 1-1.95-.795 2.7 2.7 0 0 1-.486-.59c-.127.22-.265.412-.447.59a2.79 2.79 0 0 1-1.95.794c-.76 0-1.446-.303-1.948-.793a2.7 2.7 0 0 1-.468-.602 2.7 2.7 0 0 1-.463.602 2.79 2.79 0 0 1-1.95.794h-.16a2.79 2.79 0 0 1-1.95-.793 2.7 2.7 0 0 1-.464-.602zm-2.004 2.59v.002c.795.002 1.5 0 2.373.953A20 20 0 0 1 12 11.253c.72 0 1.438.035 2.125.107.873-.953 1.578-.95 2.372-.953.376 0 1.876 0 2.92 2.934l1.123 4.028c.832 2.995-.266 3.068-1.636 3.07-2.03-.075-3.156-1.55-3.156-3.025-1.124.184-2.436.276-3.748.277-1.312 0-2.624-.093-3.748-.277 0 1.475-1.125 2.95-3.156 3.026-1.37-.004-2.468-.077-1.636-3.072l1.122-4.027c1.045-2.934 2.545-2.934 2.92-2.934zM12 12.714c-.002.002-2.14 1.964-2.523 2.662l1.4-.056v1.22c0 .056.56.033 1.123.007.562.026 1.124.05 1.124-.008v-1.22l1.4.055C14.138 14.677 12 12.713 12 12.713z'),
]

def social_links():
    """Footer social row: chamfered HUD tiles, icon lights up lime, name decodes in on hover."""
    tiles = "".join(
        f'<li style="--k:{k}"><a class="soc" href="{u}" target="_blank" rel="me noopener" aria-label="Teki Solves on {n}">'
        f'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="{d}"/></svg><span class="soc-name" aria-hidden="true">{n}</span></a></li>'
        for k, (n, u, d) in enumerate(SOCIALS))
    return f'<nav class="socials" aria-label="Teki Solves on social media"><p class="socials-label">// FIND US ON</p><ul>{tiles}</ul></nav>'

# ---------- site map: the labs and the main navigation (one source of truth) ----------
LABS = [
    {"key": "react", "href": "react-interview-lab/", "name": "React Lab", "tech": "React 19",
     "tagline": "Fix real React interview bugs, live.",
     "engine": "Runs real React 19 in your browser.", "store": "tk-react-lab-v1",
     "topics": ["Stale closures", "Effect cleanup", "Keys in lists", "Race conditions"],
     "guide": "https://tekisolve.gumroad.com/l/react-interview-questions", "guide_name": "React interview guide"},
    {"key": "ts", "href": "typescript-interview-lab/", "name": "TypeScript Lab", "tech": "TypeScript",
     "tagline": "Fix real type bugs with the real compiler.",
     "engine": "Runs the real TypeScript compiler in your browser.", "store": "tk-ts-lab-v1",
     "topics": ["any vs unknown", "Exhaustive checks", "Generics", "The ! operator"],
     "guide": "https://tekisolve.gumroad.com/l/typescript-interview-questions", "guide_name": "TypeScript interview guide"},
]
# Every challenge from the lab files (lab-src/export-challenges.cjs reads them), so pages stay in step with the labs.
import subprocess
CHALLENGES = json.loads(subprocess.run(["node", os.path.join(HERE, "..", "lab-src", "export-challenges.cjs"), os.path.join(HERE, "lab")],
                                       check=True, capture_output=True, text=True).stdout)
TODAY = __import__("datetime").datetime.now(__import__("datetime").timezone.utc).date().isoformat()
def is_open(c):
    """Christmas bugs stay off the site until their day (blog-scheduler.yml redeploys that morning)."""
    return not c.get("unlock") or c["unlock"] <= TODAY
def lab_challenges(key):
    return [c for c in CHALLENGES if c["lab"] == key and is_open(c)]
LAB_CHALLENGES = {l["key"]: len(lab_challenges(l["key"])) for l in LABS}   # open challenges per lab

# Each item is (href, label), or a group: {"href", "label", "children": [(href, label, blurb)]}.
NAV = [
    ("services.html", "Services"),
    ("products.html", "Products"),
    {"href": "labs/", "label": "Labs", "children": [(l["href"], l["name"], l["tagline"]) for l in LABS]},
    ("blog/", "Blog"),
    ("about.html", "About"),
    ("contact.html", "Contact"),
]

def nav_html(current):
    """Desktop and mobile navigation from NAV. `current` is the page's own href.
    A group (Labs) counts as current when the page is the group or one of its children."""
    cur = ' aria-current="page"'
    desk, mob = [], []
    for item in NAV:
        if isinstance(item, tuple):
            href, label = item
            desk.append(f'<a href="{href}"{cur if href == current else ""}>{label}</a>')
            mob.append(f'<a href="{href}"{cur if href == current else ""}>{label}</a>')
            continue
        gid = "nav-" + re.sub(r"[^a-z]", "", item["label"].lower())
        here = current == item["href"] or any(h == current for h, _, _ in item["children"])
        subs = "".join(f'<li><a href="{h}"{cur if h == current else ""}><b>{esc(t)}</b><span>{esc(b)}</span></a></li>'
                       for h, t, b in item["children"])
        desk.append(f'<div class="nav-group{" is-current" if here else ""}" data-nav-group>'
                    f'<a class="nav-parent" href="{item["href"]}"{cur if current == item["href"] else ""}>{item["label"]}</a>'
                    f'<button class="nav-caret" type="button" aria-expanded="false" aria-controls="{gid}" aria-label="Show {item["label"].lower()}">'
                    f'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5"/></svg></button>'
                    f'<ul class="nav-sub" id="{gid}">{subs}</ul></div>')
        msubs = "".join(f'<a href="{h}"{cur if h == current else ""}>{esc(t)}</a>' for h, t, _ in item["children"])
        mob.append(f'<div class="mobile-group"><a href="{item["href"]}"{cur if current == item["href"] else ""}>{item["label"]}</a>'
                   f'<div class="mobile-sub">{msubs}</div></div>')
    return "".join(desk), "".join(mob)

def breadcrumbs(trail):
    """Visible breadcrumb plus BreadcrumbList data. trail: [(href, label)], the last item is the current page."""
    links = "".join(f'<li><a href="{h}">{esc(t)}</a></li>' for h, t in trail[:-1]) + f'<li aria-current="page">{esc(trail[-1][1])}</li>'
    data = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": t, **({"item": page_url(h + ("index.html" if h.endswith("/") else ""))} if SITE_URL else {})}
        for i, (h, t) in enumerate(trail)]}
    return (f'<nav class="crumbs" aria-label="Breadcrumb"><ol>{links}</ol></nav>',
            f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script>')

def shell(path, title, desc, body, current="", robots="index, follow", og_image=DEFAULT_OG_IMAGE, head_extra="", og_type="website"):
    og = f'<meta property="og:url" content="{page_url(path)}">' if SITE_URL else ""
    if og_image and SITE_URL:
        og += f'<meta property="og:image" content="{SITE_URL}/{og_image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">'
    desk, mob = nav_html(current)
    org_data = {"@context":"https://schema.org","@type":"Organization","name":"Teki Solves",
        "description":"An independent digital product shop and creative workshop making practical digital products that solve real problems.",
        "sameAs":[u for _, u, _ in SOCIALS]}
    if SITE_URL:
        org_data.update(url=SITE_URL + "/", logo=f"{SITE_URL}/assets/logo-diamond.png")
    org = json.dumps(org_data)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<script>try{{if(!/interview-lab|[/]labs[/]/.test(location.pathname)&&!sessionStorage.getItem('tk-splash')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){{document.documentElement.classList.add('splash');sessionStorage.setItem('tk-splash','1')}}}}catch(e){{}}</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="p:domain_verify" content="40d88495a5e6ea16e2af1af40df03b7f">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="{robots}">
<meta name="theme-color" content="#101311">
<meta name="google-site-verification" content="nYsJvhCaw1ibEW9_ufcVtOauVlhTH-OMoWzTx22gvWc">
{"" if "noindex" in robots else canon(path)}
<meta property="og:type" content="{og_type}"><meta property="og:site_name" content="Teki Solves">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">{og}
<link rel="manifest" href="site.webmanifest"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Teki Solves"><link rel="icon" type="image/png" href="assets/favicon.png"><link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css?v={CSS_V}">
<link rel="alternate" type="application/rss+xml" title="Teki Solves blog" href="blog/feed.xml">
<script>document.documentElement.classList.add('js');window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments)}}gtag('consent','default',{{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'}});</script>
<script type="application/ld+json">{org}</script>
{head_extra}
</head>
<body>
{signature_loader("tk-splash", "KEEP IT SIMPLE, PROBLEM SOLVED.")}
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="index.html" aria-label="Teki Solves home"><span class="brand-mark"><img src="assets/logo-diamond.png" alt="Teki Solves logo" width="26" height="26"></span><span class="brand-text">TEKI / SOLVES</span></a>
    <nav class="nav" aria-label="Main">{desk}<a class="btn btn-primary btn-sm" href="products.html">Explore products</a></nav>
    <button class="menu-btn" id="menuButton" aria-expanded="false" aria-controls="mobileNav" aria-label="Open navigation"><span></span><span></span></button>
  </div>
  <nav class="mobile-nav" id="mobileNav" aria-label="Mobile" hidden>{mob}<a class="btn btn-primary" href="products.html">Explore products</a></nav>
</header>
<main id="main">
{body}
</main>
<footer class="site-footer">
  <div class="wrap footer-inner">
    <div><a class="brand" href="index.html" aria-label="Teki Solves home"><span class="brand-mark"><img src="assets/logo-diamond.png" alt="Teki Solves logo" width="26" height="26"></span><span class="brand-text">TEKI / SOLVES</span></a>
    <p class="mono gold-metal" style="margin-top:1rem;font-size:.72rem;letter-spacing:.14em">KEEP IT SIMPLE, PROBLEM SOLVED.</p></div>
    {social_links()}
    <div class="footer-links"><a href="services.html">Services</a><a href="products.html">Products</a><a href="labs/">Labs</a><a href="react-interview-lab/">React Lab</a><a href="typescript-interview-lab/">TypeScript Lab</a><a href="blog/">Blog</a><a href="about.html">About</a><a href="contact.html">Contact</a><a href="privacy-policy.html">Privacy Policy</a><a href="cookie-policy.html">Cookie Policy</a><a href="{ITCH_PROFILE}" target="_blank" rel="noopener">Teki Solves on itch.io</a><button class="footer-link cookie-settings-trigger" type="button">Cookie Settings</button></div>
    <div class="footer-meta"><a href="mailto:{EMAIL}" style="text-decoration:none">{EMAIL}</a><span>© 2026 Teki Solves</span></div>
  </div>
</footer>
<section class="cookie-banner" id="cookieBanner" aria-label="Cookie consent" hidden>
  <div class="cookie-banner-inner">
    <div><span class="eyebrow">Cookies</span><h2>Optional analytics</h2>
    <p>We would like to use Google Analytics to understand how the site is used. It only loads if you accept. <a href="cookie-policy.html">Cookie Policy</a></p></div>
    <div class="cookie-actions"><button class="btn btn-primary btn-sm" id="cookieAccept" type="button">Accept analytics</button><button class="btn btn-outline btn-sm" id="cookieReject" type="button">Reject</button><button class="btn btn-outline btn-sm" id="cookieManage" type="button">Manage</button></div>
  </div>
</section>
<div class="cookie-settings" id="cookieSettingsPanel" role="dialog" aria-modal="true" aria-labelledby="cookieSettingsTitle" hidden>
  <div class="cookie-settings-card">
    <button class="modal-close" id="cookieSettingsClose" type="button" aria-label="Close cookie settings">×</button>
    <span class="eyebrow">Cookie Settings</span><h2 id="cookieSettingsTitle">Your choice</h2>
    <p>Optional analytics helps us understand how the site is used. You can change or withdraw your choice at any time.</p>
    <div class="cookie-choice"><div><strong>Google Analytics</strong><small>Optional audience measurement</small></div><strong id="analyticsStatus">Off</strong></div>
    <div class="cookie-actions"><button class="btn btn-primary btn-sm" id="cookieSettingsAccept" type="button">Allow analytics</button><button class="btn btn-outline btn-sm" id="cookieSettingsReject" type="button">Reject analytics</button></div>
  </div>
</div>
<div class="reticle" id="reticle" aria-hidden="true"><i></i></div>
<div class="toast" id="achv" role="status" aria-live="polite" hidden><span class="toast-ico" aria-hidden="true">◆</span><div><b>Achievement unlocked: Explorer</b><span>You've seen the whole base. The free sprite sample is on the <a href="blog/">blog</a>.</span></div></div>
<script src="script.js?v={JS_V}" defer></script>{BEACON_TAG}
<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{{"token": "416d294b2e514c8f9a1c0ec0acf85f44"}}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
'''

# ---------- components ----------
def website_schema():
    if not SITE_URL:
        return ""
    data = {"@context": "https://schema.org", "@type": "WebSite", "name": "Teki Solves", "url": SITE_URL + "/"}
    return f'<script type="application/ld+json">{json.dumps(data)}</script>'

def product_visual(p, cls="product-visual"):
    img = p.get("cardImage") or (p["previewImages"][0] if p.get("previewImages") else "")
    inner = f'<img src="{img}" alt="{esc(p["name"])}: Laser Pistol, prototype tier" width="800" height="600" loading="lazy">' if img and has(img) else arch_svg("pc"+p["id"][:3], cls="")
    return f'<div class="{cls} on-paper">{inner}</div>'

def product_animation(p, cls="focus-visual", eager=False):
    """Tier-swap GIF; shows a still poster to people who prefer reduced motion."""
    a, poster = p.get("animation"), p.get("animationPoster")
    if not (a and has(a)):
        return product_visual(p, cls)
    load = "eager" if eager else "lazy"
    alt = f'{esc(p["name"])}: all five weapons switching between the Scrap, Military and Prototype tiers'
    src = f'<source srcset="{poster}" media="(prefers-reduced-motion: reduce)">' if poster and has(poster) else ""
    return f'<div class="{cls} on-dark"><picture>{src}<img src="{a}" alt="{alt}" width="576" height="918" loading="{load}"></picture></div>'

def product_card(p):
    meta = " • ".join(p["formats"][:3] + [p["store"]]) if p.get("formats") else p["store"]
    return f'''<article class="product-card reveal">
  {product_visual(p)}
  <div class="product-body">
    <span class="eyebrow">{esc(p["category"])}</span>
    <h3><a href="{p["slug"]}">{esc(p["name"])}</a></h3>
    <p>{esc(p["shortDescription"])}</p>
    <div class="product-meta">{esc(meta)}</div>
    <span class="card-cta" aria-hidden="true">See the details →</span>
  </div>
</article>'''

def live_products():
    return [p for p in products if p["status"] == "available"]


# ---------- 3D (pure CSS transforms, no libraries; paused off-screen and for reduced motion) ----------
def diamond3d():
    """The Teki logo as a solid metallic-gold 3D diamond (stacked layers give it thickness), plus small companions."""
    layers = "".join(f'<i style="--z:{z}"></i>' for z in range(12))
    minis = "".join(f'<span class="ldia-mini m{i}"><span class="ldia-mini-in"></span></span>' for i in range(1, 4))
    return f'<div class="ldia-wrap" aria-hidden="true"><div class="ldia"><div class="ldia-body">{layers}</div></div>{minis}</div>'

CAROUSEL = [("pistol", "Laser Pistol"), ("rifle", "Laser Rifle"), ("shotgun", "Laser Shotgun"),
            ("blade", "Energy Blade"), ("grenade", "Plasma Grenade")]

def carousel3d(p):
    """The weapons as a hologram projected from a small emitter. Each weapon cycles Scrap > Military > Prototype.
    Drag to spin it (script.js)."""
    tiers = "".join(f'<b class="c3-tier t{n}">{t}</b>' for n, t in ((1, "SCRAP"), (2, "MILITARY"), (3, "PROTOTYPE")))
    items = "".join(
        f'<figure class="c3-item" style="--i:{i}"><span class="c3-stack">'
        + "".join(f'<img class="t{n}" src="assets/3d/{k}-t{n}.webp" alt="" width="400" height="400" loading="lazy" decoding="async">' for n in (1, 2, 3))
        + f'</span><figcaption>{n}<span class="c3-tiers">{tiers}</span></figcaption></figure>'
        for i, (k, n) in enumerate(CAROUSEL))
    label = f'See {esc(p["name"])}: five weapons, each cycling through its three tiers, shown as a turning hologram'
    return (f'<a class="c3 holo reveal d1" href="{p["slug"]}" aria-label="{label}" draggable="false">'
            f'<span class="holo-beam"></span><div class="c3-drag"><div class="c3-ring" style="--n:{len(CAROUSEL)}">{items}</div></div>'
            f'<span class="holo-rings" aria-hidden="true"><i></i><i></i><i></i></span>'
            f'<span class="holo-dust" aria-hidden="true"><i style="--o:-18px;--dx:-84px;--d:0s;--t:5.5s;--s:2px"></i><i style="--o:-6px;--dx:-28px;--d:1.8s;--t:6.5s;--s:3px"></i><i style="--o:4px;--dx:21px;--d:0.9s;--t:5s;--s:2px"></i><i style="--o:16px;--dx:77px;--d:3.1s;--t:7s;--s:2px"></i><i style="--o:-12px;--dx:-56px;--d:4.2s;--t:6s;--s:2px"></i><i style="--o:10px;--dx:49px;--d:2.4s;--t:5.8s;--s:3px"></i><i style="--o:-2px;--dx:-7px;--d:5.1s;--t:6.8s;--s:2px"></i><i style="--o:-22px;--dx:-105px;--d:3.6s;--t:7.4s;--s:2px"></i><i style="--o:21px;--dx:98px;--d:0.4s;--t:6.2s;--s:2px"></i><i style="--o:2px;--dx:7px;--d:6.3s;--t:5.4s;--s:3px"></i><i style="--o:-9px;--dx:-42px;--d:2.9s;--t:7.8s;--s:2px"></i><i style="--o:12px;--dx:56px;--d:4.8s;--t:6.6s;--s:2px"></i></span>'
            f'<span class="holo-scan"></span><span class="holo-emitter"><b></b><i></i></span>'
            f'<span class="holo-label">RETRO ARSENAL // 5 WEAPONS · 3 TIERS</span><span class="holo-hint">DRAG TO ROTATE</span><span class="holo-hint holo-hint-touch">SWIPE TO ROTATE</span></a>')

# ---------- pages ----------
def home():
    p = products[0]
    cards = "".join(product_card(x) for x in live_products())
    return shell("index.html", "Teki Solves | Digital products that solve real problems",
        "Teki Solves is a digital product shop and creative workshop making thoughtful things for people who build, learn and create. Keep it simple, problem solved.", f'''
<section class="hero">
  <span class="haze" aria-hidden="true"><i></i><i></i><i></i></span>
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <span class="eyebrow">Digital products • Creative tools • Practical solutions</span>
      <h1>Useful digital products, <span>starting with game assets.</span></h1>
      <p>Teki Solves is a digital product shop and creative workshop making useful things for people who build, learn and create.</p>
      <p>Right now that means game assets for indie developers, starting with {esc(p["name"])}. Every product starts with a simple question: what problem can we help solve?</p>
      <p class="tagline">Keep it simple, problem solved.</p>
      <div class="hero-actions"><a class="btn btn-primary" href="products.html#catalogue">Browse game assets</a></div>
    </div>
    <div class="hero-art tilt3d">{arch_svg("h")}{diamond3d()}<a class="chip" href="{p["slug"]}"><i></i>Now on itch.io: {esc(p["name"])}</a></div>
  </div>
  <div class="wrap now-playing reveal">
    <a class="np" href="{p["slug"]}">
      <span class="np-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <span class="np-label">Now playing</span>
      <span class="np-title">{esc(p["name"])}</span>
      <span class="np-meta">{esc(p.get("version",""))} · 15 sprites · {esc(p["price"])}€</span>
      <span class="np-go" aria-hidden="true">→</span>
    </a>
    <span class="np-clock" data-clock="Europe/Dublin" aria-hidden="true">Dublin</span>
  </div>
</section>

<section class="band home-labs" aria-labelledby="labs-h">
  <div class="wrap">
    <a class="continue-strip" id="continueRun" href="labs/" hidden><span class="mission-kicker">Welcome back</span><b data-continue-text>Continue your run</b><span class="card-cta" aria-hidden="true">Continue →</span></a>
    <p class="eyebrow">// FREE INTERVIEW LABS</p>
    <h2 id="labs-h" style="margin-top:.6rem">Fix real interview bugs in your browser.</h2>
    <p class="lede" style="max-width:44rem">{sum(LAB_CHALLENGES.values())} React and TypeScript bugs that interviewers really ask about. Edit the code, watch it run, pass the checks, earn XP. Free, no sign-up, works on your phone.</p>
    <div class="mission-row">{"".join(f"""<a class="mission-card" href="{h}"><span class="mission-kicker">{esc(k)}</span><b>{esc(t)}</b><span class="mission-blurb">{esc(b)}</span><span class="card-cta" aria-hidden="true">Play free →</span></a>""" for h, k, t, b in LAB_MISSIONS)}</div>
    {subscribe_strip()}
  </div>
</section>
<script>
/* Returning players: show their progress and send them straight back in. Reads only this browser's own saves. */
(function () {{
  var labs = [['tk-react-lab-v1', 'react-interview-lab/', 'React Lab'], ['tk-ts-lab-v1', 'typescript-interview-lab/', 'TypeScript Lab']], best = null, total = 0;
  labs.forEach(function (l) {{
    var s = {{}}; try {{ s = JSON.parse(localStorage.getItem(l[0])) || {{}}; }} catch (e) {{}}
    var n = Object.keys(s.done || {{}}).length; total += n;
    if (s.xp && (!best || s.xp > best.xp)) best = {{ xp: s.xp, href: l[1], name: l[2] }};
  }});
  var el = document.getElementById('continueRun'); if (!best || !el) return;
  el.href = best.href; el.hidden = false;
  el.querySelector('[data-continue-text]').textContent = total + (total === 1 ? ' bug' : ' bugs') + ' fixed so far. Pick up the ' + best.name + ' where you left off.';
}})();
</script>

<section class="band" aria-labelledby="principles-h">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">How we think</span><h2 id="principles-h">Three habits behind everything we make.</h2></div>
    <div class="principles">
      <div class="principle reveal"><h3>Clear beats clever.</h3><p>If something can be easier to understand or use, that matters.</p></div>
      <div class="principle reveal d1"><h3>Useful beats impressive.</h3><p>The point isn’t to make something complicated. It’s to make something that helps.</p></div>
      <div class="principle reveal d2"><h3>Curiosity stays.</h3><p>We like to experiment, learn, make things and see what becomes possible.</p></div>
    </div>
    {diamond_line()}
  </div>
</section>

<div class="interlude" aria-hidden="true"><div class="interlude-track"><span>Keep it simple, <em>problem solved.</em></span><span>Keep it simple, <em>problem solved.</em></span><span>Keep it simple, <em>problem solved.</em></span><span>Keep it simple, <em>problem solved.</em></span></div></div>

<section class="band band-cream" aria-labelledby="featured-h">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">Featured</span><h2 id="featured-h">Explore the products</h2>
    <p>Useful digital creations for building, learning and making.</p>
    <p>Every product should have a clear purpose. Browse what’s available, see what’s included and decide what fits your project.</p></div>
    <div class="product-grid">{cards}</div>
    <p style="margin-top:2rem"><a class="btn btn-dark" href="products.html">See the full catalogue</a></p>
  </div>
</section>

<section class="band" aria-labelledby="make-h">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">What we make</span><h2 id="make-h">A workshop for useful ideas.</h2></div>
    <div class="prose reveal d1">
      <p style="color:var(--muted)">Teki Solves is a digital product shop and creative workshop. We make things across gaming, software, digital assets, education, digital art and wherever else a good idea can take us.</p>
      <p style="color:var(--muted)">Some products help you build. Some help you learn. Some save you time. Some simply make creating more enjoyable.</p>
      <p style="color:var(--muted)">What connects them is simple: they solve a problem, and they’re made with care.</p>
      <p class="pull">We believe useful things can also be creative. Technical things can have personality. And good work should feel like someone actually cared about making it.</p>
    </div>
  </div>
</section>

<section class="band band-cream" aria-labelledby="problem-h">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">Built around real problems</span><h2 id="problem-h">Start with the problem.</h2></div>
    <div class="prose reveal d1">
      <p>A product should have a reason to exist. We look for ways to make a task easier, help someone move forward or give a good idea room to grow.</p>
      <p>That might mean saving time, making a technical concept easier to understand, or giving a creator a useful starting point.</p>
      <p>The format changes. The question stays the same: does it help?</p>
      <p class="pull">Less friction. More making.</p>
    </div>
  </div>
</section>

<section class="band" aria-labelledby="focus-h">
  <div class="wrap focus-card">
    <div class="prose reveal stack">
      <span class="eyebrow" style="color:var(--lime)">Current focus / Game assets</span>
      <h2 id="focus-h">More time making your game.</h2>
      <p style="color:var(--muted)">Our current focus is game assets: practical building blocks for developers who would rather spend their time shaping the game than creating every asset from scratch.</p>
      <p style="color:var(--muted)">Meet {esc(p["name"])}: a stylized retro-futurist 2D weapon asset pack for indie game developers.</p>
      <p style="margin-top:1.4rem"><a class="btn btn-primary" href="{p["slug"]}">Explore {esc(p["name"])}</a></p>
    </div>
    {carousel3d(p)}
  </div>
</section>

<section class="guardian" aria-labelledby="guardian-h">
  <div class="guardian-art"><img src="assets/guardian.webp" srcset="assets/guardian-1200.webp 1200w, assets/guardian.webp 1920w" sizes="100vw" alt="The Teki Solves guardian, an armoured figure standing under a full moon" width="1920" height="1080" loading="lazy" decoding="async"><span class="guardian-scan" aria-hidden="true"></span></div>
  <div class="wrap guardian-copy reveal">
    <span class="eyebrow" style="color:var(--lime)">The Solver</span>
    <h2 id="guardian-h">Every problem has a way through.</h2>
    <p>That’s the whole job: find what’s in your way, build the fix and keep it simple. It’s the same mindset behind every product here.</p>
    <p class="tagline">Keep it simple, problem solved.</p>
  </div>
</section>

<section class="band band-cream" aria-labelledby="why-h">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">Why Teki Solves</span><h2 id="why-h">Made with purpose. Built with care.</h2></div>
    <div class="prose reveal d1">
      <p>We care about what a product does and how it’s made. The details matter: clear information, thoughtful design and a useful result.</p>
      <p>We’re here for people who like to make things, learn something new and find a better way to solve a problem.</p>
      <p class="pull">No unnecessary complexity. No pretending a simple thing needs to be complicated. Just useful work, made with care.</p>
    </div>
  </div>
</section>

<section class="band" aria-labelledby="feedback-h">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">Feedback</span><h2 id="feedback-h">Looking for something else?</h2></div>
    <div class="prose reveal d1">
      <p style="color:var(--muted)">Not seeing what you need? Tell us what you’re trying to make, what’s getting in the way or what kind of product would help.</p>
      <p class="pull">Your idea might help shape what we make next.</p>
      <p style="margin-top:.6rem"><a class="btn btn-outline" href="contact.html">Tell us what you need</a></p>
    </div>
  </div>
</section>

<section class="band band-cream" aria-labelledby="final-h">
  <div class="wrap">
    <div class="cta-card reveal">
      <h2 id="final-h">Got something to make?</h2>
      <p>Find a useful starting point, discover something new or tell us what problem you’re trying to solve.</p>
      <p class="tagline">Keep it simple, problem solved.</p>
      <div class="cta-actions"><a class="btn btn-primary" href="{p["storeUrl"]}" target="_blank" rel="noopener" data-store-link data-store="{p["store"]}" data-product-id="{p["id"]}" data-product-name="{esc(p["name"])}">Get {esc(p["name"])} on {p["store"]} <span aria-hidden="true">↗</span></a><a class="link-arrow" href="contact.html">Send us an idea</a></div>
    </div>
  </div>
</section>
''', current="", head_extra=website_schema())

def products_page():
    cards = "".join(product_card(x) for x in live_products())
    return shell("products.html", "Game assets and digital products | Teki Solves",
        "Game assets and digital products to help you build and learn: Retro Arsenal weapon sprites, plus React and TypeScript interview prep with free labs.", f'''
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">The Teki Solves catalogue</span>
    <h1 style="margin-top:1rem">Game assets and useful digital products.</h1>
    <p class="lede">Browse game assets and digital products made to help you build, learn and create. Every product has a purpose.</p>
    <p style="margin-top:1.6rem"><a class="btn btn-primary" href="#catalogue">Jump to the catalogue</a></p>
  </div>
</section>
<section class="band band-cream" id="catalogue" aria-labelledby="cat-game">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">Category</span><h2 id="cat-game">Game assets</h2>
    <p>Ready-to-use visual building blocks for game projects. Check each product page for formats, contents, compatibility and licence details.</p></div>
    <div class="product-grid">{cards}</div>
  </div>
</section>
<section class="band" aria-labelledby="cat-learn">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">Category</span><h2 id="cat-learn">React interview prep</h2>
    <p class="lede">Ten real React interview bugs you fix in your browser, free, plus the full guide that breaks down 30 questions the way interviewers judge them.</p>
    <div style="display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1.4rem">
      <a class="btn btn-primary" href="react-interview-lab/">Play the free React Lab</a>
      <a class="btn btn-outline" href="https://tekisolve.gumroad.com/l/react-interview-questions" target="_blank" rel="noopener">Get the guide (€32)</a>
    </div></div>
  </div>
</section>
<section class="band" aria-labelledby="cat-ts">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">Category</span><h2 id="cat-ts">TypeScript interview prep</h2>
    <p class="lede">Ten real TypeScript interview bugs you fix in your browser with the real compiler, free, plus the full guide that breaks down 30 questions the way interviewers judge them.</p>
    <div style="display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1.4rem">
      <a class="btn btn-primary" href="typescript-interview-lab/">Play the free TypeScript Lab</a>
      <a class="btn btn-outline" href="https://tekisolve.gumroad.com/l/typescript-interview-questions" target="_blank" rel="noopener">Get the guide (€29)</a>
    </div></div>
  </div>
</section>
<section class="band band-cream" aria-labelledby="cat-bundle">
  <div class="wrap cols">
    <div class="reveal"><img src="assets/bundle/interview-bundle-card.webp" width="800" height="450" loading="lazy" decoding="async" style="width:100%;height:auto;border-radius:14px;border:1px solid var(--line)" alt="The Interview Bundle cover: an armoured guardian between an elephant and a rooster under a lime and gold eclipse"></div>
    <div class="section-head reveal d1"><span class="eyebrow">Save with both</span><h2 id="cat-bundle">The Interview Bundle</h2>
    <p class="lede">Both guides in one download: 60 React and TypeScript questions, each with the answer, what the interviewer is checking, the common wrong answer and the follow-ups. €55 instead of €61.</p>
    <div style="display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1.4rem">
      <a class="btn btn-primary" href="https://tekisolve.gumroad.com/l/yfmisx" target="_blank" rel="noopener">Get the bundle (€55)</a>
      <a class="btn btn-outline" href="labs/">Try the 20 free labs first</a>
    </div></div>
  </div>
</section>
<section class="band">
  <div class="wrap"><div class="section-head reveal"><h2>Not quite what you had in mind?</h2>
  <p class="lede">Tell us what you’re trying to do. We’re curious about the problems people need solved.</p>
  <p><a class="btn btn-outline" href="contact.html">Get in touch</a></p></div></div>
</section>
''' + next_missions(LAB_MISSIONS + [("blog/", "Read", "The blog", "Game dev tutorials with tested code.")], "Keep exploring"), current="products.html")

def product_page(p):
    ok = [x for x in p.get("previewImages", []) if has(x)]
    if ok:
        labels = ["All 15 sprites on a dark background", "All 15 sprites on a light background"]
        figs = "".join(f'<figure class="preview-slot preview-tall{" light" if i==1 else ""}" style="margin:0"><img src="{x}" alt="{esc(p["name"])}: all 15 sprites, 5 weapons by 3 tiers, {"dark" if i==0 else "light"} background" width="1008" height="1094" loading="lazy"><figcaption>{labels[i] if i<2 else ""}</figcaption></figure>' for i,x in enumerate(ok))
        previews = f'<div class="preview-grid">{figs}</div><p class="note">Rows top to bottom: Laser Pistol, Laser Rifle, Laser Shotgun, Energy Blade, Plasma Grenade. Columns: Scrap, Military, Prototype.</p>'
    else:
        previews = f'<p style="margin-top:1rem">Full previews are on the <a href="{p["storeUrl"]}" target="_blank" rel="noopener">{p["store"]} page</a>.</p>'
    inc = "".join(f"<li>{esc(i)}</li>" for i in p["includedItems"])
    lic = "".join(f"<li>{esc(i)}</li>" for i in p.get("licenceSummary", []))
    price = f'{p["price"]}€' if p.get("price") and p.get("currency") == "EUR" else ""
    store_btn = lambda label: f'<a class="btn btn-primary" href="{p["storeUrl"]}" target="_blank" rel="noopener" data-store-link data-store="{p["store"]}" data-product-id="{p["id"]}" data-product-name="{esc(p["name"])}">{label} <span aria-hidden="true">↗</span></a>'
    buy_label = f'Get it for {price} on {p["store"]}' if price else f'View on {p["store"]}'
    schema = {"@context": "https://schema.org", "@type": "Product", "name": p["name"], "description": p["shortDescription"],
              "category": p["category"], "brand": {"@type": "Brand", "name": "Teki Solves"}}
    if SITE_URL and p.get("ogImage"):
        schema["image"] = f'{SITE_URL}/{p["ogImage"]}'
    if price:
        schema["offers"] = {"@type": "Offer", "price": p["price"], "priceCurrency": p["currency"], "url": p["storeUrl"], "availability": "https://schema.org/InStock"}
    head_extra = f'<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>'
    desc = f'{p["name"]}: 15 retro sci-fi weapon sprites for indie games. 5 weapons in 3 tiers, PNG, SVG and atlas.' + (f' {price} on {p["store"]}.' if price else '')
    return shell(p["slug"], f'{p["name"]}: 15 retro sci-fi weapon sprites | Teki Solves', desc, f'''
<div data-product-id="{p["id"]}" data-product-name="{esc(p["name"])}" data-product-category="{esc(p["category"])}">
<section class="page-hero">
  <div class="wrap">
    <p class="crumbs"><a href="products.html">Products</a> / {esc(p["name"])}</p>
    <div class="focus-card">
      <div>
        <span class="eyebrow" style="color:var(--lime)">{esc(p["category"])} · {esc(p.get("version",""))}</span>
        <h1 style="margin-top:1rem">{esc(p["name"]).upper()}</h1>
        <p class="lede" style="font-family:var(--display);font-size:1.5rem;color:var(--fg);letter-spacing:-.03em;line-height:1.15">15 retro sci-fi weapons. 5 types, 3 tiers each.</p>
        <p class="lede">A laser pistol, rifle, shotgun, energy blade and plasma grenade, each in Scrap, Military and Prototype versions. Every tier shares the same shape and pivot, so upgrading a weapon in your game is just a texture swap.</p>
        <p class="meta-line">1024 × 1024 transparent PNG • SVG source • Atlas + JSON • Not pixel art</p>
        <p class="price-line">{esc(p.get("priceNote",""))}</p>
        <p style="margin-top:1.2rem">{store_btn(buy_label)}</p>
        <p class="note">Opens {p["store"]} in a new tab, where checkout and downloads are handled.</p>
      </div>
      {product_animation(p, "focus-visual", eager=True)}
    </div>
  </div>
</section>


<section class="band" aria-labelledby="range-h">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">Try before you buy</span><h2 id="range-h">The weapon range</h2>
    <p>Every weapon and tier, live in your browser, using the pack's real pivot and muzzle data. Aim, fire, then swap tiers and watch the sprite stay exactly in the hand.</p></div>
    <div class="range" id="range" data-data="assets/3d/arsenal-data.json" data-base="assets/3d/">
      <div class="range-hud"><span>WEAPON <b data-hud="weapon">LASER PISTOL</b></span><span>TIER <b data-hud="tier">SCRAP</b></span><span>HITS <b data-hud="hits">000</b></span></div>
      {signature_loader("tk-range-load", "WEAPON RANGE", '<button type="button" class="tk-start" data-start hidden>&#9654; PRESS START</button>')}
      <canvas tabindex="0" aria-label="Weapon range: aim with the mouse or finger, click or tap to fire. Keys 1 to 5 pick a weapon, T swaps tier, Space fires."></canvas>
      <p class="range-note" data-hud="note" aria-live="polite"></p>
      <div class="range-controls">
        <div class="range-group" role="group" aria-label="Weapon"><button type="button" data-w="0" aria-pressed="true"><kbd>1</kbd>Pistol</button><button type="button" data-w="1" aria-pressed="false"><kbd>2</kbd>Rifle</button><button type="button" data-w="2" aria-pressed="false"><kbd>3</kbd>Shotgun</button><button type="button" data-w="3" aria-pressed="false"><kbd>4</kbd>Blade</button><button type="button" data-w="4" aria-pressed="false"><kbd>5</kbd>Grenade</button></div>
        <div class="range-group" role="group" aria-label="Options"><button type="button" data-sound aria-pressed="true">SOUND ON</button><button type="button" data-fs hidden>FULLSCREEN</button></div>
        <div class="range-group" role="group" aria-label="Tier"><button type="button" data-t="0" aria-pressed="true">Scrap</button><button type="button" data-t="1" aria-pressed="false">Military</button><button type="button" data-t="2" aria-pressed="false">Prototype</button></div>
      </div>
    </div>
  </div>
</section>
<script src="assets/3d/range.js" defer></script>
<section class="band band-cream" aria-labelledby="preview">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">Preview</span><h2 id="preview">Every sprite in the pack</h2></div>
    {previews}
  </div>
</section>

<section class="band" aria-labelledby="included">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">What’s included</span><h2 id="included">Inside the download</h2></div>
    <div class="reveal d1"><ul class="list">{inc}</ul></div>
  </div>
</section>

<section class="band band-cream" aria-labelledby="problem">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">Who it’s for</span><h2 id="problem">What this helps with</h2></div>
    <div class="prose reveal d1">
      <p>{esc(p["problemSolved"])}</p>
      <p>{esc(p["audience"])}</p>
      <p>The style is flat and readable, with one thick outline colour across the whole set. Side-on, facing right, no baked shadows, so your engine handles the lighting.</p>
    </div>
  </div>
</section>

<section class="band" aria-labelledby="specs">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">Specifications</span><h2 id="specs">Technical details</h2></div>
    <dl class="spec reveal d1" style="margin:0">
      <div><dt>Format</dt><dd>Transparent PNG, SVG source files, atlas and JSON metadata</dd></div>
      <div><dt>Sprites</dt><dd>15 × 1024 × 1024 PNG, straight alpha, facing right</dd></div>
      <div><dt>Atlas</dt><dd>4096 × 4096 PNG with pivot and action-point data per frame</dd></div>
      <div><dt>Engines</dt><dd>{esc(p.get("compatibility",""))}</dd></div>
      <div><dt>Version</dt><dd>{esc(p.get("version",""))}. Updates are free once you’ve bought it.</dd></div>
      <div><dt>Delivery</dt><dd>Download through {p["store"]} after purchase</dd></div>
    </dl>
  </div>
</section>

<section class="band band-cream" aria-labelledby="licence">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">Licensing</span><h2 id="licence">How you can use it</h2></div>
    <div class="prose reveal d1">
      <ul class="list">{lic}</ul>
      <p class="note">This is a summary. The full licence is in LICENSE.txt inside the download.</p>
    </div>
  </div>
</section>

<section class="band" aria-labelledby="faq">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">Support</span><h2 id="faq">Questions</h2></div>
    <div class="reveal d1">
      <details class="faq"><summary>Is it pixel art?</summary><p>No. It’s flat, vector-style 2D art with a thick outline, and there are SVG sources too, so it scales cleanly.</p></details>
      <details class="faq"><summary>Can I use it in a game I sell?</summary><p>Yes. You can use it in any number of your own commercial projects. You just can’t resell the files themselves.</p></details>
      <details class="faq"><summary>Will it work in my engine?</summary><p>The PNGs work anywhere. The atlas uses TexturePacker’s JSON hash format, which Unity, Godot and Phaser pipelines commonly read, but it hasn’t been tested inside them yet, so check your first import.</p></details>
      <details class="faq"><summary>How do I buy and download it?</summary><p>Use the button on this page. It opens {p["store"]}, where checkout, payment and downloads are handled. If you can’t access your files, <a href="contact.html">contact us</a> with the product name and what happened.</p></details>
    </div>
  </div>
</section>

<section class="band band-cream">
  <div class="wrap"><div class="cta-card reveal"><h2>Ready to arm your game?</h2>
  <p>{esc(p.get("priceNote",""))}</p>
  <div class="cta-actions">{store_btn(buy_label)}<a class="link-arrow" href="products.html">All products</a></div></div></div>
</section>
</div>
''' + next_missions([("blog/", "Learn", "Game dev tutorials", "Phaser walkthroughs that use real sprites."), ("products.html", "Shop", "All products", "Game assets and interview guides.")], "Keep exploring"), current="products.html", og_image=p.get("ogImage",""), head_extra=head_extra)

def about():
    return shell("about.html", "About Teki Solves | An independent digital product shop",
        "Teki Solves is an independent digital product shop and creative workshop built around a simple idea: useful things should solve real problems.", '''
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">About Teki Solves</span>
    <h1 style="margin-top:1rem">A practical mindset. A creative outlook.</h1>
    <p class="lede">Teki Solves is an independent digital product shop and creative workshop built around a simple idea: useful things should solve real problems, and making them should leave room for creativity.</p>
    <p class="lede" style="margin-top:1rem">We create digital products across gaming, software, assets, learning and digital art. The formats may change, but the aim stays the same: make something thoughtful that helps someone move forward.</p>
  </div>
</section>
<section class="band band-cream"><div class="wrap cols">
  <div class="reveal stack"><span class="eyebrow">Mission and philosophy</span><h2>Solving problems simply. Empowering creativity. Making technology accessible for all.</h2></div>
  <div class="prose reveal d1"><p>We believe clarity is a skill, usefulness matters more than unnecessary complexity, and curiosity is worth protecting.</p><p>A good product doesn’t need to shout. It needs to do its job, communicate clearly and show care in the details.</p></div>
</div></section>
<section class="band"><div class="wrap cols">
  <div class="reveal stack"><span class="eyebrow">Who it’s for</span><h2>For people who make things.</h2></div>
  <div class="prose reveal d1"><p style="color:var(--muted)">Developers, self-learners, hobbyists, creators, artists and curious people arrive with different goals. What connects them is a desire to build, understand, experiment or solve something.</p></div>
</div></section>
<section class="band band-cream"><div class="wrap cols">
  <div class="reveal stack"><span class="eyebrow">What we make</span><h2>A growing collection of useful digital creations.</h2></div>
  <div class="prose reveal d1"><p>Right now that means three things. Free <a href="labs/">interview labs</a> where you fix real <a href="react-interview-lab/">React</a> and <a href="typescript-interview-lab/">TypeScript</a> bugs in your browser. <a href="products.html">Game assets</a> like Retro Arsenal, and interview guides that go deeper than the labs. And a <a href="blog/">blog</a> of practical game dev tutorials, written from real work.</p></div>
</div></section>
<section class="band"><div class="wrap cols">
  <div class="reveal stack"><span class="eyebrow">How we think about products</span><h2>Problem → product → learning.</h2></div>
  <div class="prose reveal d1"><p style="color:var(--muted)">We want each product to have a clear reason to exist. We pay attention to the problem, make something practical, explain it clearly and learn from how people use it. When a product can help someone learn as well as get something done, that’s even better.</p></div>
</div></section>
<section class="band band-cream"><div class="wrap cols">
  <div class="reveal stack"><span class="eyebrow">Where we’re going</span><h2>Technology, design and storytelling belong together.</h2></div>
  <div class="prose reveal d1"><p>Digital products are our current focus. Over time, Teki Solves aims to explore a wider creative space where technology, design and storytelling meet, including games, creative arts and hardware innovation as resources allow.</p></div>
</div></section>
''' + next_missions(LAB_MISSIONS + [("blog/", "Read", "The blog", "Game dev tutorials with tested code.")], "Start here"), current="about.html")

def contact():
    return shell("contact.html", "Contact | Teki Solves",
        "Tell us what you’re trying to make, what you need or what’s getting in the way. Teki Solves is interested in problems worth solving.", f'''
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">Contact</span>
    <h1 style="margin-top:1rem">Have a problem in mind?</h1>
    <p class="lede">Tell us what you’re trying to make, what you need or what’s getting in the way. It doesn’t have to fit a category. We’re interested in problems worth solving.</p>
  </div>
</section>
<section class="band">
  <div class="wrap form-wrap">
    <div class="form-aside reveal">
      <p class="eyebrow">Before you send</p>
      <ul class="list helper">
        <li>A real person reads every message. We aim to reply within a few working days.</li>
        <li>Share as much or as little detail as you’re comfortable with. If it’s about a product, name it.</li>
        <li>Please don’t include passwords, payment card details or other sensitive information.</li>
      </ul>
      <p class="helper-mail">Prefer email? <a href="mailto:{EMAIL}">{EMAIL}</a></p>
    </div>
    <div class="form-panel reveal d1">
      <form class="contact-form" id="contactForm" novalidate>
        <div class="form-grid">
          <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" type="text" autocomplete="name" required maxlength="120" aria-describedby="e-name"><p class="field-error" id="e-name"></p></div>
          <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" required maxlength="200" aria-describedby="e-email"><p class="field-error" id="e-email"></p></div>
        </div>
        <div class="field"><label for="f-biz">Business or project name <small>(optional)</small></label><input id="f-biz" name="businessName" type="text" autocomplete="organization" maxlength="160"></div>
        <fieldset class="field topics"><legend>What is this about?</legend>
          <div class="topic-row">
            <label class="topic"><input type="radio" name="trackInterest" value="Enquiry Health Check"><span>A free health check</span></label>
            <label class="topic"><input type="radio" name="trackInterest" value="Digital Products"><span>A product</span></label>
            <label class="topic"><input type="radio" name="trackInterest" value="Product idea or request"><span>An idea or request</span></label>
            <label class="topic"><input type="radio" name="trackInterest" value="Not sure" checked><span>Something else</span></label>
          </div>
        </fieldset>
        <div class="field"><label for="f-msg">Message</label><textarea id="f-msg" name="message" rows="6" required minlength="10" maxlength="2000" aria-describedby="e-msg c-msg" placeholder="What are you trying to make, and what’s in the way?"></textarea>
          <div class="field-meta"><p class="field-error" id="e-msg"></p><span class="count" id="c-msg" aria-live="polite">0 / 2000</span></div></div>
        <label class="honeypot" aria-hidden="true">Website<input name="website" type="text" tabindex="-1" autocomplete="off"></label>
        <div class="field"><label class="privacy-consent"><input name="privacyAcknowledgement" type="checkbox" required aria-describedby="e-consent"><span>I’ve read the <a href="privacy-policy.html" target="_blank" rel="noopener">Privacy Policy</a> and understand my details are only used to reply to me.</span></label><p class="field-error" id="e-consent"></p></div>
        <p class="form-error" id="formError" role="alert" hidden></p>
        <div class="form-footer"><button class="btn btn-primary" id="submitButton" type="submit"><span class="btn-label">Send message</span> <span aria-hidden="true">→</span></button><span class="form-note">Takes about a minute.</span></div>
      </form>
      <div class="success-message" id="successMessage" tabindex="-1" role="status" hidden>
        <svg class="tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg>
        <h2>Message sent.</h2>
        <p id="successText">Thanks. We’ll reply to the email you gave us.</p>
        <p class="success-small">Nothing back after a few working days? Email <a href="mailto:{EMAIL}">{EMAIL}</a> directly, in case it went astray.</p>
        <div class="success-actions"><a class="btn btn-outline btn-sm" href="products.html">Explore products</a><button class="btn btn-outline btn-sm" id="sendAnother" type="button">Send another message</button></div>
      </div>
    </div>
  </div>
</section>
''' + next_missions(LAB_MISSIONS + [("products.html", "Shop", "Products", "Game assets and interview guides.")], "While you wait"), current="contact.html")

# ---------- services: "Never lose a high-value enquiry" (built from our own site checks, Dec 2026) ----------
# Prices: competitive with agency onboarding, above marketplace gigs (see Operations Log, 11 Dec 2026).
SERVICES = [
    {"id": "check", "kicker": "Start here", "name": "Enquiry Health Check", "price": "Free",
     "short": "We test every way a customer can reach you, by hand, on a phone and a laptop.",
     "items": ["Phone, email and WhatsApp links tapped and checked", "Every language version of your site opened",
               "Share previews checked on WhatsApp and Facebook", "Enquiry form sent with a test message, with your permission",
               "A short written report with what we found, in plain language"],
     "time": "Within 2 working days", "note": "No obligation. If nothing is broken, we'll tell you."},
    {"id": "kit", "kicker": "Most chosen", "name": "WhatsApp Enquiry Kit", "price": "€750",
     "short": "A WhatsApp button that collects the details first, so every enquiry arrives ready to answer.",
     "items": ["Smart WhatsApp button that asks for dates, guests and what they need", "WhatsApp Business profile set up: hours, greeting, away message, quick replies",
               "Every broken phone, email and share link on your site fixed", "Tested on iPhone, Android and desktop before handover",
               "30 days of support after handover"],
     "time": "About 5 working days", "note": "One-off price. The WhatsApp Business app itself is free."},
    {"id": "reply", "kicker": "Add-on", "name": "Instant First Reply", "price": "€450",
     "short": "A warm reply within minutes, day or night, then you take over.",
     "items": ["First reply with your brochure and the next step, in your words", "One gentle follow-up if they go quiet, never more",
               "Works on WhatsApp and email", "You approve every message before it goes live",
               "Nothing is sent to anyone who asked you to stop"],
     "time": "About 3 working days", "note": "Pairs with the WhatsApp Enquiry Kit."},
    {"id": "track", "kicker": "Add-on", "name": "Enquiry Tracking", "price": "€350",
     "short": "See where every enquiry came from: Instagram, Google, a listing site or word of mouth.",
     "items": ["Tagged links for your bio, ads and listings", "Each enquiry logged with its source in a simple sheet you own",
               "A monthly one-page summary you can read in two minutes", "Set up to respect privacy law: only what you need, kept safely"],
     "time": "About 3 working days", "note": "You own the data. No monthly fee from us."},
]
BUNDLE = {"name": "Enquiry Rescue", "price": "€1,350", "was": "€1,550",
          "line": "The Kit, Instant First Reply and Enquiry Tracking together. Everything you need to stop losing enquiries."}

# Leaks we actually found on real sites (9 to 11 Dec 2026). Businesses are never named.
LEAKS = [
    ("01", "The email link that can't send", 'mailto:&lt;strong&gt;hello@…&lt;/strong&gt;', "mailto:hello@…",
     "The address behind the link had formatting code inside it, so most email apps refuse it."),
    ("02", "The phone number that won't dial", "tel:27 83 …", "tel:+27 83 …",
     "One missing “+” and the call fails. A “00” prefix fails from the US and Canada."),
    ("03", "The English site that shows an error", "/en/ → Error 402", "/en/ → your venue",
     "A lapsed translation plugin took every English page offline, and English browsers were sent straight to it."),
    ("04", "The share that says “Home”", "og:title = Home", "og:title = Your Venue · Weddings",
     "When couples forward your link, the preview is the first thing the partner sees."),
    ("05", "No quick way to ask", "email only", "wa.me/…?text=…",
     "Guests abroad want to send one quick message first. A form or an email address feels like homework."),
]

def services_page():
    cards = "".join(f'''<article class="svc-card{' is-hot' if s['id']=='kit' else ''} reveal" data-svc="{s['id']}" style="view-transition-name:svc-{s['id']}">
  <span class="svc-kick">{esc(s['kicker'])}</span>
  <h3>{esc(s['name'])}</h3>
  <p class="svc-price"><b>{esc(s['price'])}</b>{'' if s['price']=='Free' else '<small>one-off</small>'}</p>
  <p class="svc-short">{esc(s['short'])}</p>
  <button class="svc-open" type="button" aria-expanded="false" aria-controls="svcPanel" data-open="{s['id']}">What's included <span aria-hidden="true">→</span></button>
</article>''' for s in SERVICES)
    panels = json.dumps({s["id"]: s for s in SERVICES}, ensure_ascii=False)
    leaks = "".join(f'''<button class="leak reveal" type="button" aria-pressed="false" data-leak="{n}">
  <span class="leak-n">LEAK {n}</span><b>{esc(t)}</b>
  <code class="leak-code" style="view-transition-name:leak-{n}"><span class="was">{bad}</span><span class="now">{good}</span></code>
  <span class="leak-why">{esc(why)}</span><span class="leak-hint" aria-hidden="true"><span class="was">Tap to fix</span><span class="now">Fixed ✓</span></span>
</button>''' for n, t, bad, good, why in LEAKS)
    orbit = "".join(f'<span class="orb-chip{" bad" if bad else ""}" style="--a:{i*72}deg" data-fix="{fix}"><span class="orb-face"><i></i><b>{lab}</b><em>{st}</em></span></span>'
                    for i, (lab, st, fix, bad) in enumerate([("WhatsApp", "missing", "button live", True), ("Email", "can’t send", "fixed", True),
                                                            ("Call", "won’t dial", "+ added", True), ("Form", "working", "working", False), ("Share", "says “Home”", "preview fixed", True)]))
    schema = json.dumps({"@context": "https://schema.org", "@type": "Service", "name": "Enquiry Rescue",
        "serviceType": "Website enquiry and WhatsApp setup for venues, villas and tour operators",
        "provider": {"@type": "Organization", "name": "Teki Solves", "url": SITE_URL + "/"}, "areaServed": "Worldwide",
        "offers": [{"@type": "Offer", "name": s["name"], "price": s["price"].replace("€", "").replace(",", "").replace("Free", "0"), "priceCurrency": "EUR"} for s in SERVICES]}, ensure_ascii=False)
    body = '''
<section class="hero svc-hero">
  <span class="haze" aria-hidden="true"><i></i><i></i><i></i></span>
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <span class="eyebrow">Services • Venues, villas, tours and property</span>
      <h1>Never lose a <span>high-value enquiry.</span></h1>
      <p>When one enquiry is worth thousands, every broken link, slow reply and missing WhatsApp button costs real money. We find the leaks on your website and fix them, with clear, fixed prices.</p>
      <p class="tagline">Keep it simple, problem solved.</p>
      <div class="hero-actions"><a class="btn btn-primary" href="contact.html?topic=health-check">Get a free health check</a><a class="link-arrow" href="#prices">See prices</a></div>
    </div>
    <div class="hero-art svc-art tilt3d">
      <div class="orb-stage" aria-hidden="true">
        <div class="orb-core">''' + diamond3d().replace('ldia-wrap', 'ldia-wrap svc-dia') + '''</div>
        <div class="orb-tilt"><div class="orb-ring">''' + orbit + '''</div></div>
        <span class="orb-scan"></span>
      </div>
      <div class="orb-hud" id="orbHud" style="view-transition-name:orb-hud" aria-live="polite">
        <span class="hud-k">// SAMPLE SITE</span>
        <b class="hud-t">4 of 5 ways in are leaking</b>
        <span class="hud-s">Run the check to see them fixed.</span>
        <button class="btn btn-primary btn-sm" id="orbRun" type="button">Run the check</button>
      </div>
    </div>
  </div>
</section>

<section class="band band-cream" aria-labelledby="leaks-h">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">What we keep finding</span><h2 id="leaks-h">Five leaks, all found on real sites this month.</h2>
    <p>Between 9 and 11 December 2026 we checked over 40 hospitality and property websites by hand, in a real browser. These are the problems we found most. Tap one to see the fix.</p></div>
    <div class="leaks">''' + leaks + '''</div>
    <p class="svc-small">We never name the businesses we check. Every example above is real, and every one is a small fix.</p>
  </div>
</section>

<section class="band svc-numbers" aria-labelledby="num-h">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">Our own numbers</span><h2 id="num-h">We measure before we sell.</h2>
    <p class="lede">Before we offer anything to a type of business, we check ten of them. Sometimes the answer is: you don't need us.</p></div>
    <div class="nums">
      <div class="num reveal"><span class="num-big" data-count="8">8</span><span class="num-of">/10</span><p>wedding venues we checked had no WhatsApp route for couples.</p></div>
      <div class="num reveal d1"><span class="num-big" data-count="7">7</span><span class="num-of">/10</span><p>had no enquiry form on their wedding page, only an email address or a phone number.</p></div>
      <div class="num reveal d2"><span class="num-big" data-count="8">8</span><span class="num-of">/10</span><p>safari operators already had WhatsApp. So we don't pitch them. Honest beats busy.</p></div>
    </div>
    <p class="svc-small" style="margin-top:1.6rem">Source: our own checks, 11 December 2026, main and wedding pages, real browser.</p>
  </div>
</section>

<section class="band band-cream" aria-labelledby="why-h">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">Why it matters</span><h2 id="why-h">Enquiries go cold fast.</h2>
    <p>The research is old and the habit hasn't changed: most businesses reply too slowly, on channels their customers don't use.</p></div>
    <div class="facts">
      <a class="fact reveal" href="https://hbr.org/2011/03/the-short-life-of-online-sales-leads" target="_blank" rel="noopener"><b>37%</b><p>of 2,241 US companies replied to a web enquiry within an hour. The average reply took 42 hours.</p><span>Harvard Business Review, 2011 ↗</span></a>
      <a class="fact reveal d1" href="https://techcrunch.com/2023/06/27/whatsapp-business-crosses-200m-maus-introduces-personlized-messages-feature/" target="_blank" rel="noopener"><b>200M+</b><p>people use the WhatsApp Business app each month, up from 50 million in 2020. WhatsApp itself passed 3 billion.</p><span>Meta, via TechCrunch ↗</span></a>
      <a class="fact reveal d2" href="https://www.airbnb.com/help/article/1857" target="_blank" rel="noopener"><b>15.5%</b><p>is the service fee most Airbnb hosts now pay on every booking. Every direct booking keeps that.</p><span>Airbnb Help Centre ↗</span></a>
      <a class="fact reveal d3" href="https://business.google.com/us/think/consumer-insights/navigating-purchase-behavior-and-decision-making/" target="_blank" rel="noopener"><b>Now</b><p>“The longer you have to wait for a product, the weaker the proposition becomes.” Google calls it the power of now.</p><span>Think with Google ↗</span></a>
    </div>
  </div>
</section>

<section class="band" id="prices" aria-labelledby="prices-h">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">Services and prices</span><h2 id="prices-h">Fixed prices. No monthly fees from us.</h2>
    <p class="lede">Start with the free check. If we find nothing worth fixing, we'll say so.</p></div>
    <div class="svc-grid">''' + cards + '''</div>
    <div class="svc-bundle reveal"><div><span class="svc-kick">Bundle · save €200</span><h3>''' + BUNDLE["name"] + '''</h3><p>''' + esc(BUNDLE["line"]) + '''</p></div>
      <p class="svc-price"><s>''' + BUNDLE["was"] + '''</s><b>''' + BUNDLE["price"] + '''</b><small>one-off</small></p></div>
    <p class="svc-small">Prices in euro, per website. Half to start, half at handover. Any third-party costs, such as paid WhatsApp messaging, are passed on at cost and agreed first.</p>
    <div class="svc-panel" id="svcPanel" role="dialog" aria-modal="false" aria-labelledby="svcPanelTitle" hidden>
      <button class="svc-close" type="button" aria-label="Close">×</button>
      <span class="svc-kick" data-k></span><h3 id="svcPanelTitle" data-n></h3>
      <p class="svc-price"><b data-p></b></p>
      <ul class="list" data-i></ul>
      <p class="svc-meta"><span data-t></span> · <span data-no></span></p>
      <a class="btn btn-primary btn-sm" href="contact.html?topic=health-check">Start with a free check</a>
    </div>
  </div>
</section>

<section class="band band-cream" aria-labelledby="demo-h">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">Try it</span><h2 id="demo-h">An enquiry that arrives complete.</h2>
      <p>This is the button we build, on a made-up venue. Pick a date and a guest count and watch the message write itself. Nothing is sent anywhere.</p>
      <p style="margin-top:1rem"><a class="link-arrow" href="p/demo-c43d52/" style="color:var(--ink)">Full wedding demo</a> &nbsp; <a class="link-arrow" href="p/demo-536434/" style="color:var(--ink)">Villa demo</a></p></div>
    <div class="svc-try reveal d1">
      <div class="try-bar"><span>Quinta Lumen · sample</span><span>Weddings</span></div>
      <div class="try-body">
        <label for="tDate">Wedding date</label><input id="tDate" type="date" value="2027-09-18">
        <label for="tGuests">Guests</label><select id="tGuests"><option>Under 50</option><option selected>50 to 100</option><option>100 to 150</option><option>150+</option></select>
        <button class="btn btn-wa" id="tGo" type="button">Ask about our date</button>
        <div class="try-msg" id="tMsg" style="view-transition-name:try-msg" hidden></div>
      </div>
    </div>
  </div>
</section>

<section class="guardian svc-guardian" aria-labelledby="solver-h">
  <div class="guardian-art"><img src="assets/guardian.webp" srcset="assets/guardian-1200.webp 1200w, assets/guardian.webp 1920w" sizes="100vw" alt="The Teki Solves guardian, an armoured figure standing under a full moon" width="1920" height="1080" loading="lazy" decoding="async"><span class="guardian-scan" aria-hidden="true"></span></div>
  <div class="wrap guardian-copy reveal">
    <span class="eyebrow" style="color:var(--lime)">How we check</span>
    <h2 id="solver-h">Every path, by hand.</h2>
    <p>No automated scores and no scare tactics. We tap every link on a phone and a laptop, open every language and read what your customer would see. If a tool says something is broken, we confirm it ourselves before we tell you.</p>
  </div>
</section>

<section class="band" aria-labelledby="how-h">
  <div class="wrap">
    <div class="section-head reveal"><span class="eyebrow">How it works</span><h2 id="how-h">Four steps, no surprises.</h2></div>
    <ol class="svc-steps">
      <li class="reveal"><b>01</b><h3>Free check</h3><p>Send your website. Within 2 working days you get a short report in plain language.</p></li>
      <li class="reveal d1"><b>02</b><h3>Agree in writing</h3><p>A fixed price and a simple agreement. If we handle customer data, a data processing agreement too.</p></li>
      <li class="reveal d2"><b>03</b><h3>We build it</h3><p>Usually 3 to 5 working days. We test on iPhone, Android and desktop before you see it.</p></li>
      <li class="reveal d3"><b>04</b><h3>Hand over</h3><p>You own every account and every file. 30 days of support, then help whenever you need it.</p></li>
    </ol>
  </div>
</section>

<section class="band band-cream" aria-labelledby="promise-h">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">Our promises</span><h2 id="promise-h">Honest work, on your terms.</h2></div>
    <div class="prose reveal d1">
      <ul class="list">
        <li>No fake reviews, no invented testimonials, ever.</li>
        <li>We never pose as a customer. Test enquiries only with your permission.</li>
        <li>No lock-in. Your accounts, your data, your files.</li>
        <li>Automatic messages never pressure anyone, and stop the moment someone asks.</li>
        <li>We say no when you don't need us.</li>
      </ul>
      <p class="pull" style="margin-top:1.6rem">Less leaking. More booking.</p>
    </div>
  </div>
</section>

<section class="band" aria-labelledby="faq-h">
  <div class="wrap cols">
    <div class="reveal stack"><span class="eyebrow">Questions</span><h2 id="faq-h">Good to know.</h2></div>
    <div class="reveal d1">
      <details class="faq"><summary>Who is this for?</summary><p>Businesses where one enquiry is worth a lot and the sale happens in a conversation: wedding venues, villa and holiday rentals, tour and safari operators, retreats, charters and boutique property agents.</p></details>
      <details class="faq"><summary>Do I need the paid WhatsApp API?</summary><p>Usually not. The free WhatsApp Business app covers greeting messages, away messages and quick replies for most small teams. If you need more, we explain the costs before anything is set up.</p></details>
      <details class="faq"><summary>Will it change how my website looks?</summary><p>We match your existing design. The button and links fit in; your site keeps its look.</p></details>
      <details class="faq"><summary>What if my site is on Wix, Squarespace or WordPress?</summary><p>All fine. We work with what you have and only need the access the job requires.</p></details>
      <details class="faq"><summary>What does the free check include?</summary><p>Every way a customer can reach you, tested by hand, and a short written report. No obligation, and no follow-up pressure.</p></details>
    </div>
  </div>
</section>

<section class="band band-cream" aria-labelledby="go-h">
  <div class="wrap">
    <div class="cta-card reveal">
      <h2 id="go-h">Find out what your website is leaking.</h2>
      <p>Send us your website address. A free, honest check, back within 2 working days.</p>
      <p class="tagline">Keep it simple, problem solved.</p>
      <div class="cta-actions"><a class="btn btn-primary" href="contact.html?topic=health-check">Get a free health check</a><a class="link-arrow" href="mailto:__EMAIL__?subject=Free%20Enquiry%20Health%20Check">Or email us</a></div>
    </div>
  </div>
</section>
<script>
/* Services page: orbit health check (morph), leak cards (morph), service panels (card-to-panel morph), try-it demo.
   View transitions where supported; plain state changes otherwise. Reduced motion: no animation. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function morph(fn) { if (!reduce && document.startViewTransition) document.startViewTransition(fn); else fn(); }

  // Hero: run the health check on the sample site.
  var run = document.getElementById('orbRun'), stage = document.querySelector('.orb-stage'), hud = document.getElementById('orbHud');
  if (run) run.addEventListener('click', function () {
    var fixed = stage.classList.contains('is-fixed');
    morph(function () {
      stage.classList.toggle('is-fixed', !fixed); hud.classList.toggle('is-fixed', !fixed);
      hud.querySelector('.hud-k').textContent = fixed ? '// SAMPLE SITE' : '// SAMPLE SITE · AFTER';
      hud.querySelector('.hud-t').textContent = fixed ? '4 of 5 ways in are leaking' : 'All 5 ways in are open';
      hud.querySelector('.hud-s').textContent = fixed ? 'Run the check to see them fixed.' : 'WhatsApp live, links fixed, previews named.';
      run.textContent = fixed ? 'Run the check' : 'Show before';
      stage.querySelectorAll('.orb-chip').forEach(function (c) {
        var em = c.querySelector('em'); if (!c.dataset.was) c.dataset.was = em.textContent;
        em.textContent = fixed ? c.dataset.was : c.dataset.fix;
      });
    });
  });

  // Leak cards: tap to see the fix.
  document.querySelectorAll('.leak').forEach(function (b) {
    b.addEventListener('click', function () { morph(function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); }); });
  });

  // Number counters (count up once when seen).
  var nums = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      var t = +e.target.dataset.count, i = 0; e.target.textContent = '0';
      var id = setInterval(function () { e.target.textContent = ++i; if (i >= t) clearInterval(id); }, 90);
    }); }, { threshold: .6 });
    nums.forEach(function (n) { io.observe(n); });
  }

  // Service cards morph into the detail panel.
  var data = __PANELS__, panel = document.getElementById('svcPanel'), openCard = null, opener = null;
  function fill(s) {
    panel.querySelector('[data-k]').textContent = s.kicker; panel.querySelector('[data-n]').textContent = s.name;
    panel.querySelector('[data-p]').textContent = s.price + (s.price === 'Free' ? '' : ' one-off');
    var ul = panel.querySelector('[data-i]'); ul.textContent = '';
    s.items.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
    panel.querySelector('[data-t]').textContent = s.time; panel.querySelector('[data-no]').textContent = s.note;
  }
  function close() {
    if (!openCard) return; var c = openCard, o = opener;
    morph(function () { panel.hidden = true; panel.style.viewTransitionName = ''; c.style.visibility = ''; c.style.viewTransitionName = 'svc-' + c.dataset.svc; o.setAttribute('aria-expanded', 'false'); });
    openCard = null; o.focus();
  }
  document.querySelectorAll('.svc-open').forEach(function (b) {
    b.addEventListener('click', function () {
      var card = b.closest('.svc-card'); if (openCard === card) return close(); if (openCard) close();
      fill(data[b.dataset.open]); opener = b;
      morph(function () { card.style.viewTransitionName = 'none'; card.style.visibility = 'hidden'; panel.style.viewTransitionName = 'svc-' + card.dataset.svc; panel.hidden = false; b.setAttribute('aria-expanded', 'true'); });
      openCard = card; setTimeout(function () { panel.querySelector('.svc-close').focus(); }, reduce ? 0 : 420);
    });
  });
  panel.querySelector('.svc-close').addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  // Try-it: the message writes itself (nothing is sent).
  var go = document.getElementById('tGo');
  if (go) go.addEventListener('click', function () {
    var d = new Date(document.getElementById('tDate').value + 'T12:00:00');
    var ds = isNaN(d) ? 'our date' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    var m = document.getElementById('tMsg');
    morph(function () { m.textContent = 'Hi Quinta Lumen! We\\u2019re planning our wedding for ' + ds + ', ' + document.getElementById('tGuests').value.toLowerCase() + ' guests. Is the date available?'; m.hidden = false; });
  });
})();
</script>'''
    body = body.replace("__EMAIL__", EMAIL).replace("__PANELS__", panels)
    return shell("services.html", "Enquiry Rescue for Venues, Villas & Tours | Teki Solves",
        "Fix the leaks that lose high-value enquiries: broken links, missing WhatsApp, slow replies. Free health check, then fixed prices from €350.",
        body, current="services.html", og_image="assets/og-services.png", head_extra=f'<script type="application/ld+json">{schema}</script>')


def legal(src, out, current_title):
    s = open(os.path.join(LEGACY, src), encoding="utf-8").read()
    m = re.search(r'<span class="eyebrow">(.*?)</span>\s*<h1>(.*?)</h1>\s*<p class="legal-updated">(.*?)</p>(.*?)<footer class="legal-footer">', s, re.S)
    eb, h1, upd, secs = m.groups()
    desc = re.search(r'<meta name="description" content="(.*?)">', s).group(1).strip()
    body = f'''<div class="legal"><div class="wrap legal-wrap"><a class="legal-back" href="index.html">← Back to Teki Solves</a>
<span class="eyebrow" style="display:block;margin-top:1.4rem">{eb}</span><h1>{h1}</h1><p class="legal-updated">{upd}</p>{secs}</div></div>'''
    return shell(out, f"{current_title} | Teki Solves", desc, body)

def not_found():
    return shell("404.html", "Page not found | Teki Solves", "That page could not be found. Try a free interview lab, the blog or the products instead.", '''
<section class="page-hero page-hero-lost"><div class="wrap"><span class="eyebrow">404</span><h1 style="margin-top:1rem">That page wandered off.</h1>
<p class="lede">Even the Solver takes a wrong turn sometimes. Let’s get you somewhere useful.</p><p style="margin-top:1.6rem"><a class="btn btn-primary" href="labs/">Play a free lab</a></p></div></section>''' + next_missions(LAB_MISSIONS + [("products.html", "Shop", "Products", "Game assets and interview guides.")], "Try one of these"), robots="noindex")

# ---------- blog ----------
# Posts are Markdown files in source/blog/<slug>.md with a small header:
#   ---
#   title: How to ...            (the <h1>)
#   seo_title: Short title       (optional, for Google tabs and results, under 60 characters)
#   description: One or two sentences for Google (50-160 characters)
#   date: 2026-12-06             (first published)
#   updated: 2026-12-06          (change this whenever you improve the post)
#   draft: true                  (drafts are never published; delete the line to publish)
#   image: assets/blog/x.webp    (optional share image, 1200x630)
#   image_alt: What the image shows
#   made: How this post was made (shown at the end, honest note)
#   ---
# Preview drafts locally with:  BLOG_DRAFTS=1 TEKI_EMAIL=... python3 build.py
import datetime, markdown as md_lib

BLOG_DIR = os.path.join(HERE, "blog")
AUTHOR = {"name": "Teki Solves", "display": "Teki / Solves",   # no personal name anywhere on the site (owner's rule, 5 Dec 2026)
          "bio": "Self-taught senior full-stack engineer with 10+ years of experience, including Meta and Accenture. "
                 "I make game assets and small, useful digital products at Teki Solves."}

def read_post(path):
    raw = open(path, encoding="utf-8").read()
    meta, body = {}, raw
    m = re.match(r"---\s*\n(.*?)\n---\s*\n(.*)", raw, re.S)
    if m:
        for line in m.group(1).splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip()
        body = m.group(2)
    meta["slug"] = os.path.splitext(os.path.basename(path))[0]
    meta["draft"] = meta.get("draft", "").lower() in ("true", "yes", "1")
    meta.setdefault("updated", meta.get("date", ""))
    conv = md_lib.Markdown(extensions=["fenced_code", "tables", "toc", "attr_list"],
                           extension_configs={"toc": {"permalink": False}})
    meta["html"] = conv.convert(body)
    meta["toc"] = conv.toc_tokens
    words = len(re.findall(r"\w+", body))
    meta["minutes"] = max(1, round(words / 220))
    return meta

def blog_posts():
    if not os.path.isdir(BLOG_DIR):
        return []
    show_drafts = os.environ.get("BLOG_DRAFTS") == "1"
    posts = [read_post(os.path.join(BLOG_DIR, f)) for f in sorted(os.listdir(BLOG_DIR)) if f.endswith(".md")]
    # Scheduled posts: a post dated in the future stays off the site until that day.
    # .github/workflows/blog-scheduler.yml rebuilds the site each morning so it appears on time.
    today = datetime.date.today().isoformat()
    for p in posts:
        p["scheduled"] = p.get("date", "") > today
    return sorted([p for p in posts if show_drafts or not (p["draft"] or p["scheduled"])],
                  key=lambda p: p["date"], reverse=True)

def nice_date(d):
    return datetime.date.fromisoformat(d).strftime("%-d %B %Y")

def post_page(p):
    path = f'blog/{p["slug"]}/index.html'
    url = page_url(path)
    image = p.get("image") or DEFAULT_OG_IMAGE
    schema = [{
        "@context": "https://schema.org", "@type": "BlogPosting",
        "headline": p["title"], "description": p["description"],
        "datePublished": p["date"], "dateModified": p["updated"],
        "author": {"@type": "Organization", "name": AUTHOR["name"], "url": f"{SITE_URL}/about.html"},
        "publisher": {"@type": "Organization", "name": "Teki Solves", "logo": {"@type": "ImageObject", "url": f"{SITE_URL}/assets/logo-diamond.png"}},
        "image": f"{SITE_URL}/{image}", "mainEntityOfPage": url, "url": url},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Blog", "item": f"{SITE_URL}/blog/"},
            {"@type": "ListItem", "position": 2, "name": p["title"], "item": url}]}]
    head = "".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in schema)
    head += f'<meta property="article:published_time" content="{p["date"]}"><meta property="article:modified_time" content="{p["updated"]}"><meta name="author" content="{esc(AUTHOR["name"])}">'
    updated = f' · Updated <time datetime="{p["updated"]}">{nice_date(p["updated"])}</time>' if p["updated"] != p["date"] else ""
    toc = "".join(f'<li><a href="#{t["id"]}">{esc(t["name"])}</a></li>' for t in p["toc"] if t["level"] == 2) if p["toc"] else ""
    toc_html = f'<nav class="post-toc" aria-label="On this page"><p class="eyebrow">On this page</p><ol>{toc}</ol></nav>' if toc else ""
    made = f'<p class="note made-note"><strong>How this post was made:</strong> {esc(p["made"])}</p>' if p.get("made") else ""
    draft = '<p class="draft-flag">DRAFT, not published</p>' if p["draft"] else (
        f'<p class="draft-flag">SCHEDULED for {p["date"]}</p>' if p.get("scheduled") else "")
    body = f'''
<article class="post">
<header class="page-hero post-hero">
  <div class="wrap post-wrap">
    {draft}<p class="crumbs"><a href="blog/">Blog</a> / Tutorial</p>
    <h1>{esc(p["title"])}</h1>
    <p class="lede">{esc(p["description"])}</p>
    <p class="post-meta">By <a href="about.html">{esc(AUTHOR["display"])}</a> · <time datetime="{p["date"]}">{nice_date(p["date"])}</time>{updated} · {p["minutes"]} min read</p>
  </div>
</header>
<div class="band"><div class="wrap post-wrap">
  {toc_html}
  <div class="post-body">{p["html"]}</div>
  {made}
  <aside class="author-box" aria-label="About the author"><p class="eyebrow">Written by</p><p><strong><a href="about.html">{esc(AUTHOR["display"])}</a></strong>. {esc(AUTHOR["bio"])}</p></aside>
  {p.get("pager", "")}
  <p style="margin-top:2rem"><a class="link-arrow" href="blog/">← All posts</a></p>
</div></div>
</article>''' + next_missions(p.get("missions", []) + [("retro-arsenal.html", "Made by Teki Solves", "Retro Arsenal", "15 sci-fi weapon sprites for your game."), ("blog/", "Read", "All posts", "More game dev tutorials.")])
    robots = "noindex" if (p["draft"] or p.get("scheduled")) else "index, follow"
    return path, shell(path, p.get("seo_title") or f'{p["title"]} | Teki Solves', p["description"], body, current="blog/",
                       robots=robots, og_image=image, head_extra=head, og_type="article")

def blog_index(posts):
    path = "blog/index.html"
    if posts:
        items = "".join(f'''<article class="post-card reveal">
  <p class="post-meta"><time datetime="{p["date"]}">{nice_date(p["date"])}</time> · {p["minutes"]} min read</p>
  <h2><a href="blog/{p["slug"]}/">{esc(p["title"])}</a></h2>
  <p>{esc(p["description"])}</p>
  <span class="card-cta" aria-hidden="true">Read it →</span>
</article>''' for p in posts)
    else:
        items = '''<div class="post-card"><h2>First post lands in early December</h2>
  <p>A hands-on Phaser 4 tutorial: loading a texture atlas and lining weapons up properly, with a free sample to follow along with.</p></div>'''
    body = f'''
<section class="page-hero">
  <div class="wrap post-wrap">
    <span class="eyebrow">The Teki Solves blog</span>
    <h1 style="margin-top:1rem">Practical game dev notes.</h1>
    <p class="lede">Tutorials and build notes for indie developers, written from real work: what worked, what broke, and the code to skip the trial and error.</p>
  </div>
</section>
<section class="band band-cream"><div class="wrap post-wrap post-list">{items}</div></section>'''
    head = f'<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@type": "Blog", "name": "Teki Solves blog", "url": f"{SITE_URL}/blog/", "publisher": {"@type": "Organization", "name": "Teki Solves"}})}</script>'
    return path, shell(path, "Game dev tutorials and build notes | Teki Solves blog",
        "Practical game dev tutorials for indie developers: Phaser, Godot, sprites and texture atlases, written from real projects.",
        body, current="blog/", head_extra=head)

def blog_feed(posts):
    items = "".join(f'''<item><title>{esc(p["title"])}</title><link>{SITE_URL}/blog/{p["slug"]}/</link><guid>{SITE_URL}/blog/{p["slug"]}/</guid>
<pubDate>{datetime.date.fromisoformat(p["date"]).strftime("%a, %d %b %Y 09:00:00 +0000")}</pubDate><description>{esc(p["description"])}</description></item>''' for p in posts if not (p["draft"] or p.get("scheduled")))
    return f'''<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Teki Solves blog</title><link>{SITE_URL}/blog/</link>
<description>Practical game dev tutorials and build notes.</description><language>en</language>{items}</channel></rss>'''

def relocate(page, path):
    """Pages in sub-folders: make relative links point back to the site root."""
    depth = path.count("/")
    if not depth:
        return page
    up = "../" * depth
    return re.sub(r'(\s(?:href|src|poster|srcset)=")(?!https?:|//|#|mailto:|tel:|data:|/)([^"]*)"',
                  lambda m: f'{m.group(1)}{up}{m.group(2)}"', page)


def clean_home_links(page):
    """Link to "/" (or "../"), never ".../index.html", so analytics counts the homepage as one page."""
    return re.sub(r'(\shref=")((?:\.\./)*)index\.html"', lambda m: f'{m.group(1)}{m.group(2) or "./"}"', page)


# ---------- React Lab: free interactive interview challenges ----------
def react_lab():
    path = "react-interview-lab/index.html"
    crumbs, crumbs_data = breadcrumbs([("index.html", "Home"), ("labs/", "Labs"), ("react-interview-lab/", "React Lab")])
    body = f"""<section class="band lab-hero"><div class="wrap">
  {crumbs}
  <span class="eyebrow">Free React interview practice</span>
  <h1 style="margin-top:1rem">React interview practice: fix the bug.</h1>
  <p class="lede">Real React questions interviewers ask, turned into small challenges. Edit the code, watch the result change live, and pass the checks. Free, no sign-up, works on your phone.</p>
  <div class="lab-hud" id="labHud" aria-live="polite">
    <div><small>RANK</small><div class="rank" id="labRank">Intern</div></div>
    <div class="xpwrap"><small id="labXp">0 XP</small><div class="xpbar"><i id="labXpBar"></i></div><small id="labNext"></small></div>
    <small id="labCleared"></small>
  </div>
  <nav class="lab-map" id="labMap" aria-label="Challenges"></nav>
</div></section>
<section class="band" style="padding-top:1.5rem"><div class="wrap">
  <div class="lab-grid">
      <div class="lab-panel lab-mission" style="grid-area:mission">
        <span class="num" id="labNum">BUG HUNT 01</span>
        <h2 id="labTitle">Loading</h2>
        <span class="topic" id="labTopic"></span>
        <p id="labBrief"></p>
      </div>
      <div class="lab-panel" style="grid-area:result">
        <h2>Live result</h2>
        <div class="lab-arena" id="labPreview"></div>
        <div class="lab-world"><small class="mono" id="labStat"></small><div class="lab-controls" id="labControls" hidden></div></div>
      </div>
      <div class="lab-panel" style="grid-area:code">
        <h2><label for="labCode">Your code</label></h2>
        <textarea class="lab-editor" id="labCode" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-describedby="labBrief"></textarea>
        <div class="lab-keys" aria-label="Code keys">
          <button type="button" data-key="(">(</button><button type="button" data-key=")">)</button>
          <button type="button" data-key="{{">{{</button><button type="button" data-key="}}">}}</button>
          <button type="button" data-key=" => "> =&gt; </button><button type="button" data-key="prev">prev</button>
          <button type="button" data-key=";">;</button><button type="button" data-key="  ">tab</button>
        </div>
        <div class="lab-error" id="labError" role="alert" hidden></div>
        <div class="lab-actions">
          <button class="btn btn-primary" id="labRun" type="button">Run checks</button>
          <button class="btn btn-outline btn-sm" id="labHint" type="button">Hint</button>
          <button class="btn btn-outline btn-sm" id="labReset" type="button">Reset code</button>
        </div>
        <div class="lab-hints" id="labHintText"></div>
      </div>
      <div class="lab-panel" style="grid-area:checks">
        <h2>Checks</h2>
        <ul class="lab-checks" id="labChecks"><li>Press Run checks when you're ready.</li></ul>
        <p class="lab-verdict" id="labVerdict" aria-live="polite"></p>
      </div>
  </div>
  <div class="lab-panel lab-win" id="labWin" hidden>
    <span class="lab-badge" id="winBadge">JUNIOR FIX</span>
    <h2 id="winTitle" style="font-size:1.4rem;margin-top:.7rem">Bug squashed.</h2>
    <p id="winNote"></p>
    <h2 id="quizQ" style="margin-top:1.2rem"></h2>
    <div id="quizOptions"></div>
    <p id="quizExplain" hidden></p>
    <div class="lab-cta">
      <p>The guide breaks this question down in full, with what the interviewer is checking, the common wrong answer and the follow-ups, plus 20 more questions.</p>
      <div class="lab-actions"><a class="btn btn-primary" id="labNextLink" href="#" hidden>Next challenge</a>
      <a class="btn btn-outline" id="labGuide" href="#" target="_blank" rel="noopener">Get the React interview guide</a></div>
    </div>
  </div>
  <noscript><p>This practice lab needs JavaScript to run your code.</p></noscript>
</div></section>
{challenge_list("react")}
<script src="lab/lab-runtime.js?v={asset_ver('lab/lab-runtime.js')}" defer></script>
<script src="lab/vendor/codemirror/codemirror.min.js?v={asset_ver('lab/vendor/codemirror/codemirror.min.js')}" defer></script>
<script src="lab/lab.js?v={asset_ver('lab/lab.js')}" defer></script>
<script src="lab/lab-hud.js?v={asset_ver('lab/lab-hud.js')}" defer></script>
<script src="lab/lab-fx.js?v={asset_ver('lab/lab-fx.js')}" defer></script>
<script src="lab/lab-art.js?v={asset_ver('lab/lab-art.js')}" defer></script>
<script src="lab/lab-mascot.js?v={asset_ver('lab/lab-mascot.js')}" defer></script>
<script src="lab/lab-nemesis.js?v={asset_ver('lab/lab-nemesis.js')}" defer></script>
<script src="lab/lab-ds.js?v={asset_ver('lab/lab-ds.js')}" defer></script>"""
    head = f'<link rel="stylesheet" href="lab/vendor/codemirror/codemirror.min.css?v={asset_ver("lab/vendor/codemirror/codemirror.min.css")}"><link rel="stylesheet" href="lab/lab.css?v={asset_ver("lab/lab.css")}"><link rel="stylesheet" href="lab/lab-ds.css?v={asset_ver("lab/lab-ds.css")}">' + crumbs_data
    return path, shell(path, "React Interview Practice: Fix the Bug Challenges | Teki Solves",
        "Free React interview practice. Fix real React bugs in your browser, watch the result live and pass the checks. No sign-up, works on your phone.",
        body, current="react-interview-lab/", head_extra=head)

# ---------- TypeScript Lab: free interactive TypeScript interview challenges ----------
def ts_lab():
    path = "typescript-interview-lab/index.html"
    crumbs, crumbs_data = breadcrumbs([("index.html", "Home"), ("labs/", "Labs"), ("typescript-interview-lab/", "TypeScript Lab")])
    # One version for the worker and the files it loads, so a change to any of them busts the cache.
    ts_v = hashlib.sha1(b"".join(open(os.path.join(HERE, "lab", f), "rb").read()
                                 for f in ("ts-worker.js", "ts-compiler.js", "ts-lib.js", "ts-engine.js"))).hexdigest()[:8]
    body = f"""<section class="band lab-hero"><div class="wrap">
  {crumbs}
  <span class="eyebrow">Free TypeScript interview practice</span>
  <h1 style="margin-top:1rem">TypeScript interview practice: fix the bug.</h1>
  <p class="lede">Real TypeScript questions interviewers ask, turned into small challenges. Edit the code, watch the real compiler react as you type, and pass the checks. Free, no sign-up, works on your phone.</p>
  <div class="lab-hud" id="labHud" aria-live="polite">
    <div><small>RANK</small><div class="rank" id="labRank">Intern</div></div>
    <div class="xpwrap"><small id="labXp">0 XP</small><div class="xpbar"><i id="labXpBar"></i></div><small id="labNext"></small></div>
    <small id="labCleared"></small>
  </div>
  <nav class="lab-map" id="labMap" aria-label="Challenges"></nav>
</div></section>
<section class="band" style="padding-top:1.5rem"><div class="wrap">
  <div class="lab-grid">
      <div class="lab-panel lab-mission" style="grid-area:mission">
        <span class="num" id="labNum">BUG HUNT 01</span>
        <h2 id="labTitle">Loading</h2>
        <span class="topic" id="labTopic"></span>
        <p id="labBrief"></p>
      </div>
      <div class="lab-panel ts-sees" style="grid-area:result">
        <h2>What TypeScript sees</h2>
        <p class="ts-status mono" id="tsStatus" aria-live="polite">Loading the TypeScript checker...</p>
        <ul class="ts-list" id="tsErrors"></ul>
        <div id="tsTypesWrap" hidden><h3 class="ts-sub">Inferred types</h3><ul class="ts-list ts-types" id="tsTypes"></ul></div>
        <div id="tsOutputWrap" hidden><h3 class="ts-sub">Output</h3><pre class="ts-output" id="tsOutput"></pre></div>
      </div>
      <div class="lab-panel" style="grid-area:code">
        <h2><label for="labCode">Your code</label></h2>
        <textarea class="lab-editor" id="labCode" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-describedby="labBrief"></textarea>
        <div class="lab-keys" aria-label="Code keys">
          <button type="button" data-key="&lt;">&lt;</button><button type="button" data-key="&gt;">&gt;</button>
          <button type="button" data-key="{{">{{</button><button type="button" data-key="}}">}}</button>
          <button type="button" data-key=": ">:</button><button type="button" data-key=" | ">|</button>
          <button type="button" data-key=" => "> =&gt; </button><button type="button" data-key="?">?</button>
          <button type="button" data-key="  ">tab</button>
        </div>
        <div class="lab-actions">
          <button class="btn btn-primary" id="labRun" type="button">Run checks</button>
          <button class="btn btn-outline btn-sm" id="labHint" type="button">Hint</button>
          <button class="btn btn-outline btn-sm" id="labReset" type="button">Reset code</button>
        </div>
        <div class="lab-hints" id="labHintText"></div>
      </div>
      <div class="lab-panel" style="grid-area:checks">
        <h2>Checks</h2>
        <ul class="lab-checks" id="labChecks"><li>Press Run checks when you're ready.</li></ul>
        <p class="lab-verdict" id="labVerdict" aria-live="polite"></p>
      </div>
  </div>
  <div class="lab-panel lab-win" id="labWin" hidden>
    <span class="lab-badge" id="winBadge">JUNIOR FIX</span>
    <h2 id="winTitle" style="font-size:1.4rem;margin-top:.7rem">Bug squashed.</h2>
    <p id="winNote"></p>
    <h2 id="quizQ" style="margin-top:1.2rem"></h2>
    <div id="quizOptions"></div>
    <p id="quizExplain" hidden></p>
    <div class="lab-cta">
      <p>The guide breaks this question down in full, with what the interviewer is checking, the common wrong answer and the follow-ups, plus 20 more questions.</p>
      <div class="lab-actions"><a class="btn btn-primary" id="labNextLink" href="#" hidden>Next challenge</a>
      <a class="btn btn-outline" id="labGuide" href="#" target="_blank" rel="noopener">Get the TypeScript interview guide</a></div>
    </div>
  </div>
  <p class="ts-note">The lab runs the real TypeScript compiler in your browser. It uses TypeScript 6, the last version that can run in a browser: TypeScript 7 is native code, and type-checks the same way. Prefer React? Try the <a href="react-interview-lab/">free React Lab</a>.</p>
  <noscript><p>This practice lab needs JavaScript to run the TypeScript compiler.</p></noscript>
</div></section>
{challenge_list("ts")}
<script src="lab/vendor/codemirror/codemirror.min.js?v={asset_ver('lab/vendor/codemirror/codemirror.min.js')}" defer></script>
<script src="lab/ts-challenges.js?v={asset_ver('lab/ts-challenges.js')}" defer></script>
<script src="lab/ts-lab.js?v={asset_ver('lab/ts-lab.js')}" data-v="{ts_v}" defer></script>
<script src="lab/lab-hud.js?v={asset_ver('lab/lab-hud.js')}" defer></script>
<script src="lab/lab-fx.js?v={asset_ver('lab/lab-fx.js')}" defer></script>
<script src="lab/lab-art.js?v={asset_ver('lab/lab-art.js')}" defer></script>
<script src="lab/lab-mascot.js?v={asset_ver('lab/lab-mascot.js')}" defer></script>
<script src="lab/lab-nemesis.js?v={asset_ver('lab/lab-nemesis.js')}" defer></script>
<script src="lab/lab-ds.js?v={asset_ver('lab/lab-ds.js')}" defer></script>"""
    head = f'<link rel="stylesheet" href="lab/vendor/codemirror/codemirror.min.css?v={asset_ver("lab/vendor/codemirror/codemirror.min.css")}"><link rel="stylesheet" href="lab/lab.css?v={asset_ver("lab/lab.css")}"><link rel="stylesheet" href="lab/lab-ds.css?v={asset_ver("lab/lab-ds.css")}"><link rel="stylesheet" href="lab/ts-lab.css?v={asset_ver("lab/ts-lab.css")}">' + crumbs_data
    return path, shell(path, "TypeScript Interview Practice: Fix the Bug | Teki Solves",
        "Free TypeScript interview practice. Fix real type bugs in your browser, watch the real compiler react live and pass the checks. No sign-up.",
        body, current="typescript-interview-lab/", head_extra=head, og_image="assets/ts-lab/og.png")


# ---------- Labs hub: the home of every lab ----------
def labs_hub():
    path = "labs/index.html"
    crumbs, crumbs_data = breadcrumbs([("index.html", "Home"), ("labs/", "Labs")])
    def card(l):
        topics = "".join(f"<li>{esc(t)}</li>" for t in l["topics"])
        return f"""<article class="lab-card" data-lab-store="{l['store']}">
    <div class="lab-card-top"><span class="lab-card-tech">{esc(l['tech'])}</span><span class="lab-card-progress" data-lab-progress data-total="{LAB_CHALLENGES[l['key']]}">{LAB_CHALLENGES[l['key']]} bug hunts</span></div>
    <h2><a href="{l['href']}">{esc(l['name'])}</a></h2>
    <p>{esc(l['tagline'])} {esc(l['engine'])}</p>
    <ul class="lab-card-topics" aria-label="Some of the topics">{topics}</ul>
    <div class="lab-card-bar" aria-hidden="true"><i data-lab-bar></i></div>
    <div class="lab-card-actions"><a class="btn btn-primary" href="{l['href']}" data-lab-cta>Start the {esc(l['name'])}</a>
      <a class="btn btn-outline btn-sm" href="{l['guide']}" target="_blank" rel="noopener">The {esc(l['guide_name'])}</a></div>
  </article>"""
    items = [{"@type": "ListItem", "position": i + 1, "name": l["name"], **({"url": page_url(l["href"] + "index.html")} if SITE_URL else {})} for i, l in enumerate(LABS)]
    schema = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "Teki Solves Labs",
              "description": "Free interview practice labs: fix real React and TypeScript bugs in your browser.",
              "mainEntity": {"@type": "ItemList", "itemListElement": items}}
    body = f"""<section class="band lab-hero"><div class="wrap">
  {crumbs}
  <span class="eyebrow">Free interview practice</span>
  <h1 style="margin-top:1rem">Labs: fix the bug, learn the why.</h1>
  <p class="lede">Short, real interview bugs you fix in your browser. Edit the code, watch it run, pass the checks, and earn XP as you go. Free, no sign-up, works on your phone.</p>
</div></section>
<section class="band" style="padding-top:1.5rem"><div class="wrap">
  <div class="lab-cards">{''.join(card(l) for l in LABS)}</div>
  <h2 class="labs-how-title">How every lab works</h2>
  <ol class="labs-how">
    <li><b>01 · Spot</b><span>Read the mission and watch the bug happen.</span></li>
    <li><b>02 · Why</b><span>Find the line that breaks the rule. Hints cost a little XP.</span></li>
    <li><b>03 · Fix</b><span>Edit the code. The result updates as you type.</span></li>
    <li><b>04 · Pass</b><span>Beat the checks, defeat the bug, then answer the interview follow-up.</span></li>
  </ol>
  {subscribe_strip()}
</div></section>
<script>
/* Each lab saves its own progress on this device. Show it here so you can pick up where you left off. */
(function () {{
  document.querySelectorAll('[data-lab-store]').forEach(function (card) {{
    var done = 0;
    try {{ done = Object.keys((JSON.parse(localStorage.getItem(card.getAttribute('data-lab-store'))) || {{}}).done || {{}}).length; }} catch (e) {{}}
    if (!done) return;
    var prog = card.querySelector('[data-lab-progress]'), total = +prog.getAttribute('data-total');
    prog.textContent = Math.min(done, total) + ' / ' + total + ' cleared';
    card.querySelector('[data-lab-bar]').style.width = Math.min(100, Math.round(done / total * 100)) + '%';
    card.querySelector('[data-lab-cta]').textContent = done >= total ? 'Play again' : 'Continue';
  }});
}})();
</script>"""
    head = (f'<link rel="stylesheet" href="lab/lab.css?v={asset_ver("lab/lab.css")}"><link rel="stylesheet" href="lab/lab-ds.css?v={asset_ver("lab/lab-ds.css")}">'
            f'<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>' + crumbs_data)
    return path, shell(path, "Free Interview Labs: React and TypeScript | Teki Solves",
        "Free React and TypeScript interview practice. Fix real bugs in your browser, pass the checks and earn XP. No sign-up, works on your phone.",
        body, current="labs/", head_extra=head)

# ---------- Next mission: every page ends with somewhere useful to go (no dead ends) ----------
def next_missions(items, title="Next mission"):
    """items: [(href, kicker, title, blurb)]. Rendered as a row of cards at the end of a page."""
    cards = "".join(f"""<a class="mission-card" href="{h}"><span class="mission-kicker">{esc(k)}</span>
      <b>{esc(t)}</b><span class="mission-blurb">{esc(b)}</span><span class="card-cta" aria-hidden="true">Go →</span></a>""" for h, k, t, b in items)
    return f'<section class="band missions" aria-label="{esc(title)}"><div class="wrap"><p class="eyebrow">// {esc(title.upper())}</p><div class="mission-row">{cards}</div></div></section>'

SUBSCRIBE_URL = "https://tekisolve.gumroad.com/subscribe"
def subscribe_strip():
    """Bug of the week: free email via Gumroad's subscribe page (no extra service, no tracking scripts on our pages)."""
    return (f'<aside class="sub-strip" aria-label="Bug of the week"><div><span class="mission-kicker">Free · Weekly</span>'
            f'<b>Get one interview bug a week by email.</b><span class="mission-blurb">A real bug, the fix and why interviewers ask it. Unsubscribe any time.</span></div>'
            f'<a class="btn btn-primary" href="{SUBSCRIBE_URL}" target="_blank" rel="noopener">Send me the bug of the week</a></aside>')

LAB_MISSIONS = [(l["href"], f'Free · {l["tech"]}', l["name"], l["tagline"]) for l in LABS]

# ---------- one page per lab challenge, so each interview question can be found on Google ----------
def challenge_path(c):
    lab = next(l for l in LABS if l["key"] == c["lab"])
    return f'{lab["href"]}{c["id"]}/index.html', lab

def challenge_list(key):
    """Static list of every challenge in a lab: crawlable links under the console."""
    items = "".join(f'<li><a href="{challenge_path(c)[0][:-10]}"><b>{esc(c["num"])}</b> {esc(c["title"])}<span>{esc(c["topic"])}</span></a></li>'
                    for c in lab_challenges(key))
    return f'<section class="band challenge-index" aria-label="Every challenge"><div class="wrap"><p class="eyebrow">// EVERY QUESTION IN THIS LAB</p><h2>Read any challenge first, then fix it live.</h2><ol class="challenge-list">{items}</ol></div></section>'

def fit(text, limit):
    """Cut text at a word boundary so it fits a length limit."""
    if len(text) <= limit: return text
    return text[:limit - 1].rsplit(" ", 1)[0].rstrip(",.;:") + "…"

def challenge_page(c, seq, i):
    path, lab = challenge_path(c)
    here = path[:-10]
    play = f'{lab["href"]}?c={c["id"]}'
    lang = "TypeScript" if c["lab"] == "ts" else "React"
    crumbs, crumbs_data = breadcrumbs([("index.html", "Home"), ("labs/", "Labs"), (lab["href"], lab["name"]), (here, c["title"])])
    q = c["quiz"]
    options = "".join(f"<li>{esc(o)}</li>" for o in q["options"])
    hints = "".join(f"<li>{esc(h)}</li>" for h in c["hints"])
    checks = "".join(f"<li>{esc(k)}</li>" for k in c["checks"])
    prev_c, next_c = (seq[i - 1] if i > 0 else None), (seq[i + 1] if i + 1 < len(seq) else None)
    pager = ('<nav class="pager" aria-label="More challenges">'
             + (f'<a rel="prev" href="{challenge_path(prev_c)[0][:-10]}"><small>← Previous</small><b>{esc(prev_c["title"])}</b></a>' if prev_c else '<span></span>')
             + f'<span class="pager-count">Challenge {i + 1} of {len(seq)}</span>'
             + (f'<a rel="next" href="{challenge_path(next_c)[0][:-10]}"><small>Next →</small><b>{esc(next_c["title"])}</b></a>' if next_c else '<span></span>')
             + '</nav>')
    strong = f'<h2>What a strong answer sounds like</h2><p>{esc(c["seniorNote"])}</p>' if c["seniorNote"] else ""
    xmas = '<p class="xmas-tag">❄ One of the 7 Bugs of Christmas</p>' if c["xmas"] else ""
    body = f"""<section class="band lab-hero"><div class="wrap post-wrap">
  {crumbs}
  {xmas}<span class="eyebrow">{lang} interview question · {esc(c["num"])}</span>
  <h1 style="margin-top:1rem">{esc(c["title"])}: {esc(c["topic"])}</h1>
  <p class="lede">{esc(c["brief"])}</p>
  <p class="challenge-cta"><a class="btn btn-primary" href="{play}">Fix it live in the {esc(lab["name"])}</a> <span class="muted-note">Free, no sign-up, runs in your browser.</span></p>
</div></section>
<section class="band"><div class="wrap post-wrap challenge-body">
  <h2>The buggy code</h2>
  <pre class="challenge-code"><code>{esc(c["starter"])}</code></pre>
  <h2>What the checks test</h2>
  <ul>{checks}</ul>
  <h2>The interview follow-up</h2>
  <p><strong>{esc(q["q"])}</strong></p>
  <ol class="quiz-options">{options}</ol>
  <details><summary>Show the answer</summary><p><strong>{esc(q["options"][q["answer"]])}</strong> {esc(q["explain"])}</p></details>
  <h2>Stuck? Two hints</h2>
  <details><summary>Show the hints</summary><ol>{hints}</ol></details>
  {strong}
  <p class="challenge-cta"><a class="btn btn-primary" href="{play}">Try the fix yourself</a></p>
  <p class="guide-note">Want the full breakdown? Teki Solves wrote the <a href="{lab["guide"]}" target="_blank" rel="noopener" data-buy="{c["lab"]}-guide">{esc(lab["guide_name"])}</a>: what the interviewer is checking, the common wrong answer and the follow-ups.</p>
  {subscribe_strip()}
  {pager}
</div></section>"""
    schema = {"@context": "https://schema.org", "@type": "LearningResource", "name": f'{c["title"]}: {c["topic"]}',
              "description": c["brief"], "learningResourceType": "Practice problem", "educationalLevel": "Intermediate",
              "teaches": c["topic"], "isAccessibleForFree": True, "inLanguage": "en",
              "provider": {"@type": "Organization", "name": "Teki Solves"}, **({"url": page_url(path)} if SITE_URL else {})}
    head = (f'<link rel="stylesheet" href="lab/lab.css?v={asset_ver("lab/lab.css")}">'
            f'<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>' + crumbs_data)
    title = f'{c["title"]}: {lang} Interview Question'
    if len(title) > 65: title = fit(f'{c["topic"]}: {lang} interview question', 65)
    desc = fit(f'{lang} interview practice: {c["topic"]}. {c["brief"]}', 158)
    missions = next_missions(([(challenge_path(next_c)[0][:-10], "Next challenge", next_c["title"], next_c["topic"])] if next_c else [])
                             + [(play, "Play it", f'Fix {c["title"]} live', "Edit the code and watch the checks pass.")]
                             + [m for m in LAB_MISSIONS if m[0] != lab["href"]])
    return path, shell(path, title, desc, body + missions, current=lab["href"], head_extra=head)

def challenge_pages():
    out = {}
    for l in LABS:
        seq = lab_challenges(l["key"])
        for i, c in enumerate(seq):
            path, content = challenge_page(c, seq, i)
            out[path] = content
    return out

# ---------- write ----------
if os.path.exists(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT)
for f in ("style.css", "script.js", "beacon.js", "site.webmanifest"):
    shutil.copy(os.path.join(HERE, f), OUT)
shutil.copytree(os.path.join(HERE, "assets"), os.path.join(OUT, "assets"))
shutil.copytree(os.path.join(HERE, "lab"), os.path.join(OUT, "lab"))   # React Lab scripts and styles
# Private client pages (proposal decks): copied as-is to /p/, noindex, kept out of the sitemap and IndexNow.
# Unlisted only: the files are public in this repo, so keep them to what the client may see.
if os.path.isdir(os.path.join(HERE, "clients")):
    shutil.copytree(os.path.join(HERE, "clients"), os.path.join(OUT, "p"))

pages = {"index.html": home(), "products.html": products_page(), "about.html": about(), "contact.html": contact(), "services.html": services_page(), "404.html": not_found()}
for src, title in (("privacy-policy.html", "Privacy Policy"), ("cookie-policy.html", "Cookie Policy")):
    if os.path.exists(os.path.join(LEGACY, src)):
        pages[src] = legal(src, src, title)
    elif os.path.exists(os.path.join(HERE, "..", src)):   # no legacy source: keep the page that's already live
        s = open(os.path.join(HERE, "..", src), encoding="utf-8").read()
        if SITE_URL and 'rel="canonical"' not in s:   # add the SEO tags the old copy lacks
            s = s.replace("</head>", f'{canon(src)}<meta property="og:url" content="{page_url(src)}"><link rel="apple-touch-icon" href="assets/apple-touch-icon.png">\n</head>', 1)
        open(os.path.join(OUT, src), "w", encoding="utf-8").write(clean_home_links(s))
for p in products:
    pages[p["slug"]] = product_page(p)
posts = blog_posts()
live = [p for p in posts if not (p["draft"] or p.get("scheduled"))]
live_sorted = sorted(live, key=lambda x: x["date"])   # oldest first: a reading order
for i, p in enumerate(live_sorted):   # previous / next post, so a series reads like one
    older, newer = (live_sorted[i - 1] if i else None), (live_sorted[i + 1] if i + 1 < len(live_sorted) else None)
    p["pager"] = ('<nav class="pager" aria-label="More posts">'
        + (f'<a rel="prev" href="blog/{older["slug"]}/"><small>← Older</small><b>{esc(older["title"])}</b></a>' if older else '<span></span>')
        + f'<span class="pager-count">Post {i + 1} of {len(live_sorted)}</span>'
        + (f'<a rel="next" href="blog/{newer["slug"]}/"><small>Newer →</small><b>{esc(newer["title"])}</b></a>' if newer else '<span></span>')
        + '</nav>')
    if newer: p["missions"] = [(f'blog/{newer["slug"]}/', "Read next", newer["title"], newer["description"])]
for p in posts:
    path, content = post_page(p)
    pages[path] = content
path, content = blog_index(posts)
pages[path] = content
path, content = react_lab()
pages[path] = content
path, content = ts_lab()
pages[path] = content
path, content = labs_hub()
pages[path] = content
pages.update(challenge_pages())
for name, content in pages.items():
    os.makedirs(os.path.dirname(os.path.join(OUT, name)), exist_ok=True)
    open(os.path.join(OUT, name), "w", encoding="utf-8").write(clean_home_links(relocate(content, name)))
open(os.path.join(OUT, "blog", "feed.xml"), "w", encoding="utf-8").write(blog_feed(posts))

for f in os.listdir(HERE):   # IndexNow key file (public by design), used by the SEO bot after each deploy
    if re.fullmatch(r"[0-9a-f]{32}\.txt", f):
        shutil.copy(os.path.join(HERE, f), OUT)

public = sorted(os.path.relpath(os.path.join(r, f), OUT).replace(os.sep, "/")   # includes copied legal pages and the blog
                for r, _, fs in os.walk(OUT) for f in fs if f.endswith(".html") and f != "404.html")
drafts = {f'blog/{p["slug"]}/index.html' for p in posts if p["draft"] or p.get("scheduled")}
public = [n for n in public if n not in drafts and not n.startswith("p/")]   # client pages stay unlisted
if SITE_URL:
    today = datetime.date.today().isoformat()
    lastmod = {f'blog/{p["slug"]}/index.html': p["updated"] for p in posts}
    urls = "".join(f"<url><loc>{page_url(n)}</loc><lastmod>{lastmod.get(n, today)}</lastmod></url>" for n in public)
    open(os.path.join(OUT, "sitemap.xml"), "w").write(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>')
open(os.path.join(OUT, "robots.txt"), "w").write("User-agent: *\nAllow: /\n" + (f"Sitemap: {SITE_URL}/sitemap.xml\n" if SITE_URL else ""))
print("Built", len(pages), "pages ->", OUT)
