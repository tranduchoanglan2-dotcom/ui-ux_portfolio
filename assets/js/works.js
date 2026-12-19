/* ==========================================================================
   works.js — Works page
   • Case studies: card grid (hover in CSS, image-expand transition on click)
   • Other projects: madeinevolve.com "Case studies" mechanics, read from
     their bundle and tuned to the noho motion language:
       – one "magnetic" highlight glides to the hovered row (0.45s expo.out)
       – preview images stack, each new one on top of the previous one:
           style "mask"  → the image stays put, a mask edge wipes across it
           style "slide" → the image itself rises into the frame from below
                           (same y 100% → 0 reveal as the rest of the site)
       – preview drifts with the mouse (±16px / ±12px, 0.7s power2.out)
       – everything closes when the pointer leaves the list
   Live tuning of the Other-projects motion: press G (tuner.js).
   ========================================================================== */
(() => {
  const { gsap, Cursor, Transition } = window.DP;
  const DP = window.DP;
  const escapeHTML = value => String(value ?? '').replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const projects = (window.PROJECTS || []).filter((p) => p.featured !== false);
  const others = window.OTHER_PROJECTS || [];
  const Lock = DP.Lock;   // lock.js: password / unavailable projects
  const lockBadge = (p) => (Lock ? Lock.badge(p) : '');
  const lockLabel = (p) => (Lock && Lock.label(p) ? `, ${Lock.label(p)}` : '');

  const header = document.querySelector('.header');
  const grid = document.querySelector('.w-grid');
  const list = document.querySelector('.others__list');
  const highlight = list.querySelector('.others__highlight');
  const preview = list.querySelector('.others__preview');

  const arrowSVG = '<svg viewBox="0 0 19 15" fill="none" aria-hidden="true"><path d="M0 7.5h17M11 1.2l6.3 6.3-6.3 6.3" stroke="currentColor" stroke-width="1.8"/></svg>';

  /* ---------- Render: cards ---------- */
  grid.innerHTML = projects.map((p) => `
    <a class="card" href="project.html?p=${encodeURIComponent(p.id)}" data-lock-own aria-label="${escapeHTML(p.title)} - ${escapeHTML(p.tags)}, ${escapeHTML(p.year)}${escapeHTML(lockLabel(p))}">
      <span class="card__media"><span class="card__reveal">
        <img class="card__img" src="${escapeHTML(p.image)}" alt="" loading="lazy" decoding="async">
      </span><span class="card__shade"></span></span>
      <span class="card__info">
        <span class="card__bar"></span>
        <span class="mask"><span class="card__title">${escapeHTML(p.title)}${lockBadge(p)}</span></span>
        <span class="mask"><span class="card__meta">${escapeHTML(p.tags)}, ${escapeHTML(p.year)}</span></span>
      </span>
      <span class="card__arrow">${arrowSVG}</span>
    </a>`).join('');
  const cards = [...grid.children];

  /* ---------- Render: other projects ---------- */
  const rowsHTML = others.map((o, i) => {
    const tag = o.url ? 'a' : 'div';
    const external = /^https?:\/\//i.test(o.url || '');   // live site → new tab, no page transition
    const href = o.url ? ` href="${escapeHTML(o.url)}"${external ? ' target="_blank" rel="noopener"' : ''}` : '';
    // each comma item stays on one line, so a wrap never splits "Non-profit" or "AI & Software"
    const services = String(o.services || '').split(/,\s*/).map((s) => `<span class="nw">${escapeHTML(s)}</span>`).join(', ');
    return `
    <${tag} class="orow others__grid" data-i="${i}"${href}>
      <span class="orow__thumb mask" aria-hidden="true"><span class="r"><img src="${escapeHTML(o.image)}" alt="" loading="lazy" decoding="async"></span></span>
      <span class="orow__cell c1"><span class="mask"><span class="r"><span class="n">${escapeHTML(o.name)}</span></span></span></span>
      <span class="orow__cell c2"><span class="mask"><span class="r"><span class="n">${escapeHTML(o.contribution)}</span></span></span></span>
      <span class="orow__cell c3"></span>
      <span class="orow__cell c4"><span class="mask"><span class="r"><span class="n">${services}</span></span></span></span>${o.url ? `
      <span class="orow__go mask" aria-hidden="true"><span class="r">↗</span></span>` : ''}
    </${tag}>`;
  }).join('');
  list.insertAdjacentHTML('beforeend', rowsHTML);
  const rows = [...list.querySelectorAll('.orow')];

  // eager on purpose: a lazy image inside a hidden layer would rise in empty on first hover
  preview.innerHTML = others.map((o) => `<div class="others__item"><img src="${escapeHTML(o.image)}" alt="" decoding="async" fetchpriority="low"></div>`).join('');
  const items = [...preview.children];

  /* ---------- Other projects: interaction (desktop pointer only) ---------- */
  const PIXEL = !!(DP.Pixel && DP.Pixel.enabled);
  const CONFIG = {
    revealStyle: PIXEL ? 'pixel' : 'mask',   // 'mask' | 'slide' | 'pixel' (pixel version only)
    maskDirection: 'up',        // mask edge travels: 'up' | 'down' | 'left' | 'right'
    maskShift: 12,              // mask: image drifts this % while uncovered (0 = still)
    revealDuration: 0.7,        // was 1s — snappier on hover
    revealEase: 'custom-our',   // noho image reveal
    revealFrom: 100,            // slide: start position, % of the frame below its mask
    revealScale: 1,             // image zoom-out during reveal (1 = off)
    hideDuration: 0.6,
    hideEase: 'power2.in',
    highlightDuration: 0.45,    // madeinevolve
    highlightEase: 'expo.out',  // madeinevolve
    dimOpacity: 0.3,            // Figma: other rows at 30%
    parallax: 0.08,             // madeinevolve: 8% of the distance from centre
    parallaxMaxX: 16,
    parallaxMaxY: 12,
    parallaxDuration: 0.7,
    // EXPERIMENT — preview follows the cursor up/down, inside the rows band.
    // Set followMouse: false (or untick it in the G panel) to go back to the
    // fixed Figma position with the madeinevolve drift.
    followMouse: true,
    followDuration: 0.6,
    followEase: 'power3.out',
    titleBar: false,            // lilac bar over the "o" of "Works" (Figma) — removed on request; tick in G to bring it back
    // Phones (<768px) have no hover, so the preview images never show there.
    // 'thumbs' (19/12): image thumbnail + name, role, services per row; 'list': text only (before 19/12)
    mobileLayout: 'thumbs'
  };
  const othersEl = document.querySelector('.others');
  const syncMobileLayout = () => othersEl.classList.toggle('others--thumbs', CONFIG.mobileLayout === 'thumbs');
  const syncTitleBar = () => {
    const bar = document.querySelector('.w-title__bar');
    if (bar) bar.style.display = CONFIG.titleBar ? '' : 'none';
  };
  const desktop = () => DP.FINE && window.innerWidth >= 768;
  let z = 10;
  let active = null;
  let highlightShown = false;

  const rowY = (row) => row.offsetTop + (row.offsetHeight - highlight.offsetHeight) / 2;
  const isShown = (el) => el.style.visibility === 'visible';
  const isMask = () => CONFIG.revealStyle === 'mask';
  const isPixel = () => PIXEL && CONFIG.revealStyle === 'pixel';
  // pixel style: one PixelImage per layer, created on first use
  const pix = items.map(() => null);
  const pixFor = (i) => pix[i] || (pix[i] = DP.Pixel.image(items[i].firstElementChild, { host: items[i] }));
  const dropPixels = () => pix.forEach((px, i) => { if (px) { px.destroy(); pix[i] = null; } });

  /* ---- mask style: progress 0 (covered) → 1 (open) drives clip-path ---- */
  const prog = items.map(() => ({ p: 0 }));
  function clipFor(k) {                       // k = covered fraction (1 → fully hidden)
    const v = `${(k * 100).toFixed(3)}%`;
    switch (CONFIG.maskDirection) {
      case 'down': return `inset(0% 0% ${v} 0%)`;
      case 'left': return `inset(0% 0% 0% ${v})`;
      case 'right': return `inset(0% ${v} 0% 0%)`;
      default: return `inset(${v} 0% 0% 0%)`;   // 'up': edge rises from the bottom
    }
  }
  function renderMask(i) {
    const k = 1 - prog[i].p;
    items[i].style.clipPath = clipFor(k);
    const shift = CONFIG.maskShift * k;        // image drifts in the edge's direction
    const img = items[i].firstElementChild;
    const d = CONFIG.maskDirection;
    gsap.set(img, {
      yPercent: d === 'up' ? shift : d === 'down' ? -shift : 0,
      xPercent: d === 'left' ? shift : d === 'right' ? -shift : 0
    });
  }

  /** put every layer back to its hidden pose for the current style */
  function resetItems() {
    if (!isPixel()) dropPixels();
    items.forEach((el, i) => {
      gsap.killTweensOf(el);
      gsap.killTweensOf(prog[i]);
      prog[i].p = 0;
      el.style.visibility = 'hidden';
      if (isPixel()) {
        el.style.clipPath = ''; gsap.set(el, { y: 0, yPercent: 0 }); gsap.set(el.firstElementChild, { xPercent: 0, yPercent: 0 });
        pixFor(i).set(0);
      } else if (isMask()) { gsap.set(el, { y: 0, yPercent: 0 }); renderMask(i); }
      else { el.style.clipPath = ''; gsap.set(el, { y: 0, yPercent: 100 }); gsap.set(el.firstElementChild, { xPercent: 0, yPercent: 0 }); }
    });
  }
  gsap.set(items, { zIndex: 1 });
  resetItems();

  // layers fully covered by a finished one go back to their hidden pose
  function retireBelow(it, myZ) {
    items.forEach((el, j) => {
      if (el === it || !isShown(el) || Number(gsap.getProperty(el, 'zIndex')) >= myZ) return;
      gsap.killTweensOf(el);
      gsap.killTweensOf(prog[j]);
      el.style.visibility = 'hidden';
      if (isPixel()) pixFor(j).set(0);
      else if (isMask()) { prog[j].p = 0; renderMask(j); } else gsap.set(el, { yPercent: 100 });
    });
  }

  function openPreview(i) {
    const it = items[i];
    if (!it) return;
    const d = DP.REDUCED ? 0 : CONFIG.revealDuration;
    let restart;
    if (isPixel()) {
      const px = pixFor(i);
      restart = !isShown(it) || px.p >= 0.999;
      if (restart) px.set(0);
    } else if (isMask()) {
      gsap.killTweensOf(prog[i]);
      // fully open but buried under a newer layer → wipe again; half-way → carry on
      restart = !isShown(it) || prog[i].p >= 0.999;
      if (restart) { prog[i].p = 0; renderMask(i); }
    } else {
      gsap.killTweensOf(it);
      restart = !isShown(it) || Number(gsap.getProperty(it, 'yPercent')) <= 0.5;
      if (restart) gsap.set(it, { yPercent: CONFIG.revealFrom });
    }
    z += 1;
    const myZ = z;
    gsap.set(it, { zIndex: myZ, visibility: 'visible' });
    if (restart && CONFIG.revealScale !== 1 && !isPixel()) {
      gsap.fromTo(it.firstElementChild, { scale: CONFIG.revealScale }, { scale: 1, duration: d * 1.4, ease: CONFIG.revealEase, overwrite: 'auto' });
    }
    if (isPixel()) {
      pixFor(i).to(1, { duration: d, ease: CONFIG.revealEase, onComplete: () => retireBelow(it, myZ) });
    } else if (isMask()) {
      gsap.to(prog[i], {
        p: 1, duration: d, ease: CONFIG.revealEase,
        onUpdate: () => renderMask(i), onComplete: () => retireBelow(it, myZ)
      });
    } else {
      gsap.to(it, { yPercent: 0, duration: d, ease: CONFIG.revealEase, onComplete: () => retireBelow(it, myZ) });
    }
  }

  function activate(row) {
    if (!desktop() || row === active) return;
    if (active) active.classList.remove('is-active');
    active = row;
    row.classList.add('is-active');
    list.classList.add('is-hovering');
    const y = rowY(row);
    if (!highlightShown) {
      gsap.set(highlight, { y });
      gsap.to(highlight, { autoAlpha: 1, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
      highlightShown = true;
    } else {
      gsap.to(highlight, { y, duration: CONFIG.highlightDuration, ease: CONFIG.highlightEase, overwrite: 'auto' });
    }
    openPreview(Number(row.dataset.i));
  }

  function deactivateAll() {
    if (active) active.classList.remove('is-active');
    active = null;
    highlightShown = false;
    list.classList.remove('is-hovering');
    gsap.to(highlight, { autoAlpha: 0, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
    // mask: the edge wipes back · slide: drop back under the mask (like the captions)
    const d = DP.REDUCED ? 0 : CONFIG.hideDuration;
    items.forEach((el, i) => {
      if (!isShown(el)) return;
      if (isPixel()) {                       // pixel: sharp → blocks → gone
        pixFor(i).to(0, { duration: d, ease: CONFIG.hideEase, onComplete: () => { el.style.visibility = 'hidden'; } });
      } else if (isMask()) {
        gsap.killTweensOf(prog[i]);
        gsap.to(prog[i], {
          p: 0, duration: d, ease: CONFIG.hideEase,
          onUpdate: () => renderMask(i), onComplete: () => { el.style.visibility = 'hidden'; }
        });
      } else {
        gsap.killTweensOf(el);
        gsap.to(el, { yPercent: 100, duration: d, ease: CONFIG.hideEase, onComplete: () => { el.style.visibility = 'hidden'; } });
      }
    });
  }

  rows.forEach((row) => {
    row.addEventListener('mouseenter', () => activate(row));
    row.addEventListener('focusin', () => activate(row));
  });
  list.addEventListener('mouseleave', deactivateAll);
  list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) deactivateAll(); });

  /* ---------- Preview position ----------
     x: madeinevolve drift (8% of the distance from centre, dead-zone 24px)
     y: drift too — or, with CONFIG.followMouse, the frame centres on the
        cursor, clamped to the band from the first row's top to the last
        row's bottom. Offsets are relative to the fixed Figma position, so
        turning the experiment off simply eases y back to 0. */
  let px; let py;
  const makeDrift = () => {
    px = gsap.quickTo(preview, 'x', { duration: CONFIG.parallaxDuration, ease: 'power2.out' });
    py = CONFIG.followMouse
      ? gsap.quickTo(preview, 'y', { duration: CONFIG.followDuration, ease: CONFIG.followEase })
      : gsap.quickTo(preview, 'y', { duration: CONFIG.parallaxDuration, ease: 'power2.out' });
  };
  const clamp = DP.clamp;
  let pointer = null;          // last cursor position while inside the list
  let snapNext = true;         // place the frame instantly on the next reveal
  let leftAt = 0;

  function followBand() {
    const first = rows[0]; const last = rows[rows.length - 1];
    const inset = (first.offsetHeight - highlight.offsetHeight) / 2;
    return { top: first.offsetTop + inset, bottom: last.offsetTop + last.offsetHeight - inset };
  }
  function followY(clientY) {
    const band = followBand();
    const h = preview.offsetHeight;
    const want = clientY - list.getBoundingClientRect().top - h / 2;
    return clamp(want, band.top, Math.max(band.top, band.bottom - h)) - preview.offsetTop;
  }
  function positionPreview(clientX, clientY) {
    if (!desktop()) return;
    const r = list.getBoundingClientRect();
    let dx = clientX - r.left - r.width / 2;
    if (Math.abs(dx) < 24) dx = 0;
    px(clamp(dx * CONFIG.parallax, -CONFIG.parallaxMaxX, CONFIG.parallaxMaxX));
    if (CONFIG.followMouse) {
      const y = followY(clientY);
      // first hover after the stack has fully closed: appear under the cursor, don't glide in
      const snap = snapNext && performance.now() - leftAt > CONFIG.hideDuration * 1000;
      if (snap) py(y, y); else py(y);
      snapNext = false;
    } else {
      let dy = clientY - r.top - r.height / 2;
      if (Math.abs(dy) < 24) dy = 0;
      py(clamp(dy * CONFIG.parallax, -CONFIG.parallaxMaxY, CONFIG.parallaxMaxY));
    }
  }
  list.addEventListener('mousemove', (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    positionPreview(e.clientX, e.clientY);
  });
  list.addEventListener('mouseleave', () => { pointer = null; snapNext = true; leftAt = performance.now(); });
  list.addEventListener('focusin', (e) => {            // keyboard: follow the focused row
    const row = e.target.closest('.orow');
    if (!row || pointer) return;
    const b = row.getBoundingClientRect(); const r = list.getBoundingClientRect();
    positionPreview(r.left + r.width / 2, b.top + b.height / 2);
  });
  // the list scrolls under a still cursor → keep the frame on it
  window.addEventListener('scroll', () => { if (pointer && active) positionPreview(pointer.x, pointer.y); }, { passive: true });
  window.addEventListener('resize', () => { if (active) gsap.set(highlight, { y: rowY(active) }); });

  // debug overlay for the follow band (panel only)
  const debug = { showRange: false, el: null };
  function renderRange() {
    if (!debug.showRange) { if (debug.el) debug.el.remove(); debug.el = null; return; }
    if (!debug.el) {
      debug.el = document.createElement('div');
      debug.el.className = 'dp-range';
      debug.el.innerHTML = '<span>follow range</span>';
      list.querySelector('.others__overlay').appendChild(debug.el);
    }
    const band = followBand();
    Object.assign(debug.el.style, { marginTop: `${band.top}px`, height: `${band.bottom - band.top}px` });
  }

  /* ---------- Live tuning (press G) ---------- */
  let lastStyle = `${CONFIG.revealStyle}|${CONFIG.maskDirection}`;
  let syncStyleCtrls = () => {};               // set by the panel once it exists
  function applyConfig() {
    // switching style / direction: reset the layers, re-open the hovered row
    const style = `${CONFIG.revealStyle}|${CONFIG.maskDirection}`;
    if (style !== lastStyle) {
      lastStyle = style;
      resetItems();
      if (active) openPreview(Number(active.dataset.i));
    }
    syncStyleCtrls();
    syncTitleBar();
    syncMobileLayout();
    list.style.setProperty('--dim', CONFIG.dimOpacity);
    makeDrift();
    if (pointer) positionPreview(pointer.x, pointer.y);
    else if (!CONFIG.followMouse) py(0);                // experiment off → back to the Figma spot
    renderRange();
  }
  applyConfig();
  if (DP.createTuner) {
    DP.createTuner({
      id: PIXEL ? 'works-other-projects@pixel' : 'works-other-projects',
      title: 'Works · other projects',
      config: CONFIG,
      apply: applyConfig,
      build(gui, apply) {
        const r = gui.addFolder('Image reveal (hover)');
        const styles = { 'Mask — image stays, edge wipes': 'mask', 'Slide — image rises': 'slide' };
        if (PIXEL) styles['Pixel — uses the Pixel effect settings'] = 'pixel';
        r.add(CONFIG, 'revealStyle', styles).name('Style').onChange(apply);
        const dirCtrl = r.add(CONFIG, 'maskDirection', { 'Up ↑': 'up', 'Down ↓': 'down', 'Left ←': 'left', 'Right →': 'right' }).name('Mask direction').onChange(apply);
        const shiftCtrl = r.add(CONFIG, 'maskShift', 0, 40, 1).name('Mask image drift (%)');
        r.add(CONFIG, 'revealDuration', 0.1, 2, 0.05).name('Duration (s)');
        r.add(CONFIG, 'revealEase', DP.EASES).name('Ease');
        const fromCtrl = r.add(CONFIG, 'revealFrom', 10, 100, 1).name('Slide start offset (%)');
        syncStyleCtrls = () => {                // only show what the chosen style uses
          dirCtrl.show(isMask()); shiftCtrl.show(isMask()); fromCtrl.show(CONFIG.revealStyle === 'slide');
        };
        syncStyleCtrls();
        r.add(CONFIG, 'revealScale', 1, 1.4, 0.01).name('Zoom-out from');
        const h = gui.addFolder('Image hide (leave list)');
        h.add(CONFIG, 'hideDuration', 0.1, 2, 0.05).name('Duration (s)');
        h.add(CONFIG, 'hideEase', DP.EASES).name('Ease');
        const hl = gui.addFolder('Row highlight');
        hl.add(CONFIG, 'highlightDuration', 0.1, 1.5, 0.05).name('Glide (s)');
        hl.add(CONFIG, 'highlightEase', DP.EASES).name('Ease');
        hl.add(CONFIG, 'dimOpacity', 0, 1, 0.05).name('Other rows opacity').onChange(apply);
        const fo = gui.addFolder('Image follows cursor (experiment)');
        fo.add(CONFIG, 'followMouse').name('Follow up / down').onChange(apply);
        fo.add(CONFIG, 'followDuration', 0.1, 2, 0.05).name('Lag (s)').onChange(apply);
        fo.add(CONFIG, 'followEase', DP.EASES).name('Ease').onChange(apply);
        fo.add(debug, 'showRange').name('Show follow range').onChange(renderRange);
        const p = gui.addFolder('Image drift');
        p.add(CONFIG, 'parallax', 0, 0.3, 0.01).name('Strength');
        p.add(CONFIG, 'parallaxMaxX', 0, 60, 1).name('Max X (px)');
        p.add(CONFIG, 'parallaxMaxY', 0, 60, 1).name('Max Y (px, follow off)');
        p.add(CONFIG, 'parallaxDuration', 0.1, 2, 0.05).name('Smoothing (s)').onChange(apply);
        const t = gui.addFolder('Title');
        t.add(CONFIG, 'titleBar').name('Lilac bar over the "o"').onChange(apply);
        const m = gui.addFolder('Mobile layout (<768px)');
        m.add(CONFIG, 'mobileLayout', { 'Thumbnails - image + text': 'thumbs', 'List - text only (old)': 'list' }).name('Rows').onChange(apply);
        [h, hl, p, t].forEach((folder) => folder.close());
      }
    });
  }
  syncTitleBar();

  /* ---------- Cards: image-expand into the project page ---------- */
  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const p = projects[cards.indexOf(card)];
    const img = card.querySelector('.card__img');
    const go = () => Transition.expand({
      href: card.getAttribute('href'),
      media: card.querySelector('.card__media'),
      src: p.image, color: p.color,
      imgScale: new DOMMatrix(getComputedStyle(img).transform).a || 1,   // read now: the hover zoom may have eased off
      fade: [header, document.querySelector('.w-hero'), document.querySelector('.others'),
        card.querySelector('.card__info'), card.querySelector('.card__arrow'),
        ...cards.filter((c) => c !== card)]
    });
    if (Lock) Lock.guard(p, go); else go();   // locked: dialog first, the expand after the password
  });

  /* ---------- Cursor: plain dot here (cards carry their own hover) ---------- */
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-cursor]');
    Cursor.set(t ? t.dataset.cursor : 'default');
  });

  /* ---------- Intro + scroll reveals (noho language) ---------- */
  window.scrollTo(0, 0);
  const lenis = DP.initLenis();
  if (lenis) lenis.stop();
  DP.autoHideHeader(lenis);

  const titleInner = document.querySelector('.w-title__inner');
  const titleBar = document.querySelector('.w-title__bar');
  const since = document.querySelector('.w-since .mask > *');
  const navBtns = document.querySelectorAll('.nav .btn, .menu-toggle');
  const logoMark = document.querySelector('.header .logo__mark');
  const logoWord = document.querySelector('.header .logo .mask > *');
  const logoBar = document.querySelector('.header .logo__bar');
  const reveals = cards.map((c) => c.querySelector('.card__reveal'));
  const headCells = document.querySelectorAll('.others__head .mask > *');
  const line = document.querySelector('.others__line');
  const rowCells = rows.map((r) => r.querySelectorAll('.mask > .r'));

  DP.fontsReady().then(() => {
    gsap.set([titleInner, since, logoWord], { yPercent: 108 });
    gsap.set([titleBar, logoBar], { scaleX: 0 });
    gsap.set(logoMark, { scale: 0 });
    gsap.set(navBtns, { yPercent: -140 });
    // Pixel version: cards resolve from blocks; original: masked rise
    const cardPixels = PIXEL ? cards.map((c, i) => DP.Pixel.image(c.querySelector('.card__img'), { host: reveals[i] })) : null;
    if (!cardPixels) gsap.set(reveals, { yPercent: 100 });
    gsap.set(headCells, { yPercent: 108 });
    gsap.set(line, { scaleX: 0 });
    rowCells.forEach((cells) => gsap.set(cells, { yPercent: 108 }));
    DP.markReady();

    DP.runPreloader(cards.slice(0, 3).map((c) => c.querySelector('img'))).then((fromPreloader) => {
      const t0 = fromPreloader ? 0.35 : 0.05;
      const tl = gsap.timeline({
        defaults: { ease: 'custom-our' },
        onComplete: () => { if (lenis) lenis.start(); Cursor.enable(); }
      });
      if (fromPreloader) tl.from('.works', { y: () => window.innerHeight * 0.319, duration: 1.3, ease: 'hero2' }, 0);
      // trigger positions were measured mid-intro: re-measure once the page has settled
      if (window.ScrollTrigger) tl.add(() => ScrollTrigger.refresh(), fromPreloader ? 1.35 : 0.1);
      tl.to(logoMark, { scale: 1, duration: 0.8 }, t0)
        .to(logoWord, { yPercent: 0, duration: 1 }, t0 + 0.05)
        .to(logoBar, { scaleX: 1, duration: 0.6 }, t0 + 0.55)
        .to(navBtns, { yPercent: 0, duration: 1, stagger: 0.06 }, t0 + 0.05)
        .to(titleInner, { yPercent: 0, duration: 1.2 }, t0 + 0.1)
        .to(titleBar, { scaleX: 1, duration: 0.7 }, t0 + 0.75)
        .to(since, { yPercent: 0, duration: 1 }, t0 + 0.35);

      if (!window.ScrollTrigger) return;
      // Cards: masked image rise, staggered per column (noho appearance)
      const cols = () => (window.innerWidth >= 1024 ? 3 : window.innerWidth >= 768 ? 2 : 1);
      reveals.forEach((el, i) => {
        ScrollTrigger.create({
          trigger: cards[i], start: 'top 95%', once: true,
          onEnter: () => {
            const delay = (i % cols()) * 0.12 + (cards[i].getBoundingClientRect().top < window.innerHeight ? t0 + 0.3 : 0);
            if (cardPixels) cardPixels[i].to(1, { delay });
            else gsap.to(el, { yPercent: 0, duration: DP.REDUCED ? 0 : 1, ease: 'custom-our', delay });
          }
        });
      });
      // Other projects: rule draws in, header + rows rise line by line
      ScrollTrigger.create({
        trigger: '.others', start: 'top 88%', once: true,
        onEnter: () => {
          gsap.to(line, { scaleX: 1, duration: 1.4, ease: 'custom-our' });
          gsap.to(headCells, { yPercent: 0, duration: 1, stagger: 0.06, ease: 'custom-our' });
        }
      });
      rows.forEach((row, i) => {
        ScrollTrigger.create({
          trigger: row, start: 'top 94%', once: true,
          onEnter: () => gsap.to(rowCells[i], { yPercent: 0, duration: 1, stagger: 0.05, ease: 'custom-our', delay: 0.04 * (i % 4) })
        });
      });
    });
  });
})();
