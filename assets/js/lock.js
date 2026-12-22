/* ==========================================================================
   lock.js — projects that need a password, or are not public yet
   • Pages CMS › Dự án › "Truy cập" (projects.json `access`):
       public (default) | unavailable | password (+ the `password` field).
     tools/make_dist.py swaps the password for `lock` = SHA-256 of
     "<id>:<password>", so dist/ ships no plain password.
   • Light lock (chosen 18/12): the case study images keep public URLs and the
     repo is public. It keeps visitors of the site out, not someone who digs
     through the source or the repo.
   • Click a locked project (Home slider, Works card, Next project, a sample in
     Let's talk) → a dialog over the page. Right password → the normal way in
     (image expand / page transition). A direct link → the same dialog over
     the project hero; project.js builds the case study only after it.
   • Unlocked projects are remembered in this browser (localStorage
     dp:unlock = { id: lock }); a new password locks them again.
   • Panel G › "Locked projects": lock icon on the cards, motion, previews.
   ========================================================================== */
(() => {
  const DP = window.DP;
  if (!DP || !DP.gsap) return;
  const { gsap, Cursor } = DP;
  const html = document.documentElement;
  const T = (s) => (window.I18N ? window.I18N.t(s) : s);
  const KEY = 'dp:unlock';

  const CONFIG = {
    badge: true,          // lock icon after the title on Home / Works cards
    backdrop: 0.42,       // page tint (same as Let's talk)
    duration: 0.9,        // s, dialog in
    rise: 40              // design px the dialog rises as it comes in
  };

  /* ---------- State of each project ---------- */
  const list = () => window.PROJECTS || [];
  const byId = (id) => (id ? list().find((x) => x.id === id) : null);
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const remember = (p) => {
    try { const s = saved(); s[p.id] = p.lock; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode */ }
  };
  /** 'public' | 'unavailable' | 'password' (password without its hash counts as unavailable) */
  function kind(p) {
    if (!p) return 'public';
    if (p.access === 'unavailable') return 'unavailable';
    if (p.access === 'password') return p.lock ? 'password' : 'unavailable';
    return 'public';
  }
  const isLocked = (p) => {
    const k = kind(p);
    return k === 'unavailable' || (k === 'password' && saved()[p.id] !== p.lock);
  };

  // same recipe as tools/make_dist.py: sha256("<id>:<password trimmed, NFC>")
  async function digest(id, pw) {
    if (!window.crypto || !crypto.subtle) return '';   // plain http on a LAN address: no WebCrypto
    const data = new TextEncoder().encode(`${id}:${pw.trim().normalize('NFC')}`);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // project.html?p=<id> (local files) or /works/<id> (built site)
  function idFromHref(href) {
    let url;
    try { url = new URL(href, window.location.href); } catch (e) { return null; }
    if (url.protocol !== window.location.protocol || url.host !== window.location.host) return null;
    if (/project\.html$/.test(url.pathname)) return url.searchParams.get('p');
    const m = url.pathname.match(/\/works\/([a-z0-9-]+)\/?$/);
    return m ? m[1] : null;
  }

  /* ---------- Lock icon for the cards (shown with html.lock-badge) ---------- */
  const ICON = '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="0.5" y="6" width="11" height="8"/></svg>';
  const badge = (p) => (isLocked(p) ? `<span class="lk-badge">${ICON}</span>` : '');
  const label = (p) => (!isLocked(p) ? '' : kind(p) === 'password' ? T('Password protected') : T('Unavailable'));

  /* ---------- Dialog ---------- */
  let root = null; let backdrop = null; let card = null; let form = null; let input = null;
  let error = null; let okBtn = null; let closeBtn = null; let askBtn = null; let items = [];
  let isOpen = false; let current = null; let opts = {}; let tl = null;
  let inerted = []; let lenisWasOn = false; let trigger = null; let checking = false;

  const roll = (s) => `<span class="btn__roll"><span>${s}</span><span aria-hidden="true">${s}</span></span>`;

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.className = 'lk';
    root.innerHTML = `
      <div class="lk__backdrop"></div>
      <div class="lk__card" role="dialog" aria-modal="true" aria-labelledby="lk-title" aria-describedby="lk-text" tabindex="-1" data-cursor="default">
        <p class="lk__eyebrow lk__item"><span class="lk__dot"></span><span class="lk__kind"></span></p>
        <h2 class="lk__title lk__item" id="lk-title"></h2>
        <p class="lk__text lk__item" id="lk-text"></p>
        <form class="lk__form" novalidate>
          <div class="lk__field lk__item">
            <label class="sr-only" for="lk-pw"></label>
            <input class="lk__input" id="lk-pw" type="password" autocomplete="off" autocapitalize="off" spellcheck="false">
            <p class="lk__error" aria-live="polite"></p>
          </div>
          <div class="lk__actions lk__item">
            <button class="btn btn--dark lk__ok" type="submit"></button>
            <button class="btn lk__close" type="button"></button>
          </div>
          <button class="lk__ask lk__item" type="button"></button>
        </form>
      </div>`;
    document.body.appendChild(root);
    backdrop = root.querySelector('.lk__backdrop');
    card = root.querySelector('.lk__card');
    form = root.querySelector('.lk__form');
    input = root.querySelector('.lk__input');
    error = root.querySelector('.lk__error');
    okBtn = root.querySelector('.lk__ok');
    closeBtn = root.querySelector('.lk__close');
    askBtn = root.querySelector('.lk__ask');

    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    closeBtn.addEventListener('click', () => (opts.page ? back() : close()));
    askBtn.addEventListener('click', talk);
    backdrop.addEventListener('click', () => { if (!opts.page) close(); });
    input.addEventListener('input', () => { error.textContent = ''; });
    // Home has no [data-cursor] wiring of its own
    root.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      Cursor.set(e.target.closest('.lk__card') || opts.page ? 'default' : 'close');
    });
  }

  function fill(p) {
    const k = kind(p);
    const set = (el, s) => { el.innerHTML = roll(s); };
    root.dataset.kind = k;
    root.classList.toggle('is-page', !!opts.page);
    root.querySelector('.lk__kind').textContent = k === 'password' ? T('Password protected') : T('Unavailable');
    root.querySelector('.lk__title').textContent = p.title;
    root.querySelector('.lk__text').textContent = k === 'password'
      ? T('This case study is shared on request. Enter the password to view it.')
      : T('This case study isn’t public yet. Get in touch and I’ll walk you through it.');
    root.querySelector('label').textContent = T('Password');
    input.placeholder = T('Password');
    input.value = '';
    error.textContent = '';
    set(okBtn, k === 'password' ? T('View project') : T('Let’s talk'));
    set(closeBtn, opts.page ? T('Back to works') : T('Close'));
    askBtn.textContent = T('Need the password? Let’s talk');
  }

  function setInert(on) {
    if (on) {
      inerted = [...document.body.children].filter((el) => el !== root && !el.inert
        && !/^(SCRIPT|STYLE|LINK|CANVAS)$/.test(el.tagName)
        && !el.classList.contains('cursor') && !el.classList.contains('lil-gui')
        && !el.classList.contains('lt'));   // "Let's talk" can open on top of the dialog
      inerted.forEach((el) => { el.inert = true; });
    } else {
      inerted.forEach((el) => { el.inert = false; });
      inerted = [];
    }
  }

  function open(p, o = {}) {
    if (!p || isOpen) return;
    build();
    current = p; opts = o; isOpen = true; checking = false;
    trigger = document.activeElement;
    fill(p);
    html.classList.add('lk-open');
    const lenis = DP.lenis;
    lenisWasOn = !!(lenis && !lenis.isStopped);
    if (lenis) lenis.stop();
    setInert(true);
    Cursor.set('default');

    root.classList.add('is-open');
    items = [...root.querySelectorAll('.lk__item')].filter((el) => el.offsetParent !== null);
    const R = DP.REDUCED;
    const rise = CONFIG.rise * (window.innerWidth < 768 ? 1 : DP.u());
    if (tl) tl.kill();
    gsap.set(backdrop, { opacity: 0 });
    gsap.set(card, { y: rise, opacity: 0 });
    gsap.set(items, { y: rise * 0.6, opacity: 0 });
    tl = gsap.timeline()
      .to(backdrop, { opacity: CONFIG.backdrop, duration: R ? 0 : CONFIG.duration * 0.7, ease: 'power2.out' }, 0)
      .to(card, { y: 0, opacity: 1, duration: R ? 0 : CONFIG.duration, ease: 'custom-our' }, R ? 0 : 0.05)
      .to(items, { y: 0, opacity: 1, duration: R ? 0 : CONFIG.duration, stagger: R ? 0 : 0.05, ease: 'custom-our' }, R ? 0 : 0.15);
    requestAnimationFrame(() => (kind(p) === 'password' ? input : okBtn).focus({ preventScroll: true }));
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    html.classList.remove('lk-open');
    setInert(false);
    if (DP.lenis && (lenisWasOn || opts.page)) DP.lenis.start();
    if (tl) tl.kill();
    const R = DP.REDUCED;
    tl = gsap.timeline({ onComplete: () => root.classList.remove('is-open') })
      .to(card, { opacity: 0, y: CONFIG.rise * 0.4 * DP.u(), duration: R ? 0 : 0.35, ease: 'power2.in' }, 0)
      .to(backdrop, { opacity: 0, duration: R ? 0 : 0.5, ease: 'power2.inOut' }, 0);
    Cursor.set('default');
    if (trigger && trigger.focus && document.contains(trigger)) trigger.focus({ preventScroll: true });
    trigger = null;
  }

  async function submit() {
    if (!current || checking) return;
    if (kind(current) !== 'password') { talk(); return; }
    if (!input.value.trim()) { wrong(T('Enter the password first.')); return; }
    checking = true;
    const hash = await digest(current.id, input.value);
    checking = false;
    if (!isOpen) return;
    if (hash && hash === current.lock) {
      if (current.id !== 'preview') { remember(current); if (DP.stat) DP.stat('unlock ' + current.id); }
      const go = opts.onUnlock;
      close();
      if (go) go();
    } else wrong(T('That password didn’t work. Try again.'));
  }

  function wrong(msg) {
    error.textContent = msg;
    input.focus({ preventScroll: true });
    input.select();
    if (DP.REDUCED) return;
    gsap.fromTo(input, { x: 0 }, {
      keyframes: { x: [-8, 7, -5, 3, 0] }, duration: 0.45, ease: 'power1.out', overwrite: true, clearProps: 'transform'
    });
  }

  // "Let's talk" opens over the dialog: closing it comes back here
  function talk() { if (DP.Connect) DP.Connect.open(); }

  function back() {
    const works = document.querySelector('.nav a[href*="works"]');
    DP.Transition.leave(works ? works.href : 'works.html');
  }

  /** go() right away, or once the visitor unlocks. Returns true when the dialog opened. */
  function guard(p, go, o = {}) {
    if (!isLocked(p)) { go(); return false; }
    open(p, { ...o, onUnlock: go });
    return true;
  }

  /* ---------- Any other link to a locked project (Next project, Let's talk samples) ----------
     Home and Works mark their own cards [data-lock-own] and call guard() themselves. */
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('data-lock-own')) return;
    const p = byId(idFromHref(a.getAttribute('href')));
    if (!p || !isLocked(p)) return;
    e.preventDefault();
    e.stopPropagation();
    const href = a.href;
    if (DP.Connect && DP.Connect.isOpen) DP.Connect.close();
    open(p, { onUnlock: () => DP.Transition.leave(href) });
  }, true);

  // document, not window: "Let's talk" stops its own Esc at window level first
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isOpen) return;
    e.stopPropagation();
    if (!opts.page) close();
  }, true);

  /* ---------- Panel G ---------- */
  function applyConfig() {
    html.classList.toggle('lock-badge', !!CONFIG.badge);
    if (isOpen) gsap.set(backdrop, { opacity: CONFIG.backdrop });
  }
  applyConfig();

  async function preview(k) {
    const first = list()[0] || {};
    const p = { id: 'preview', title: first.title || 'Project', access: k, lock: k === 'password' ? await digest('preview', 'demo') : '' };
    open(p, { onUnlock: () => {} });
  }

  if (DP.createTuner) {
    DP.createTuner({
      id: 'lock',
      title: 'Locked projects',
      config: CONFIG,
      apply: applyConfig,
      build(f, apply) {
        f.add(CONFIG, 'badge').name('Lock icon on cards').onChange(apply);
        f.add(CONFIG, 'backdrop', 0, 0.9, 0.01).name('Page tint').onChange(apply);
        f.add(CONFIG, 'duration', 0.2, 2, 0.05).name('Open (s)');
        f.add(CONFIG, 'rise', 0, 120, 1).name('Rise (px)');
        f.add({ pw: () => preview('password') }, 'pw').name('▶ Preview: password (demo)');
        f.add({ un: () => preview('unavailable') }, 'un').name('▶ Preview: unavailable');
      }
    });
  }

  DP.Lock = { kind, isLocked, guard, open, close, badge, label, get isOpen() { return isOpen; }, config: CONFIG };
})();
