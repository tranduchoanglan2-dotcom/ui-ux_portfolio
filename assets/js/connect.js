/* ==========================================================================
   connect.js — "Let's talk" panel, on every page
   • Opens from any [data-connect] link (header button, mobile menu, footer)
     or a link to #lets-talk. Without JS those links are plain mailto: links.
   • Layout: Figma "Home" 3300:62943 (Dialog 3300:62986) — a floating sheet
     16px from the screen edges; Contact → Work together → FAQ.
   • Motion: ONE main move — the panel slides in from the right, with coloured
     sheets (lilac) running just ahead of it. Secondary: eyebrow, title lines,
     then each block rises in a stagger; the Close button drops in last.
   • Hover (Figma 3300:63212): a lilac bar fills left → right behind the email
     and every link, and leaves the same way (left edge catches up). Over the
     email a black "Click to copy" pill follows the cursor.
   • Esc, the tinted page ("Close" cursor) or the Close button closes it; the
     URL gets #lets-talk so Back closes it too.
   • Copy lives in TEMPLATE below (English); Vietnamese is in i18n.js.
   • Motion values live in CONFIG and in panel G › "Let's talk".
   ========================================================================== */
(() => {
  const DP = window.DP;
  if (!DP || !DP.gsap) return;
  const { gsap, Cursor } = DP;
  const html = document.documentElement;
  const HASH = '#lets-talk';
  const EMAIL = window.CONTACT?.email || 'hello@dylantran.me';
  const TZ = 'Asia/Ho_Chi_Minh';
  const T = (s) => (window.I18N ? window.I18N.t(s) : s);
  const SHEET_COLORS = ['#B3A4DA', '#CDC1EC', '#EDE9E2'];

  const CONFIG = {
    width: 57,                 // panel width, % of the viewport (Figma 820 / 1440; tablet 80%, phone 100%)
    inset: 16,                 // design px between the panel and the screen edges (0 = edge to edge)
    openDuration: 1.1,         // s, panel slide in (the main motion)
    openEase: 'custom-popup',
    closeDuration: 0.8,        // s, panel slide out
    closeEase: 'custom-popup',
    backdrop: 0.42,            // page tint (0–1)
    blur: 0,                   // backdrop blur in px (pretty, but costly on big screens)
    sheets: 2,                 // coloured sheets running ahead of the panel (0–3)
    sheetGap: 0.08,            // s between one sheet and the next (and the panel)
    sheetsOnClose: true,       // the sheets trail the panel out as well
    contentDelay: 0.45,        // s after the panel starts moving
    contentRise: 40,           // design px each block rises
    contentDuration: 1,        // s per block
    stagger: 0.05,             // s between blocks
    hoverDuration: 0.6,        // s, lilac bar fill / leave
    hoverEase: 'custom-our',
    copyPill: true,            // "Click to copy" pill following the cursor over the email
    clock: false,              // old "Local time" row (not in the Figma redesign; reopen the page)
    smoothScroll: true         // Lenis inside the panel (page scroll is paused while open)
  };

  /* ---------- Content (edit here) ---------- */
  const projectImage = (id) => {
    const p = (window.PROJECTS || []).find((x) => x.id === id);
    return p ? p.image : '';
  };
  const offer = (title, meta, text, sampleId, sampleName) => `
    <li class="lt-offer" data-lt-item>
      <div class="lt-offer__head"><h3 class="lt-offer__title">${T(title)}</h3><p class="lt-offer__meta">${T(meta)}</p></div>
      <p class="lt-offer__text">${T(text)}</p>
      ${projectImage(sampleId) ? `<a class="lt-offer__sample" href="project.html?p=${sampleId}" aria-label="${sampleName}">
        <span class="lt-offer__thumb"><img src="${projectImage(sampleId)}" alt="" decoding="async"></span>
        </a>` : ''}
    </li>`;
  const qa = (n, q, a) => `
    <li class="lt-q" data-lt-item>
      <button class="lt-q__btn" type="button" aria-expanded="false" aria-controls="lt-a${n}" id="lt-q${n}">
        <span class="lt-q__num">0${n}</span>
        <span class="lt-q__text">${T(q)}</span>
        <span class="lt-q__state" aria-hidden="true"><span>${T('Open')}</span><span>${T('Close')}</span></span>
      </button>
      <div class="lt-q__a" id="lt-a${n}" role="region" aria-labelledby="lt-q${n}"><p>${T(a)}</p></div>
    </li>`;
  const clockRow = () => `
            <div class="lt-row" data-lt-item>
              <dt class="lt-row__label">${T('Local time')}</dt>
              <dd class="lt-row__value lt-clock">
                <svg class="lt-clock__face" viewBox="0 0 64 64" aria-hidden="true">
                  <circle class="lt-clock__ring" cx="32" cy="32" r="30.5"></circle>
                  ${Array.from({ length: 12 }, (_, i) => `<line class="lt-clock__tick" x1="32" y1="4.5" x2="32" y2="${i % 3 ? 7 : 9}" transform="rotate(${i * 30} 32 32)"></line>`).join('')}
                  <line class="lt-clock__h" x1="32" y1="33.5" x2="32" y2="17"></line>
                  <line class="lt-clock__m" x1="32" y1="34" x2="32" y2="9.5"></line>
                  <line class="lt-clock__s" x1="32" y1="37" x2="32" y2="7"></line>
                  <circle class="lt-clock__pin" cx="32" cy="32" r="2"></circle>
                </svg>
                <span class="lt-clock__text">
                  <span class="lt-clock__place">${T('Vietnam / Hanoi · GMT+7')}</span>
                  <span class="lt-clock__time">--:--</span>
                </span>
              </dd>
            </div>`;

  const template = () => `
    <div class="lt__backdrop" data-cursor="close"></div>
    ${SHEET_COLORS.map((c) => `<div class="lt__sheet" style="--sheet:${c}" aria-hidden="true"></div>`).join('')}
    <div class="lt__panel" role="dialog" aria-modal="true" aria-labelledby="lt-title" tabindex="-1" data-lenis-prevent data-cursor="default">
      <div class="lt__bar">
        <button class="btn lt__close" type="button"><span class="btn__roll"><span>${T('Close')}</span><span aria-hidden="true">${T('Close')}</span></span></button>
      </div>
      <div class="lt__inner">
        <p class="lt__eyebrow" data-lt-item><span class="lt__dot"></span>${T('Let’s talk')}</p>
        <h2 class="lt__title" id="lt-title">${T('How we can work together, where to find me, and a few quick answers.')}</h2>

        <section class="lt__sec" style="--mt:80" aria-labelledby="lt-s1">
          <h3 class="lt__chip" id="lt-s1" data-lt-item><span class="lt__dot"></span>${T('Contact')}</h3>
          <p class="lt__intro" data-lt-item>${T('Email is the fastest way to reach me. Tell me a little about the product and the timeline, and I usually reply within a day or two.')}</p>
          <dl class="lt-rows">
            <div class="lt-row" data-lt-item>
              <dt class="lt-row__label">${T('Email')}</dt>
              <dd class="lt-row__value">
                <button class="lt-copy" type="button" data-copy="${EMAIL}" aria-describedby="lt-copy-tip">
                  <span class="lt-copy__mail hl">${EMAIL.replace('@', '@<wbr>')}</span>
                </button>
                <span class="sr-only" id="lt-copy-tip">${T('Click to copy')}</span>
                <span class="sr-only lt-copy__live" aria-live="polite"></span>
                <a class="lt-mailto" href="mailto:${EMAIL}" data-hl><span class="hl">${T('Or open your mail app ↗')}</span></a>
              </dd>
            </div>
            <div class="lt-row" data-lt-item>
              <dt class="lt-row__label">${T('Channels')}</dt>
              <dd class="lt-row__value">
                <ul class="lt-links">
                  <li><a href="${window.CONTACT?.linkedin || '#'}" target="_blank" rel="noopener" data-hl><span class="hl">LinkedIn ↗</span></a></li>
                  <li><a href="${window.CONTACT?.behance || '#'}" target="_blank" rel="noopener" data-hl><span class="hl">Behance ↗</span></a></li>
                  <li><a href="${window.CONTACT?.dribbble || '#'}" target="_blank" rel="noopener" data-hl><span class="hl">Dribbble ↗</span></a></li>
                </ul>
              </dd>
            </div>${CONFIG.clock ? clockRow() : ''}
          </dl>
        </section>

        <section class="lt__sec" style="--mt:100" aria-labelledby="lt-s2">
          <h3 class="lt__chip" id="lt-s2" data-lt-item><span class="lt__dot"></span>${T('Work together')}</h3>
          <p class="lt__intro" data-lt-item>${T('I design products for finance and ecommerce teams, from the first research call to the developer handoff. Three ways to start:')}</p>
          <ul class="lt-offers">
            ${offer('Full-time role', 'Hanoi or remote', 'Join your product team and own flows end to end: research, UI, the design system and handoff, side by side with product and engineering.', 'mseller', 'mSeller')}
            ${offer('Project sprint', '4–8 weeks', 'A new app, a redesign or one critical flow, scoped together and delivered as a tested prototype with dev-ready files.', 'locapay', 'LocaPay')}
            ${offer('UX audit', '1–2 weeks', 'A clear review of your product with usability findings, annotated screens and a prioritized list of fixes your team can ship.', 'vime', 'VIME')}
          </ul>
        </section>

        <section class="lt__sec" style="--mt:130" aria-labelledby="lt-s3">
          <h3 class="lt__chip" id="lt-s3" data-lt-item><span class="lt__dot"></span>${T('FAQ')}</h3>
          <ol class="lt-faq">
            ${qa(1, 'Are you open to full-time roles?', 'Yes. I’m looking for a product design role where I can work closely with product and engineering, in Hanoi or remote. Contract projects are welcome too.')}
            ${qa(2, 'Do you work with teams outside Vietnam?', 'Yes. I work in English, keep the work visible in Figma and your team’s own tools, and my day (GMT+7) overlaps well with Asia-Pacific and European mornings.')}
            ${qa(3, 'What do I get at handoff?', 'Tidy Figma files with components, variants and specs, interaction notes for every flow, and time with your developers while they build. I can also build the site in Webflow.')}
            ${qa(4, 'How does a project start?', 'A short call about the goal, the users and the constraints, then a written scope with milestones. We start once we both agree on it.')}
          </ol>
        </section>

        <footer class="lt__foot" data-lt-item>
          <span>${T('© 2026 Dylan Tran · Product designer, Hanoi')}</span>
          <button class="lt__top" type="button" data-hl><span class="hl">${T('Back to top ↑')}</span></button>
        </footer>
      </div>
    </div>
    <div class="dp-pill lt__pill" aria-hidden="true"><span>${T('Click to copy')}</span></div>`;

  /* ---------- State ---------- */
  let root = null; let backdrop = null; let panel = null; let inner = null; let title = null; let split = null;
  let sheets = []; let closeBtn = null; let hidePanelPill = () => {};
  let isOpen = false; let pushed = false; let trigger = null; let lenisWasOn = false; let plenis = null;
  let tl = null; let clockTimer = 0; let inerted = [];

  const lenisLib = () => (window.Lenis ? Promise.resolve() : new Promise((res) => {
    const s = document.createElement('script');
    s.src = 'assets/vendor/lenis.min.js'; s.onload = res; s.onerror = res;
    document.head.appendChild(s);
  }));
  const mobile = () => window.innerWidth < 768;
  const insetPx = () => (mobile() ? 0 : CONFIG.inset * DP.u());
  const activeSheets = () => sheets.slice(0, Math.max(0, Math.min(sheets.length, Math.round(CONFIG.sheets))));

  function applyConfig() {
    if (!root) return;
    root.style.setProperty('--lt-w', `${CONFIG.width}vw`);
    root.style.setProperty('--lt-inset', `${CONFIG.inset}`);
    backdrop.style.backdropFilter = CONFIG.blur > 0 ? `blur(${CONFIG.blur}px)` : '';
    backdrop.style.webkitBackdropFilter = backdrop.style.backdropFilter;
    if (isOpen) gsap.set(backdrop, { opacity: CONFIG.backdrop });
  }

  /* ---------- Hover: lilac bar (fills left → right, leaves left → right) ---------- */
  function highlight(hover, bar) {
    const s = { l: 0, r: 0 };
    let tw = null;
    const paint = () => { bar.style.setProperty('--hl-l', s.l.toFixed(4)); bar.style.setProperty('--hl-r', s.r.toFixed(4)); };
    hover.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (tw) tw.kill();
      if (s.r - s.l < 0.002) { s.l = 0; s.r = 0; }
      tw = gsap.to(s, { l: 0, r: 1, duration: DP.REDUCED ? 0 : CONFIG.hoverDuration, ease: CONFIG.hoverEase, onUpdate: paint });
    });
    hover.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (tw) tw.kill();
      tw = gsap.to(s, {
        l: s.r, duration: DP.REDUCED ? 0 : CONFIG.hoverDuration, ease: CONFIG.hoverEase, onUpdate: paint,
        onComplete: () => { s.l = 0; s.r = 0; paint(); }
      });
    });
  }

  /* ---------- "Click to copy" pill (follows the cursor over the email) ---------- */
  function bindCopy(copyBtn, mail, pill, live, scrollHost) {
    let pillX = null; let pillY = null; let pillOn = false; let pillTimer = 0;
    const pillText = (txt) => { pill.firstElementChild.textContent = txt; };
    function pillAt(x, y, instant) {
      const p = DP.pillAt(x, y, pill);   // gap + text size: panel G › Site
      if (instant || !pillX) { gsap.set(pill, { x: p.x, y: p.y }); }
      else { pillX(p.x); pillY(p.y); }
    }
    function pillShow(on) {
      if (on === pillOn) return;
      pillOn = on;
      if (DP.pillShown) DP.pillShown('lt', on);   // centred pills hide the dot (G › Site › Pills)
      gsap.to(pill, {
        autoAlpha: on ? 1 : 0, scale: on ? 1 : 0.6,
        duration: DP.REDUCED ? 0 : (on ? 0.45 : 0.3), ease: on ? 'custom-our' : 'power2.out', overwrite: 'auto'
      });
    }

    highlight(mail, mail);

    // Pill: in over the address text, out when the pointer leaves it
    gsap.set(pill, { autoAlpha: 0, scale: 0.6, xPercent: 0, yPercent: 0 });
    pillX = gsap.quickTo(pill, 'x', { duration: 0.45, ease: 'power3.out' });
    pillY = gsap.quickTo(pill, 'y', { duration: 0.45, ease: 'power3.out' });
    mail.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !CONFIG.copyPill) return;
      clearTimeout(pillTimer);
      pillText(T('Click to copy'));
      pillAt(e.clientX, e.clientY, true);
      pillShow(true);
    });
    mail.addEventListener('pointermove', (e) => { if (pillOn && e.pointerType === 'mouse') pillAt(e.clientX, e.clientY); });
    mail.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(pillTimer); pillShow(false); } });
    const onScroll = () => { if (pillOn && !mail.matches(':hover')) pillShow(false); };
    scrollHost.addEventListener('scroll', onScroll, { passive: true });

    // Copy the address
    copyBtn.addEventListener('click', (e) => {
      copy(copyBtn.dataset.copy).then((ok) => {
        // Clipboard blocked: select the address so Ctrl/⌘ + C works
        if (!ok) window.getSelection().selectAllChildren(mail);
        const msg = ok ? T('Copied!') : `${T('Selected - press')} ${/Mac|iP/.test(navigator.platform) ? '⌘' : 'Ctrl'} + C`;
        live.textContent = msg;
        if (!CONFIG.copyPill) return;
        pillText(msg);
        // touch / keyboard: show the pill where the tap was (or under the address)
        if (e.pointerType !== 'mouse') {
          const r = mail.getBoundingClientRect();
          pillAt(e.clientX || r.left, e.clientY || r.bottom, true);
          pillShow(true);
        }
        clearTimeout(pillTimer);
        pillTimer = setTimeout(() => {
          if (mail.matches(':hover')) pillText(T('Click to copy')); else pillShow(false);
          live.textContent = '';
        }, ok ? 1600 : 3200);
      });
    });

    return () => {
      clearTimeout(pillTimer);
      pillShow(false);
      live.textContent = '';
    };
  }

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.className = 'lt';
    root.innerHTML = template();
    document.body.appendChild(root);
    backdrop = root.querySelector('.lt__backdrop');
    sheets = [...root.querySelectorAll('.lt__sheet')];
    panel = root.querySelector('.lt__panel');
    inner = root.querySelector('.lt__inner');
    title = root.querySelector('.lt__title');
    closeBtn = root.querySelector('.lt__close');
    applyConfig();

    backdrop.addEventListener('click', () => close());
    closeBtn.addEventListener('click', () => close());
    root.querySelector('.lt__top').addEventListener('click', () => {
      if (plenis) plenis.scrollTo(0, { duration: 1.2 }); else panel.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Cursor: "Close" over the tinted page, the plain dot over the panel
    root.addEventListener('pointerover', (e) => {
      if (!isOpen) return;
      Cursor.set(e.target.closest('.lt__panel') ? 'default' : 'close');
    });

    // Lilac bar on the email and every link
    root.querySelectorAll('[data-hl]').forEach((a) => highlight(a, a.querySelector('.hl')));
    const copyBtn = root.querySelector('.lt-copy');
    hidePanelPill = bindCopy(copyBtn, copyBtn.querySelector('.lt-copy__mail'),
      root.querySelector('.lt__pill'), root.querySelector('.lt-copy__live'), panel);

    // FAQ accordion
    root.querySelectorAll('.lt-q').forEach((li) => {
      const btn = li.querySelector('.lt-q__btn');
      const ans = li.querySelector('.lt-q__a');
      gsap.set(ans, { height: 0 });
      btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        li.classList.toggle('is-open', open);
        gsap.to(ans, { height: open ? 'auto' : 0, duration: DP.REDUCED ? 0 : 0.7, ease: 'custom-our', overwrite: 'auto' });
      });
    });

    // Close on a sample link: the page transition takes over
    root.querySelectorAll('.lt-offer__sample').forEach((a) => a.addEventListener('click', () => { pushed = false; }));
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(() => true, () => legacyCopy(text));
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    root.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  /* ---------- Clock (Hanoi) — only when CONFIG.clock ---------- */
  const partsFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
  const labelFmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
  function tick() {
    if (!root || !root.querySelector('.lt-clock')) return;
    const now = new Date();
    const pick = Object.fromEntries(partsFmt.formatToParts(now).map((x) => [x.type, +x.value || 0]));
    const h = pick.hour % 12; const m = pick.minute; const s = pick.second;
    root.querySelector('.lt-clock__h').setAttribute('transform', `rotate(${(h + m / 60) * 30} 32 32)`);
    root.querySelector('.lt-clock__m').setAttribute('transform', `rotate(${(m + s / 60) * 6} 32 32)`);
    root.querySelector('.lt-clock__s').setAttribute('transform', `rotate(${s * 6} 32 32)`);
    root.querySelector('.lt-clock__time').textContent = labelFmt.format(now);
  }

  /* ---------- Open / close ---------- */
  function setInert(on) {
    if (on) {
      inerted = [...document.body.children].filter((el) => el !== root && !el.inert
        && !/^(SCRIPT|STYLE|LINK|CANVAS)$/.test(el.tagName)
        && !el.classList.contains('cursor') && !el.classList.contains('lil-gui'));
      inerted.forEach((el) => { el.inert = true; });
    } else {
      inerted.forEach((el) => { el.inert = false; });
      inerted = [];
    }
  }

  // off-screen to the right: its own width, plus the gap to the edge
  const OUT = () => ({ xPercent: 100, x: insetPx() + 2 });

  function open({ fromHistory = false } = {}) {
    if (isOpen) return;
    build();
    isOpen = true;
    if (DP.stat) DP.stat('lets-talk');
    trigger = document.activeElement;

    // the mobile menu steps aside first
    if (html.classList.contains('menu-open')) { const t = document.querySelector('.menu-toggle'); if (t) t.click(); }
    if (!fromHistory && window.location.hash !== HASH) { history.pushState({ dpConnect: true }, '', HASH); pushed = true; }

    html.classList.add('lt-open');
    const lenis = DP.lenis;
    lenisWasOn = !!(lenis && !lenis.isStopped);
    if (lenis) lenis.stop();
    setInert(true);
    Cursor.set('default');   // the pointer is on the trigger, where the panel lands

    if (CONFIG.clock) { tick(); clearInterval(clockTimer); clockTimer = setInterval(tick, 1000); }

    panel.scrollTop = 0;
    if (plenis) plenis.scrollTo(0, { immediate: true });
    if (CONFIG.smoothScroll && !DP.REDUCED && !plenis) {
      lenisLib().then(() => {
        if (plenis || !window.Lenis) return;
        plenis = new window.Lenis({ wrapper: panel, content: inner, duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
        gsap.ticker.add((time) => { if (plenis) plenis.raf(time * 1000); });
      });
    }

    root.classList.add('is-open');
    if (!split && DP.splitLines) split = DP.splitLines(title);
    const items = root.querySelectorAll('[data-lt-item]');
    const rise = CONFIG.contentRise * (mobile() ? 1 : DP.u());
    const R = DP.REDUCED;
    const live = activeSheets();
    const lead = R ? 0 : live.length * CONFIG.sheetGap;   // the panel leaves after the sheets
    if (tl) tl.kill();
    gsap.set(backdrop, { opacity: 0 });
    gsap.set(sheets, { ...OUT(), visibility: 'hidden' });
    gsap.set(live, { visibility: 'visible' });
    gsap.set(panel, OUT());
    if (split) DP.hideLines(split);
    gsap.set(items, { y: rise, opacity: 0 });
    gsap.set(closeBtn, { yPercent: -160 });

    tl = gsap.timeline();
    tl.to(backdrop, { opacity: CONFIG.backdrop, duration: R ? 0 : CONFIG.openDuration * 0.8, ease: 'power2.out' }, 0);
    // main: sheets, then the panel — one move, staggered
    live.forEach((sh, i) => {
      tl.to(sh, { xPercent: 0, x: 0, duration: R ? 0 : CONFIG.openDuration, ease: CONFIG.openEase }, R ? 0 : i * CONFIG.sheetGap);
    });
    tl.to(panel, { xPercent: 0, x: 0, duration: R ? 0 : CONFIG.openDuration, ease: CONFIG.openEase }, lead);
    // secondary: copy
    const c0 = R ? 0 : lead + CONFIG.contentDelay;
    tl.add(split ? DP.revealLines(split) : gsap.set({}, {}), c0)
      .to(items, { y: 0, opacity: 1, duration: R ? 0 : CONFIG.contentDuration, stagger: R ? 0 : CONFIG.stagger, ease: 'custom-our' }, R ? 0 : c0 + 0.1)
      .to(closeBtn, { yPercent: 0, duration: R ? 0 : 0.9, ease: 'custom-our' }, R ? 0 : c0 + 0.15)
      .set(live, { visibility: 'hidden' });   // hidden under the panel: nothing to paint

    requestAnimationFrame(() => panel.focus({ preventScroll: true }));
  }

  function close({ fromHistory = false } = {}) {
    if (!isOpen) return;
    isOpen = false;
    clearInterval(clockTimer);
    hidePanelPill();
    if (!fromHistory) {
      if (pushed && history.state && history.state.dpConnect) history.back();
      else if (window.location.hash === HASH) history.replaceState(history.state, '', window.location.pathname + window.location.search);
    }
    pushed = false;

    if (tl) tl.kill();
    const R = DP.REDUCED;
    const live = CONFIG.sheetsOnClose ? activeSheets() : [];
    tl = gsap.timeline({
      onComplete: () => {
        root.classList.remove('is-open');
        html.classList.remove('lt-open');
      }
    })
      .to(panel, { ...OUT(), duration: R ? 0 : CONFIG.closeDuration, ease: CONFIG.closeEase }, 0)
      .to(backdrop, { opacity: 0, duration: R ? 0 : CONFIG.closeDuration * 0.9 + live.length * CONFIG.sheetGap, ease: 'power2.inOut' }, 0);
    // the sheets trail it out, nearest first
    gsap.set(live, { visibility: 'visible', xPercent: 0, x: 0 });
    live.slice().reverse().forEach((sh, i) => {
      tl.to(sh, { ...OUT(), duration: R ? 0 : CONFIG.closeDuration, ease: CONFIG.closeEase }, R ? 0 : (i + 1) * CONFIG.sheetGap);
    });

    setInert(false);
    if (DP.lenis && lenisWasOn) DP.lenis.start();
    Cursor.set('default');
    if (trigger && trigger.focus && document.contains(trigger)) trigger.focus({ preventScroll: true });
    trigger = null;
  }

  // Keep the mailto fallback until JS is ready. Bind on the actual document
  // only, not on the miniature copy rendered by the About page.
  const aboutLink = document.querySelector('.ab-doc a.ab-link[href^="mailto:"]');
  if (aboutLink) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ab-link hl';
    button.dataset.copy = EMAIL;
    button.textContent = aboutLink.textContent;
    button.setAttribute('aria-label', T('Click to copy') + ' ' + EMAIL);
    aboutLink.replaceWith(button);
    const tip = document.createElement('div');
    tip.className = 'dp-pill';
    tip.setAttribute('aria-hidden', 'true');
    tip.appendChild(document.createElement('span'));
    const live = document.createElement('span');
    live.className = 'sr-only';
    live.setAttribute('aria-live', 'polite');
    document.body.append(tip, live);
    bindCopy(button, button, tip, live, window);
  }

  /* ---------- Wiring ---------- */
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('[data-connect], a[href="#lets-talk"]');
    if (!a) return;
    e.preventDefault();
    open();
  }, true);   // capture: before the page's own click handlers

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) { e.stopPropagation(); close(); }
  }, true);

  window.addEventListener('popstate', () => {
    if (window.location.hash === HASH) { if (!isOpen) open({ fromHistory: true }); }
    else if (isOpen) close({ fromHistory: true });
  });

  // Deep link (…#lets-talk): open once the page intro has settled
  if (window.location.hash === HASH) {
    const wait = () => {
      if (!html.classList.contains('is-ready')) { setTimeout(wait, 200); return; }
      setTimeout(() => open({ fromHistory: true }), 1400);
    };
    wait();
  }

  DP.Connect = { open: () => open(), close: () => close(), get isOpen() { return isOpen; }, config: CONFIG };

  /* ---------- Panel G ---------- */
  if (DP.createTuner) {
    DP.createTuner({
      id: 'connect',
      title: 'Let’s talk',
      config: CONFIG,
      apply: applyConfig,
      build(f, apply) {
        const l = f.addFolder('Panel');
        l.add(CONFIG, 'width', 35, 100, 1).name('Width (% of screen)').onChange(apply);
        l.add(CONFIG, 'inset', 0, 48, 1).name('Gap to screen edge (px)').onChange(apply);
        l.add(CONFIG, 'backdrop', 0, 0.9, 0.01).name('Page tint').onChange(apply);
        l.add(CONFIG, 'blur', 0, 24, 1).name('Page blur (px)').onChange(apply);
        l.add(CONFIG, 'clock').name('Local time row (reload)');
        l.add(CONFIG, 'smoothScroll').name('Smooth scroll (reload)');
        const m = f.addFolder('Motion · main (panel)');
        m.add(CONFIG, 'openDuration', 0.2, 2.5, 0.05).name('Open (s)');
        m.add(CONFIG, 'openEase', DP.EASES).name('Open ease');
        m.add(CONFIG, 'closeDuration', 0.2, 2.5, 0.05).name('Close (s)');
        m.add(CONFIG, 'closeEase', DP.EASES).name('Close ease');
        m.add(CONFIG, 'sheets', 0, 3, 1).name('Colour sheets ahead');
        m.add(CONFIG, 'sheetGap', 0, 0.3, 0.01).name('Sheet stagger (s)');
        m.add(CONFIG, 'sheetsOnClose').name('Sheets trail on close');
        const c = f.addFolder('Motion · content (secondary)');
        c.add(CONFIG, 'contentDelay', 0, 1.2, 0.05).name('Delay after panel (s)');
        c.add(CONFIG, 'contentRise', 0, 120, 1).name('Rise (px)');
        c.add(CONFIG, 'contentDuration', 0.2, 2, 0.05).name('Duration (s)');
        c.add(CONFIG, 'stagger', 0, 0.3, 0.01).name('Stagger (s)');
        const h = f.addFolder('Hover');
        h.add(CONFIG, 'hoverDuration', 0.1, 1.5, 0.05).name('Lilac bar (s)');
        h.add(CONFIG, 'hoverEase', DP.EASES).name('Lilac bar ease');
        h.add(CONFIG, 'copyPill').name('"Click to copy" pill');
        f.add({ preview: () => (isOpen ? close() : open()) }, 'preview').name('▶ Open / close');
      }
    });
  }
})();
