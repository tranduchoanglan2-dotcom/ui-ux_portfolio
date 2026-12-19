/* ==========================================================================
   home.js — the noho.ink "mouse-scroll" slider, adapted to the Figma frames
   "Home" and "Home – Work focus".

   How noho does it (read from their bundle):
     • mousemove → list.x = (mouseX / width) * (width − listWidth),
       tweened with duration 3, ease power3.out (that long lazy glide)
     • hover item → scale 1.3 from the bottom, neighbours slide out by
       ±itemWidth × (scale − 1) / 2 (edge items grow inwards), 0.6s
     • click → list freezes, item scales up, cursor label flips
   Figma additions: focused card ≈ 645×473 (×1.95), centred, with caption;
   hovering the focused card shows "See detail" → project page.
   Edge zone: the strip already reaches its first / last card while the
   cursor is still `edgeZone` × width away from the screen edge.
   Live tuning: press G (tuner.js).
   ========================================================================== */
(() => {
  const { gsap, Cursor, Transition, u } = window.DP;
  const DP = window.DP;
  const escapeHTML = value => String(value ?? '').replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const projects = (window.PROJECTS || []).filter((p) => p.home !== false);
  const Lock = DP.Lock;   // lock.js: password / unavailable projects
  const lockBadge = (p) => (Lock ? Lock.badge(p) : '');
  const lockLabel = (p) => (Lock && Lock.label(p) ? `, ${Lock.label(p)}` : '');

  const CONFIG = {
    edgeZone: 0.15,             // 0–0.4 of the viewport width, on each side
    sidePadding: 80,            // design px before the first / after the last card
    followDuration: 1.6,          // noho
    followEase: 'power3.out',   // noho
    hoverScale: 1.3,            // noho
    hoverDuration: 0.6,         // noho
    hoverEase: 'power1.out',    // noho (GSAP default ease)
    focusScale: 645 / 331,      // Figma "Home – Work focus"
    focusDuration: 0.9,
    focusEase: 'custom-our',
    centerOnFocus: true,        // Figma: focused card sits in the middle
    // Hint pill (Figma 3300:63213): shown when the visitor stays still or tries to scroll
    hint: true,
    hintText: 'Move your mouse to explore',   // Figma: 'Hover around'
    hintIdle: 3,                // s without moving the mouse (until a card has been hovered once)
    hintOnScroll: true,         // a wheel / arrow-key "scroll" shows it at once
    // Cursor over the cards ("Scale" / "See detail" / "Close"): 'circle' (noho) | 'pill' hugging the text
    cursorShape: 'circle'
  };
  const T = (s) => (window.I18N ? window.I18N.t(s) : s);
  if (DP.REDUCED) Object.assign(CONFIG, { followDuration: 0.8, hoverDuration: 0.3, focusDuration: 0.4 });

  const header = document.querySelector('.header');
  const home = document.querySelector('.home');
  const gallery = document.querySelector('.gallery');
  const rail = gallery.querySelector('.gallery__rail');
  const track = gallery.querySelector('.gallery__track');

  /* ---------- Render items from data.js ---------- */
  track.innerHTML = projects.map((p, i) => `
    <li class="gallery__item" data-index="${i}">
      <a class="gallery__link" href="project.html?p=${encodeURIComponent(p.id)}" data-lock-own
         aria-label="${escapeHTML(p.title)} - ${escapeHTML(p.tags)}, ${escapeHTML(p.year)}${escapeHTML(lockLabel(p))}">
        <div class="gallery__media">
          <img class="gallery__img" src="${escapeHTML(p.image)}" alt="" draggable="false" decoding="async">
          <span class="gallery__shade"></span>
        </div>
      </a>
      <div class="gallery__caption" aria-hidden="true">
        <span class="gallery__bar"></span>
        <span class="gallery__text">
          <span class="mask"><span class="gallery__title">${escapeHTML(p.title)}${lockBadge(p)}</span></span>
          <span class="mask"><span class="gallery__meta">${escapeHTML(p.tags)}, ${escapeHTML(p.year)}</span></span>
        </span>
      </div>
    </li>`).join('');

  const items = [...track.children];
  const medias = items.map((li) => li.querySelector('.gallery__media'));
  const imgs = items.map((li) => li.querySelector('.gallery__img'));
  const captions = items.map((li, i) => ({
    el: li.querySelector('.gallery__caption'),
    bar: li.querySelector('.gallery__bar'),
    lines: li.querySelectorAll('.gallery__caption .mask > *'),
    shade: medias[i].querySelector('.gallery__shade')
  }));

  /* ---------- Metrics ---------- */
  let W = 0; let minX = 0; let itemW = 0;
  const desktopLayout = () => !DP.touch && window.innerWidth >= 768;
  function applyPadding() {
    const pad = desktopLayout() ? `${CONFIG.sidePadding * u()}px` : '';
    track.style.paddingLeft = pad;
    track.style.paddingRight = pad;
  }
  function measure() {
    applyPadding();
    W = gallery.clientWidth;
    minX = Math.min(0, W - track.scrollWidth);
    itemW = items[0] ? items[0].offsetWidth : 0;
  }
  measure();

  const state = {
    ready: false, busy: false,
    hovered: -1, focused: -1, frozen: false,
    mouseX: null, mouseY: null,
    hit: { idx: -1, interactive: false }
  };

  /* ---------- Mouse-follow ---------- */
  let followTween = null;
  const restX = () => minX / 2;            // Figma: strip centred at rest
  function targetX() {
    if (state.mouseX == null) return restX();
    const edge = DP.clamp(CONFIG.edgeZone, 0, 0.45) * W;
    const t = DP.clamp((state.mouseX - edge) / Math.max(1, W - 2 * edge), 0, 1);
    return t * minX;                        // noho maps the raw 0…width instead
  }
  function follow(instant = false) {
    if (DP.touch || state.frozen) return;
    const x = targetX();
    followTween = gsap.to(track, {
      x, duration: instant ? 0 : CONFIG.followDuration, ease: CONFIG.followEase, overwrite: true
    });
  }

  /* ---------- Scale layout (always bottom-centre origin; edge items are
     nudged with x so they grow inwards, same result as noho's
     "bottom left"/"bottom right" origins without origin jumps) ---------- */
  function layoutFor(idx, s, centered) {
    const n = items.length;
    const e = s - 1;
    const edgeL = !centered && idx === 0 && n > 1;
    const edgeR = !centered && idx === n - 1 && n > 1;
    return items.map((_, j) => {
      if (idx < 0 || e === 0) return { x: 0, scale: 1 };
      if (j === idx) return { scale: s, x: edgeL ? (itemW * e) / 2 : edgeR ? (-itemW * e) / 2 : 0 };
      const push = edgeL || edgeR ? itemW * e : (itemW * e) / 2;
      return { scale: 1, x: j < idx ? -push : push };
    });
  }

  function applyLayout(idx, s, { duration, ease, centered = false }) {
    layoutFor(idx, s, centered).forEach((L, j) => {
      gsap.to(items[j], { x: L.x, duration, ease, overwrite: 'auto' });
      gsap.to(medias[j], { scale: L.scale, duration, ease, overwrite: 'auto' });
    });
  }

  const centerX = (idx) => W / 2 - (items[idx].offsetLeft + itemW / 2);

  /* ---------- Caption (Figma: bar + title + meta over a 52% gradient) ---------- */
  function showCaption(i, delay = 0.3) {
    const c = captions[i];
    gsap.killTweensOf([c.bar, c.lines, c.shade]);
    gsap.set(c.el, { visibility: 'visible' });
    gsap.set(c.bar, { scaleX: 0 });
    gsap.set(c.lines, { yPercent: 108 });
    gsap.timeline({ delay })
      .to(c.shade, { opacity: 0.52, duration: 0.8, ease: 'power2.out' }, 0)
      .to(c.bar, { scaleX: 1, duration: 0.7, ease: 'custom-our' }, 0.1)
      .to(c.lines, { yPercent: 0, duration: 1, stagger: 0.1, ease: 'custom-our' }, 0.12);
  }
  function hideCaption(i) {
    const c = captions[i];
    gsap.killTweensOf([c.bar, c.lines, c.shade]);
    gsap.to(c.lines, { yPercent: 108, duration: 0.35, ease: 'power2.in' });
    gsap.to(c.bar, { scaleX: 0, duration: 0.35, ease: 'power2.in' });
    gsap.to(c.shade, {
      opacity: 0, duration: 0.5, ease: 'power2.out',
      onComplete: () => gsap.set(c.el, { visibility: 'hidden' })
    });
  }

  /* ---------- Hit testing (works even when items slide under a still mouse) ---------- */
  function computeHit() {
    if (state.mouseX == null) return { idx: -1, interactive: false };
    const el = document.elementFromPoint(state.mouseX, state.mouseY);
    const li = el && el.closest('.gallery__item');
    return {
      idx: li ? items.indexOf(li) : -1,
      interactive: !li && !!(el && el.closest('a, button, .lil-gui'))
    };
  }

  function updateCursor() {
    if (!state.ready || state.busy) return;
    const { idx, interactive } = state.hit;
    if (state.focused >= 0) {
      if (idx === state.focused) Cursor.set('detail');
      else if (idx >= 0) Cursor.set('scale');
      else Cursor.set(interactive ? 'default' : 'close');
    } else {
      Cursor.set(idx >= 0 ? 'scale' : 'default');
    }
  }

  function setHover(idx) {
    if (idx === state.hovered) return;
    if (state.hovered >= 0) items[state.hovered].classList.remove('is-hovered');
    state.hovered = idx;
    if (idx >= 0) { items[idx].classList.add('is-hovered'); hint.learned = true; hideHint(); }
    if (state.focused < 0) {
      applyLayout(idx, idx >= 0 ? CONFIG.hoverScale : 1, {
        duration: CONFIG.hoverDuration, ease: CONFIG.hoverEase
      });
    }
  }

  function refreshHit() {
    if (!state.ready || state.busy || DP.touch) return;
    state.hit = computeHit();
    setHover(state.hit.idx);
    updateCursor();
  }

  /* ---------- Focus (click) ---------- */
  function focus(idx) {
    const prev = state.focused;
    if (prev === idx) return;
    state.focused = idx;
    state.frozen = true;
    if (followTween) followTween.kill();
    items.forEach((li, j) => li.classList.toggle('is-focused', j === idx));
    if (prev >= 0) hideCaption(prev);

    const vars = { duration: CONFIG.focusDuration, ease: CONFIG.focusEase };
    applyLayout(idx, CONFIG.focusScale, { ...vars, centered: CONFIG.centerOnFocus });
    if (CONFIG.centerOnFocus) {
      gsap.to(track, { x: centerX(idx), duration: CONFIG.focusDuration * 1.2, ease: CONFIG.focusEase, overwrite: true });
    }
    showCaption(idx, prev >= 0 ? 0.35 : 0.28);
    hint.learned = true; hideHint();
    gsap.delayedCall(CONFIG.focusDuration, refreshHit);
    updateCursor();
  }

  function unfocus() {
    const idx = state.focused;
    if (idx < 0) return;
    state.focused = -1;
    state.frozen = false;
    items[idx].classList.remove('is-focused');
    hideCaption(idx);
    state.hit = computeHit();
    const h = state.hit.idx;
    if (state.hovered >= 0) items[state.hovered].classList.remove('is-hovered');
    state.hovered = h;
    if (h >= 0) items[h].classList.add('is-hovered');
    applyLayout(h, h >= 0 ? CONFIG.hoverScale : 1, { duration: CONFIG.focusDuration * 0.8, ease: CONFIG.focusEase });
    follow();
    updateCursor();
  }

  function openProject(idx) {
    const p = projects[idx];
    const go = () => {
      state.busy = true;
      const fade = [header, document.querySelector('.hero'), captions[idx].el,
        ...items.filter((_, j) => j !== idx)];
      Transition.expand({
        href: `project.html?p=${encodeURIComponent(p.id)}`,
        media: medias[idx], src: p.image, color: p.color, fade
      });
    };
    if (Lock) Lock.guard(p, go); else go();   // locked: dialog first, the expand after the password
  }

  /* ---------- Events ---------- */
  let raf = 0;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (e.clientX === 0 && e.clientY === 0 && !e.movementX && !e.movementY) return; // synthetic load event
    if (DP.Connect && DP.Connect.isOpen) return;     // "Let's talk" panel is over the strip
    if (Lock && Lock.isOpen) return;                 // so is the password dialog
    if (hint.on && (hint.x == null || Math.hypot(e.clientX - hint.x, e.clientY - hint.y) > 6)) hideHint();
    armHint();
    const overPanel = !!(e.target.closest && e.target.closest('.lil-gui'));
    if (!overPanel) state.mouseX = e.clientX;   // tuning in the panel shouldn't drag the strip
    state.mouseY = e.clientY;
    if (!raf) {
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!state.ready || state.busy) return;
        if (!overPanel) follow();
        refreshHit();
      });
    }
  }, { passive: true });

  /* ---------- Hint pill: "Move your mouse to explore" ----------
     The strip only moves with the mouse, so a visitor who sits still or tries
     to scroll sees nothing happen. After CONFIG.hintIdle s without a mouse move
     (until a card has been hovered once), or at the first scroll attempt, a
     black pill appears by the cursor; it leaves as soon as the mouse moves. */
  const hint = { el: null, on: false, x: null, y: null, timer: 0, learned: false };
  function hintEl() {
    if (!hint.el) {
      hint.el = document.createElement('div');
      hint.el.className = 'dp-pill home-hint';
      hint.el.setAttribute('role', 'status');
      hint.el.innerHTML = '<span></span>';
      document.body.appendChild(hint.el);
      gsap.set(hint.el, { autoAlpha: 0, scale: 0.6 });
    }
    return hint.el;
  }
  function showHint(force) {
    if (!force && (!CONFIG.hint || hint.on || DP.touch || !state.ready || state.busy || state.focused >= 0)) return;
    if ((DP.Connect && DP.Connect.isOpen) || (Lock && Lock.isOpen)) return;
    if (!force && DP.Avatar && DP.Avatar.hovered) return;   // pointer resting on the avatar (avatar.js)
    const el = hintEl();
    el.firstElementChild.textContent = T(CONFIG.hintText);
    let x; let y;
    if (state.mouseX != null) ({ x, y } = DP.pillAt(state.mouseX, state.mouseY, el));   // gap: panel G › Site
    else { x = (window.innerWidth - el.offsetWidth) / 2; y = (window.innerHeight - el.offsetHeight) / 2; }
    hint.on = true; hint.x = state.mouseX; hint.y = state.mouseY;
    DP.pillShown('hint', true);
    gsap.set(el, { x, y });
    gsap.to(el, { autoAlpha: 1, scale: 1, duration: DP.REDUCED ? 0 : 0.5, ease: 'custom-our', overwrite: 'auto' });
  }
  function hideHint() {
    if (!hint.on) return;
    hint.on = false;
    DP.pillShown('hint', false);
    gsap.to(hint.el, { autoAlpha: 0, scale: 0.8, duration: DP.REDUCED ? 0 : 0.3, ease: 'power2.out', overwrite: 'auto' });
  }
  function armHint() {
    clearTimeout(hint.timer);
    if (CONFIG.hint && !hint.learned && !DP.touch) hint.timer = setTimeout(() => showHint(), CONFIG.hintIdle * 1000);
  }
  window.addEventListener('wheel', (e) => {
    if (CONFIG.hintOnScroll && Math.abs(e.deltaY) + Math.abs(e.deltaX) > 4) showHint();
  }, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (CONFIG.hintOnScroll && e.target === document.body && /^(ArrowDown|ArrowUp|PageDown|PageUp| |Spacebar)$/.test(e.key)) showHint();
    else hideHint();
  });
  document.addEventListener('click', () => hideHint(), true);   // e.g. "Let's talk" opened from the keyboard

  // While the strip is still gliding under a motionless mouse, keep hover honest
  let frame = 0;
  gsap.ticker.add(() => {
    if (!state.ready || state.busy || DP.touch || state.mouseX == null) return;
    frame = (frame + 1) % 4;
    if (frame === 0 && gsap.isTweening(track)) refreshHit();
  });

  track.addEventListener('click', (e) => {
    const link = e.target.closest('.gallery__link');
    if (!link) return;
    e.preventDefault();
    if (!state.ready || state.busy) return;
    const idx = items.indexOf(link.closest('.gallery__item'));
    if (DP.touch) { openProject(idx); return; }       // tap → straight to detail
    if (state.focused === idx) openProject(idx);       // "See detail"
    else focus(idx);                                    // "Scale"
  });

  // Click anywhere else closes the focused card ("Close" cursor)
  document.addEventListener('click', (e) => {
    if (state.focused < 0 || state.busy) return;
    if (e.target.closest('.gallery__item, a, button, .lil-gui, .lt, .lk')) return;
    unfocus();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') unfocus();
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      measure();
      if (state.focused >= 0) {
        gsap.set(track, { x: centerX(state.focused) });
        applyLayout(state.focused, CONFIG.focusScale, { duration: 0, ease: 'none', centered: CONFIG.centerOnFocus });
      } else if (state.ready) {
        applyLayout(state.hovered, state.hovered >= 0 ? CONFIG.hoverScale : 1, { duration: 0, ease: 'none' });
        follow();
      } else {
        gsap.set(track, { x: restX() });
      }
    }, 120);
  });

  /* ---------- Live tuning (press G) ---------- */
  const zones = { show: false, el: null };
  function renderZones() {
    if (!zones.show) { if (zones.el) zones.el.remove(); zones.el = null; return; }
    if (!zones.el) {
      zones.el = document.createElement('div');
      zones.el.className = 'dp-zones';
      zones.el.innerHTML = '<span>edge zone</span><span>edge zone</span>';
      document.body.appendChild(zones.el);
    }
    zones.el.style.setProperty('--edge', `${DP.clamp(CONFIG.edgeZone, 0, 0.45) * 100}%`);
  }

  function applyConfig() {
    Cursor.setShape(CONFIG.cursorShape);
    measure();
    renderZones();
    if (!state.ready) { gsap.set(track, { x: restX() }); return; }
    if (state.focused >= 0) {
      const f = state.focused;
      applyLayout(f, CONFIG.focusScale, { duration: 0.4, ease: 'power2.out', centered: CONFIG.centerOnFocus });
      if (CONFIG.centerOnFocus) gsap.to(track, { x: centerX(f), duration: 0.4, ease: 'power2.out', overwrite: true });
    } else {
      applyLayout(state.hovered, state.hovered >= 0 ? CONFIG.hoverScale : 1, { duration: 0.3, ease: 'power2.out' });
      follow();
    }
  }

  if (DP.createTuner) {
    DP.createTuner({
      id: 'home-slider',
      title: 'Home · slider',
      config: CONFIG,
      apply: applyConfig,
      build(gui, apply) {
        const e = gui.addFolder('Edges');
        e.add(CONFIG, 'edgeZone', 0, 0.4, 0.01).name('Edge zone (× width)').onChange(apply);
        e.add(CONFIG, 'sidePadding', 0, 400, 1).name('Side padding (px)').onChange(apply);
        e.add(zones, 'show').name('Show edge zones').onChange(renderZones);
        const m = gui.addFolder('Mouse follow');
        m.add(CONFIG, 'followDuration', 0.2, 6, 0.1).name('Duration (s)');
        m.add(CONFIG, 'followEase', DP.EASES).name('Ease');
        const h = gui.addFolder('Hover');
        h.add(CONFIG, 'hoverScale', 1, 1.8, 0.01).name('Scale').onChange(apply);
        h.add(CONFIG, 'hoverDuration', 0.1, 2, 0.05).name('Duration (s)');
        h.add(CONFIG, 'hoverEase', DP.EASES).name('Ease');
        const f = gui.addFolder('Focus (click)');
        f.add(CONFIG, 'focusScale', 1.2, 3, 0.01).name('Scale').onChange(apply);
        f.add(CONFIG, 'focusDuration', 0.2, 2, 0.05).name('Duration (s)');
        f.add(CONFIG, 'focusEase', DP.EASES).name('Ease');
        f.add(CONFIG, 'centerOnFocus').name('Centre focused card').onChange(apply);
        const c = gui.addFolder('Cursor');
        c.add(CONFIG, 'cursorShape', { 'Circle (noho)': 'circle', 'Pill': 'pill' }).name('Shape on cards')
          .onChange(() => Cursor.setShape(CONFIG.cursorShape));
        const p = gui.addFolder('Hint pill');
        p.add(CONFIG, 'hint').name('Show the hint');
        p.add(CONFIG, 'hintText', ['Move your mouse to explore', 'Hover around', 'Move to explore', 'Hover to browse projects']).name('Text');
        p.add(CONFIG, 'hintIdle', 1, 10, 0.5).name('After still (s)');
        p.add(CONFIG, 'hintOnScroll').name('On scroll attempt');
        p.add({ show: () => { hideHint(); setTimeout(() => showHint(true), 50); } }, 'show').name('▶ Show now');
        [m, h, f, p].forEach((folder) => folder.close());
      }
    });
  }
  Cursor.setShape(CONFIG.cursorShape);   // CONFIG default (saved values already applied it)

  /* ---------- Intro (page load: image reveal + text reveal) ---------- */
  const title = document.querySelector('.hero__title');
  const eyebrowDot = document.querySelector('.eyebrow__dot');
  const eyebrowText = document.querySelector('.eyebrow .mask > *');
  const avatar = document.querySelector('.avatar__inner');
  // Placeholder shapes lag behind the frame (parallax); a real photo rides with it
  const avatarParts = document.querySelectorAll('.avatar__inner > .avatar__head, .avatar__inner > .avatar__body');
  const avatarImg = document.querySelector('.avatar__img');
  const logoMark = document.querySelector('.header .logo__mark');
  const logoWord = document.querySelector('.header .logo .mask > *');
  const logoBar = document.querySelector('.header .logo__bar');
  const navBtns = document.querySelectorAll('.nav .btn, .menu-toggle');

  DP.fontsReady().then(() => {
    const split = DP.splitLines(title);

    // Start poses
    if (!DP.touch) gsap.set(track, { x: restX() + 160 * u() });
    // Pixel version: each card resolves from blocks; original: masked rise
    const pixels = DP.Pixel && DP.Pixel.enabled ? imgs.map((img, i) => DP.Pixel.image(img, { host: medias[i] })) : null;
    if (!pixels) gsap.set(imgs, { yPercent: 100 });
    gsap.set(eyebrowDot, { scale: 0 });
    gsap.set([eyebrowText, logoWord], { yPercent: 108 });
    gsap.set(avatar, { yPercent: 100 });
    if (avatarParts.length) gsap.set(avatarParts, { yPercent: 40 });
    gsap.set(logoMark, { scale: 0 });
    gsap.set(logoBar, { scaleX: 0 });
    gsap.set(navBtns, { yPercent: -140 });
    DP.markReady();

    DP.runPreloader(avatarImg ? [...imgs, avatarImg] : imgs).then((fromPreloader) => {
      const tl = gsap.timeline({
        defaults: { ease: 'custom-our' },
        onComplete: () => {
          state.ready = true;
          Cursor.enable();
          follow();
          refreshHit();
          armHint();
        }
      });
      const t0 = fromPreloader ? 0.35 : 0.05;
      if (fromPreloader) tl.from(home, { y: () => window.innerHeight * 0.319, duration: 1.3, ease: 'hero2' }, 0);

      tl.to(logoMark, { scale: 1, duration: 0.8 }, t0)
        .to(logoWord, { yPercent: 0, duration: 1 }, t0 + 0.05)
        .to(logoBar, { scaleX: 1, duration: 0.6 }, t0 + 0.55)
        .to(navBtns, { yPercent: 0, duration: 1, stagger: 0.06 }, t0 + 0.05)
        .to(eyebrowDot, { scale: 1, duration: 0.6 }, t0 + 0.15)
        .to(eyebrowText, { yPercent: 0, duration: 1 }, t0 + 0.2)
        .add(DP.revealLines(split), t0 + 0.25)
        .to(avatar, { yPercent: 0, duration: 1.1 }, t0 + 0.3);
      if (avatarParts.length) tl.to(avatarParts, { yPercent: 0, duration: 1.2, stagger: 0.08 }, t0 + 0.4);
      if (pixels) tl.add(() => pixels.forEach((px, i) => px.to(1, { delay: i * DP.Pixel.config.stagger })), t0 + 0.45);
      else tl.to(imgs, { yPercent: 0, duration: 1, stagger: 0.12 }, t0 + 0.45);
      if (!DP.touch) tl.to(track, { x: restX(), duration: 2, ease: 'custom-our' }, t0 + 0.35);
    });
  });
})();
