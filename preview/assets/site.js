/* GSU homepage behaviour. Everything on the page is readable without this file; it adds motion.
   Needs (all optional): gsap + ScrollTrigger, Lenis, GSUBook (assets/book.js). */
const GATE_WORKER = 'https://gsu-gate.guduruadip.workers.dev';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const motion = !!(window.gsap && window.ScrollTrigger) && !reduced;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* run fn once when el first comes into view; independent of pinned sections above it */
function inView(el, fn, margin = '0px 0px -4% 0px') {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); fn(); } }), { rootMargin: margin });
  io.observe(el);
}

/* ---------- navigation ---------- */
const nav = $('#nav'), menuBtn = $('#menuBtn'), links = $('#navLinks');
menuBtn.addEventListener('click', () => { const o = links.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); });
links.addEventListener('click', e => { if (e.target.tagName === 'A') { links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && links.classList.contains('open')) { menuBtn.click(); menuBtn.focus(); } });
let lastY = 0;
function navState() { const y = scrollY; nav.classList.toggle('solid', y > 80); nav.classList.toggle('hide', y > lastY && y > 400 && !links.classList.contains('open')); lastY = y; }
addEventListener('scroll', navState, { passive: true }); navState(); nav.classList.remove('hide');
let lenis = null;
function goTo(target) { const el = typeof target === 'string' ? $(target) : target; if (!el) return; if (lenis) lenis.scrollTo(el, { offset: -70 }); else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); }
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || a.getAttribute('href').length < 2) return; const t = $(a.getAttribute('href')); if (!t) return;
  e.preventDefault(); goTo(t);
  if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
  t.focus({ preventScroll: true });
  history.replaceState(null, '', a.getAttribute('href'));
});

/* ---------- page motion: smooth scroll, headline, reveals ---------- */
function split(el) { el.innerHTML = el.innerHTML.split(/(\s+)/).map(p => (/^\s+$/.test(p) ? ' ' : `<span class="w"><span>${p}</span></span>`)).join(''); return $$('.w > span', el); }
function showAll() { $$('[data-anim],[data-rise]').forEach(e => (e.style.opacity = 1)); $$('.w > span').forEach(e => (e.style.transform = 'none')); }
function pageMotion() {
  if (!motion) { showAll(); return; }
  gsap.registerPlugin(ScrollTrigger);
  if (window.Lenis) { lenis = new Lenis({ lerp: .09, smoothWheel: true }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  const seen = performance.getEntriesByName('first-contentful-paint')[0];
  if (seen && performance.now() - seen.startTime > 600) $$('.hero [data-rise]').forEach(e => (e.style.opacity = 1));   /* slow connection: the headline has been read already, so do not replay it */
  else gsap.timeline({ defaults: { ease: 'expo.out' } })
    .to($$('.hero h1 .line').flatMap(l => split(l)), { y: 0, duration: 1.1, stagger: .09, delay: .15 })
    .to('.hero [data-rise]', { opacity: 1, y: 0, duration: .9, stagger: .12, startAt: { y: 16 } }, '-=.8');
  gsap.to('#canvas-container', { yPercent: 14, opacity: .25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  $$('main h2').forEach(h => { const ws = split(h); h.classList.add('h2-split'); inView(h, () => gsap.to(ws, { y: 0, duration: .8, ease: 'expo.out', stagger: .05 })); });
  $$('[data-anim]').forEach(el => inView(el, () => {
    const kind = el.dataset.anim, d = parseFloat(el.dataset.delay || 0);
    const from = kind === 'left' ? { x: -60, opacity: 0 } : kind === 'right' ? { x: 60, opacity: 0 } : kind === 'fade' ? { opacity: 0 } : { y: 48, opacity: 0 };
    gsap.fromTo(el, from, { x: 0, y: 0, opacity: 1, duration: .85, delay: d * .7, ease: 'expo.out', clearProps: 'transform' });
  }));
  setTimeout(() => $$('.h2-split .w > span').forEach(e => { if (!gsap.isTweening(e) && e.getBoundingClientRect().top < innerHeight) e.style.transform = 'none'; }), 5000);
}

/* ---------- how we work with you: the map zooms in once, when it comes into view ---------- */
function ways() { const g = $('.ways-grid'); if (motion) inView(g, () => g.classList.add('in'), '0px 0px -30% 0px'); else g.classList.add('in'); }

/* ---------- book stages: Barometer, India Horizon ----------
   The book never takes over the page. It turns only when the wheel is used with the pointer on the book
   itself; anywhere else the page scrolls past it. Clicks, the arrow buttons and the arrow keys also turn it. */
const stages = [];
let lastPageWheel = 0;
addEventListener('wheel', () => { lastPageWheel = performance.now(); }, { passive: true });   /* only wheels the book did not take reach here */
function bookStage(section) {
  if (!window.GSUBook) return;
  const books = GSUBook.group(section.dataset.group); if (!books.length) return;
  const host = $('.book', section), list = $('.editions', section);
  const prev = $('[data-prev]', section), next = $('[data-next]', section);
  const s = { section, book: null, target: 0, cur: 0, pending: null, lastOwn: 0, snap: 0, from: 0, near: false };
  const buttons = () => { if (prev) { prev.disabled = s.target <= .001; next.disabled = s.target >= s.book.max - .001; } };
  s.buttons = buttons;
  function mount(b) { s.book = GSUBook.mount(host, b); s.cur = 0; s.target = 0; s.pending = null; section.dataset.current = b.slug; buttons(); if (s.near) s.book.load(3); }
  s.mount = mount;
  function choose(b, btn) {
    $$('button', list).forEach(x => { const on = x === btn; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    /* a new edition always starts from its cover: close whatever is open first, then swap */
    if (!s.book || s.cur < .02 || reduced) mount(b); else { s.pending = b; s.target = 0; }
  }
  let first = null;
  books.forEach((b, i) => {
    const btn = document.createElement('button'); btn.type = 'button';
    btn.innerHTML = '<span>' + b.label + '</span>' + (i === 0 ? '<small>Latest</small>' : '');
    btn.addEventListener('click', () => { if ((s.pending || s.book.book) !== b) choose(b, btn); });
    list.append(btn); if (!i) first = btn;
  });
  choose(books[0], first);
  $$('[data-request]', section).forEach(btn => btn.addEventListener('click', () => {
    const b = s.pending || s.book.book;
    if (b.gate) openGate(b.gate, btn); else if (b.href) window.open(b.href, '_blank', 'noopener'); else {
      const m = $('#cMsg'); if (!m.value.trim()) m.value = 'I would like to know more about ' + b.title + ', ' + b.label + '.';
      clearError();
      goTo('#contact'); $('#cName').focus({ preventScroll: true });
    }
  }));
  const step = d => { if (s.pending) return; s.target = clamp(Math.round(s.target) + d, 0, s.book.max); s.book.load(); buttons(); };
  if (prev) { prev.addEventListener('click', () => step(-1)); next.addEventListener('click', () => step(1)); }
  host.addEventListener('click', e => { const r = host.getBoundingClientRect(); step(s.target < .5 || e.clientX > r.left + r.width / 2 ? 1 : -1); });
  host.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
  host.addEventListener('wheel', e => {
    if (s.pending || e.ctrlKey) return;                                                     /* ctrl + wheel is zoom, also for trackpad pinches */
    const now = performance.now(), dir = Math.sign(e.deltaY);
    if (!dir) return;
    if (now - lastPageWheel < 260 && now - s.lastOwn > 260) return;                        /* the page is mid-scroll and just passing under the pointer */
    if ((dir > 0 && s.target >= s.book.max - .001) || (dir < 0 && s.target <= .001)) return; /* nothing left to turn: give the wheel back to the page */
    e.preventDefault(); e.stopPropagation();
    if (now - s.lastOwn > 260) s.from = Math.round(s.target);
    s.lastOwn = now;
    const px = e.deltaMode === 1 ? e.deltaY * 34 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    s.target = clamp(s.target + px / 300, 0, s.book.max);
    s.book.load(); buttons();
    clearTimeout(s.snap); s.snap = setTimeout(() => {                            /* settle flat on a spread; even a small turn moves on by one */
      const moved = s.target - s.from, near = Math.round(s.target);
      s.target = s.from = clamp(near === s.from && Math.abs(moved) > .05 ? s.from + Math.sign(moved) : near, 0, s.book.max); buttons();
    }, 200);
  }, { passive: false });
  inView(section, () => { s.near = true; s.book.load(); }, '900px 0px 900px 0px');
  stages.push(s);
}
function stageLoop() {
  for (const s of stages) {
    if (!s.book) continue;
    const d = s.target - s.cur;
    if (Math.abs(d) > .0004) { s.cur = reduced ? s.target : s.cur + d * (s.pending ? .22 : .14); s.book.setProgress(s.cur); }
    if (s.pending && s.cur < .02) s.mount(s.pending);
  }
  requestAnimationFrame(stageLoop);
}

/* ---------- four pillars: the radar chart ---------- */
function pillars() {
  const root = $('#pillars'); if (!root) return;
  const rows = $$('.pillar', root), parts = $$('.radar [data-i]', root), out = $('.pillar-inputs', root);
  const shape = $('.radar .shape', root), peer = $('.radar .peer', root), dots = $$('.radar .dot', root);
  const setActive = i => {
    rows.forEach((r, k) => { r.classList.toggle('on', k === i); r.setAttribute('aria-pressed', k === i); });
    parts.forEach(p => p.classList.toggle('on', +p.dataset.i === i));
    out.innerHTML = '<b></b> '; out.firstChild.textContent = rows[i].dataset.lead; out.append(rows[i].dataset.inputs);
  };
  rows.forEach((r, i) => { r.addEventListener('mouseenter', () => setActive(i)); r.addEventListener('focus', () => setActive(i)); r.addEventListener('click', () => setActive(i)); });
  parts.forEach(p => { p.addEventListener('mouseenter', () => setActive(+p.dataset.i)); p.addEventListener('click', () => setActive(+p.dataset.i)); });
  setActive(0);
  if (!motion) return;
  /* the shapes grow out from the centre when the chart comes into view */
  const read = el => el.getAttribute('points').split(' ').map(p => p.split(',').map(Number));
  const a = read(shape), b = read(peer), grow = [0, 0, 0, 0], peers = { t: 0 };
  const draw = () => {
    shape.setAttribute('points', a.map((p, i) => (p[0] * grow[i]).toFixed(1) + ',' + (p[1] * grow[i]).toFixed(1)).join(' '));
    dots.forEach((d, i) => { d.setAttribute('cx', (a[i][0] * grow[i]).toFixed(1)); d.setAttribute('cy', (a[i][1] * grow[i]).toFixed(1)); });
    peer.setAttribute('points', b.map(p => (p[0] * peers.t).toFixed(1) + ',' + (p[1] * peers.t).toFixed(1)).join(' '));
  };
  draw();
  inView($('.radar', root), () => {
    gsap.to(peers, { t: 1, duration: .9, ease: 'expo.out', onUpdate: draw });
    grow.forEach((_, i) => { const o = { t: 0 }; gsap.to(o, { t: 1, duration: 1.1, delay: .15 + i * .1, ease: 'expo.out', onUpdate: () => { grow[i] = o.t; draw(); } }); });
  }, '0px 0px -18% 0px');
}

/* ---------- latest insights ----------
   The page ships with the newest items written in. When it is served over HTTP this checks briefs.json and
   videos.json, which the repository's own jobs keep current, and shows anything newer. */
const getJson = async f => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); };
const CLIPS = ['RyjxXA02vO4'];   /* videos that are only a clip from a longer one; also listed in update_videos.py */
const EXCLUDE = /syria/i;      /* the firm asked for these briefs not to be on the homepage */
async function latest() {
  if (!location.protocol.startsWith('http')) return;
  const file = href => { let h = href; try { h = decodeURIComponent(href); } catch { /* a plain % in the name */ } return h.split('/').pop().normalize('NFC'); };
  getJson('briefs.json').then(({ briefs }) => {
    const box = $('#briefs'), cards = $$('.brief', box), written = new Map(cards.map(c => [file(c.getAttribute('href')), c]));
    const newest = briefs.filter(b => b.title && b.href && !EXCLUDE.test([b.title, b.subtitle, b.description, b.href].join(' '))).slice(0, cards.length);
    if (newest.length < cards.length || newest.every((b, i) => file(b.href) === file(cards[i].getAttribute('href')))) return;
    box.replaceChildren(...newest.map(b => {
      const known = written.get(file(b.href)); if (known) return known;
      const c = cards[0].cloneNode(true); c.href = encodeURI(b.href).replace(/#/g, '%23').replace(/\?/g, '%3F'); c.style.opacity = 1; c.removeAttribute('data-anim');
      const cat = b.category || ''; $('.cat', c).textContent = cat.charAt(0) + cat.slice(1).toLowerCase();
      $('h4', c).textContent = b.title; $('p', c).textContent = b.subtitle || b.description || '';
      const when = new Date(b.processed_date), date = isNaN(when) ? '' : ', ' + when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      $('.by', c).textContent = b.author ? 'By ' + b.author + date : date.slice(2);
      return c;
    }));
  }).catch(() => {});
  getJson('videos.json').then(videos => {
    const cards = $$('#videos .video');
    videos.filter(v => !EXCLUDE.test(v.title) && !CLIPS.includes(v.id)).slice(0, cards.length).forEach((v, i) => {
      if (cards[i].href.includes(v.id)) return;
      cards[i].href = 'https://www.youtube.com/watch?v=' + v.id;
      $('img', cards[i]).src = 'https://i.ytimg.com/vi/' + v.id + '/hq720.jpg';
      $('.title', cards[i]).textContent = v.title.split(' | ')[0];
    });
  }).catch(() => {});
}

/* ---------- partners and clients ----------
   partners.json is the list to edit. The page ships with a copy written in, so it reads without scripts and
   does not jump; if the file says something different, the page shows the file.
   Each entry: name and logo, and if wanted url and width (of the logo, in pixels). Logos sit on light tiles.
   The name is read out by screen readers and shown if the logo cannot load.
   Partners also have a region. Partners of one region share a heading, in the order they first appear. An empty list is ignored. */
const add = (parent, tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; parent.append(x); return x; };
function orgTile(list, o) {
  const li = add(list, 'li', 'partner'), link = /^https?:/.test(o.url || '');
  const box = add(li, link ? 'a' : 'div', 'tile'), img = add(box, 'img');
  if (link) { box.href = o.url; box.target = '_blank'; box.rel = 'noopener'; }
  img.loading = 'lazy'; img.alt = o.name; img.style.setProperty('--w', (o.width || 200) + 'px'); img.src = o.logo;
}
/* the tiles rise one after another when they come into view */
function cards() {
  $$('.cards').forEach(box => {
    const show = () => { [...box.children].forEach((el, i) => el.style.setProperty('--k', i)); box.classList.add('in'); };
    if (motion) inView(box, show, '0px 0px -18% 0px'); else show();
    box.addEventListener('click', e => { const a = e.target.closest('a'); if (a && e.detail) a.blur(); });   /* no outline left behind after a mouse click; the keyboard keeps its own */
  });
}
async function orgs() {
  if (!location.protocol.startsWith('http')) return;
  const { partners, clients } = await getJson('partners.json');
  const shown = box => $$('.partner', box).map(li => [li.closest('.region') ? $('h3', li.closest('.region')).textContent : '', $('img', li).alt, $('.tile', li).getAttribute('href') || '', $('img', li).getAttribute('src'), parseInt($('img', li).style.getPropertyValue('--w'))].join('|')).join();
  const wanted = list => list.map(o => [o.region || '', o.name, o.url || '', o.logo, o.width || 200].join('|')).join();
  const regions = $('#partnerList'), tiles = $('#clientList');
  if (partners && partners.length && shown(regions) !== wanted(partners)) {
    regions.replaceChildren();
    for (const name of new Set(partners.map(o => o.region))) {
      const own = partners.filter(o => o.region === name), box = add(regions, 'div', 'region');
      box.dataset.n = Math.min(own.length, 3);
      const top = add(box, 'div', 'region-top'), map = add(top, 'img'); add(top, 'h3', '', name);
      map.alt = ''; map.onerror = () => map.remove(); map.src = `assets/maps/${name.toLowerCase().replace(/ /g, '-')}.svg`;   /* tools/build_region_maps.py */
      const list = add(box, 'ul', 'tiles'); own.forEach(o => orgTile(list, o));
    }
  }
  if (clients && clients.length && shown(tiles) !== wanted(clients)) { tiles.replaceChildren(); clients.forEach(o => orgTile(tiles, o)); }
}

/* ---------- forms ----------
   Both go to the firm's mail worker. It answers only to geoecon.solutions and localhost:8000, so on any other
   address the forms show their "not sent" message. */
const EMAIL = 'research@geoecon.solutions', VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
async function post(path, body) {
  const res = await fetch(GATE_WORKER + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed'), { status: res.status });
}

const form = $('#contactForm'), statusEl = $('#cStatus');
function clearError() { statusEl.classList.remove('bad'); statusEl.textContent = ''; form.append(statusEl); $$('[aria-invalid]', form).forEach(f => { f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); }); }
form.addEventListener('input', () => { if (statusEl.classList.contains('bad')) clearError(); });
form.addEventListener('submit', async e => {
  e.preventDefault();
  const d = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
  const stop = (id, text) => { const f = $(id); f.after(statusEl); statusEl.textContent = text; statusEl.classList.add('bad'); f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', 'cStatus'); f.focus(); };
  clearError();
  if (d.name.length < 2) return stop('#cName', 'Please enter your full name.');
  if (!VALID_EMAIL.test(d.email)) return stop('#cEmail', 'Please enter a valid work email.');
  if (d.message.length < 10) return stop('#cMsg', 'Please tell us what you need help with.');
  const btn = $('#cSubmit'); btn.disabled = true; statusEl.textContent = 'Sending…';
  try {
    await post('/contact', { ...d, role: 'Advice request' });
    statusEl.textContent = 'Thank you. We have your message and will reply by email.';
    form.reset();
  } catch { statusEl.textContent = 'Your message was not sent. Please email us at ' + EMAIL + '.'; }
  finally { btn.disabled = false; }
});

/* readers download the PDF at once, and /contact emails their name and email to the team */
const saveReader = (name, email, pdf) => post('/contact', { name, email, role: 'Report download', message: 'Downloaded from the homepage: ' + pdf });
const gate = $('#gateOverlay'); let gatePdf = '', gateFrom = null, gateBusy = false;
function openGate(pdf, from) {
  gatePdf = pdf; gateFrom = from; gate.hidden = false; document.body.style.overflow = 'hidden'; if (lenis) lenis.stop();
  $('#gateForm').hidden = false; $('#gateSuccess').hidden = true; $('#gateError').hidden = true;
  $('#gateEdition').textContent = pdf.replace(/^GRB |\.pdf$/g, ''); $('#gateName').focus();
  const link = $('#gateLink'); link.href = new URL(encodeURIComponent(pdf), link.href).href; link.download = pdf;
}
function closeGate() { gate.hidden = true; document.body.style.overflow = ''; if (lenis) lenis.start(); if (gateFrom) gateFrom.focus({ preventScroll: true }); }
$('#gateForm form').addEventListener('submit', async e => {
  e.preventDefault(); if (gateBusy) return;
  const pdf = gatePdf, name = $('#gateName').value.trim(), email = $('#gateEmail').value.trim(), btn = $('#gateSubmitBtn'), err = $('#gateError');
  const stop = (id, text) => { err.textContent = text; err.hidden = false; $(id).focus(); };
  if (name.length < 2) return stop('#gateName', 'Please enter your full name.');
  if (!VALID_EMAIL.test(email)) return stop('#gateEmail', 'Please enter a valid work email.');
  btn.textContent = 'One moment…'; gateBusy = true; btn.setAttribute('aria-disabled', 'true'); err.hidden = true;
  /* the reader gets the file even if saving fails or takes more than 6 seconds */
  try { await Promise.race([saveReader(name, email, pdf), new Promise(r => setTimeout(r, 6000))]); }
  catch (ex) { console.warn('Reader details were not saved', ex); }
  btn.textContent = 'Download the report'; gateBusy = false; btn.removeAttribute('aria-disabled');
  if (gate.hidden || gatePdf !== pdf) return;
  $('#gateForm').hidden = true; $('#gateSuccess').hidden = false; $('#gateDone').focus();
  $('#gateLink').click();
});
$('.gate-close').addEventListener('click', closeGate);
gate.addEventListener('click', e => { if (e.target === gate) closeGate(); });
document.addEventListener('keydown', e => {
  if (gate.hidden) return;
  if (e.key === 'Escape') return closeGate();
  if (e.key !== 'Tab') return;
  const f = $$('button,input,a', gate).filter(x => x.offsetParent), first = f[0], last = f[f.length - 1];
  if (!f.includes(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

/* ---------- start ---------- */
pageMotion();
ways();
cards();
pillars();
$$('.bookstage').forEach(bookStage);
requestAnimationFrame(stageLoop);
latest();
orgs().catch(() => {});
if (motion) {
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => setTimeout(() => ScrollTrigger.refresh(), 300));
}
