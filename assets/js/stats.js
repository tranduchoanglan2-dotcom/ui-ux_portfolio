/* ==========================================================================
   stats.js - visitor numbers for the /stats dashboard (GoatCounter)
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
   • Not counted: this computer, robots, Lighthouse, localhost, and a browser
     with "Không đếm máy này" on in /stats (localStorage dp:nostats).
   ========================================================================== */
(() => {
  const CONFIG = {
    site: 'tranduchoanglan2',   // <site>.goatcounter.com; '' turns all of this off
    vitals: true                // also report real visitors' speed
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
    const url = `https://${CONFIG.site}.goatcounter.com/count?${data}`;
    if (!navigator.sendBeacon || !navigator.sendBeacon(url)) new Image().src = url;
  }

  send(page(), document.title);
  try {
    if (!off() && !sessionStorage.getItem('dp:visit')) {
      sessionStorage.setItem('dp:visit', '1');
      send('visit', 'visit', true, true);
    }
  } catch (e) { /* storage blocked: the page views still count */ }

  /* ---------- Clicks ---------- */
  const click = (name) => send(name, name, true);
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

  /* ---------- Real visitors' speed (LCP, INP, CLS) ---------- */
  if (!CONFIG.vitals || off() || !window.PerformanceObserver) return;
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
    if (rated.length) click(`vitals ${here} ${rated.join(' ')}`);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') report(); });
  window.addEventListener('pagehide', report);
})();
