#!/usr/bin/env python3
"""Build a clean, checked copy of the homepage for hosting a preview.

  python tools/build_site.py            # writes _site/
  python tools/build_site.py --check    # only checks, writes nothing

It starts at index.html, privacy.html and terms.html, follows every image, script, stylesheet and book page
they use, and copies exactly those files. The build fails if a file is missing, so a broken image or
link cannot reach a visitor.

The preview is a copy, not the site itself:
  - links to other pages (rao.html, ...) and to PDFs go to the live site, https://geoecon.solutions
  - search engines are told not to index it, and the CNAME file is left out
"""
import argparse, html, json, os, re, shutil, sys
from urllib.parse import quote, unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "_site")
LIVE = "https://geoecon.solutions/"
PAGES = ["index.html", "privacy.html", "terms.html"]
DATA = ["briefs.json", "videos.json", "partners.json"]          # read by the page at run time
ATTR = re.compile(r'(\b(?:src|href|poster)=")([^"]+)(")')
CSS_URL = re.compile(r'url\(\s*["\']?([^"\')]+)["\']?\s*\)')
EXTERNAL = re.compile(r"^(?:[a-z][a-z0-9+.-]*:|//|#)", re.I)

problems, wanted = [], set()


def exists(path):
    """True only if the path exists with exactly this spelling: GitHub's servers are case-sensitive, Windows is not."""
    here = ROOT
    for part in path.split("/"):
        if not os.path.isdir(here) or part not in os.listdir(here):
            return False
        here = os.path.join(here, part)
    return True


def want(path, source):
    path = os.path.normpath(path).replace("\\", "/")
    if path in wanted:
        return
    if not exists(path):
        problems.append(f"{source}: missing file {path}")
        return
    wanted.add(path)
    if path.endswith(".css"):
        text = open(os.path.join(ROOT, path), encoding="utf-8").read()
        for ref in CSS_URL.findall(text):
            if not EXTERNAL.match(ref):
                want(os.path.join(os.path.dirname(path), unquote(ref.split("#")[0].split("?")[0])), path)


def rewrite(page):
    text = open(os.path.join(ROOT, page), encoding="utf-8").read()
    ids = set(re.findall(r'\bid="([^"]+)"', text))
    for anchor in re.findall(r'href="#([^"]+)"', text):
        if anchor not in ids:
            problems.append(f"{page}: link to #{anchor}, but nothing has that id")

    def fix(m):
        ref = m.group(2)
        if EXTERNAL.match(ref):
            return m.group(0)
        path, _, tail = html.unescape(ref).partition("#")
        path = unquote(path.split("?")[0])
        if path in PAGES:
            return m.group(0)
        if path.lower().endswith((".html", ".pdf")):
            if not exists(path):
                problems.append(f"{page}: link to {path}, which does not exist")
            return m.group(1) + LIVE + quote(path) + ("#" + tail if tail else "") + m.group(3)
        want(path, page)
        return m.group(0)

    text = ATTR.sub(fix, text)
    return text.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex, nofollow">', 1) \
        if '<meta charset="utf-8">' in text else re.sub(r"(<head[^>]*>)", r'\1\n<meta name="robots" content="noindex, nofollow">', text, count=1)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true")
    check = ap.parse_args().check

    pages = {p: rewrite(p) for p in PAGES}
    books = json.load(open(os.path.join(ROOT, "assets/books/books.json"), encoding="utf-8"))["books"]
    for book in books.values():
        for page in book["pages"]:
            want(page, "books.json")
        if book.get("gate") and not exists("docs/" + book["gate"]):
            problems.append(f"books.json: missing docs/{book['gate']}")
    mirror = open(os.path.join(ROOT, "assets/books/books.js"), encoding="utf-8").read()
    if json.loads(mirror[mirror.index("{"):mirror.rindex("}") + 1])["books"] != books:
        problems.append("assets/books/books.js does not match books.json: run tools/build_book.py again")
    for d in DATA:
        want(d, "page data")
    orgs = json.load(open(os.path.join(ROOT, "partners.json"), encoding="utf-8"))
    for o in orgs["partners"] + orgs["clients"]:
        want(o["logo"], "partners.json")
    for b in json.load(open(os.path.join(ROOT, "briefs.json"), encoding="utf-8"))["briefs"][:6]:   # the ones the page can show
        if not exists(b["href"]):
            problems.append(f"briefs.json: missing {b['href']}")

    if problems:
        print("\n".join("PROBLEM  " + p for p in problems))
        sys.exit(1)
    size = sum(os.path.getsize(os.path.join(ROOT, f)) for f in wanted)
    print(f"{len(wanted)} files, {size / 1e6:.1f} MB, no missing files or links")
    if check:
        return

    shutil.rmtree(OUT, ignore_errors=True)
    for f in sorted(wanted):
        dst = os.path.join(OUT, f)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copyfile(os.path.join(ROOT, f), dst)
    for name, text in pages.items():
        open(os.path.join(OUT, name), "w", encoding="utf-8", newline="\n").write(text)
    briefs = os.path.join(OUT, "briefs.json")
    data = json.load(open(briefs, encoding="utf-8"))
    for b in data["briefs"]:
        b["href"] = LIVE + b["href"]
    json.dump(data, open(briefs, "w", encoding="utf-8"), ensure_ascii=False)
    print("wrote", os.path.relpath(OUT, ROOT))


if __name__ == "__main__":
    main()
