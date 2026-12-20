/* ==========================================================================
   core.js — shared motion system (eases, cursor, smooth scroll, line split,
   preloader, page transitions). Modelled on noho.ink's bundle:
   - eases "custom-our", "custom-popup", "preloader", "hero1", "hero2"
   - magnet cursor: quickTo x/y 0.4s power2.out, size/colour tween 0.4s
   - reveals: masked y 108% (text) / 100% (images) → 0, 1s, stagger .12
   - page leave: fade, then navigate
   ========================================================================== */
(() => {
  const { gsap } = window;
  const html = document.documentElement;

  gsap.registerPlugin(window.CustomEase);
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(window.SplitText);

  // Same curves as noho.ink
  CustomEase.create('custom-our', '0.17, 0.17, 0, 1');
  CustomEase.create('custom-popup', '0.6, 0, 0, 1');
  CustomEase.create('preloader', '0.5, 0, 0, 1');
  CustomEase.create('hero1', '0.64, 0, 0.47, 0.57');
  CustomEase.create('hero2', '0.16, 0.56, 0.44, 1');

  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // Language (i18n.js): swap the static copy before any script splits or measures it
  const I18N = window.I18N;
  const t = (s) => (I18N ? I18N.t(s) : s);
  if (I18N) I18N.translateDOM();
  html.classList.toggle('has-cursor', FINE);
  html.classList.toggle('is-touch', !FINE);

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /** Pixel version active? (pixel.js loads after core.js, so check lazily) */
  const pixelOn = () => html.classList.contains('fx-pixel') && !!(window.DP && window.DP.Pixel);
  /** 1 Figma px in CSS px (mirrors --u in style.css) */
  const u = () => (innerWidth < 768 ? 1 : clamp(Math.min(innerWidth / 1440, innerHeight / 982), 0.62, 1.6));

  const storage = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* noop */ } }
  };

  /* ------------------------------------------------------------------------
     Cursor
     ------------------------------------------------------------------------ */
  const Cursor = (() => {
    const el = document.querySelector('.cursor');
    const noop = () => {};
    if (!FINE || !el) return { set: noop, enable: noop, refresh: noop, setShape: noop, state: () => 'default' };

    const label = el.querySelector('.cursor__text');
    const STATES = {
      default: () => ({ size: Math.max(10, 14 * u()), bg: '#111111', color: '#F8F6F4', text: '' }),
      scale:   () => ({ size: 128 * u(), bg: '#FFFFFF', color: '#111111', text: t('Scale') }),
      detail:  () => ({ size: 140 * u(), bg: '#111111', color: '#F8F6F4', text: t('See detail') }),
      close:   () => ({ size: 104 * u(), bg: '#FFFFFF', color: '#111111', text: t('Close') }),
      view:    () => ({ size: 110 * u(), bg: '#111111', color: '#F8F6F4', text: t('View') }),
      hidden:  () => ({ size: 0, bg: '#111111', color: '#F8F6F4', text: '' })
    };

    gsap.set(el, { xPercent: -50, yPercent: -50, x: -100, y: -100 });
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power2.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power2.out' });

    let current = 'default';
    let enabled = false;
    let seen = false;
    let inside = true;
    // 'circle' (noho) | 'pill' — labelled states become a pill hugging the text,
    // same type as the black pills (html.cursor-pill › .cursor__text, --pill-fs).
    // Set per page (homepage: G › Home · slider › Cursor).
    let shape = 'circle';

    const show = () => { if (enabled && seen && inside) gsap.to(el, { opacity: 1, duration: 0.2, overwrite: 'auto' }); };
    const hide = () => gsap.to(el, { opacity: 0, duration: 0.2, overwrite: 'auto' });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (e.clientX === 0 && e.clientY === 0 && !e.movementX && !e.movementY) return; // synthetic load event
      if (!seen) { gsap.set(el, { x: e.clientX, y: e.clientY }); seen = true; show(); }
      xTo(e.clientX); yTo(e.clientY);
    }, { passive: true });
    html.addEventListener('mouseleave', () => { inside = false; hide(); });
    html.addEventListener('mouseenter', () => { inside = true; show(); });
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      gsap.timeline().to(el, { scale: 0.9, duration: 0.2 }).to(el, { scale: 1, duration: 0.2 });
    });

    const apply = (name, instant) => {
      const s = STATES[name]();
      let w = s.size; let h = s.size;
      if (s.text) label.textContent = s.text;
      if (s.text && shape === 'pill') {
        // label width ignores transforms; padding .8em 1em like .dp-pill
        const fs = parseFloat(getComputedStyle(label).fontSize) || 17;
        h = Math.round(fs * 2.4); w = Math.round(label.offsetWidth + fs * 2);
      }
      gsap.to(el, {
        width: w, height: h, backgroundColor: s.bg, color: s.color,
        duration: instant ? 0 : 0.4, ease: 'power1.out', overwrite: 'auto'
      });
      if (s.text) {
        gsap.to(label, { opacity: 1, duration: 0.2, overwrite: 'auto' });
      } else {
        gsap.to(label, { opacity: 0, duration: 0.15, overwrite: 'auto' });
      }
      html.classList.toggle('cursor-label', !!s.text);
    };

    return {
      set(name) { if (name === current || !STATES[name]) return; current = name; apply(name); },
      enable() { enabled = true; show(); },
      refresh() { apply(current, true); },
      setShape(v) {
        const next = v === 'pill' ? 'pill' : 'circle';
        if (next === shape) return;
        shape = next;
        html.classList.toggle('cursor-pill', shape === 'pill');
        apply(current);
      },
      state: () => current
    };
  })();
  window.addEventListener('resize', () => Cursor.refresh());

  /* ------------------------------------------------------------------------
     Smooth scroll (Lenis, like noho)
     ------------------------------------------------------------------------ */
  let lenis = null; let nativeScroll = false;
  function initLenis() {
    if (lenis) return lenis;
    if (!window.Lenis || REDUCED) {
      if (!nativeScroll) {
        nativeScroll = true;
        window.addEventListener('scroll', () => Scrollbar.update(window.scrollY, html.scrollHeight - innerHeight), { passive: true });
      }
      return lenis;
    }
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
    lenis.on('scroll', (l) => Scrollbar.update(l.scroll, l.limit));
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    return lenis;
  }

  /* ------------------------------------------------------------------------
     Scrollbar. The native bar disappeared while Lenis was stopped (intro,
     Let's talk: html.lenis-stopped → overflow clip) and came back after, so
     the page jumped sideways by its width. SITE.scrollbar (panel G › Site):
       overlay — native bar hidden; a thin bar fades in while scrolling (default)
       hidden  — no bar at all
       stable  — native bar with its gutter always reserved (no jump)
       native  — as before 14/12
     The CSS default (no data-sb yet) already hides the native bar on mouse
     devices, so the first paint never shows it.
     ------------------------------------------------------------------------ */
  const SITE = {
    scrollbar: 'overlay',
    pillSize: 17,      // design px, text of the black pills ("Click to copy", homepage hint); Figma 20
    pillGap: 10,       // design px from the cursor dot's centre to the pill's corner (was 18)
    logoMark: false,       // lilac square before "Dylān Portfolio" (removed 16/12, now the favicon)
    pillAlign: 'beside',   // 'beside' the dot (corner at pillGap) | 'center' — text centred on the pointer, the dot hides
    // Page transition (original version; Pixel keeps its squares):
    //   fade   — noho: the page fades out (until 15/12)
    //   sheets — like opening "Let's talk": lilac sheets, then a page-colour sheet slide in
    //            along the selected axis; the next page opens with them sliding away
    transition: 'sheets',
    ptDuration: 1.1,       // s per sheet (Let's talk: 1.1)
    ptStagger: 0.08,       // s between sheets
    ptEase: 'custom-popup',
    ptSheets: 2,           // lilac sheets ahead of the page-colour one (0–2)
    ptTint: 0.42,          // page darkening under the sheets (Let's talk backdrop)
    ptExit: 'up'           // left/right enter from right, down/up travel vertically through both pages
  };
  // first paint: the saved choice (createTuner merges it into SITE later, keeping SITE as the defaults)
  let sb0 = SITE.scrollbar;
  try {
    const saved = JSON.parse(localStorage.getItem('dp:tuner:site') || 'null');
    if (saved && saved.scrollbar) sb0 = saved.scrollbar;
  } catch (e) { /* private mode */ }
  html.dataset.sb = sb0;

  const Scrollbar = (() => {
    let el = null; let thumb = null; let timer = 0;
    function update(scroll, limit) {
      if (html.dataset.sb !== 'overlay' || !FINE) return;
      if (!el) {
        el = document.createElement('div');
        el.className = 'sb'; el.setAttribute('aria-hidden', 'true');
        el.innerHTML = '<div class="sb__thumb"></div>';
        document.body.appendChild(el);
        thumb = el.firstChild;
      }
      const vh = innerHeight;
      if (limit <= 1) { el.classList.remove('is-on'); return; }
      const h = Math.max(40, (vh * vh) / (limit + vh));
      thumb.style.height = `${h}px`;
      thumb.style.transform = `translate3d(0, ${(vh - h) * clamp(scroll / limit, 0, 1)}px, 0)`;
      el.classList.add('is-on');
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('is-on'), 900);
    }
    function set(mode) {
      html.dataset.sb = mode;
      if (el && mode !== 'overlay') el.classList.remove('is-on');
    }
    return { update, set };
  })();
  // Panel G section (tuner.js loads after core.js; page scripts have run by DOMContentLoaded)
  document.addEventListener('DOMContentLoaded', () => {
    if (!window.DP || !window.DP.createTuner) return;
    window.DP.createTuner({
      id: 'site',
      title: 'Site',
      config: SITE,
      apply: () => {
        Scrollbar.set(SITE.scrollbar);
        html.style.setProperty('--pill-fs', SITE.pillSize);
        html.classList.toggle('pill-center', SITE.pillAlign === 'center');
        html.classList.toggle('logo-mark', !!SITE.logoMark);
        Cursor.refresh();   // a pill-shaped cursor follows the pill text size
      },
      build(f, apply) {
        f.add(SITE, 'scrollbar', {
          'Thin, shows while scrolling': 'overlay', 'Hidden': 'hidden',
          'Native, space reserved': 'stable', 'Native (old, jumps)': 'native'
        }).name('Scrollbar').onChange(apply);
        f.add(SITE, 'logoMark').name('Logo square').onChange(apply);
        const p = f.addFolder('Pills (black, by the cursor)');
        p.add(SITE, 'pillAlign', { 'Beside the dot': 'beside', 'Centred on the cursor': 'center' }).name('Position').onChange(apply);
        p.add(SITE, 'pillSize', 12, 24, 0.5).name('Text (px)').onChange(apply);
        p.add(SITE, 'pillGap', 0, 40, 1).name('Distance (beside)').onChange(apply);
        const t = f.addFolder('Page transition');
        t.add(SITE, 'transition', { 'Fade (noho)': 'fade', 'Sheets (like Let’s talk)': 'sheets' }).name('Style');
        t.add(SITE, 'ptExit', {
          'Carry on to the left': 'left', 'Back to the right': 'right',
          'Top to bottom': 'down', 'Bottom to top': 'up'
        }).name('Sheet direction');
        t.add(SITE, 'ptSheets', 0, 2, 1).name('Lilac sheets');
        t.add(SITE, 'ptDuration', 0.3, 2.5, 0.05).name('Duration (s)');
        t.add(SITE, 'ptStagger', 0, 0.3, 0.01).name('Sheet stagger (s)');
        t.add(SITE, 'ptEase', window.DP.EASES).name('Ease');
        t.add(SITE, 'ptTint', 0, 0.9, 0.01).name('Page tint');
        t.add({ play: () => Sheets.preview() }, 'play').name('▶ Preview (no navigation)');
        t.close();
      }
    });
  });

  /** Header slides away while reading down, returns on scroll up */
  function autoHideHeader(l, threshold = 0.6) {
    const header = document.querySelector('.header');
    if (!header) return;
    let lastY = 0; let hidden = false;
    const onScroll = (y) => {
      const down = y > lastY + 2; const up = y < lastY - 2;
      if (down && y > window.innerHeight * threshold && !hidden && !html.classList.contains('menu-open')) {
        hidden = true; gsap.to(header, { yPercent: -110, duration: 0.6, ease: 'power2.inOut', overwrite: 'auto' });
      } else if ((up || y < 40) && hidden) {
        hidden = false; gsap.to(header, { yPercent: 0, duration: 0.7, ease: 'custom-our', overwrite: 'auto' });
      }
      if (down || up) lastY = y;
    };
    if (l) l.on('scroll', (x) => onScroll(x.scroll));
    else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });
  }

  /* ------------------------------------------------------------------------
     Line splitting (masked lines → y 108% → 0)
     ------------------------------------------------------------------------ */
  /* Line masks (.line-mask) clip with clip-path reaching LINE_PAD em above and
     below the line box (style.css), so descenders (g, y, p) and Vietnamese
     stacked accents are never cut — they were with a plain overflow: clip.
     A hidden line therefore waits that much lower: split.from is the yPercent
     that puts the whole line under the widened clip (≈150 instead of 108). */
  const LINE_PAD = 0.3;
  function lineFrom(el) {
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize) || 16;
    const lh = parseFloat(cs.lineHeight) || fs * 1.2;   // 'normal' → NaN
    return Math.ceil((100 * (lh + 2 * LINE_PAD * fs)) / lh) + 4;
  }
  function splitLines(el) {
    if (!el || !window.SplitText) return { lines: el ? [el] : [], from: 108, revert() {} };
    const copyButton = el.querySelector('button.ab-link');
    return SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      ignore: 'button.ab-link',
      aria: copyButton ? 'none' : 'auto',
      linesClass: 'line',
      autoSplit: true,
      onSplit(self) {
        // Auto-split rebuilds the HTML on resize. Preserve the bound control.
        if (copyButton && !el.contains(copyButton)) {
          el.querySelector('button.ab-link')?.replaceWith(copyButton);
        }
        self.from = lineFrom(el);
        if (el.dataset.revealed !== '1') gsap.set(self.lines, { yPercent: self.from });
      }
    });
  }
  /** Put split lines back under their masks (e.g. a panel that opens again) */
  function hideLines(split) {
    if (split && split.lines) gsap.set(split.lines, { yPercent: split.from || 108 });
  }

  function revealLines(split, vars = {}) {
    const el = split.elements ? split.elements[0] : null;
    if (el) el.dataset.revealed = '1';
    return gsap.to(split.lines, {
      yPercent: 0, duration: REDUCED ? 0 : 1, stagger: 0.12, ease: 'custom-our', ...vars
    });
  }

  /** Scroll-triggered reveals (noho addAppearanceByTrigger) */
  function scrollReveals(root = document) {
    if (!window.ScrollTrigger) return;
    root.querySelectorAll('[data-reveal="lines"]').forEach((el) => {
      const split = splitLines(el);
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: () => revealLines(split)
      });
    });
    root.querySelectorAll('[data-reveal="media"]').forEach((el) => {
      const img = el.querySelector('img');
      if (!img) return;
      if (pixelOn()) {                       // Pixel version: blocks → sharp
        const px = window.DP.Pixel.image(img, { host: el });
        ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => px.to(1) });
        return;
      }
      gsap.set(img, { yPercent: 100 });
      ScrollTrigger.create({
        trigger: el, start: 'top 92%', once: true,
        onEnter: () => gsap.to(img, { yPercent: 0, duration: REDUCED ? 0 : 1.2, ease: 'custom-our' })
      });
    });
    root.querySelectorAll('[data-reveal="fade"]').forEach((el) => {
      gsap.set(el, { y: 24, opacity: 0 });
      ScrollTrigger.create({
        trigger: el, start: 'top 92%', once: true,
        onEnter: () => gsap.to(el, { y: 0, opacity: 1, duration: REDUCED ? 0 : 1, ease: 'custom-our' })
      });
    });
  }

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function waitImages(imgs, timeout = 5000) {
    const list = [...imgs].filter(Boolean);
    const one = (img) => (img.complete && img.naturalWidth ? Promise.resolve()
      : new Promise((res) => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); }));
    return Promise.race([
      Promise.all(list.map(one)),
      new Promise((res) => setTimeout(res, timeout))
    ]);
  }
  const fontsReady = () => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve());

  /* ------------------------------------------------------------------------
     Intro mode — decided by the inline <head> script:
     is-intro (first visit: preloader) | is-return | is-shared (arrived via
     the image-expand transition)
     ------------------------------------------------------------------------ */
  const introMode = html.classList.contains('is-shared') ? 'shared'
    : html.classList.contains('is-intro') ? 'first' : 'return';
  storage.set('dp:visited', '1');
  storage.del('dp:shared');
  // left the last page under the "sheets" transition? (the <head> script covered this page: html.pt-in)
  const sheetsIn = html.classList.contains('pt-in');
  const arrivalDirection = storage.get('dp:pt');
  storage.del('dp:pt');

  /** Call once start poses are set: un-hides [data-intro] content.
      Pixel version: an arriving page starts covered and clears in pixels. */
  const markReady = () => {
    html.classList.add('is-ready');
    if (pixelOn() && introMode === 'return') window.DP.Pixel.arrive();
    else if (sheetsIn && introMode === 'return') {
      // About can be ready before the tuner restores its settings.
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', Sheets.arrive, { once: true });
      } else Sheets.arrive();
    }
  };

  /* ------------------------------------------------------------------------
     Preloader (first visit). Resolves when the curtain starts lifting.
     ------------------------------------------------------------------------ */
  function runPreloader(images) {
    const pre = document.querySelector('.preloader');
    if (!pre || introMode !== 'first') return Promise.resolve(false);
    const num = pre.querySelector('.preloader__num');
    const parts = pre.querySelectorAll('.mask > *');
    const counter = { v: 0 };
    const render = () => { num.textContent = String(Math.round(counter.v)).padStart(3, '0'); };

    if (REDUCED) { gsap.set(pre, { display: 'none' }); return Promise.resolve(false); }

    gsap.set(parts, { yPercent: 120 });
    pre.classList.add('is-primed');
    gsap.to(parts, { yPercent: 0, duration: 0.9, stagger: 0.08, ease: 'custom-our' });

    const loaded = Promise.all([waitImages(images, 6000), fontsReady()]);
    return new Promise((resolve) => {
      gsap.to(counter, {
        v: 82, duration: 1.3, ease: 'power2.inOut', onUpdate: render,
        onComplete: () => loaded.then(() => {
          gsap.to(counter, {
            v: 100, duration: 0.45, ease: 'power2.out', onUpdate: render,
            onComplete: () => {
              const tl = gsap.timeline({ onComplete: () => gsap.set(pre, { display: 'none' }) });
              tl.to(parts, { yPercent: -108, duration: 0.55, stagger: 0.04, ease: 'power2.in' });
              if (pixelOn()) tl.add(() => window.DP.Pixel.dissolve(pre), 0.4);   // panel breaks into pixels
              else tl.to(pre, { yPercent: -100, duration: 1.2, ease: 'preloader' }, 0.3);
              tl.add(() => resolve(true), 0.42);
            }
          });
        })
      });
    });
  }

  /* ------------------------------------------------------------------------
     Page transition "sheets" (SITE.transition = 'sheets', panel G › Site):
     the "Let's talk" opening applied to the whole screen. Lilac sheets, then a
     sheet in the page colour, slide in from the right over a darkening page;
     the next page starts under them (CSS cover html.pt-in) and they slide away.
     ------------------------------------------------------------------------ */
  const Sheets = (() => {
    const LILAC = ['#B3A4DA', '#CDC1EC'];   // Let's talk sheet colours
    let layer = null;
    function build() {
      if (layer) layer.remove();
      layer = document.createElement('div');
      layer.className = 'pt-sheets';
      layer.setAttribute('aria-hidden', 'true');
      const n = clamp(Math.round(SITE.ptSheets), 0, LILAC.length);
      layer.innerHTML = '<div class="pt-sheets__tint"></div>'
        + LILAC.slice(0, n).map((c) => `<div class="pt-sheet" style="background:${c}"></div>`).join('')
        + '<div class="pt-sheet pt-sheet--page"></div>';
      document.body.appendChild(layer);
      return { tint: layer.firstChild, sheets: [...layer.querySelectorAll('.pt-sheet')] };   // page-colour sheet last (on top)
    }
    const d = () => (REDUCED ? 0 : SITE.ptDuration);
    const gap = () => (REDUCED ? 0 : SITE.ptStagger);

    function offset(entering, dir = SITE.ptExit) {
      if (dir === 'down' || dir === 'up') {
        return { yPercent: (dir === 'down' ? 100 : -100) * (entering ? -1 : 1) };
      }
      return { xPercent: entering || dir === 'right' ? 100 : -100 };
    }

    function cover(onComplete) {
      const { tint, sheets } = build();
      gsap.set(sheets, offset(true));
      gsap.set(tint, { opacity: 0 });
      const tl = gsap.timeline({ onComplete });
      tl.to(tint, { opacity: SITE.ptTint, duration: d() * 0.8, ease: 'power2.out' }, 0);
      sheets.forEach((sh, i) => tl.to(sh, { xPercent: 0, yPercent: 0, duration: d(), ease: SITE.ptEase }, i * gap()));
      return tl;
    }
    /** start covered, then the page-colour sheet leaves first and the lilac ones trail it */
    function uncover(delay = 0.05, direction = SITE.ptExit) {
      const { tint, sheets } = build();
      const out = offset(false, direction);
      gsap.set(sheets, { xPercent: 0, yPercent: 0 });
      gsap.set(tint, { opacity: SITE.ptTint });
      html.classList.add('pt-arrived');   // the CSS cover hands over to the real sheets
      const tl = gsap.timeline({ delay, onComplete: () => { if (layer) { layer.remove(); layer = null; } } });
      sheets.slice().reverse().forEach((sh, i) => tl.to(sh, { ...out, duration: d(), ease: SITE.ptEase }, i * gap()));
      tl.to(tint, { opacity: 0, duration: d() * 0.9 + sheets.length * gap(), ease: 'power2.inOut' }, 0);
      return tl;
    }
    return {
      leave(href) {
        const direction = SITE.ptExit;
        cover(() => { storage.set('dp:pt', direction); window.location.href = href; });
        layer.style.pointerEvents = 'auto';   // no clicks while leaving
      },
      arrive: () => uncover(0.05, arrivalDirection === 'sheets' ? SITE.ptExit : arrivalDirection),
      /** panel G: play both halves on this page */
      preview() { cover(() => uncover(0.25)); }
    };
  })();

  /* ------------------------------------------------------------------------
     Page transitions
     ------------------------------------------------------------------------ */
  const Transition = {
    busy: false,

    /** noho-style leave: fade the page, then navigate */
    leave(href) {
      if (this.busy) return;
      this.busy = true;
      Cursor.set('hidden');
      if (pixelOn()) { window.DP.Pixel.leave(href); return; }   // Pixel version: squares cover the page
      if (SITE.transition === 'sheets') { Sheets.leave(href); return; }
      const fade = document.createElement('div');
      fade.className = 'pt-fade';
      document.body.appendChild(fade);
      gsap.to(fade, {
        opacity: 1, duration: REDUCED ? 0 : 0.45, ease: 'power2.inOut',
        onComplete: () => { window.location.href = href; }
      });
    },

    /** Expand to the destination hero size, including the shorter mobile crop. */
    expand({ href, media, src, color, fade = [], imgScale = 1 }) {
      if (this.busy) return;
      this.busy = true;
      Cursor.set('hidden');
      const r = media.getBoundingClientRect();
      const clone = document.createElement('div');
      clone.className = 'pt-clone';
      document.body.appendChild(clone);
      const heroHeight = clone.getBoundingClientRect().height;
      Object.assign(clone.style, {
        left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
        background: color || ''
      });
      const shadeEl = media.querySelector('.gallery__shade');
      const shadeFrom = shadeEl ? getComputedStyle(shadeEl).opacity : 0;
      clone.innerHTML = `<img src="${src}" alt=""><span class="gallery__shade"></span>`;
      gsap.set(media, { autoAlpha: 0 });

      const d = REDUCED ? 0 : 1.1;
      const tl = gsap.timeline({
        onComplete: () => { storage.set('dp:shared', '1'); window.location.href = href; }
      });
      tl.to(fade, { autoAlpha: 0, duration: REDUCED ? 0 : 0.45, ease: 'power2.out' }, 0)
        .to(clone, {
          left: 0, top: 0, width: window.innerWidth, height: heroHeight,
          duration: d, ease: 'custom-popup'
        }, 0.05)
        // end exactly like the project hero: image at scale 1, shade at 52%
        .fromTo(clone.querySelector('img'), { scale: imgScale }, { scale: 1, duration: d, ease: 'custom-popup' }, 0.05)
        .fromTo(clone.querySelector('.gallery__shade'), { opacity: shadeFrom }, { opacity: 0.52, duration: d, ease: 'power2.inOut' }, 0.05);
      return tl;
    }
  };

  // Intercept internal links for the fade transition
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.noTransition !== undefined) return;
    const raw = a.getAttribute('href');
    if (!raw || raw.startsWith('#') || /^(mailto|tel):/i.test(raw)) return;
    let url;
    try { url = new URL(raw, window.location.href); } catch (err) { return; }
    if (url.protocol !== window.location.protocol || url.host !== window.location.host) return;
    e.preventDefault();
    Transition.leave(url.href);
  });

  // Back/forward cache: never show a page frozen mid-transition
  window.addEventListener('pageshow', (e) => { if (e.persisted) window.location.reload(); });

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */
  (() => {
    const btn = document.querySelector('.menu-toggle');
    const menu = document.querySelector('.menu');
    if (!btn || !menu) return;
    const links = menu.querySelectorAll('.menu__link');
    let open = false;
    const toggle = (state = !open) => {
      open = state;
      html.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('span').textContent = t(open ? 'Close' : 'Menu');
      if (open) {
        gsap.set(menu, { visibility: 'visible' });
        gsap.fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'custom-popup' });
        gsap.fromTo(links, { yPercent: 108 }, { yPercent: 0, duration: 0.9, stagger: 0.07, ease: 'custom-our', delay: 0.25 });
      } else {
        gsap.to(menu, {
          clipPath: 'inset(0 0 100% 0)', duration: 0.6, ease: 'custom-popup',
          onComplete: () => gsap.set(menu, { visibility: 'hidden' })
        });
      }
    };
    btn.addEventListener('click', () => toggle());
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) toggle(false); });
  })();

  const pillsOn = new Set();
  window.DP = {
    gsap, REDUCED, FINE, touch: !FINE, u, clamp, storage,
    Cursor, Transition, initLenis, get lenis() { return lenis; }, autoHideHeader,
    splitLines, revealLines, hideLines, scrollReveals, waitImages, fontsReady,
    /** where a cursor pill's top-left corner goes for a pointer at x, y (kept on screen).
        SITE.pillAlign 'center': the pill's middle sits on the pointer. */
    pillAt(x, y, el) {
      const k = window.innerWidth < 768 ? 1 : u();
      const w = el ? el.offsetWidth : 0; const h = el ? el.offsetHeight : 0;
      const mid = SITE.pillAlign === 'center';
      return {
        x: clamp(mid ? x - w / 2 : x + SITE.pillGap * k, 8, window.innerWidth - w - 8),
        y: clamp(mid ? y - h / 2 : y + SITE.pillGap * k, 8, window.innerHeight - h - 8)
      };
    },
    /** a cursor pill shows / hides (html.pill-shown: a centred pill hides the dot under it) */
    pillShown(id, on) {
      if (on) pillsOn.add(id); else pillsOn.delete(id);
      html.classList.toggle('pill-shown', pillsOn.size > 0);
    },
    introMode, runPreloader, markReady
  };
})();
