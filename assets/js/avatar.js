/* ==========================================================================
   avatar.js — the avatar on Home and About (Figma section 3340:63972): the
   pixel-art portrait (frame 3339:63769) turns into the real photo (frame
   3340:63969) while the pointer is over it, and back when it leaves.
   Touch: tap toggles. Markup: [data-avatar-reveal] > .avatar__inner (index.html,
   about.html); load this file before the page's own script.

   Three styles (CONFIG.style, panel G › Home · avatar / About · avatar —
   one setting for both pages; Tiles is the default since 16/12):
     mosaic — the pixel art dissolves into the photo at the same blocky
              resolution, then the blocks sharpen in steps
     tiles  — squares flip from pixel art to photo, spreading from where the
              pointer came in (and back towards where it leaves)
     slide  — the site's reveal: the photo rises in the frame while the pixel
              art lifts away (DOM only, no canvas)
   Everything runs off one progress value p (0 = pixel art, 1 = photo), so a
   hover that ends half way simply reverses.
   Geometry lives in the CSS (Figma's, as fractions of the frame: Home 151×172,
   About 162×172); the canvas reads it back from the two imgs, so both match.
   ========================================================================== */
(() => {
  const DP = window.DP;
  if (!DP || !DP.gsap) return;
  const { gsap } = DP;
  const root = document.querySelector('[data-avatar-reveal]');
  if (!root) return;
  const inner = root.querySelector('.avatar__inner');
  const pxImg = root.querySelector('.avatar__px');
  const reveal = root.querySelector('.avatar__reveal');
  const realImg = root.querySelector('.avatar__real');
  if (!inner || !pxImg || !reveal || !realImg) return;

  const BG = '#D6CAF7';                                        // frame fill (Figma)
  // Home's Figma geometry, only used until the CSS can be measured (see measure())
  let PX = { x: 2 / 151, y: 23 / 172, w: 149 / 151, h: 149 / 172 };         // pixel art 149×149 at (2, 23)
  let REAL = { x: -14 / 151, y: 0, w: 180 / 151, h: 180 / 172 };            // photo 180×180 at (−14, 0)

  const CONFIG = {
    style: 'tiles',            // 'mosaic' | 'tiles' | 'slide' — tiles by default since 16/12 (was mosaic)
    outRatio: 1.1,             // leaving takes this × the entering duration (user's value 16/12, was 0.8)
    tapToggle: true,           // touch screens: a tap swaps pixel art ↔ photo
    // mosaic
    mosaicDuration: 0.9,
    mosaicEase: 'power1.inOut',
    blocks: 32,                // blocks across the pixel art at the start (its own grid is ≈32)
    mosaicSteps: 3,            // sharpen steps after the swap (each doubles the resolution)
    mosaicSwap: 0.3,           // share of the time spent dissolving pixel art → blocky photo
    // tiles
    tilesDuration: 0.7,
    tilesEase: 'power1.out',
    tileSize: 3,               // pixel-art cells per tile
    tileOrder: 'cursor',       // 'cursor' | 'random' | 'bottom-up'
    tileJitter: 0.35,          // 0 = clean wave, 1 = random
    // slide
    slideDuration: 1,
    slideEase: 'custom-our',
    slidePush: 30,             // % the pixel art lifts while the photo rises
    slideZoom: 1.12            // photo settles from this scale to 1
  };

  const state = { p: 0, target: 0, th: null, grid: null, over: false };
  const canvas = document.createElement('canvas');
  canvas.className = 'avatar__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  inner.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const off = document.createElement('canvas');                // low-res photo for the mosaic
  const octx = off.getContext('2d');
  let W = 0; let H = 0;

  const ready = (img) => img.complete && img.naturalWidth > 0;
  /* where the CSS puts an img, as fractions of the frame (computed values:
     untransformed and unrounded, so the canvas lines up with the img it hands
     over to at p = 0 / 1). The photo sits in .avatar__reveal, which fills the frame. */
  function measure(el, fallback) {
    const f = getComputedStyle(inner); const c = getComputedStyle(el);
    const fw = parseFloat(f.width); const fh = parseFloat(f.height);
    const r = { x: parseFloat(c.left), y: parseFloat(c.top), w: parseFloat(c.width), h: parseFloat(c.height) };
    if (!(fw > 0 && fh > 0 && r.w > 0 && r.h > 0) || Number.isNaN(r.x) || Number.isNaN(r.y)) return fallback;
    return { x: r.x / fw, y: r.y / fh, w: r.w / fw, h: r.h / fh };
  }
  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(inner.offsetWidth * dpr));      // layout size, ignores transforms
    H = Math.max(1, Math.round(inner.offsetHeight * dpr));
    canvas.width = W; canvas.height = H;
    PX = measure(pxImg, PX);
    REAL = measure(realImg, REAL);
  }

  /* pixel-art grid, aligned to the art's own origin: cell size + the first
     grid line at or left of / above the canvas edge */
  function grid(cellsAcross) {
    const cell = (PX.w * W) / cellsAcross;
    const x0 = PX.x * W; const y0 = PX.y * H;
    const gx = x0 - Math.ceil(x0 / cell) * cell;
    const gy = y0 - Math.ceil(y0 / cell) * cell;
    return { cell, gx, gy, cols: Math.ceil((W - gx) / cell), rows: Math.ceil((H - gy) / cell) };
  }
  const drawPx = (c) => c.drawImage(pxImg, PX.x * W, PX.y * H, PX.w * W, PX.h * H);
  const drawReal = (c) => c.drawImage(realImg, REAL.x * W, REAL.y * H, REAL.w * W, REAL.h * H);

  /* ---------- mosaic ---------- */
  function blockyPhoto(across) {
    const g = grid(across);
    off.width = g.cols; off.height = g.rows;
    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
    octx.fillStyle = BG; octx.fillRect(0, 0, g.cols, g.rows);
    octx.setTransform(1 / g.cell, 0, 0, 1 / g.cell, -g.gx / g.cell, -g.gy / g.cell);
    drawReal(octx);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, g.cols, g.rows, g.gx, g.gy, g.cols * g.cell, g.rows * g.cell);
    ctx.imageSmoothingEnabled = true;
  }
  function drawMosaic(p) {
    const a = DP.clamp(CONFIG.mosaicSwap, 0.05, 0.9);
    const steps = Math.max(1, Math.round(CONFIG.mosaicSteps));
    const across = Math.max(4, Math.round(CONFIG.blocks));
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    if (p < a) {                                               // pixel art → photo at the art's resolution
      const k = p / a;
      blockyPhoto(across);
      ctx.globalAlpha = 1 - k; ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); drawPx(ctx); ctx.globalAlpha = 1;
      return;
    }
    const i = Math.min(steps, Math.floor(((p - a) / (1 - a)) * (steps + 1)));
    if (i >= steps) { drawReal(ctx); return; }                // last step: sharp
    blockyPhoto(across * 2 ** i);
  }

  /* ---------- tiles ---------- */
  function tileGrid() { return grid(Math.max(2, Math.round(CONFIG.blocks / Math.max(1, CONFIG.tileSize)))); }
  function thresholds(e, to) {
    const g = tileGrid();
    const r = inner.getBoundingClientRect();
    const fx = e && r.width ? DP.clamp((e.clientX - r.left) / r.width, 0, 1) : 0.5;
    const fy = e && r.height ? DP.clamp((e.clientY - r.top) / r.height, 0, 1) : 0.5;
    const j = DP.clamp(CONFIG.tileJitter, 0, 1);
    const v = new Float32Array(g.cols * g.rows);
    let max = 0;
    for (let row = 0; row < g.rows; row++) {
      for (let col = 0; col < g.cols; col++) {
        const cx = (g.gx + (col + 0.5) * g.cell) / W; const cy = (g.gy + (row + 0.5) * g.cell) / H;
        let d;
        if (CONFIG.tileOrder === 'random') d = Math.random();
        else if (CONFIG.tileOrder === 'bottom-up') d = 1 - cy;
        else d = Math.hypot(cx - fx, ((cy - fy) * H) / W);
        v[row * g.cols + col] = d; if (d > max) max = d;
      }
    }
    for (let i = 0; i < v.length; i++) {
      let t = (max ? v[i] / max : 0) * (1 - j) + Math.random() * j;
      if (to === 0) t = 1 - t;                                 // leaving: what came first goes first
      v[i] = t * 0.94;                                         // all flipped just before p = 1
    }
    state.th = v; state.grid = g;
  }
  function drawTiles(p) {
    if (!state.th) thresholds(null, 1);
    const g = state.grid; const th = state.th;
    const on = new Path2D(); const offPath = new Path2D();
    for (let row = 0; row < g.rows; row++) {
      for (let col = 0; col < g.cols; col++) {
        const x = g.gx + col * g.cell; const y = g.gy + row * g.cell;
        // whole device pixels so neighbouring tiles never leave hairlines
        const rx = Math.floor(x); const ry = Math.floor(y);
        const rw = Math.ceil(x + g.cell) - rx; const rh = Math.ceil(y + g.cell) - ry;
        (p > th[row * g.cols + col] ? on : offPath).rect(rx, ry, rw, rh);
      }
    }
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.clip(offPath); drawPx(ctx); ctx.restore();
    ctx.save(); ctx.clip(on); drawReal(ctx); ctx.restore();
  }

  /* ---------- one render for every style ---------- */
  function render() {
    const s = CONFIG.style; const { p } = state;
    const mid = p > 0 && p < 1 && s !== 'slide' && ready(pxImg) && ready(realImg);
    canvas.style.display = mid ? 'block' : 'none';
    if (s === 'slide') {
      gsap.set(reveal, { yPercent: 100 * (1 - p), visibility: p > 0 ? 'visible' : 'hidden' });
      gsap.set(realImg, { scale: 1 + (CONFIG.slideZoom - 1) * (1 - p) });
      gsap.set(pxImg, { yPercent: -CONFIG.slidePush * p });
      return;
    }
    gsap.set(reveal, { yPercent: 0, visibility: p >= 1 || (p > 0 && !mid) ? 'visible' : 'hidden' });
    gsap.set(realImg, { scale: 1 });
    gsap.set(pxImg, { yPercent: 0 });
    if (!mid) return;
    if (s === 'tiles') drawTiles(p); else drawMosaic(p);
  }

  function go(to, e) {
    if (state.target === to && gsap.isTweening(state)) return;
    state.target = to;
    const s = CONFIG.style;
    if (s === 'tiles' && (state.p <= 0 || state.p >= 1)) thresholds(e, to);
    const dur = (CONFIG[`${s}Duration`] || 0.9) * (to ? 1 : CONFIG.outRatio);
    gsap.to(state, {
      p: to, duration: DP.REDUCED ? 0 : dur, ease: CONFIG[`${s}Ease`] || 'power2.out',
      overwrite: true, onUpdate: render, onComplete: render
    });
  }

  // reset to the pixel art (style change, panel preview)
  function reset() { gsap.killTweensOf(state); state.p = 0; state.target = 0; state.th = null; render(); }

  size();
  gsap.set(reveal, { yPercent: 0 });
  render();
  if (window.ResizeObserver) new ResizeObserver(() => { size(); state.th = null; render(); }).observe(inner);
  [pxImg, realImg].forEach((img) => { if (!ready(img)) img.addEventListener('load', render, { once: true }); });

  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { state.over = true; go(1, e); } });
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { state.over = false; go(0, e); } });
  root.addEventListener('click', (e) => {
    if (!CONFIG.tapToggle || e.pointerType === 'mouse' || DP.FINE) return;
    go(state.target ? 0 : 1, e);
  });

  /* ---------- Panel G ---------- */
  if (DP.createTuner) {
    DP.createTuner({
      id: 'home-avatar',         // one id on both pages: values saved on Home apply on About too
      title: document.body.dataset.page === 'about' ? 'About · avatar' : 'Home · avatar',
      config: CONFIG,
      apply: reset,
      build(f, apply) {
        f.add(CONFIG, 'style', {
          'Mosaic — pixels sharpen into the photo': 'mosaic',
          'Tiles — squares flip from the cursor': 'tiles',
          'Slide — photo rises (site reveal)': 'slide'
        }).name('Hover reveal').onChange(apply);
        f.add(CONFIG, 'outRatio', 0.3, 1.5, 0.05).name('Leave speed (× enter)');
        f.add(CONFIG, 'blocks', 8, 64, 1).name('Pixel grid (blocks across)').onChange(apply);
        const m = f.addFolder('Mosaic');
        m.add(CONFIG, 'mosaicDuration', 0.2, 2.5, 0.05).name('Duration (s)');
        m.add(CONFIG, 'mosaicEase', DP.EASES).name('Ease');
        m.add(CONFIG, 'mosaicSteps', 1, 5, 1).name('Sharpen steps');
        m.add(CONFIG, 'mosaicSwap', 0.05, 0.8, 0.05).name('Dissolve share');
        const t = f.addFolder('Tiles');
        t.add(CONFIG, 'tilesDuration', 0.2, 2.5, 0.05).name('Duration (s)');
        t.add(CONFIG, 'tilesEase', DP.EASES).name('Ease');
        t.add(CONFIG, 'tileSize', 1, 8, 1).name('Tile (pixel-art cells)').onChange(apply);
        t.add(CONFIG, 'tileOrder', { 'From the cursor': 'cursor', 'Random': 'random', 'Bottom up': 'bottom-up' }).name('Order').onChange(apply);
        t.add(CONFIG, 'tileJitter', 0, 1, 0.05).name('Randomness').onChange(apply);
        const s = f.addFolder('Slide');
        s.add(CONFIG, 'slideDuration', 0.2, 2.5, 0.05).name('Duration (s)');
        s.add(CONFIG, 'slideEase', DP.EASES).name('Ease');
        s.add(CONFIG, 'slidePush', 0, 100, 1).name('Pixel art lifts (%)').onChange(apply);
        s.add(CONFIG, 'slideZoom', 1, 1.4, 0.01).name('Photo zoom from');
        f.add(CONFIG, 'tapToggle').name('Touch: tap to swap');
        f.add({ play: () => { go(state.target ? 0 : 1); } }, 'play').name('▶ Reveal / back');
        [m, t, s].forEach((x) => x.close());
      }
    });
  }

  DP.Avatar = {
    reveal: () => go(1), hide: () => go(0), config: CONFIG,
    get hovered() { return state.over; }   // home.js: no "move your mouse" hint while looking at the photo
  };
})();
