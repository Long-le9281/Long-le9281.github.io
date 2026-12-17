// Fourier-epicycle intro: one complex Fourier series, drawn as a chain of
// rotating circles, traces the name in window.NAME_PATH (see name-path.js).
(() => {
  const root = document.documentElement;
  const overlay = document.getElementById('intro');
  const data = window.NAME_PATH;
  if (!overlay || !data) { root.classList.remove('intro'); return; }

  const canvas = overlay.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const countEl = overlay.querySelector('[data-count]');
  const DRAW_MS = 7000;   // time to trace the whole name
  const HOLD_MS = 700;    // pause on the finished name before revealing the site
  const MAX_CIRCLES = 300;

  // --- Sample points -> complex Fourier coefficients (plain DFT, O(N^2) once) ---
  const P = data.pts, N = P.length / 3;
  const zx = new Float64Array(N), zy = new Float64Array(N), ink = new Uint8Array(N);
  for (let n = 0; n < N; n++) { zx[n] = P[3 * n]; zy[n] = P[3 * n + 1]; ink[n] = P[3 * n + 2]; }
  const cosT = new Float64Array(N), sinT = new Float64Array(N);
  for (let m = 0; m < N; m++) { cosT[m] = Math.cos(2 * Math.PI * m / N); sinT[m] = Math.sin(2 * Math.PI * m / N); }

  let dc = { x: 0, y: 0 };
  const terms = [];
  function computeTerms() {
  if (terms.length) return;
  for (let k = 0; k < N; k++) {
    let re = 0, im = 0;
    for (let n = 0, m = 0; n < N; n++, m = (m + k) % N) {
      // z_n * e^{-2πi k n / N}
      re += zx[n] * cosT[m] + zy[n] * sinT[m];
      im += zy[n] * cosT[m] - zx[n] * sinT[m];
    }
    re /= N; im /= N;
    if (k === 0) { dc = { x: re, y: im }; continue; }
    const f = k <= N / 2 ? k : k - N;   // signed frequency
    terms.push({ w: 2 * Math.PI * f / N, r: Math.hypot(re, im), ph: Math.atan2(im, re) });
  }
  terms.sort((a, b) => b.r - a.r);
  if (countEl) countEl.textContent = terms.length.toLocaleString();
  }

  // Tip of the chain at time t (t runs 0..N, one unit per sample).
  function tip(t) {
    let x = dc.x, y = dc.y;
    for (const c of terms) { const a = c.w * t + c.ph; x += c.r * Math.cos(a); y += c.r * Math.sin(a); }
    return [x, y];
  }

  // --- Canvas setup ---
  let W = 0, H = 0, scale = 1, colors = {};
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = overlay.clientWidth; H = overlay.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(0.86 * W / data.w, 0.42 * H / data.h);
  }
  function readColors() {
    const s = getComputedStyle(root);
    const v = (name) => s.getPropertyValue(name).trim();
    colors = { bg: v('--bg'), text: v('--text'), muted: v('--muted'), accent: v('--accent') };
  }
  const X = (x) => W / 2 + x * scale;
  const Y = (y) => H / 2 - 0.04 * H + y * scale;

  // --- Animation state ---
  let trace = [], t = 0, start = 0, raf = 0, phase = 'idle', doneAt = 0;

  function frame(now) {
    if (!start) start = now;
    if (phase === 'draw') {
      const target = Math.min(N, ((now - start) / DRAW_MS) * N);
      // Sub-step so fast stretches stay smooth.
      while (t < target) {
        t = Math.min(target, t + 0.5);
        const i = Math.floor(t) % N, j = (i + 1) % N;
        const [x, y] = tip(t);
        trace.push(x, y, ink[i] && ink[j] ? 1 : 0);
      }
      if (t >= N) { phase = 'hold'; doneAt = now; }
    } else if (phase === 'hold' && now - doneAt > HOLD_MS) {
      finish();
      return;
    }
    draw();
    raf = requestAnimationFrame(frame);
  }

  function draw() {
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, W, H);

    // The traced name (only between ink samples).
    ctx.strokeStyle = colors.text;
    ctx.lineWidth = Math.max(1.25, scale * 1.6);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 3; k < trace.length; k += 3) {
      if (!trace[k - 1]) continue;
      ctx.moveTo(X(trace[k - 3]), Y(trace[k - 2]));
      ctx.lineTo(X(trace[k]), Y(trace[k + 1]));
    }
    ctx.stroke();

    if (phase !== 'draw') return;

    // The epicycles at the current time.
    let x = dc.x, y = dc.y;
    ctx.lineWidth = 1;
    for (let k = 0; k < terms.length; k++) {
      const c = terms[k], a = c.w * t + c.ph;
      const nx = x + c.r * Math.cos(a), ny = y + c.r * Math.sin(a);
      if (k < MAX_CIRCLES && c.r * scale > 0.6) {
        ctx.globalAlpha = 0.22;
        ctx.strokeStyle = colors.muted;
        ctx.beginPath(); ctx.arc(X(x), Y(y), c.r * scale, 0, 2 * Math.PI); ctx.stroke();
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = colors.accent;
        ctx.beginPath(); ctx.moveTo(X(x), Y(y)); ctx.lineTo(X(nx), Y(ny)); ctx.stroke();
      }
      x = nx; y = ny;
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.accent;
    ctx.beginPath(); ctx.arc(X(x), Y(y), 3, 0, 2 * Math.PI); ctx.fill();
  }

  function finish() {
    if (phase === 'idle') return;
    phase = 'idle';
    cancelAnimationFrame(raf);
    overlay.classList.add('fade');
    document.querySelector('.hero')?.classList.add('reveal');
    setTimeout(() => {
      root.classList.remove('intro');
      overlay.classList.remove('fade');
    }, 900);
  }

  function play() {
    cancelAnimationFrame(raf);
    computeTerms();
    try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
    root.classList.add('intro');
    overlay.classList.remove('fade');
    document.querySelector('.hero')?.classList.remove('reveal');
    window.scrollTo(0, 0);
    readColors(); resize();
    trace = []; t = 0; start = 0; phase = 'draw';
    raf = requestAnimationFrame(frame);
  }

  // Skip: button, click anywhere on the overlay, or Esc / Enter / Space.
  overlay.addEventListener('click', finish);
  document.addEventListener('keydown', (e) => {
    if (phase !== 'idle' && ['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); finish(); }
  });
  window.addEventListener('resize', () => { if (phase !== 'idle') resize(); });
  document.querySelectorAll('[data-replay-intro]').forEach((b) => b.addEventListener('click', play));

  if (root.classList.contains('intro')) play();
})();
