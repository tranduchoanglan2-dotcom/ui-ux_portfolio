/* ==========================================================================
   project.js — project detail page
   Arrives seamlessly from the homepage "See detail" expand transition.
   Projects with a Figma case study (assets/js/case-studies.js) render it as
   stacked, lazy-loaded image slices; the others keep the placeholder template.
   Locked projects (lock.js): the dialog comes up over the hero and the case
   study is only built after the right password.
   ========================================================================== */
(() => {
  const { gsap, Cursor } = window.DP;
  const DP = window.DP;
  const list = window.PROJECTS || [];
  const p = window.__PROJECT || list[0];
  if (!p) return;
  const Lock = DP.Lock;
  const locked = !!(Lock && Lock.isLocked(p));

  /* ---------- Settings (panel G › "Project · case study") ---------- */
  const CONFIG = {
    caseStudy: true,        // false = placeholder template for every project (reloads)
    reveal: 'none',         // slice entrance (original version): 'rise' | 'fade' | 'none'
                            // 'none' since 14/12 — a moving slice showed the cut between two slices
    pixelReveal: true,      // Pixel version: each slice resolves from blocks (independent of 'reveal')
    riseDistance: 64,       // design px the slice content travels up
    duration: 1.2,          // s
    ease: 'custom-our',
    start: 92,              // a slice enters when its top reaches this % of the viewport
    maxWidth: 0,            // px; 0 = full width (the Figma frames are 1920 wide)
    headerInk: true         // logo turns light while it sits over a dark slice
  };

  const caseEl = document.getElementById('p-case');
  const header = document.querySelector('.header');
  const luminance = (hex) => {
    const h = (hex || '#ffffff').replace('#', '');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const sizesAttr = () => (CONFIG.maxWidth > 0 ? `(min-width: ${CONFIG.maxWidth}px) ${CONFIG.maxWidth}px, 100vw` : '100vw');
  const applyCase = () => {
    if (!caseEl) return;
    caseEl.style.setProperty('--case-max', CONFIG.maxWidth > 0 ? `${CONFIG.maxWidth}px` : 'none');
    const sizes = sizesAttr();
    caseEl.querySelectorAll('source, img').forEach((el) => { el.sizes = sizes; });
    if (!CONFIG.headerInk) header.classList.remove('on-dark');
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };
  const entrances = [];   // replay helpers for the panel

  if (DP.createTuner) {
    DP.createTuner({
      id: 'project-case',
      title: 'Project · case study',
      config: CONFIG,
      apply: applyCase,
      build(f, apply) {
        f.add(CONFIG, 'caseStudy').name('Figma case study (reloads)')
          .onChange(() => setTimeout(() => window.location.reload(), 80));
        const e = f.addFolder('Slice entrance');
        e.add(CONFIG, 'reveal', { 'None (seamless)': 'none', 'Rise': 'rise', 'Fade': 'fade' }).name('Style (original, reload)');
        e.add(CONFIG, 'pixelReveal').name('Pixel version: blocks → sharp');
        e.add(CONFIG, 'riseDistance', 0, 240, 1).name('Rise distance (px)');
        e.add(CONFIG, 'duration', 0.2, 3, 0.05).name('Duration (s)');
        e.add(CONFIG, 'ease', DP.EASES).name('Ease');
        e.add(CONFIG, 'start', 50, 100, 1).name('Start at (% of viewport)');
        e.add({ replay: () => entrances.forEach((fn) => fn(true)) }, 'replay').name('▶ Replay (slices on screen)');
        const l = f.addFolder('Layout');
        l.add(CONFIG, 'maxWidth', 0, 2880, 10).name('Max width (px, 0 = full)').onChange(apply);
        l.add(CONFIG, 'headerInk').name('Light logo over dark slices').onChange(apply);
      }
    });
  }

  /* ---------- Case study (Figma) or placeholder template ---------- */
  const cs = window.CASE_STUDIES;
  const custom = p.gallery?.length ? {
    slices: p.gallery.map((src, i) => ({ src, bg: '#ffffff', alt: p.title + ' ' + (i + 1) }))
  } : null;
  const study = CONFIG.caseStudy && (custom || (cs?.studies && Object.hasOwn(cs.studies, p.id) && cs.studies[p.id]));
  const template = document.querySelector('.p-template');
  let slices = [];
  function buildCase() {
    if (template) template.remove();          // its images never load
    const dir = `assets/case/${p.id}/`;
    const widths = study.widths || cs?.widths;   // Parakeet stops at 1920 (its source size)
    const set = (n, ext) => widths.map((w) => `${dir}${n}-${w}.${ext} ${w}w`).join(', ');
    const sizes = sizesAttr();
    const fallbackW = custom ? null : widths.includes(1440) ? 1440 : widths[0];
    const frag = document.createDocumentFragment();
    study.slices.forEach((s, i) => {
      const n = String(i + 1).padStart(2, '0');
      const fig = document.createElement('figure');
      fig.className = 'p-slice';
      fig.style.setProperty('--bg', s.bg);
      fig.dataset.dark = luminance(s.bg) < 0.2 ? '1' : '';
      if (s.src) {
        const img = new Image();
        img.loading = i ? 'lazy' : 'eager';
        img.src = s.src;
        img.addEventListener('load', () => window.ScrollTrigger?.refresh());
        fig.appendChild(img);
      } else fig.innerHTML = `<picture><source type="image/avif" srcset="${set(n, 'avif')}" sizes="${sizes}">`
        + `<img src="${dir}${n}-${fallbackW}.webp" srcset="${set(n, 'webp')}" sizes="${sizes}" `
        + `width="${study.w}" height="${s.h}" loading="lazy" decoding="async" alt=""></picture>`;
      fig.querySelector('img').alt = s.alt;   // property, so quotes in the copy need no escaping
      frag.appendChild(fig);
    });
    caseEl.appendChild(frag);
    caseEl.hidden = false;
    document.body.classList.add('has-case');
    slices = [...caseEl.children];
    applyCase();
  }
  if (study && caseEl) {
    if (!locked) buildCase();
    else if (template) template.remove();     // locked: no slice is requested before the password
  } else if (caseEl) {
    caseEl.remove();
  }
  function unlockPage() {
    if (!study || !caseEl || slices.length) return;
    buildCase();
    if (window.ScrollTrigger) { sliceEntrances(); ScrollTrigger.refresh(); }
  }

  /* ---------- Fill content ---------- */
  const idx = list.indexOf(p);
  const next = list[(idx + 1) % list.length];
  const fields = { ...p, nextTitle: next.title, nextImage: next.image };
  document.querySelectorAll('[data-field]').forEach((el) => {
    const v = fields[el.dataset.field];
    if (v != null) el.textContent = v;
  });
  document.querySelectorAll('[data-field-src]').forEach((img) => {
    const v = fields[img.dataset.fieldSrc];
    if (v) img.src = v;
  });
  const nextLink = document.querySelector('.p-next');
  if (nextLink) nextLink.href = `project.html?p=${encodeURIComponent(next.id)}`;

  const hero = document.querySelector('.p-hero');
  const heroMedia = document.querySelector('.p-hero__media');
  const heroImg = heroMedia.querySelector('img');
  const title = document.querySelector('.p-hero__title');
  const bar = document.querySelector('.p-hero__bar');
  const meta = document.querySelectorAll('.p-hero__meta .mask > *');
  const navBtns = document.querySelectorAll('.nav .btn, .menu-toggle');
  const logoMark = document.querySelector('.header .logo__mark');
  const logoWord = document.querySelector('.header .logo .mask > *');
  const logoBar = document.querySelector('.header .logo__bar');

  // Logo ink over the hero: dark on light covers, light on dark covers
  if (luminance(p.color) > 0.4) header.classList.add('on-light');

  window.scrollTo(0, 0);
  const lenis = DP.initLenis();
  if (lenis) lenis.stop();

  // Header: hide while reading down, come back on scroll up
  let lastY = 0; let hidden = false;
  const onScroll = (y) => {
    const goingDown = y > lastY + 2;
    const goingUp = y < lastY - 2;
    if (goingDown && y > window.innerHeight * 0.6 && !hidden) {
      hidden = true; gsap.to(header, { yPercent: -110, duration: 0.6, ease: 'power2.inOut', overwrite: 'auto' });
    } else if ((goingUp || y < 40) && hidden) {
      hidden = false; gsap.to(header, { yPercent: 0, duration: 0.7, ease: 'custom-our', overwrite: 'auto' });
    }
    if (goingDown || goingUp) lastY = y;
  };
  if (lenis) lenis.on('scroll', (l) => onScroll(l.scroll));
  else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });

  /* ---------- Cursor labels via [data-cursor] ---------- */
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-cursor]');
    Cursor.set(t ? t.dataset.cursor : 'default');
  });

  DP.fontsReady().then(() => {
    const split = DP.splitLines(title);

    /* ---------- Scroll behaviour ---------- */
    if (window.ScrollTrigger) {
      gsap.to(heroImg, {
        yPercent: 16, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true }
      });
      ScrollTrigger.create({
        trigger: hero, start: 'bottom 60px',
        onEnter: () => header.classList.add('is-solid'),
        onLeaveBack: () => header.classList.remove('is-solid')
      });
      DP.scrollReveals(document);
      sliceEntrances();
    }

    /* ---------- Start poses ---------- */
    const shared = DP.introMode === 'shared';
    gsap.set(bar, { scaleX: 0 });
    gsap.set(meta, { yPercent: 108 });
    gsap.set(navBtns, { yPercent: -140 });
    gsap.set(logoMark, { scale: 0 });
    gsap.set(logoWord, { yPercent: 108 });
    gsap.set(logoBar, { scaleX: 0 });
    // Pixel version: the hero resolves from big blocks (not after the image-expand hand-off)
    const heroPixel = !shared && DP.Pixel && DP.Pixel.enabled
      ? DP.Pixel.image(heroImg, { host: heroMedia, cols: Math.max(DP.Pixel.config.cols, DP.Pixel.config.pageCols) })
      : null;
    if (!shared && !heroPixel) {
      gsap.set(heroMedia, { yPercent: 100 });
      gsap.set(heroImg, { scale: 1.25 });
    }
    DP.markReady();

    DP.runPreloader([heroImg]).then((fromPreloader) => {
      const tl = gsap.timeline({
        defaults: { ease: 'custom-our' },
        onComplete: () => { if (lenis && !(Lock && Lock.isOpen)) lenis.start(); Cursor.enable(); }
      });
      let t0 = 0.05;
      if (!shared) {
        t0 = fromPreloader ? 0.3 : 0.05;
        if (heroPixel) tl.add(() => heroPixel.to(1, { duration: DP.Pixel.config.duration * 1.3 }), t0);
        else {
          tl.to(heroMedia, { yPercent: 0, duration: 1.3, ease: fromPreloader ? 'hero2' : 'custom-our' }, t0)
            .to(heroImg, { scale: 1, duration: 1.8 }, t0);
        }
        t0 += 0.45;
      }
      tl.to(logoMark, { scale: 1, duration: 0.8 }, t0)
        .to(logoWord, { yPercent: 0, duration: 1 }, t0 + 0.05)
        .to(logoBar, { scaleX: 1, duration: 0.6 }, t0 + 0.55)
        .to(navBtns, { yPercent: 0, duration: 1, stagger: 0.06 }, t0 + 0.05)
        .to(bar, { scaleX: 1, duration: 0.8 }, t0 + 0.1)
        .add(DP.revealLines(split), t0 + 0.15)
        .to(meta, { yPercent: 0, duration: 1, stagger: 0.1 }, t0 + 0.3);
      // locked: the dialog comes up over the hero ("Back to works", or the password)
      if (locked) tl.add(() => Lock.open(p, { page: true, onUnlock: unlockPage }), t0 + 0.5);
    });
  });

  /* ---------- Case-study slices: entrance + header ink ---------- */
  function sliceEntrances() {
    if (!slices.length) return;
    const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : Promise.race([
      new Promise((res) => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); }),
      new Promise((res) => setTimeout(res, 2500))     // slow network: show the colour block, image pops in later
    ]));
    const pixel = DP.Pixel && DP.Pixel.enabled;

    slices.forEach((fig) => {
      const img = fig.querySelector('img');

      // Logo ink: light while the header sits over a dark slice
      ScrollTrigger.create({
        trigger: fig, start: 'top 48px', end: 'bottom 48px',
        onToggle: (self) => {
          if (self.isActive) header.classList.toggle('on-dark', CONFIG.headerInk && fig.dataset.dark === '1');
        }
      });

      if (DP.REDUCED || (pixel ? !CONFIG.pixelReveal : CONFIG.reveal === 'none')) return;
      let done = false;
      const play = (replay) => {
        if (replay) {
          const r = fig.getBoundingClientRect();
          if (r.bottom < 0 || r.top > window.innerHeight) return;
        }
        done = true;
        if (pixel) {
          // Pixel version: blocks → sharp; the canvas is created only now and removed after
          const px = DP.Pixel.image(img, { host: fig });
          px.to(1, { onComplete: () => px.destroy() });
          return;
        }
        if (replay) gsap.set(img, CONFIG.reveal === 'rise' ? { y: CONFIG.riseDistance * DP.u(), opacity: 0 } : { opacity: 0 });
        loaded(img).then(() => gsap.to(img, {
          y: 0, opacity: 1, duration: CONFIG.duration, ease: CONFIG.ease, overwrite: 'auto',
          clearProps: 'transform,opacity'
        }));
      };
      if (pixel) img.style.visibility = 'hidden';
      else gsap.set(img, CONFIG.reveal === 'rise' ? { y: CONFIG.riseDistance * DP.u(), opacity: 0 } : { opacity: 0 });
      ScrollTrigger.create({
        trigger: fig, start: () => `top ${CONFIG.start}%`, once: true,
        onEnter: () => { if (!done) play(false); }
      });
      entrances.push(play);
    });

    // Back on the light page below the study
    ScrollTrigger.create({
      trigger: caseEl, start: 'top 48px', end: 'bottom 48px',
      onLeave: () => header.classList.remove('on-dark'),
      onLeaveBack: () => header.classList.remove('on-dark')
    });
  }
})();
