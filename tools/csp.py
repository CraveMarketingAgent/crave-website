"""Writes the Content-Security-Policy (what each page may load) into every page.
Run after changing any page: python3 tools/csp.py          Check only: python3 tools/csp.py --check"""
import base64, hashlib, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
DB = "https://noqtoyvauipknlyfejom.supabase.co"
FONTS = {"style-src": ["https://fonts.googleapis.com"], "font-src": ["https://fonts.gstatic.com"]}
EXTRA = {
    "app/index.html": {"connect-src": [DB], "img-src": [DB, "blob:", "https://*.fbcdn.net"], "media-src": [DB, "blob:"], "manifest-src": ["'self'"]},
    "index.html": {"script-src": ["https://assets.calendly.com"], "style-src": ["https://assets.calendly.com"], "frame-src": ["'self'", "https://calendly.com"], "img-src": ["https://assets.calendly.com"], "connect-src": ["https://calendly.com"]},
    "leak-check/index.html": {"frame-src": ["https://*.jotform.com"], "form-action": ["https://submit.jotform.com"]},
    "waitlist/index.html": {"script-src": ["https://cdn.jotfor.ms"], "frame-src": ["https://*.jotform.com"], "img-src": ["https://*.jotfor.ms"], "connect-src": ["https://*.jotform.com"]},
}
MARK = re.compile(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?')
INLINE = re.compile(r"<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>(.*?)</script>", re.S)

def policy(name, html):
    if name.startswith("talk/"):  # the voice library starts helper scripts itself, so these pages get the basic rules only
        return "object-src 'none'; base-uri 'none'; form-action 'none'"
    d = {"default-src": ["'none'"], "script-src": ["'self'"], "style-src": ["'self'", "'unsafe-inline'"], "img-src": ["'self'", "data:"],
         "font-src": ["'self'"], "connect-src": [], "media-src": [], "frame-src": [], "manifest-src": [], "form-action": [], "base-uri": [], "object-src": []}
    for body in INLINE.findall(html):
        d["script-src"].append("'sha256-%s'" % base64.b64encode(hashlib.sha256(body.encode()).digest()).decode())
    for more in (FONTS, EXTRA.get(name, {})):
        for k, v in more.items():
            d[k] += v
    return "; ".join(k + " " + " ".join(v or ["'none'"]) for k, v in d.items())

bad = []
for f in sorted(ROOT.rglob("*.html")):
    name, old = f.relative_to(ROOT).as_posix(), f.read_text(encoding="utf-8")
    html = MARK.sub("", old)
    tag = '<meta http-equiv="Content-Security-Policy" content="%s">\n' % policy(name, html)
    new, n = re.subn(r"(<meta charset=[^>]*>\n?)", lambda m: m.group(1) + tag, html, count=1, flags=re.I)
    if n != 1:
        sys.exit(name + ": no charset tag")
    if new != old:
        bad.append(name)
        if "--check" not in sys.argv:
            f.write_text(new, encoding="utf-8")
print(("Out of date: " if "--check" in sys.argv else "Updated: ") + ", ".join(bad) if bad else "All pages are up to date")
sys.exit(1 if bad and "--check" in sys.argv else 0)
