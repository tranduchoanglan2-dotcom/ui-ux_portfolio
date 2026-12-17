/* ==========================================================================
   pixel.js — "Pixel" version of the site (experiment).
   Turn it on with  index.html?fx=pixel  (or open pixel.html, or G › Version).
   Turn it off with ?fx=original. The original version is untouched.

   Two image styles, both drawn on a <canvas> laid over the <img>, driven by
   one progress value p (0 = hidden … 1 = sharp image), so GSAP can play,
   reverse and retarget them like any other tween:
     • mosaic  — the image pops in as big blocks (random / ordered), then
                 sharpens in steps (blocks → ½ → ¼ … → full resolution)
     • squares — colour squares cover the area, the image is swapped in
                 underneath, the squares clear (Osmo / Webflow style)
   Plus a full-screen pixel cover for page transitions and the preloader.
   ========================================================================== */
(() => {
  const DP = window.DP;
  const { gsap } = window;
  const html = document.documentElement;
  const PIXEL = html.classList.contains('fx-pixel');
  DP.FX = PIXEL ? 'pixel' : 'original';

  const CONFIG = {
    imageStyle: 'mosaic',       // 'mosaic' | 'squares'
    cols: 12,                   // blocks across one image
    order: 'random',            // random | bottom-up | top-down | left-right | center | diagonal
    jitter: 0.5,                // randomness mixed into the ordered patterns
    steps: 4,                   // mosaic: sharpening steps after the blocks
    blockShare: 0.55,           // mosaic: share of the time spent popping blocks in
    squareColor: '#B3A4DA',     // squares: square colour (brand lilac)
    duration: 1.1,              // load / scroll reveals
    stagger: 0.12,              // between neighbouring images
    ease: 'none',
    pageCols: 16,               // page transition grid (columns across the screen)
    pageColor: '#111111',
    pageDuration: 0.6,
    pageEase: 'none'
  };

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve()
    : new Promise((res) => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); }));

  /** reveal order per cell, 0…<1 (lower = earlier) */
  function thresholds(cols, rows, order, jitter) {
    const t = new Float32Array(cols * rows);
    let max = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const nx = (c + 0.5) / cols; const ny = (r + 0.5) / rows;
        let base;
        switch (order) {
          case 'bottom-up': base = 1 - ny; break;
          case 'top-down': base = ny; break;
          case 'left-right': base = nx; break;
          case 'center': base = Math.hypot(nx - 0.5, ny - 0.5) / 0.7072; break;
          case 'diagonal': base = (nx + (1 - ny)) / 2; break;
          default: base = Math.random();
        }
        const j = order === 'random' ? 1 : jitter;
        const v = base * (1 - j) + Math.random() * j;
        t[r * cols + c] = v;
        if (v > max) max = v;
      }
    }
    for (let i = 0; i < t.length; i++) t[i] = (t[i] / (max || 1)) * 0.999;
    return t;
  }

  const instances = new Set();

  /* ------------------------------------------------------------------------
     One image
     ------------------------------------------------------------------------ */
  class PixelImage {
    constructor(img, opts = {}) {
      this.img = img;
      this.host = opts.host || img.parentElement;
      this.opts = opts;               // { cols, style } — per-use overrides
      this.p = 0;
      this.built = false;
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'px-canvas';
      this.canvas.setAttribute('aria-hidden', 'true');
      img.insertAdjacentElement('afterend', this.canvas);
      this.ctx = this.canvas.getContext('2d');
      instances.add(this);
      this.render();
      loaded(img).then(() => { this.build(); this.render(); });
      if (window.ResizeObserver) {
        this.ro = new ResizeObserver(() => { if (this.built) { this.build(); this.render(); } });
        this.ro.observe(this.host);
      }
    }

    get cols() { return Math.max(2, Math.round(this.opts.cols || CONFIG.cols)); }
    get style() { return this.opts.style || CONFIG.imageStyle; }

    build() {
      const { img } = this;
      const w = this.host.offsetWidth; const h = this.host.offsetHeight;   // layout size, ignores transforms
      if (!w || !h || !img.naturalWidth) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      // object-fit: cover crop
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const sw = w / s; const sh = h / s;
      this.src = { x: (img.naturalWidth - sw) / 2, y: (img.naturalHeight - sh) / 2, w: sw, h: sh };
      // grid + low-res levels (level 0 = 1px per block, then ×2 each step)
      const cols = this.cols;
      const rows = Math.max(1, Math.round((cols * h) / w));
      this.gc = cols; this.gr = rows;
      this.levels = [];
      for (let j = 0; j <= CONFIG.steps; j++) {
        const lc = cols * 2 ** j; const lr = rows * 2 ** j;
        if (j > 0 && lc > this.canvas.width / 2) break;
        const cv = document.createElement('canvas');
        cv.width = lc; cv.height = lr;
        const c = cv.getContext('2d');
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(img, this.src.x, this.src.y, this.src.w, this.src.h, 0, 0, lc, lr);
        this.levels.push(cv);
      }
      this.thIn = thresholds(cols, rows, CONFIG.order, CONFIG.jitter);
      this.thOut = thresholds(cols, rows, CONFIG.order, CONFIG.jitter);
      this.built = true;
    }

    set(p) { this.p = clamp01(p); this.render(); return this; }

    /** gsap tween of p → to */
    to(to, vars = {}) {
      gsap.killTweensOf(this);
      return gsap.to(this, {
        p: to, duration: DP.REDUCED ? 0 : CONFIG.duration, ease: CONFIG.ease, ...vars,
        onUpdate: () => { this.render(); if (vars.onUpdate) vars.onUpdate(); }
      });
    }

    cell(i) {
      const W = this.canvas.width; const H = this.canvas.height;
      const c = i % this.gc; const r = (i / this.gc) | 0;
      const x0 = Math.floor((c * W) / this.gc); const x1 = Math.floor(((c + 1) * W) / this.gc);
      const y0 = Math.floor((r * H) / this.gr); const y1 = Math.floor(((r + 1) * H) / this.gr);
      return [c, r, x0, y0, x1 - x0, y1 - y0];
    }

    render() {
      const { p, ctx, canvas, img } = this;
      if (p >= 1) { img.style.visibility = ''; canvas.style.display = 'none'; return; }
      img.style.visibility = 'hidden';
      canvas.style.display = 'block';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!this.built || p <= 0) return;
      if (this.style === 'squares') this.drawSquares(p); else this.drawMosaic(p);
    }

    drawMosaic(p) {
      const { ctx, canvas } = this;
      const share = CONFIG.blockShare;
      ctx.imageSmoothingEnabled = false;
      if (p < share) {                                  // blocks pop in
        const a = p / share; const L0 = this.levels[0];
        for (let i = 0; i < this.thIn.length; i++) {
          if (this.thIn[i] >= a) continue;
          const [c, r, x, y, w, h] = this.cell(i);
          ctx.drawImage(L0, c, r, 1, 1, x, y, w, h);
        }
        return;
      }
      const q = (p - share) / (1 - share);              // then sharpen in steps
      const j = Math.floor(q * this.levels.length);
      if (j >= this.levels.length) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.img, this.src.x, this.src.y, this.src.w, this.src.h, 0, 0, canvas.width, canvas.height);
      } else {
        ctx.drawImage(this.levels[j], 0, 0, canvas.width, canvas.height);
      }
    }

    drawSquares(p) {
      const { ctx, canvas } = this;
      ctx.fillStyle = CONFIG.squareColor;
      if (p < 0.5) {                                    // squares cover (old content shows between)
        const a = p / 0.5;
        for (let i = 0; i < this.thIn.length; i++) {
          if (this.thIn[i] >= a) continue;
          const [, , x, y, w, h] = this.cell(i);
          ctx.fillRect(x, y, w, h);
        }
        return;
      }
      ctx.imageSmoothingEnabled = true;                 // image swapped in, squares clear
      ctx.drawImage(this.img, this.src.x, this.src.y, this.src.w, this.src.h, 0, 0, canvas.width, canvas.height);
      const b = (p - 0.5) / 0.5;
      for (let i = 0; i < this.thOut.length; i++) {
        if (this.thOut[i] < b) continue;
        const [, , x, y, w, h] = this.cell(i);
        ctx.fillRect(x, y, w, h);
      }
    }

    destroy() {
      gsap.killTweensOf(this);
      if (this.ro) this.ro.disconnect();
      this.canvas.remove();
      this.img.style.visibility = '';
      instances.delete(this);
    }
  }

  /* ------------------------------------------------------------------------
     Full-screen cover (page transitions, preloader exit)
     ------------------------------------------------------------------------ */
  const Cover = {
    canvas: null, ctx: null, p: 0, color: CONFIG.pageColor, th: null, gc: 0, gr: 0,
    ensure() {
      if (!this.canvas) {
        this.canvas = document.createElement('canvas');
        this.canvas.className = 'px-cover';
        this.canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(window.innerWidth * dpr);
      this.canvas.height = Math.round(window.innerHeight * dpr);
      this.gc = Math.max(4, Math.round(CONFIG.pageCols));
      this.gr = Math.max(2, Math.round((this.gc * window.innerHeight) / window.innerWidth));
      this.th = thresholds(this.gc, this.gr, 'random', 1);
      return this;
    },
    render() {
      const { ctx, canvas } = this;
      canvas.style.display = this.p > 0 ? 'block' : 'none';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = this.color;
      const W = canvas.width; const H = canvas.height;
      for (let i = 0; i < this.th.length; i++) {
        if (this.th[i] >= this.p) continue;
        const c = i % this.gc; const r = (i / this.gc) | 0;
        const x0 = Math.floor((c * W) / this.gc); const y0 = Math.floor((r * H) / this.gr);
        ctx.fillRect(x0, y0, Math.floor(((c + 1) * W) / this.gc) - x0, Math.floor(((r + 1) * H) / this.gr) - y0);
      }
    },
    play(to, { color = CONFIG.pageColor, duration = CONFIG.pageDuration, delay = 0, onComplete } = {}) {
      this.ensure();
      this.color = color;
      gsap.killTweensOf(this);
      this.canvas.style.pointerEvents = to > 0 ? 'auto' : 'none';
      this.render();
      return gsap.to(this, {
        p: to, duration: DP.REDUCED ? 0 : duration, delay, ease: CONFIG.pageEase,
        onUpdate: () => this.render(), onComplete
      });
    },
    /** start fully covered (no tween) */
    full(color = CONFIG.pageColor) { this.ensure(); this.color = color; this.p = 1; this.render(); return this; }
  };

  /* ------------------------------------------------------------------------
     Public API used by core.js / page scripts
     ------------------------------------------------------------------------ */
  DP.Pixel = {
    enabled: PIXEL,
    config: CONFIG,
    image: (img, opts) => new PixelImage(img, opts),
    instances,
    /** page leave: pixels cover the screen, then navigate */
    leave(href) {
      try { sessionStorage.setItem('dp:pxcolor', CONFIG.pageColor); } catch (e) { /* noop */ }
      Cover.play(1, { onComplete: () => { window.location.href = href; } });
    },
    /** page arrival: start covered (the CSS cover is swapped for the canvas), then clear */
    arrive() {
      let color = CONFIG.pageColor;
      try { color = sessionStorage.getItem('dp:pxcolor') || color; } catch (e) { /* noop */ }
      Cover.full(color);
      html.classList.add('px-arrived');
      Cover.play(0, { color, delay: 0.05 });
    },
    /** preloader exit: the dark panel breaks into pixels */
    dissolve(el) {
      const color = getComputedStyle(el).backgroundColor || CONFIG.pageColor;
      Cover.full(color);
      gsap.set(el, { display: 'none' });
      return Cover.play(0, { color, duration: CONFIG.pageDuration * 1.4 });
    },
    /** replay every image reveal on the page (panel helper) */
    replay() {
      [...instances].forEach((px, i) => { px.set(0); px.to(1, { delay: (i % 6) * CONFIG.stagger }); });
    }
  };

  /* ------------------------------------------------------------------------
     Panel (press G): version switch on every page + pixel settings
     ------------------------------------------------------------------------ */
  if (DP.createTuner) {
    DP.createTuner({
      id: 'version', title: 'Version', first: true,
      build(f) {
        const o = { v: DP.FX };
        f.add(o, 'v', { 'Original': 'original', 'Pixel (experiment)': 'pixel' }).name('Effect version')
          .onChange((v) => { const u = new URL(window.location.href); u.searchParams.set('fx', v); window.location.href = u.href; });
      }
    });
    if (PIXEL) {
      const rebuild = () => instances.forEach((px) => { if (px.built || px.img.naturalWidth) { px.build(); px.render(); } });
      const actions = {
        replay: () => DP.Pixel.replay(),
        page: () => Cover.play(1, { onComplete: () => Cover.play(0, { delay: 0.15 }) })
      };
      DP.createTuner({
        id: 'pixel', title: 'Pixel effect', config: CONFIG, apply: rebuild,
        build(f, apply) {
          const i = f.addFolder('Image reveal');
          const styleCtrl = i.add(CONFIG, 'imageStyle', { 'Mosaic — blocks then sharpen': 'mosaic', 'Squares — cover, swap, clear': 'squares' }).name('Style');
          i.add(CONFIG, 'cols', 3, 40, 1).name('Blocks across').onChange(apply);
          i.add(CONFIG, 'order', ['random', 'bottom-up', 'top-down', 'left-right', 'center', 'diagonal']).name('Order').onChange(apply);
          i.add(CONFIG, 'jitter', 0, 1, 0.05).name('Order randomness').onChange(apply);
          const stepsCtrl = i.add(CONFIG, 'steps', 1, 6, 1).name('Sharpen steps').onChange(apply);
          const shareCtrl = i.add(CONFIG, 'blockShare', 0.2, 0.9, 0.05).name('Blocks share of time');
          const colorCtrl = i.addColor(CONFIG, 'squareColor').name('Square colour');
          i.add(CONFIG, 'duration', 0.2, 3, 0.05).name('Duration (s)');
          i.add(CONFIG, 'stagger', 0, 0.4, 0.01).name('Stagger (s)');
          i.add(CONFIG, 'ease', DP.EASES).name('Ease');
          i.add(actions, 'replay').name('▶ Replay reveals');
          const sync = () => {
            const m = CONFIG.imageStyle === 'mosaic';
            stepsCtrl.show(m); shareCtrl.show(m); colorCtrl.show(!m);
          };
          styleCtrl.onChange(() => { sync(); apply(); });
          sync();
          const pg = f.addFolder('Page transition');
          pg.add(CONFIG, 'pageCols', 6, 40, 1).name('Squares across');
          pg.addColor(CONFIG, 'pageColor').name('Colour');
          pg.add(CONFIG, 'pageDuration', 0.2, 2, 0.05).name('Duration (s)');
          pg.add(CONFIG, 'pageEase', DP.EASES).name('Ease');
          pg.add(actions, 'page').name('▶ Test transition');
        }
      });
    }
  }
})();
