# Homepage tools

## Add or replace a flip-book

The Barometer and India Horizon sections on the homepage are flip-books. Each book is a folder of page
images plus one entry in `assets/books/books.json`. One command builds both from a PDF:

```bash
python tools/build_book.py "docs/GRB Q4 2026.pdf" --slug grb-q4-2026 --group barometer --title "Geoeconomic Risk Barometer" --label "Q4 2026" --order 202604 --gate "GRB Q4 2026.pdf"
```

- `--group` decides which section shows the book: `barometer` or `india-horizon`.
- `--order` sorts editions, highest first. The first one is marked "Latest" and opens by default.
- `--gate` is the filename of the full PDF in `docs/`. Readers enter a name and email, then the file downloads.
  Their details are emailed to the team by the worker's `/contact` route (subject "Contact Request", role
  "Report download").
- By default the first 11 pages are rendered (cover and five spreads). Change with `--pages`; keep it odd.

India Horizon is currently built from the design team's artboard, because the PDF is not in the repo yet.
When it is, replace the book with:

```bash
python tools/build_book.py "docs/India Horizon October 2026.pdf" --slug india-horizon-2026-10 --group india-horizon --title "India Horizon" --label "October 2026" --order 202610
```

Remove a book with `python tools/build_book.py --slug <slug> --remove`.

Needs Python 3 with `pip install pymupdf pillow`.

## Files

| File | Job |
| --- | --- |
| `index.html` | page markup |
| `assets/site.css`, `assets/site.js` | styles and section behaviour |
| `assets/book.js` | the flip-book component (`GSUBook.mount`) |
| `assets/ambient.js` | dot-field background |
| `assets/globe.classic.js`, `assets/land-mask.js` | hero globe and its continent mask |
| `assets/books/` | generated page images and manifest |
| `assets/covers/` | small report covers on the table in "Three ways to work with us" |
| `assets/cursors/` | the pointer: a plain arrow and hand |
| `logos/` | partner and client logos |
| `briefs.json`, `videos.json` | newest briefs and videos; the page shows the latest three of each |

## Add a partner

Copy one `<li class="partner">` block in the "Our partners" section of `index.html`. Put the logo in `logos/`
with a transparent background and set `--w` to the width it should have on the page. For a logo made for dark
backgrounds, use `class="tile navy"`.

## Build and check a preview

```bash
python tools/build_site.py
```

It copies the homepage and only the files it uses into `_site/`, and stops with a list if an image, page or
link is missing.

`.github/workflows/preview.yml` runs the same command on every push to `homepage-2027` and publishes the result
at https://geoecon.solutions/preview/. It does that by updating the `preview/` folder on `main`, and changes
nothing else there. Do not edit `preview/` by hand: the next push overwrites it.

To put the page live, merge `homepage-2027` into `main` and delete the branch, since another push to it would bring
the preview back. Then delete `preview/` and `preview.yml` on `main`.

The forms work only on geoecon.solutions (the preview included) and http://localhost:8000, because the mail
worker accepts no other address.

## Add or replace a team photo

Team portraits on the homepage are 4:5 crops centred on the face, so heads are never cut off.
Drop the original into `team/`, then:

```bash
python tools/build_portraits.py newperson.jpg
```

It writes `team/portraits/newperson.webp`. Point the card's `<img>` at that file. If the face is not
found the script prints `GUESS`; add the photo to `MANUAL` at the top of the script with the face position.

Needs `pip install "opencv-python-headless<5" pillow numpy`.
