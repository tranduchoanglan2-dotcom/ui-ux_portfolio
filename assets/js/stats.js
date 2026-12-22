/* ==========================================================================
   stats.js - visitor numbers for the /stats dashboard (GoatCounter), and the
   visitor's own log for the console on About (console.js)
   • No cookies, nothing personal: a page address, where the visitor came from,
     the screen size, and a few named clicks go to GoatCounter's /count.
   • Loaded async and last on every page, so it never holds the page up.
   • "visit" once per tab: GoatCounter counts visitors per page only, so this
     one event stands for the visitor (country, source, device).
   • Clicks: "cv en|vi", "lets-talk", "email copy|app", "lang en|vi",
     "unlock <project>", "link <site>". Pages call DP.stat('name') for the ones
     a click on a link does not show (Let's talk, language, unlock).
   • Speed as real visitors get it: one "vitals <page> lcp-good inp-poor
     cls-good" per page view, rated with Google's limits.
   • What visitors do, once per tab each, for the console in /stats:
       "step project|read|cv|talk|email"   the funnel
       "read <project> 25|50|75|100"       how far down a case study
       "time <section> 3|15|60"            seconds spent on a part of the site
       "rage <page>"                       five fast clicks on the same spot
     Seconds only count while the tab is in front and the visitor is active.
   • The visitor's own log stays in their browser (localStorage dp:seen,
     sessionStorage dp:session). It is kept even where nothing is sent.
   • Not counted: this computer, robots, Lighthouse, localhost, and a browser
     with "Không đếm máy này" on in /stats (localStorage dp:nostats).
   ========================================================================== */
(() => {
  const CONFIG = {
    site: 'tranduchoanglan2',   // <site>.goatcounter.com; '' turns all of this off
    vitals: true,               // also report real visitors' speed
    record: true,               // log what the visitor does (console on About, funnel in /stats)
    idle: 20                    // s without moving, scrolling or typing = not paying attention
  };
  const DP = window.DP = window.DP || {};

  const off = () => {
    try { if (localStorage.getItem('dp:nostats')) return true; } catch (e) { /* storage blocked */ }
    return !CONFIG.site || navigator.webdriver || /Lighthouse|Headless/.test(navigator.userAgent)
      || !/(^|\.)dylantran\.me$/.test(location.hostname) || window.top !== window;
  };
  const page = () => location.pathname.replace(/(.)\/$/, '$1');

  function send(path, title, event, source = !event) {
    if (off()) return;
    const data = new URLSearchParams({
      p: path,
      t: title,
      s: [screen.width, screen.height, window.devicePixelRatio || 1].join(','),
      rnd: Math.random().toString(36).slice(2, 7)
    });
    if (event) data.set('e', 'true');
    if (source) { data.set('r', document.referrer); data.set('q', location.search); }
    queue.push(`https://${CONFIG.site}.goatcounter.com/count?${data}`);
    if (document.visibilityState === 'hidden') flush();
    else if (!timer) pump();
  }
  // GoatCounter takes 4 a second from one visitor: space them out, and send what is left on the way out
  const queue = []; let timer = 0;
  const post = (url) => { if (!navigator.sendBeacon || !navigator.sendBeacon(url)) new Image().src = url; };
  function pump() { timer = 0; if (queue.length) { post(queue.shift()); timer = setTimeout(pump, 300); } }
  function flush() { while (queue.length) post(queue.shift()); }

  send(page(), document.title);
  try {
    if (!off() && !sessionStorage.getItem('dp:visit')) {
      sessionStorage.setItem('dp:visit', '1');
      send('visit', 'visit', true, true);
    }
  } catch (e) { /* storage blocked: the page views still count */ }

  /* ---------- Clicks ---------- */
  const count = (name) => send(name, name, true);
  const click = (name) => { count(name); note(name); };
  DP.stat = click;

  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('a[href], [data-copy]');
    if (!el) return;
    if (el.hasAttribute('data-copy')) { click('email copy'); return; }
    if (el.hasAttribute('data-cv')) { click(/-VI\.pdf/.test(el.href) ? 'cv vi' : 'cv en'); return; }
    if (el.hasAttribute('data-connect')) return;   // connect.js reports the panel itself
    if (el.protocol === 'mailto:') { click('email app'); return; }
    if (/^http/.test(el.protocol) && el.host !== location.host) click('link ' + el.hostname.replace(/^www\./, ''));
  }, true);

  /* ---------- What the visitor does ---------- */
  const LEVELS = [3, 15, 60];      // s on one part of the site: glanced at, read, studied
  const STEPS = ['visit', 'project', 'read', 'cv', 'talk', 'email'];
  const SECTIONS = {               // <body data-page>: [name, selector]; the minimap on About holds a copy of the column
    home: [['home', '.home']],
    works: [['works', '.w-grid'], ['others', '.others']],
    project: [['case', '.project']],
    about: [['intro', '.about > .ab-doc .ab-intro'], ['certs', '.about > .ab-doc .ab-certs'], ['skills', '.about > .ab-doc .ab-skills'],
      ['exp', '.about > .ab-doc .ab-exp'], ['tools', '.about > .ab-doc .ab-tools'], ['console', '.con']]
  };
  const kept = (box, key, fallback) => {
    try { return { ...fallback, ...JSON.parse(window[box].getItem(key) || '{}') }; } catch (e) { return fallback; }
  };
  const keep = (box, key, v) => { try { window[box].setItem(key, JSON.stringify(v)); } catch (e) { /* storage blocked or full */ } };
  const newAll = () => ({ first: Date.now(), views: 0, ms: 0, sec: {}, done: {}, projects: [], cv: 0, talk: 0 });
  const newTab = () => ({ start: Date.now(), ms: 0, sec: {}, pages: 0, log: [], sent: [], last: '' });
  let all = kept('localStorage', 'dp:seen', newAll());       // every visit from this browser
  let tab = kept('sessionStorage', 'dp:session', newTab());  // this tab
  let idle = false; let active = Date.now(); let section = '';
  const change = (fn) => { all = kept('localStorage', 'dp:seen', all); fn(all); keep('localStorage', 'dp:seen', all); };   // re-read: another tab may have written
  const tell = () => { keep('sessionStorage', 'dp:session', tab); document.dispatchEvent(new Event('dp:behavior')); };
  function log(text, alert) {
    if (!CONFIG.record) return;
    tab.log.push(alert ? [Date.now(), text, 1] : [Date.now(), text]);
    if (tab.log.length > 60) tab.log.shift();
    tell();
  }
  const once = (name) => { if (!tab.sent.includes(name)) { tab.sent.push(name); count(name); } };
  function step(name) {
    change((a) => { a.done[name] = a.done[name] || Date.now(); });
    if (name !== 'visit') once('step ' + name);
  }
  /** Named clicks (DP.stat) as they read in the log */
  function note(name) {
    if (!CONFIG.record) return;
    const [kind, rest] = name.split(/ (.+)/);
    const text = { cv: `open_cv: ${rest}`, 'lets-talk': 'open_lets_talk', email: rest === 'copy' ? 'copy_email' : 'write_email',
      lang: `switch_language: ${rest}`, unlock: `unlock: ${rest}`, link: `open_link: ${rest}` }[kind];
    if (!text) return;
    tab.last = text;
    if (kind === 'cv') { change((a) => { a.cv++; }); step('cv'); }
    if (kind === 'lets-talk') { change((a) => { a.talk++; }); step('talk'); }
    if (kind === 'email') step('email');
    log(text);
    if (kind === 'unlock') openProject();
  }

  const project = document.body.dataset.page === 'project' && window.__PROJECT;
  const locked = () => !!(DP.Lock && DP.Lock.isLocked(project));
  function openProject() {
    if (!project || locked()) return;
    change((a) => { if (!a.projects.includes(project.id)) a.projects.push(project.id); });
    step('project');
    log(`open_project: ${project.id}`);
  }

  let parts = []; const viewed = new Set(); const depths = new Set();
  /** The part of the page in the middle of the window */
  function current() {
    if (DP.Connect && DP.Connect.isOpen) return 'talk';
    const mid = window.innerHeight / 2; let best = ''; let gap = Infinity;
    parts.forEach(([name, el]) => {
      const r = el.getBoundingClientRect();
      const d = !r.height ? Infinity : r.top > mid ? r.top - mid : Math.max(0, mid - r.bottom);
      if (d < gap) { gap = d; best = name; }
    });
    return best;
  }
  /** 0 to 1: the case study by its slices (those not loaded yet have no height), other pages by the scrollbar */
  function depth() {
    const slices = project ? [...document.querySelectorAll('.p-case > *')] : [];
    if (slices.length) {
      return slices.reduce((sum, el) => {
        const r = el.getBoundingClientRect();
        return sum + (r.height > 40 ? Math.min(1, Math.max(0, (window.innerHeight - r.top) / r.height)) : 0);
      }, 0) / slices.length;
    }
    const room = document.documentElement.scrollHeight - window.innerHeight;
    return room > 40 ? window.scrollY / room : 0;
  }
  function readDepth() {
    if (project && locked()) return;
    const at = depth();
    [25, 50, 75, 100].forEach((n) => {
      if (at * 100 < n - 1.5 || depths.has(n)) return;
      depths.add(n);
      log(project ? `read: ${project.id} ${n}%` : `scroll_depth: ${n}%`);
      if (project) { once(`read ${project.id} ${n}`); if (n >= 50) step('read'); }
    });
  }
  const covered = () => { const pre = document.querySelector('.preloader'); return !!(pre && pre.offsetHeight && pre.getBoundingClientRect().bottom > 1); };

  let ticked = performance.now();
  function tick() {
    const now = performance.now(); const ms = Math.min(2000, now - ticked);
    ticked = now;
    if (document.visibilityState === 'hidden' || covered()) return;
    if (!idle && Date.now() - active > CONFIG.idle * 1000) { idle = true; log(`idle: ${CONFIG.idle}s`); }
    if (idle) { tell(); return; }
    section = current();
    change((a) => { a.ms += ms; if (section) a.sec[section] = (a.sec[section] || 0) + ms; });
    tab.ms += ms;
    if (section) {
      tab.sec[section] = (tab.sec[section] || 0) + ms;
      if (!viewed.has(section)) { viewed.add(section); if (section !== 'talk') log(`view_section: ${section}`); }
      LEVELS.forEach((n) => { if (tab.sec[section] >= n * 1000) once(`time ${section} ${n}`); });
    }
    readDepth();
    tell();
  }

  DP.Behavior = {
    get all() { return all; }, get tab() { return tab; }, get idle() { return idle; }, get section() { return section; },
    config: CONFIG, steps: STEPS,
    clear() {
      all = { ...newAll(), views: 1 }; tab = { ...newTab(), pages: 1, sent: tab.sent };   // sent: nothing is counted twice
      keep('localStorage', 'dp:seen', all); viewed.clear();
      step('visit'); log('data_cleared');
    }
  };
  if (CONFIG.record) {
    parts = (SECTIONS[document.body.dataset.page] || []).map(([name, sel]) => [name, document.querySelector(sel)]).filter(([, el]) => el);
    const awake = () => { active = Date.now(); if (idle) { idle = false; log('attention: ACTIVE'); } };
    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchmove'].forEach((e) => window.addEventListener(e, awake, { passive: true, capture: true }));
    let away = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { away = Date.now(); return; }
      ticked = performance.now(); active = Date.now();
      if (away) log(`back_to_tab: away ${Math.round((Date.now() - away) / 1000)}s`);
    });
    let fast = [];
    document.addEventListener('click', (e) => {
      const t = Date.now();
      fast = fast.filter((c) => t - c.t < 2000 && Math.hypot(c.x - e.clientX, c.y - e.clientY) < 40).concat({ t, x: e.clientX, y: e.clientY });
      if (fast.length < 5) return;
      fast = [];
      log('rage_click: x5', true);
      once('rage ' + page());
    }, true);
    change((a) => { a.views++; });
    tab.pages++;
    log(`page_view: ${location.protocol === 'file:' ? location.pathname.split('/').pop() : page()}`);
    step('visit');
    openProject();
    setInterval(tick, 1000);
  }
  document.dispatchEvent(new Event('dp:behavior'));

  /* ---------- Real visitors' speed (LCP, INP, CLS) ---------- */
  if (CONFIG.vitals && !off() && window.PerformanceObserver) vitals();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);

  function vitals() {
    const LIMITS = { lcp: [2500, 4000], inp: [200, 500], cls: [0.1, 0.25] };
    const seen = {};
    const here = page();
    const observe = (type, each, options) => {
      try { new PerformanceObserver((l) => l.getEntries().forEach(each)).observe({ type, buffered: true, ...options }); } catch (e) { /* not in this browser */ }
    };

    // LCP: the largest thing painted before the visitor first scrolls or taps (the browser stops there itself)
    observe('largest-contentful-paint', (e) => { seen.lcp = e.startTime; });

    // CLS: the worst burst of shifts (gaps under 1s, 5s at most)
    if ((PerformanceObserver.supportedEntryTypes || []).includes('layout-shift')) {
      let sum = 0; let first = 0; let last = 0;
      seen.cls = 0;
      observe('layout-shift', (e) => {
        if (e.hadRecentInput) return;
        if (sum && e.startTime - last < 1000 && e.startTime - first < 5000) sum += e.value;
        else { sum = e.value; first = e.startTime; }
        last = e.startTime;
        seen.cls = Math.max(seen.cls, sum);
      });
    }

    // INP: the slowest tap, click or key (short visits, so the very slowest one)
    observe('event', (e) => { if (e.interactionId) seen.inp = Math.max(seen.inp || 0, e.duration); }, { durationThreshold: 40 });
    observe('first-input', (e) => { seen.inp = Math.max(seen.inp || 0, e.duration); });

    // Report once, when the visitor leaves: another tab or app (visibilitychange) or another page (pagehide)
    let reported = document.visibilityState === 'hidden';   // opened in a background tab: its times mean nothing
    function report() {
      if (reported) return;
      reported = true;
      const rated = Object.keys(LIMITS).filter((k) => seen[k] !== undefined)
        .map((k) => `${k}-${seen[k] <= LIMITS[k][0] ? 'good' : seen[k] <= LIMITS[k][1] ? 'ok' : 'poor'}`);
      if (rated.length) count(`vitals ${here} ${rated.join(' ')}`);
    }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') report(); });
    window.addEventListener('pagehide', report);
  }
})();
