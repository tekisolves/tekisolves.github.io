"""Never repeat, always useful. Standard library only, so the bot stays free and self-reliant.

Two jobs:
1. Memory: everything the bot has ever emailed (stories, topics, advice, ideas, warnings, openings)
   is fingerprinted in state.json. Anything already sent, or close enough to read the same, is dropped.
   Same story from several outlets is shown once, with the other sources counted.
2. Creativity without AI: news topics are turned into actions for Teki Solves (a rule playbook)
   and into content ideas (topic x niche x angle). Each combination is used once, ever.

Also used by the site check: no two pages may share a title or description, or read too alike.
"""
import hashlib, re, urllib.parse

STOP = set("""a an and are as at be by for from has have how in into is it its of on or our that the this to
up was we what when where which who why will with you your can now more about after than not do does get
google search seo new""".split())


# ---------- similarity ----------

def words(text):
    return [w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOP and len(w) > 1]


def shingles(text, n=2):
    w = words(text)
    return {" ".join(w[i:i + n]) for i in range(max(1, len(w) - n + 1))} if w else set()


def similarity(a, b):
    """Jaccard overlap of word pairs: 0 = nothing shared, 1 = the same."""
    sa, sb = shingles(a), shingles(b)
    return len(sa & sb) / len(sa | sb) if sa and sb else 0.0


def same(a, b):
    """Do two texts say the same thing? Shared word pairs, or most of the key words of the shorter one."""
    if similarity(a, b) >= 0.5:
        return True
    wa, wb = set(words(a)) - {"2024", "2025", "2026", "2027"}, set(words(b)) - {"2024", "2025", "2026", "2027"}
    shared = wa & wb
    return len(shared) >= 3 and len(shared) / max(1, min(len(wa), len(wb))) >= 0.6


def canon_url(u):
    """Same page, different tracking junk = same URL."""
    p = urllib.parse.urlsplit(u.strip())
    q = [(k, v) for k, v in urllib.parse.parse_qsl(p.query) if not k.lower().startswith(("utm_", "ref", "fbclid", "gclid"))]
    return urllib.parse.urlunsplit((p.scheme.lower(), p.netloc.lower().removeprefix("www."), p.path.rstrip("/"),
                                    urllib.parse.urlencode(q), ""))


def fp(text):
    return hashlib.sha1(" ".join(words(text)).encode()).hexdigest()[:16]


# ---------- memory of everything sent ----------

class Memory:
    """state["sent"] = {"urls": [...], "texts": {kind: [...]}, "fps": [...]}; capped so the file stays small."""
    NEAR = 0.5   # two texts sharing half their word pairs count as the same thing

    def __init__(self, state):
        self.s = state.setdefault("sent", {"urls": [], "texts": {}, "fps": []})
        self.urls, self.fps = set(self.s["urls"]), set(self.s["fps"])

    EXACT = {"crit", "warn", "broken"}   # short structured lines: only an exact repeat counts

    def seen(self, kind, text, url=""):
        if url and canon_url(url) in self.urls:
            return True
        if kind in self.EXACT:
            return text in self.s["texts"].get(kind, [])
        if fp(text) in self.fps:
            return True
        return any(same(text, old) for old in self.s["texts"].get(kind, []))

    def add(self, kind, text, url=""):
        if url:
            self.urls.add(canon_url(url))
        self.fps.add(fp(text))
        self.s["texts"].setdefault(kind, []).append(text)

    def save(self):
        self.s["urls"] = sorted(self.urls)[-4000:]
        self.s["fps"] = sorted(self.fps)[-6000:]
        for k, v in self.s["texts"].items():
            self.s["texts"][k] = v[-800:]


def stories(items):
    """Group near-identical headlines from different outlets into one story (best tier first)."""
    out = []
    for it in sorted(items, key=lambda i: (i["tier"], -(i["date"].timestamp() if i["date"] else 0))):
        for s in out:
            if same(it["title"], s["title"]):
                s["also"].add(it["source"]); break
        else:
            out.append(dict(it, also=set()))
    return out


def fresh(mem, kind, entries, key=lambda e: e, url=lambda e: ""):
    """Keep only entries never sent before (or near it), remember them, and dedupe within the batch."""
    kept = []
    for e in entries:
        t, u = key(e), url(e)
        if not t or mem.seen(kind, t, u) or (kind not in Memory.EXACT and any(same(t, key(k)) for k in kept)) or t in map(key, kept):
            continue
        kept.append(e)
    for e in kept:
        mem.add(kind, key(e), url(e))
    return kept


# ---------- creativity without AI ----------

# When the news mentions X, here is something concrete to do on tekisolves.github.io.
PLAYBOOK = [
    (r"core web vitals|\binp\b|lcp|cls|page speed|performance",
     ["Run PageSpeed Insights on the newest blog post on a phone and fix the biggest item it names.",
      "Check the Phaser demo pages load under 2.5 s on mobile; lazy-load anything below the fold.",
      "Self-host the Google Fonts so text paints without waiting on another server."]),
    (r"ai overview|ai mode|generative|llm|chatgpt|gemini",
     ["Open each post with a two-sentence direct answer, so AI summaries quote you and link back.",
      "Add a short 'Key takeaways' list near the top of the longest post.",
      "Make sure every code block has a one-line plain-English caption saying what it does."]),
    (r"structured data|schema|rich result|snippet",
     ["Validate one blog post in the Rich Results Test and fix any Article warnings.",
      "Add HowTo-style numbered steps to the most tutorial-like post.",
      "Check the Retro Arsenal page's Product data has price, currency and availability."]),
    (r"spam|helpful content|quality|e-e-a-t|eeat|experience",
     ["Add one real screenshot or GIF of the owner's own result to the newest post (first-hand proof).",
      "Re-read the 'How this post was made' notes: each should say exactly who tested what.",
      "Cut any paragraph in the newest post that doesn't help the reader do the task."]),
    (r"index|crawl|sitemap|robots|canonical",
     ["Check Search Console's Pages report for anything 'Discovered, not indexed' and link to it internally.",
      "Make sure every blog post links to at least two other posts or Labs.",
      "Confirm the dev.to copies still point their canonical at the site."]),
    (r"core update|ranking|algorithm|volatility",
     ["Don't change anything for two weeks after a core update; note traffic before and after instead.",
      "Compare this week's clicks per post in Search Console with last month; note winners, not fixes."]),
    (r"image|video|visual|discover",
     ["Give the newest post a 1200x630 image with large readable text for Discover and social.",
      "Add descriptive file names and alt text to the demo screenshots."]),
    (r"local|merchant|product|shopping|price",
     ["Check the Retro Arsenal itch.io and site prices match exactly.",
      "Add a short FAQ to the Retro Arsenal page answering licence questions buyers actually ask."]),
]

# Real search concepts the ideas are built from (not random word pairs from headlines).
CONCEPTS = ["core web vitals", "INP", "page speed", "AI Overviews", "structured data", "core updates",
            "helpful content", "E-E-A-T", "internal linking", "crawling and indexing", "sitemaps",
            "image SEO", "Search Console", "mobile-first indexing", "canonical URLs", "title links"]


def concepts(text):
    """Concepts the week's news actually mentions, most specific first; evergreen ones as a fallback."""
    found = [c for c in CONCEPTS if re.search(re.escape(c.lower().rstrip("s")), text.lower())]
    return found


def topic_clusters(topics):
    """agreed_topics gives one entry per word pair; merge pairs that point at the same headlines."""
    out = []
    for phrase, srcs in topics:
        titles = {x["title"] for x in srcs.values()}
        for c in out:
            if c["titles"] & titles:
                c["titles"] |= titles; c["sources"] |= set(srcs); c["phrases"].append(phrase); break
        else:
            out.append({"titles": titles, "sources": set(srcs), "phrases": [phrase], "items": srcs})
    for c in out:
        c["key"] = " | ".join(sorted(c["titles"]))
    return out


NICHES = ["Phaser 4 game dev", "the React Lab", "the TypeScript Lab", "Retro Arsenal sprites", "JavaScript debugging"]
ANGLES = [
    "Myth vs fact: what {topic} really changes for {niche}",
    "I tested {topic} on {niche}: the before and after",
    "A 5-minute {topic} checklist for {niche}",
    "The {topic} mistake most {niche} tutorials make",
    "{niche} question of the week, answered with {topic} in mind",
    "Build-along: a tiny {niche} project that shows {topic} in practice",
    "What {topic} means for indie devs shipping {niche}",
]


def advice(mem, topics_text, limit=3):
    """Concrete actions for the site, never one already given."""
    picks = []
    for pattern, actions in PLAYBOOK:
        if re.search(pattern, topics_text, re.I):
            picks += [a for a in actions if not mem.seen("advice", a)]
    out = picks[:limit]
    for a in out:
        mem.add("advice", a)
    return out


def ideas(mem, topics, existing_titles, limit=2):
    """Concept x niche x angle. Skips anything already suggested, published or planned."""
    out, used = [], len(mem.s["texts"].get("idea", []))
    for t_i, topic in enumerate(topics):
        for k in range(len(NICHES) * len(ANGLES)):
            n = (used + k + t_i) % len(NICHES)                 # rotate so no niche or angle leads every week
            a = (used + k // len(NICHES) + t_i * 2) % len(ANGLES)
            idea = ANGLES[a].format(topic=topic, niche=NICHES[n])
            if mem.seen("idea", idea) or any(similarity(idea, t) >= 0.35 for t in existing_titles + out):
                continue
            out.append(idea); mem.add("idea", idea)
            break
        if len(out) >= limit:
            break
    return out


OPENERS = ["Here's what moved in search this week, minus anything you've already seen.",
           "Fresh this week only. Old news stays out.",
           "Your Monday search briefing: new items, new ideas, nothing repeated.",
           "What changed, what it means for Teki Solves, and one thing to try.",
           "This week's search news, sorted into 'read', 'do' and 'make'."]


def opener(mem):
    for line in OPENERS:
        if not mem.seen("opener", line):
            mem.add("opener", line)
            return line
    return ""   # all used: say nothing rather than repeat


# ---------- site-wide duplicate content (used by `check`) ----------

def duplicate_pages(pages):
    """pages: {name: (title, description, body_text)}. Returns (critical, warnings)."""
    crit, warn = [], []
    by_title, by_desc = {}, {}
    for n, (t, d, _) in pages.items():
        if t: by_title.setdefault(t.strip().lower(), []).append(n)
        if d: by_desc.setdefault(d.strip().lower(), []).append(n)
    crit += [f"same <title> on {', '.join(v)}" for v in by_title.values() if len(v) > 1]
    crit += [f"same meta description on {', '.join(v)}" for v in by_desc.values() if len(v) > 1]
    # Pages with real text (150+ words) that read 60%+ alike are duplicates and block the deploy.
    # Short app-style pages (the Labs load their content with JavaScript) only get a warning.
    names = [n for n in pages if len(words(pages[n][2])) > 40]
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            s = similarity(pages[a][2], pages[b][2])
            long_ = min(len(words(pages[a][2])), len(words(pages[b][2]))) > 150
            if s >= 0.6 and long_:
                crit.append(f"{a} and {b} read {s:.0%} alike (duplicate content)")
            elif s >= 0.4:
                warn.append(f"{a} and {b} read {s:.0%} alike: give each its own wording")
    return crit, warn
