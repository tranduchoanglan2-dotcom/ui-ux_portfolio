/* ==========================================================================
   about.js — About page (Figma "About" 3265:50794)
   • Minimap, like a code editor's (VS Code): a live, scaled-down copy of the
     right column sits in the sticky box on the left, and a translucent slider
     marks the part of the page that is on screen.
       – drag the slider → the page scrolls. The slider stays under the
         pointer; the page glides after it (CONFIG.dragDuration, 0 = 1:1)
       – click anywhere in the minimap → the slider centres on that point and
         the page glides there; keep the button down to drag on from there
       – slider position = scroll progress, as in an editor. When the copy is
         taller than the box (short windows) the copy scrolls inside the box
         too, so the slider always sits on what is on screen
   • Reveals in the noho language: masked lines, rules draw in, dots pop.
   Live tuning: press G.
   ========================================================================== */
(() => {
  const { gsap, Cursor } = window.DP;
  const DP = window.DP;
  const html = document.documentElement;

  const doc = document.querySelector('.ab-doc');
  const mm = document.querySelector('.mm');
  const box = mm.querySelector('.mm__box');
  const view = mm.querySelector('.mm__view');
  const holder = mm.querySelector('.mm__doc');
  const slider = mm.querySelector('.mm__slider');

  const CONFIG = {
    stickyTop: 182,            // design px from the window top to the minimap (Figma: 182)
    bottomGap: 50,             // design px kept free under the box when the window is short
    sliderMode: 'always',      // 'always' | 'hover' (VS Code's default is hover)
    sliderAlpha: 0.07,         // slider tint = black at this opacity
    sliderHoverAlpha: 0.11,
    sliderDragAlpha: 0.16,
    sliderRadius: 8,           // design px
    sliderInset: 8,            // design px between the slider and the box sides
    sliderSize: 0.75,          // slider height = the visible part × this (1 = exact, like VS Code); 0.75 since 14/12
    size: 1,                   // whole minimap (box, miniature) scale
    clickDuration: 0.9,        // click in the minimap → the page glides there
    clickEase: 'custom-our',
    dragDuration: 0.5,         // the page catches up with a dragged slider (0 = locked 1:1, like VS Code)
    dragEase: 'expo.out',
    introDuration: 1.4         // the minimap unrolls top → bottom on load
  };
  const dur = (v) => (DP.REDUCED ? 0 : v);

  /* ---------- Minimap: copy the column before any reveal pose is set ---------- */
  const copy = doc.cloneNode(true);
  copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  copy.querySelectorAll('[data-reveal]').forEach((n) => n.removeAttribute('data-reveal'));
  copy.querySelectorAll('[data-avatar-reveal]').forEach((n) => n.removeAttribute('data-avatar-reveal'));   // the miniature keeps the pixel art
  copy.setAttribute('inert', '');
  holder.appendChild(copy);

  const on = () => getComputedStyle(mm).display !== 'none';       // hidden below 1024px
  const uw = () => (window.innerWidth < 768 ? 1 : DP.clamp(window.innerWidth / 1440, 0.62, 1.6));
  const M = { s: 1, miniH: 0, viewH: 0, sliderH: 0, pad: 0, border: 1, off: null, y: null };

  const con = document.querySelector('.con');                    // the console under the column is not in the miniature
  const limit = () => (DP.lenis ? DP.lenis.limit : Math.max(0, document.documentElement.scrollHeight - window.innerHeight)) - (con ? con.offsetHeight : 0);
  function progress() {
    const max = limit();
    if (max <= 0) return 0;
    return DP.clamp((DP.lenis ? DP.lenis.scroll : window.scrollY) / max, 0, 1);
  }

  let pin = null;              // while dragging, the slider follows the pointer, not the scroll
  let pinTimer = 0;
  function render() {
    if (!M.viewH) return;
    const p = pin !== null ? pin : progress();
    const off = (M.miniH - M.viewH) * p;                       // copy scrolls when taller than the box
    const y = M.pad + (M.viewH - M.sliderH) * p;
    if (off !== M.off) { M.off = off; copy.style.transform = `translate(0px, ${-off}px) scale(${M.s})`; }
    if (y !== M.y) { M.y = y; slider.style.transform = `translate3d(0px, ${y}px, 0px)`; }
  }

  function measure() {
    if (!on()) { M.viewH = 0; return; }
    const dw = doc.offsetWidth;
    if (!dw) return;
    copy.style.width = `${dw}px`;
    M.s = view.clientWidth / dw;                               // Figma: 159 / 850
    M.miniH = copy.offsetHeight * M.s;
    const cs = getComputedStyle(box);
    M.pad = parseFloat(cs.paddingTop) || 0;
    M.border = parseFloat(cs.borderTopWidth) || 0;
    const room = window.innerHeight - (CONFIG.stickyTop + CONFIG.bottomGap) * uw() - 2 * (M.pad + M.border);
    M.viewH = Math.max(60, Math.min(M.miniH, room));
    view.style.height = `${M.viewH}px`;
    M.sliderH = DP.clamp(window.innerHeight * M.s * CONFIG.sliderSize, 16, M.viewH);
    slider.style.height = `${M.sliderH}px`;
    M.off = null; M.y = null;
    render();
  }

  /* ---------- Minimap: click + drag ---------- */
  function scrollToY(y, duration, ease) {
    const l = DP.lenis;
    if (!l) { window.scrollTo(0, y); return; }
    if (!duration || DP.REDUCED) l.scrollTo(y, { immediate: true, force: true });
    else l.scrollTo(y, { duration, easing: gsap.parseEase(ease) || gsap.parseEase('expo.out'), force: true });
  }

  let drag = null;
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !M.viewH) return;
    e.preventDefault();
    const r = box.getBoundingClientRect();
    const local = e.clientY - r.top - M.border - M.pad;       // y inside the miniature window
    const travel = M.viewH - M.sliderH;
    const max = limit();
    let p0 = pin !== null ? pin : progress();
    if (e.target !== slider) {
      // VS Code: the slider centres on the click, then dragging carries on from there
      p0 = travel > 0 ? DP.clamp((local - M.sliderH / 2) / travel, 0, 1) : 0;
      pin = null; clearTimeout(pinTimer);
      scrollToY(p0 * max, CONFIG.clickDuration, CONFIG.clickEase);
    }
    drag = { id: e.pointerId, y0: e.clientY, p0, travel, max, moved: false };
    try { box.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    box.classList.add('is-dragging');
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0;
    if (!drag.moved) {
      if (Math.abs(dy) < 3) return;
      drag.moved = true;
      html.classList.add('mm-dragging');
    }
    const p = drag.travel > 0 ? DP.clamp(drag.p0 + dy / drag.travel, 0, 1) : 0;
    if (CONFIG.dragDuration > 0 && !DP.REDUCED) { pin = p; clearTimeout(pinTimer); render(); }
    scrollToY(p * drag.max, CONFIG.dragDuration, CONFIG.dragEase);
  });
  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag = null;
    box.classList.remove('is-dragging');
    html.classList.remove('mm-dragging');
    if (pin !== null) {          // let the page land, then hand the slider back to the scroll
      clearTimeout(pinTimer);
      pinTimer = setTimeout(() => { pin = null; render(); }, CONFIG.dragDuration * 1000 + 120);
    }
  };
  box.addEventListener('pointerup', endDrag);
  box.addEventListener('pointercancel', endDrag);
  box.addEventListener('lostpointercapture', endDrag);

  /* ---------- Live tuning (press G) ---------- */
  function apply() {
    const st = mm.style;
    st.setProperty('--mm-top', CONFIG.stickyTop);
    st.setProperty('--mm-a', CONFIG.sliderAlpha);
    st.setProperty('--mm-a-hover', CONFIG.sliderHoverAlpha);
    st.setProperty('--mm-a-drag', CONFIG.sliderDragAlpha);
    st.setProperty('--mm-radius', CONFIG.sliderRadius);
    st.setProperty('--mm-inset', CONFIG.sliderInset);
    st.setProperty('--mm-k', CONFIG.size);
    mm.dataset.slider = CONFIG.sliderMode;
    measure();
  }
  apply();
  if (DP.createTuner) {
    DP.createTuner({
      id: 'about-minimap',
      title: 'About · minimap',
      config: CONFIG,
      apply,
      build(gui, applyNow) {
        const l = gui.addFolder('Layout');
        l.add(CONFIG, 'stickyTop', 40, 260, 1).name('Top offset (px)').onChange(applyNow);
        l.add(CONFIG, 'bottomGap', 0, 160, 1).name('Bottom gap (px)').onChange(applyNow);
        l.add(CONFIG, 'size', 0.5, 1.2, 0.01).name('Minimap size').onChange(applyNow);
        const s = gui.addFolder('Slider');
        s.add(CONFIG, 'sliderMode', { 'Always visible': 'always', 'On hover (VS Code)': 'hover' }).name('Show').onChange(applyNow);
        s.add(CONFIG, 'sliderSize', 0.4, 1, 0.01).name('Size (1 = visible part)').onChange(applyNow);
        s.add(CONFIG, 'sliderAlpha', 0, 0.4, 0.01).name('Tint').onChange(applyNow);
        s.add(CONFIG, 'sliderHoverAlpha', 0, 0.4, 0.01).name('Tint · hover').onChange(applyNow);
        s.add(CONFIG, 'sliderDragAlpha', 0, 0.5, 0.01).name('Tint · dragging').onChange(applyNow);
        s.add(CONFIG, 'sliderRadius', 0, 24, 1).name('Radius (px)').onChange(applyNow);
        s.add(CONFIG, 'sliderInset', 0, 24, 1).name('Side inset (px)').onChange(applyNow);
        const m = gui.addFolder('Scrolling');
        m.add(CONFIG, 'clickDuration', 0, 2, 0.05).name('Click → glide (s)');
        m.add(CONFIG, 'clickEase', DP.EASES).name('Click ease');
        m.add(CONFIG, 'dragDuration', 0, 1.5, 0.05).name('Drag catch-up (s, 0 = 1:1)');
        m.add(CONFIG, 'dragEase', DP.EASES).name('Drag ease');
        const i = gui.addFolder('Intro');
        i.add(CONFIG, 'introDuration', 0, 3, 0.05).name('Minimap unroll (s)');
        i.close();
      }
    });
  }

  /* ---------- Back to top ---------- */
  const top = document.querySelector('.ab-foot__top');
  if (top) top.addEventListener('click', (e) => { e.preventDefault(); scrollToY(0, 1.6, 'custom-popup'); });

  /* ---------- Cursor: plain dot ---------- */
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-cursor]');
    Cursor.set(t ? t.dataset.cursor : 'default');
  });

  /* ---------- Scroll wiring ---------- */
  window.scrollTo(0, 0);
  const lenis = DP.initLenis();
  if (lenis) { lenis.stop(); lenis.on('scroll', render); } else window.addEventListener('scroll', render, { passive: true });
  DP.autoHideHeader(lenis);
  window.addEventListener('resize', measure);
  if (window.ResizeObserver) new ResizeObserver(() => measure()).observe(doc);   // fonts, line re-wraps

  /* ---------- Intro + scroll reveals ---------- */
  const navBtns = document.querySelectorAll('.nav .btn, .menu-toggle');
  const logoMark = document.querySelector('.header .logo__mark');
  const logoWord = document.querySelector('.header .logo .mask > *');
  const logoBar = document.querySelector('.header .logo__bar');
  // pixel-art avatar (avatar.js) or the old lilac placeholder: either rises in its frame
  const avatar = doc.querySelector('.ab-avatar .avatar__inner, .ab-avatar__fill');
  const avatarImg = doc.querySelector('.ab-avatar .avatar__px');
  const lineEls = [...doc.querySelectorAll('[data-reveal="lines"]')];
  const rules = [...doc.querySelectorAll('.ab-rule')];
  const dots = [...doc.querySelectorAll('.ab-cert__dot')];
  const tagRows = [...doc.querySelectorAll('.ab-tags')];

  DP.fontsReady().then(() => {
    gsap.set(logoWord, { yPercent: 108 });
    gsap.set(logoBar, { scaleX: 0 });
    gsap.set(logoMark, { scale: 0 });
    gsap.set(navBtns, { yPercent: -140 });
    gsap.set(avatar, { yPercent: 100 });
    const splits = lineEls.map((el) => DP.splitLines(el));
    gsap.set(rules, { scaleX: 0 });
    gsap.set(dots, { scale: 0 });
    tagRows.forEach((row) => gsap.set(row.children, { y: 16, autoAlpha: 0 }));
    gsap.set(box, { clipPath: 'inset(0% 0% 100% 0%)' });
    measure();
    DP.markReady();

    DP.runPreloader(avatarImg ? [avatarImg] : []).then((fromPreloader) => {
      const t0 = fromPreloader ? 0.35 : 0.05;
      const tl = gsap.timeline({
        defaults: { ease: 'custom-our' },
        onComplete: () => { if (lenis) lenis.start(); Cursor.enable(); }
      });
      if (fromPreloader) tl.from('.about', { y: () => window.innerHeight * 0.319, duration: 1.3, ease: 'hero2' }, 0);
      // trigger positions were measured mid-intro: re-measure once the page has settled
      if (window.ScrollTrigger) tl.add(() => ScrollTrigger.refresh(), fromPreloader ? 1.35 : 0.1);
      tl.to(logoMark, { scale: 1, duration: dur(0.8) }, t0)
        .to(logoWord, { yPercent: 0, duration: dur(1) }, t0 + 0.05)
        .to(logoBar, { scaleX: 1, duration: dur(0.6) }, t0 + 0.55)
        .to(navBtns, { yPercent: 0, duration: dur(1), stagger: 0.06 }, t0 + 0.05)
        .to(avatar, { yPercent: 0, duration: dur(1.2) }, t0 + 0.1)
        .to(box, { clipPath: 'inset(0% 0% 0% 0%)', duration: dur(CONFIG.introDuration), clearProps: 'clipPath' }, t0 + 0.2);

      if (!window.ScrollTrigger) { splits.forEach((s) => DP.revealLines(s)); return; }
      // what is already on screen joins the intro in reading order; the rest waits for the scroll
      let k = 0;
      const delayFor = (el) => (el.getBoundingClientRect().top < window.innerHeight * 0.9 ? t0 + 0.25 + 0.08 * k++ : 0);
      const onEnter = (trigger, start, fn) => {
        const d = delayFor(trigger);
        ScrollTrigger.create({ trigger, start, once: true, onEnter: () => fn(d) });
      };
      lineEls.forEach((el, i) => onEnter(el, 'top 90%', (d) => DP.revealLines(splits[i], { delay: d })));
      rules.forEach((rule) => onEnter(rule.parentElement, 'top 92%', (d) => gsap.to(rule, { scaleX: 1, duration: dur(1.2), ease: 'custom-our', delay: d })));
      dots.forEach((dot) => onEnter(dot.parentElement, 'top 90%', (d) => gsap.to(dot, { scale: 1, duration: dur(0.8), ease: 'custom-our', delay: d + 0.1 })));
      tagRows.forEach((row) => onEnter(row, 'top 94%', (d) => gsap.to(row.children, { y: 0, autoAlpha: 1, duration: dur(0.9), stagger: 0.06, ease: 'custom-our', delay: d + 0.15 })));
    });
  });
})();
