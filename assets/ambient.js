/* Background dots for the GSU homepage. No dependencies.
   A fixed canvas holds a quiet grid of dots. Now and then one brightens on its own, and the grid slips a little
   as the page scrolls. It does not react to the pointer. With reduced motion it is a still grid. */
(function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.id = 'ambient'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');

  const GAP = matchMedia('(hover: hover) and (pointer: fine)').matches ? 36 : 46;
  let W = 0, H = 0, cols = 0, rows = 0, phase, speed;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / GAP) + 2; rows = Math.ceil(H / GAP) + 3;
    phase = new Float32Array(cols * rows); speed = new Float32Array(cols * rows);
    for (let i = 0; i < phase.length; i++) { phase[i] = Math.random() * Math.PI * 2; speed[i] = .25 + Math.random() * .5; }
    draw(0);
  }

  function draw(time) {
    const drift = reduced ? 0 : (window.scrollY * .12) % GAP, bright = [];
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(196,206,228,.045)'; ctx.beginPath();
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      const x = c * GAP, y = r * GAP - drift;
      const t = reduced ? 0 : Math.pow(Math.max(0, Math.sin(time * speed[i] + phase[i])), 14);
      if (t > .3) { bright.push(x, y, t); continue; }
      ctx.moveTo(x + 1, y); ctx.arc(x, y, 1, 0, 6.2832);
    }
    ctx.fill();
    for (let j = 0; j < bright.length; j += 3) {
      const t = bright[j + 2];
      ctx.fillStyle = `rgba(203,206,212,${(.045 + (t - .3) * .1).toFixed(3)})`; ctx.beginPath();
      ctx.arc(bright[j], bright[j + 1], 1 + (t - .3) * .2, 0, 6.2832); ctx.fill();
    }
  }

  let raf = 0, frame = 0;
  function tick(now) { raf = requestAnimationFrame(tick); if (++frame % 2) draw(now * .001); }   /* half rate is plenty */
  function start() { if (!raf && !reduced) raf = requestAnimationFrame(tick); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  resize();
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  start();
})();
