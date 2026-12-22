/* ==========================================================================
   console.js - "Your visit, measured": the live console at the end of About
   • Shows the visitor their own behaviour on this site: visits, time, where
     they paused, what they clicked, how far down the funnel they are.
     Idea and shape: uxcamp.vn/applied-ux-analytic.
   • stats.js records it (DP.Behavior) and says "dp:behavior" when it changes.
     It lives in this browser only; "Clear my data" empties it.
   • Labels read like event names on purpose and stay English; only the title,
     the text and the button are translated (i18n.js).
   Live tuning: press G › About · console.
   ========================================================================== */
(() => {
  const DP = window.DP;
  const { gsap } = DP;
  const root = document.querySelector('.con');
  if (!root) return;
  const t = (s) => (window.I18N ? window.I18N.t(s) : s);

  const CONFIG = {
    show: true,          // false = About ends as it did before 22/12
    theme: 'light',      // 'light' (the page's own colours) | 'dark'
    idle: 20             // s without moving, scrolling or typing before the state turns IDLE
  };

  const COLUMNS = [['home', 'home'], ['works', 'works'], ['others', 'others'], ['case', 'cases'], ['intro', 'about'], ['certs', 'certs'],
    ['skills', 'skills'], ['exp', 'exp'], ['tools', 'tools'], ['console', 'console'], ['talk', 'talk']];
  const FUNNEL = { visit: 'landing_view', project: 'open_project', read: 'read_case_study_50%', cv: 'open_cv', talk: 'open_lets_talk', email: 'get_email' };

  const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids); return n; };
  const set = (n, text) => { if (n.textContent !== text) n.textContent = text; };
  const two = (n) => String(n).padStart(2, '0');
  const span = (ms) => {
    const s = Math.floor(ms / 1000);
    return s >= 3600 ? `${Math.floor(s / 3600)}h:${two(Math.floor(s / 60) % 60)}m` : `${Math.floor(s / 60)}m:${two(s % 60)}s`;
  };
  const brief = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m${s < 600 ? two(s % 60) : ''}` : `${Math.floor(s / 3600)}h`; };
  const clock = (at) => { const d = new Date(at); return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };
  const day = (at) => new Date(at).toLocaleDateString(document.documentElement.lang === 'vi' ? 'vi-VN' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' });

  /* ---------- Build ---------- */
  const out = {};
  const title = (text, aside) => { const h = el('h3', 'cs__title', `[ ${text} ]`); if (aside) h.append(aside); return h; };
  const rows = (list) => el('dl', 'cs-kv', ...list.map(([key, gap]) => {
    const r = el('div', gap ? 'is-gap' : '', el('dt', '', key), el('span', '', ':'), out[key] = el('dd', '', '-'));
    r.children[1].setAttribute('aria-hidden', 'true');
    return r;
  }));
  const fill = el('i'); const percent = el('span', '', '0%');
  const steps = el('small'); const funnel = {}; const cols = {};
  const stream = el('ul', 'cs-rows');
  const clear = el('button', 'cs__clear', t('Clear my data'));
  clear.type = 'button';
  const blink = el('span', 'cs__blink'); blink.setAttribute('aria-hidden', 'true');
  const box = el('div', 'cs',
    el('div', 'cs__bar', el('span', '', 'visitor_console'), el('span', '', clear, blink)),
    el('div', 'cs__grid',
      el('div', 'cs__col',
        el('div', 'cs__panel', title('OVERALL'), rows([['total_page_view'], ['first_page_view'], ['total_time'], ['projects_opened', 1], ['cv_opened'], ['lets_talk_opened']])),
        el('div', 'cs__panel', title('THIS SESSION'), rows([['session_time'], ['pages_viewed'], ['scroll_progress'], ['looking_at', 1], ['attention_state'], ['last_action']])),
        el('div', 'cs__panel', title('TIME PER SECTION, ALL VISITS'),
          el('ul', 'cs-cols', ...COLUMNS.map(([key, name]) => (cols[key] = el('li', 'is-zero', el('b', '', '0s'), el('i'), el('span', '', name))))))),
      el('div', 'cs__col',
        el('div', 'cs__panel cs__panel--fill', title('EVENT STREAM, THIS SESSION'), el('div', 'cs-stream', stream)),
        el('div', 'cs__panel', title('FUNNEL PROGRESSION', steps),
          el('ul', 'cs-rows', ...Object.entries(FUNNEL).map(([key, name]) => (funnel[key] = el('li', '', el('i', '', '[ ]'), el('span', 'is-off', name)))))))));
  out.scroll_progress.replaceChildren(el('span', 'cs-meter', fill), percent);
  out.attention_state.className = 'cs-state';
  root.append(box);

  /* ---------- Draw (only while the console is on screen) ---------- */
  let seen = false; let last = '';
  function scrolled() {
    if (!seen) return;
    const room = document.documentElement.scrollHeight - window.innerHeight;
    const p = room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0;
    fill.style.transform = `scaleX(${p})`;
    set(percent, `${Math.round(p * 100)}%`);
  }
  function draw() {
    const B = DP.Behavior;
    if (!B || !seen) return;
    const { all, tab } = B;
    const open = (window.PROJECTS || []).filter((p) => p.access !== 'unavailable').length;
    set(out.total_page_view, String(all.views));
    set(out.first_page_view, day(all.first));
    set(out.total_time, span(all.ms));
    set(out.projects_opened, `${all.projects.length} / ${open}`);
    set(out.cv_opened, String(all.cv));
    set(out.lets_talk_opened, String(all.talk));
    set(out.session_time, span(tab.ms));
    set(out.pages_viewed, String(tab.pages));
    set(out.looking_at, (COLUMNS.find(([key]) => key === B.section) || [])[1] || '-');
    set(out.attention_state, B.idle ? 'IDLE' : 'ACTIVE');
    set(out.last_action, tab.last || '-');
    box.classList.toggle('is-idle', B.idle);

    const top = Math.max(1000, ...COLUMNS.map(([key]) => all.sec[key] || 0));
    COLUMNS.forEach(([key]) => {
      const ms = all.sec[key] || 0; const [b, bar] = cols[key].children;
      cols[key].classList.toggle('is-zero', ms < 500);
      set(b, brief(ms));
      bar.style.setProperty('--v', (ms / top).toFixed(3));
    });
    let done = 0;
    B.steps.forEach((key) => {
      const on = !!all.done[key]; const [mark, name] = funnel[key].children;
      if (on) done++;
      set(mark, on ? '[x]' : '[ ]');
      mark.style.color = on ? 'inherit' : '';
      name.classList.toggle('is-off', !on);
    });
    set(steps, `${done} / ${B.steps.length}`);

    const log = tab.log.slice(-24); const now = `${tab.log.length}:${log.length ? log[log.length - 1][0] : 0}`;
    if (now === last) return;
    last = now;
    stream.replaceChildren(...log.map(([at, text, alert]) => el('li', alert ? 'is-alert' : '', el('time', '', clock(at)), el('i', '', '›'), el('span', '', text))), el('li', 'cs-caret'));
    stream.parentElement.classList.toggle('is-full', stream.offsetHeight > stream.parentElement.offsetHeight);
  }
  const refresh = () => { draw(); scrolled(); };
  document.addEventListener('dp:behavior', draw);
  window.addEventListener('scroll', scrolled, { passive: true });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) refresh(); }, { rootMargin: '20% 0px' }).observe(box);
  clear.addEventListener('click', () => { if (DP.Behavior) DP.Behavior.clear(); });
  setTimeout(() => {
    if (!DP.Behavior) stream.replaceChildren(el('li', 'is-alert', el('span', '', t('The recorder did not load. A content blocker may have stopped it.'))));
  }, 6000);

  /* ---------- Live tuning (press G) ---------- */
  function apply() {
    root.hidden = !CONFIG.show;
    box.dataset.theme = CONFIG.theme;
    if (DP.Behavior) DP.Behavior.config.idle = CONFIG.idle;
    window.dispatchEvent(new Event('resize'));       // the minimap measures the page without the console
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }
  root.hidden = !CONFIG.show;
  box.dataset.theme = CONFIG.theme;
  document.addEventListener('dp:behavior', () => { DP.Behavior.config.idle = CONFIG.idle; }, { once: true });
  if (DP.createTuner) {
    DP.createTuner({
      id: 'about-console',
      title: 'About · console (experiment)',
      config: CONFIG,
      apply,
      build(f, applyNow) {
        f.add(CONFIG, 'show').name('Show the console').onChange(applyNow);
        f.add(CONFIG, 'theme', { 'Light (page colours)': 'light', 'Dark': 'dark' }).name('Theme').onChange(applyNow);
        f.add(CONFIG, 'idle', 5, 60, 1).name('Idle after (s)').onChange(applyNow);
      }
    });
  }

  /* ---------- Reveal: masked lines, then the frame unrolls like the minimap ---------- */
  if (!window.ScrollTrigger || DP.REDUCED) return;
  DP.fontsReady().then(() => {
    [...root.querySelectorAll('[data-reveal="lines"]')].forEach((n) => {
      const split = DP.splitLines(n);
      window.ScrollTrigger.create({ trigger: n, start: 'top 90%', once: true, onEnter: () => DP.revealLines(split) });
    });
    gsap.set(box, { clipPath: 'inset(0% 0% 100% 0%)' });
    window.ScrollTrigger.create({ trigger: box, start: 'top 88%', once: true,
      onEnter: () => gsap.to(box, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'custom-our', clearProps: 'clipPath' }) });
  });
})();
