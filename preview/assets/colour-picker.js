/* A colour picker for trying out the page colour. It appears on /preview/ and when the page is opened
   on your own computer, never on the public homepage.
   Every panel, the menu, the forms and the globe take their shade from the chosen colour.
   The choice is kept in this browser; to make it permanent, copy the values into :root in assets/site.css. */
(() => {
  if (!['', 'localhost', '127.0.0.1'].includes(location.hostname) && !location.pathname.startsWith('/preview/')) return;
  const KEY = 'gsu-colour-tried', root = document.documentElement, BLACK = [0, 0, 0];
  const limit = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- colour sums ---------- */
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const hex = c => '#' + c.map(v => Math.round(limit(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const rgba = (c, a) => `rgba(${c.map(v => Math.round(v)).join(',')},${a})`;
  const parse = s => {
    let m = s.trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(m)) m = m.replace(/./g, '$&$&');
    return /^[0-9a-f]{6}$/i.test(m) ? [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16)) : null;
  };
  const toRgb = ([h, s, v]) => [5, 3, 1].map(n => { const k = (n + h / 60) % 6; return 255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))); });
  const toHsv = c => {
    const [r, g, b] = c.map(v => v / 255), max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, max ? d / max : 0, max];
  };
  const light = c => c.map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

  function shades(c) {
    const [h, s, v] = toHsv(c), tint = toRgb([h, Math.min(s, .32), .97]), gold = parse(getComputedStyle(root).getPropertyValue('--accent')) || [227, 186, 107];
    let ink = c;
    for (let i = 0; i < 40 && contrast(ink, gold) < 7; i++) ink = mix(ink, BLACK, .1);
    return {
      '--bg': hex(c), '--accent-ink': hex(ink), '--solid': hex(mix(c, tint, .12)), '--panel': hex(mix(c, BLACK, .22)),
      '--deep': hex(toRgb([h, Math.min(1, s * 1.16), v * .82])), '--lift': hex(mix(c, tint, .2)), '--dark': hex(mix(c, BLACK, .35)),
      '--globe': hex(toRgb([h, Math.min(1, s * 1.1), v * .9])), '--dots': hex(toRgb([h, Math.min(s, .55), .86])),
      '--glow': rgba(toRgb([h, Math.min(1, s * 1.25), .7]), .24), '--halo': rgba(mix(c, tint, .75), .3),
      '--bar': rgba(mix(c, BLACK, .1), .86), '--scrim': rgba(mix(c, BLACK, .55), .84)
    };
  }

  /* ---------- the panel ---------- */
  const style = document.createElement('style');
  style.textContent = `
.cp{position:fixed;right:16px;bottom:16px;z-index:150;font:500 15px/1.3 system-ui,sans-serif;color:#fff}
.cp [hidden]{display:none!important}
.cp button{min-height:40px;border-radius:8px;padding:0 12px;background:#3a3a42;color:#fff}
.cp button:hover{background:#4a4a54}
.cp :focus-visible{outline:2px solid #fff;outline-offset:2px}
.cp .cp-open{display:flex;align-items:center;gap:10px;min-height:46px;margin-left:auto;background:#222228;box-shadow:0 0 0 1px rgba(255,255,255,.25),0 8px 24px rgba(0,0,0,.4)}
.cp-dot{width:22px;height:22px;border-radius:50%;background:var(--bg);box-shadow:0 0 0 2px #fff}
.cp-box{width:280px;max-width:calc(100vw - 32px);padding:14px;border-radius:12px;background:#222228;box-shadow:0 0 0 1px rgba(255,255,255,.25),0 16px 48px rgba(0,0,0,.5)}
.cp-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.cp-area{position:relative;height:150px;border-radius:8px;cursor:crosshair;touch-action:none;background:linear-gradient(0deg,#000,transparent),linear-gradient(90deg,#fff,transparent),var(--cp-hue)}
.cp-area i{position:absolute;width:20px;height:20px;margin:-10px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000;pointer-events:none}
.cp-hue{-webkit-appearance:none;appearance:none;display:block;width:100%;height:18px;margin:14px 0;border-radius:9px;cursor:pointer;background:linear-gradient(90deg,red,#ff0,#0f0,#0ff,#00f,#f0f,red)}
.cp-hue::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px #000}
.cp-hue::-moz-range-thumb{width:24px;height:24px;border:0;border-radius:50%;background:#fff;box-shadow:0 0 0 1px #000}
.cp-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.cp-row.wide{grid-template-columns:1.5fr 1fr}
.cp-row button{white-space:nowrap}
.cp-code{min-width:0;width:100%;height:40px;padding:0 10px;border:1px solid #5a5a66;border-radius:8px;background:#15151a;color:#fff;font:500 15px ui-monospace,Consolas,monospace}
.cp-note{margin:10px 0 0;font-size:14px;color:#ffd9a0}`;
  document.head.append(style);

  const cp = document.createElement('div');
  cp.className = 'cp';
  cp.innerHTML = `<button class="cp-open" type="button" aria-expanded="false"><span class="cp-dot"></span>Colour</button>
<div class="cp-box" role="group" aria-label="Page colour" hidden>
  <div class="cp-top"><span>Page colour</span><button class="cp-close" type="button">Close</button></div>
  <div class="cp-area" role="slider" tabindex="0" aria-label="Shade. Use the arrow keys."><i></i></div>
  <input class="cp-hue" type="range" min="0" max="360" step="1" aria-label="Colour">
  <div class="cp-row"><input class="cp-code" type="text" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Colour code"><button class="cp-copy" type="button">Copy code</button></div>
  <div class="cp-row wide"><button class="cp-screen" type="button">Pick from screen</button><button class="cp-reset" type="button">Reset</button></div>
  <p class="cp-note" role="status" hidden>Light text is hard to read on this colour.</p>
</div>`;
  document.body.append(cp);
  const $ = s => cp.querySelector(s), box = $('.cp-box'), open = $('.cp-open'), area = $('.cp-area'), hue = $('.cp-hue'), code = $('.cp-code'), note = $('.cp-note'), copy = $('.cp-copy');

  /* ---------- state ---------- */
  const start = parse(getComputedStyle(root).getPropertyValue('--bg')) || [21, 19, 75];
  let hsv = toHsv(start), queued = false, custom = false;

  function paint() {
    queued = false;
    const c = toRgb(hsv), set = shades(c);
    for (const k in set) custom ? root.style.setProperty(k, set[k]) : root.style.removeProperty(k);
    cp.style.setProperty('--cp-hue', hex(toRgb([hsv[0], 1, 1])));
    const dot = area.firstElementChild; dot.style.left = hsv[1] * 100 + '%'; dot.style.top = (1 - hsv[2]) * 100 + '%';
    area.setAttribute('aria-valuetext', hex(c)); area.setAttribute('aria-valuenow', Math.round(hsv[2] * 100));
    hue.value = hsv[0];
    if (document.activeElement !== code) code.value = hex(c);
    note.hidden = contrast(c, [214, 210, 200]) >= 5;
    dispatchEvent(new Event('gsu-colour'));
    try { custom ? localStorage.setItem(KEY, hex(start) + ' ' + hex(c)) : localStorage.removeItem(KEY); } catch { /* storage is off */ }
  }
  const change = next => { hsv = next; custom = true; if (!queued) { queued = true; requestAnimationFrame(paint); } };
  /* greys have no hue of their own, so keep the one already chosen */
  const pick = c => { const n = toHsv(c); change([n[1] ? n[0] : hsv[0], n[1], n[2]]); };

  /* ---------- controls ---------- */
  const show = on => { box.hidden = !on; open.hidden = on; open.setAttribute('aria-expanded', on); (on ? area : open).focus({ preventScroll: true }); };
  open.addEventListener('click', () => show(true));
  $('.cp-close').addEventListener('click', () => show(false));
  box.addEventListener('keydown', e => { if (e.key === 'Escape') show(false); });

  const drag = e => { const r = area.getBoundingClientRect(); change([hsv[0], limit((e.clientX - r.left) / r.width, 0, 1), 1 - limit((e.clientY - r.top) / r.height, 0, 1)]); };
  let held = false;
  area.addEventListener('pointerdown', e => { held = true; area.setPointerCapture(e.pointerId); drag(e); });
  area.addEventListener('pointermove', e => { if (held) drag(e); });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(end, () => { held = false; });
  area.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!d) return;
    e.preventDefault(); change([hsv[0], limit(hsv[1] + d[0] * .02, 0, 1), limit(hsv[2] + d[1] * .02, 0, 1)]);
  });
  hue.addEventListener('input', () => change([+hue.value, hsv[1], hsv[2]]));
  code.addEventListener('input', () => { const c = parse(code.value); if (c) pick(c); });
  code.addEventListener('blur', () => { code.value = hex(toRgb(hsv)); });
  copy.addEventListener('click', async () => {
    const text = hex(toRgb(hsv));
    try { await navigator.clipboard.writeText(text); } catch { code.value = text; code.select(); document.execCommand('copy'); }
    copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy code'; }, 1200);
  });
  $('.cp-reset').addEventListener('click', () => { hsv = toHsv(start); custom = false; paint(); });
  if ('EyeDropper' in window) $('.cp-screen').addEventListener('click', async () => {
    try { const c = parse((await new EyeDropper().open()).sRGBHex); if (c) pick(c); } catch { /* closed without choosing */ }
  });
  else $('.cp-screen').hidden = true;

  let saved = null;
  /* a colour tried earlier is forgotten once the page's own colour has changed */
  try { const [from, tried] = (localStorage.getItem(KEY) || '').split(' '); if (from === hex(start)) saved = parse(tried); localStorage.removeItem('gsu-page-colour'); } catch { /* storage is off */ }
  if (saved) { hsv = toHsv(saved); custom = true; }
  paint();
})();
