/* ==========================================================================
   dashboard.js - /stats (hidden page, Vietnamese only)
   • Speed: speed.json on the repo's `metrics` branch, written by
     .github/workflows/measure.yml (tools/measure.mjs). Public numbers.
   • Visitors: read live from GoatCounter with a read-only key that stays in
     this browser (localStorage dp:stats-key). It is never sent anywhere else
     and must never go in the repo.
   • "Hành vi khách": the same shape as the console on About, but for every
     visitor: "step", "read" and "time" events from stats.js, plus GoatCounter's
     counts per hour (it keeps totals, not single visitors).
   • Every number on the page is measured; what is missing says so.
   ========================================================================== */
(() => {
  const REPO = 'tranduchoanglan2-dotcom/ui-ux_portfolio';
  const SPEED = [
    `https://raw.githubusercontent.com/${REPO}/metrics/speed.json`,
    `https://api.github.com/repos/${REPO}/contents/speed.json?ref=metrics`,
    'assets/stats/speed.json'   // first measurement, shipped with the site
  ];
  const GOAT = 'https://tranduchoanglan2.goatcounter.com';
  const KEY = 'dp:stats-key';
  const SKIP = 'dp:nostats';     // read by stats.js

  /* ---------- Helpers ---------- */
  const $ = (id) => document.getElementById(id);
  const add = (el, kids) => { el.append(...kids.flat(3).filter((k) => k !== null && k !== undefined && k !== false)); return el; };
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else if (v !== false && v !== null && v !== undefined) el.setAttribute(k, v);
    }
    return add(el, kids);
  }
  function s(tag, attrs, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
    return add(el, kids);
  }
  const storage = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  const nf = (d = 0) => new Intl.NumberFormat('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const int = (n) => nf().format(n);
  const one = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
  const ms = (n) => (n < 1000 ? `${int(n)} ms` : `${one.format(n / 1000)} giây`);
  const bytes = (n) => (n < 1024 ? `${int(n)} B` : n < 1048576 ? `${int(n / 1024)} KB` : `${one.format(n / 1048576)} MB`);
  const when = (iso, long) => {
    const d = new Date(iso); const two = (n) => String(n).padStart(2, '0');
    const day = `${two(d.getDate())}/${two(d.getMonth() + 1)}`;
    return long ? `${two(d.getHours())}:${two(d.getMinutes())} ${day}/${d.getFullYear()}` : day;
  };

  /* ---------- Metrics: name, limits (web.dev / Lighthouse docs), plain words ---------- */
  const METRICS = {
    shown: {
      name: 'Trang hiện ra', long: 'Thời gian khách thật sự chờ', fmt: ms, limits: [2500, 4000], soft: true,
      help: 'Từ lúc mở link tới khi preloader kéo lên xong, ở lần vào đầu tiên. Đây là cái khách thật sự chờ. Google không có chỉ số này, dashboard tự đo thêm vì Lighthouse nhầm con số đếm của preloader là nội dung. Không có ngưỡng chính thức, nên mượn ngưỡng của LCP để tham khảo.'
    },
    lcp: {
      name: 'LCP', long: 'Nội dung lớn nhất hiện ra', fmt: ms, limits: [2500, 4000],
      help: 'Lúc khối to nhất trong màn hình đầu (ảnh lớn, tiêu đề) vẽ xong. Trên site này, lần vào đầu tiên Lighthouse lấy số đếm của preloader làm LCP, nên số này đẹp hơn thực tế.'
    },
    cls: {
      name: 'CLS', long: 'Bố cục bị xê dịch', fmt: (n) => nf(2).format(n), limits: [0.1, 0.25],
      help: 'Mức nội dung tự nhảy chỗ khi đang tải, như ảnh hiện ra đẩy chữ xuống. 0 là đứng yên hoàn toàn.'
    },
    tbt: {
      name: 'TBT', long: 'Trang bị đơ khi tải', fmt: ms, limits: { mobile: [200, 600], desktop: [150, 350] },
      help: 'Tổng thời gian trình duyệt bận tới mức không phản hồi khi bấm. Đo trong phòng lab, thay cho INP vì máy đo không bấm như người.'
    },
    fcp: {
      name: 'FCP', long: 'Nét vẽ đầu tiên', fmt: ms, limits: [1800, 3000],
      help: 'Lúc màn hình hết trắng, có chữ hoặc hình đầu tiên. Ở đây là preloader.'
    },
    si: {
      name: 'Speed Index', long: 'Màn hình đầy dần nhanh hay chậm', fmt: ms, limits: { mobile: [3400, 5800], desktop: [1300, 2300] },
      help: 'Lighthouse quay phim lúc tải rồi tính xem khung hình đầy lên nhanh cỡ nào. Animation intro làm số này cao hơn.'
    },
    ttfb: {
      name: 'TTFB', long: 'Máy chủ trả lời', fmt: ms, limits: [800, 1800],
      help: 'Từ lúc bấm link tới byte đầu tiên từ máy chủ GitHub Pages. Phụ thuộc máy chủ và mạng, gần như không liên quan tới thiết kế.'
    },
    bytes: {
      name: 'Dung lượng', long: 'Tải về trong lần mở đầu', fmt: bytes,
      help: 'Tổng dung lượng phải tải khi mở trang, chưa cuộn. Ảnh case study ở dưới chỉ tải khi cuộn tới nên không tính vào đây. Không có ngưỡng chính thức: càng nhẹ càng tốt.'
    },
    requests: {
      name: 'Số request', long: 'Số file phải tải', fmt: int,
      help: 'Mỗi ảnh, font, file code là một request. Không có ngưỡng chính thức.'
    }
  };
  const FIELD = { lcp: 'LCP', inp: 'INP', cls: 'CLS' };
  const SCORES = [['performance', 'Tốc độ'], ['accessibility', 'Dễ tiếp cận'], ['best-practices', 'Chuẩn web'], ['seo', 'SEO']];
  const DEVICES = { mobile: 'Điện thoại', desktop: 'Máy tính' };
  const RATES = { good: 'Tốt', ok: 'Cần cải thiện', poor: 'Kém' };

  const limitsOf = (key, device) => { const l = METRICS[key].limits; return l && (l[device] || l); };
  const rate = (value, limits) => (value === null || value === undefined || !limits ? null
    : value <= limits[0] ? 'good' : value <= limits[1] ? 'ok' : 'poor');
  const rateScore = (n) => (n === null || n === undefined ? null : n >= 90 ? 'good' : n >= 50 ? 'ok' : 'poor');
  const chip = (r) => r && h('span', { class: `st-rate is-${r}` }, h('span', { 'aria-hidden': 'true' }, { good: '✓', ok: '!', poor: '✕' }[r]), RATES[r]);

  const titles = Object.fromEntries((window.PROJECTS || []).map((p) => [p.id, p.title]));
  const pageName = (path) => ({ '/': 'Trang chủ', '/works': 'Works', '/about': 'About', '/pixel': 'Bản Pixel' }[path]
    || titles[(path.match(/^\/works\/(.+)$/) || [])[1]] || path);

  /* ---------- Tooltip (one for every chart) ---------- */
  const tip = $('tip');
  function showTip(x, y, title, rows) {
    tip.replaceChildren(h('strong', null, title), ...rows.map(([label, value, series]) =>
      h('span', { class: 'st-tip__row' }, series && h('i', { class: `st-key is-${series}` }), h('b', null, value), label)));
    tip.hidden = false;
    const box = tip.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - box.width - 8))}px`;
    tip.style.top = `${y + 18 + box.height > innerHeight ? y - box.height - 12 : y + 18}px`;
  }
  const hideTip = () => { tip.hidden = true; };
  const hover = (el, title, rows) => {
    const at = (x, y) => showTip(x, y, title, rows);
    el.addEventListener('pointermove', (e) => at(e.clientX, e.clientY));
    el.addEventListener('pointerleave', hideTip);
    el.addEventListener('focus', () => { const r = el.getBoundingClientRect(); at(r.left + r.width / 2, r.top + r.height / 2); });
    el.addEventListener('blur', hideTip);
  };

  /* ---------- Chart pieces ---------- */
  const caption = (title, note, legend) => h('figcaption', null, h('h3', null, title), note && h('p', { class: 'st-note' }, note),
    legend && h('div', { class: 'st-legend' }, Object.entries(DEVICES).map(([d, label]) => h('span', null, h('i', { class: `st-key is-${d}` }), label))));
  const empty = (text) => h('p', { class: 'st-empty' }, text);
  function niceMax(v) {
    if (!(v > 0)) return 1;
    const p = 10 ** Math.floor(Math.log10(v));
    return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((x) => x >= v * 1.02);
  }
  // Charts are drawn at their real width, and again when it changes
  const drawn = new Map();
  const resize = new ResizeObserver((list) => list.forEach(({ target, contentRect }) => {
    const c = drawn.get(target);
    if (c && Math.round(contentRect.width) !== c.w) { c.w = Math.round(contentRect.width); if (c.w) target.replaceChildren(c.draw(c.w)); }
  }));
  function plot(draw) {
    const box = h('div', { class: 'st-plot' });
    drawn.set(box, { draw, w: 0 });
    resize.observe(box);
    return box;
  }
  const label = (x, y, text, anchor = 'start') => s('text', { x, y, 'text-anchor': anchor }, text);

  /** Ranked bars: one colour, the number printed beside each bar. rows = [label, value, text, note?] */
  function bars(rows) {
    const max = Math.max(...rows.map((r) => r[1]), 1);
    return h('ul', { class: 'st-bars' }, rows.map(([name, value, text, note]) => h('li', null,
      h('span', { class: 'st-bars__name', title: name }, name, note && h('small', null, note)),
      h('span', { class: 'st-bars__track' }, h('i', { style: `width:${Math.max(0.5, value / max * 100)}%` })),
      h('span', { class: 'st-bars__value' }, text))));
  }

  /* ======================================================================
     Speed
     ====================================================================== */
  const state = { page: '/', device: 'mobile', metric: 'shown', days: 30 };
  let speed = null;   // { fields, latest, history }
  const value = (run, page, device, key) => run.pages[page]?.[device]?.[speed.fields.indexOf(key)] ?? null;

  async function loadSpeed() {
    for (const url of SPEED) {
      try {
        const res = await fetch(url, { cache: 'no-cache', headers: url.includes('api.github') ? { Accept: 'application/vnd.github.raw+json' } : {} });
        if (res.ok) { speed = await res.json(); speed.shipped = url === SPEED[2]; break; }
      } catch (e) { /* offline or blocked: try the next copy */ }
    }
    if (!speed) {
      $('lead').textContent = 'Chưa đọc được số đo tốc độ.';
      $('meta').textContent = location.protocol === 'file:' ? 'Trang này cần mở qua server, không mở thẳng file được.' : 'GitHub không trả lời. Thử tải lại trang sau ít phút.';
      return;
    }
    // numbers from this computer and from GitHub's are not comparable: chart only the kind measured last
    speed.runs = speed.history.filter((r) => r.env === speed.latest.env);
    $('speed').hidden = false;
    setupFilters();
    renderHero();
    renderSpeed();
    renderTodo();
    renderLog();
  }

  const TRIGGERS = { deploy: 'sau khi deploy', daily: 'đo hằng ngày', manual: 'đo tay' };

  function renderHero() {
    const { latest } = speed;
    const rows = Object.entries(latest.pages);
    const avg = (d) => { const v = rows.map(([, x]) => x[d]?.scores.performance).filter(Number.isFinite); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };
    const [slowPath, slow] = rows.filter(([, x]) => x.mobile?.shown).sort((a, b) => b[1].mobile.shown - a[1].mobile.shown)[0] || [];
    const good = slow && rate(slow.mobile.shown, METRICS.shown.limits) === 'good';
    $('lead').replaceChildren(
      `Lighthouse chấm trung bình ${avg('mobile')} điểm trên điện thoại và ${avg('desktop')} trên máy tính. `,
      slow ? h('mark', null, good ? 'Trang nào cũng hiện ra nhanh ở lần vào đầu tiên.'
        : `Nhưng vào lần đầu bằng mạng di động chậm, khách phải chờ tới ${ms(slow.mobile.shown)} mới thấy ${pageName(slowPath)}.`) : ''
    );
    const age = (Date.now() - new Date(latest.at)) / 864e5;
    add($('meta'), [
      `Đo lúc ${when(latest.at, true)}`, latest.sha && [' · bản ', commit(latest)],
      ` · ${rows.length} trang, lấy lần ở giữa của ${latest.runs} lần đo · máy đo: ${latest.env === 'github' ? 'GitHub' : 'máy tính của Dylan'}. `,
      speed.shipped && h('span', { class: 'st-warn' }, 'Đang xem số đo lưu kèm site: chưa có số đo tự động từ GitHub, hoặc mạng của bạn chặn GitHub. '),
      !speed.shipped && age > 3 && h('span', { class: 'st-warn' }, `Đã ${Math.floor(age)} ngày chưa đo lại, lịch đo có thể đã bị GitHub tắt. `),
      h('a', { href: `https://github.com/${REPO}/actions/workflows/measure.yml`, target: '_blank', rel: 'noopener' }, 'Đo lại ↗')
    ]);
  }
  const commit = (run) => h('a', { href: `https://github.com/${REPO}/commit/${run.sha}`, target: '_blank', rel: 'noopener', title: run.message }, run.sha);

  function setupFilters() {
    const page = $('f-page'); const metric = $('f-metric');
    page.replaceChildren(...Object.keys(speed.latest.pages).map((p) => h('option', { value: p }, pageName(p))));
    metric.replaceChildren(...Object.entries(METRICS).map(([k, m]) => h('option', { value: k }, m.long ? `${m.name} · ${m.long}` : m.name)));
    page.addEventListener('change', () => { state.page = page.value; renderSpeed(); });
    metric.addEventListener('change', () => { state.metric = metric.value; renderSpeed(); });
    $('f-device').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) { state.device = b.dataset.v; renderSpeed(); }
    });
  }

  function renderSpeed() {
    const { page, device } = state;
    $('f-page').value = page;
    $('f-metric').value = state.metric;
    $('f-device').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === device));
    const now = speed.latest.pages[page]?.[device];
    const before = speed.runs[speed.runs.length - 2];

    if (!now) {
      $('scores').replaceChildren(empty(`Lần đo gần nhất chưa đo được ${pageName(page)} trên ${DEVICES[device].toLowerCase()}.`));
      ['tiles', 'types', 'heavy'].forEach((id) => $(id).replaceChildren());
    } else {
      $('scores').replaceChildren(...SCORES.map(([key, name]) => {
        const n = now.scores[key];
        return h('div', { class: 'st-score' },
          h('span', { class: 'st-score__name' }, name), h('b', null, n ?? '-'), chip(rateScore(n)),
          h('span', { class: `st-meter is-${rateScore(n)}`, role: 'img', 'aria-label': `${n} trên 100` }, h('i', { style: `width:${n || 0}%` })),
          key === 'performance' && now.range[0] !== now.range[1] && h('small', null, `Các lần đo: ${now.range[0]} đến ${now.range[1]}`));
      }));
      $('tiles').replaceChildren(...Object.entries(METRICS).map(([key, m]) => {
        const limits = limitsOf(key, device);
        const old = before && value(before, page, device, key);
        const diff = old === null || old === undefined ? null : now[key] - old;
        return h('div', { class: 'st-tile' },
          h('span', { class: 'st-tile__name' }, h('b', null, m.name), m.long),
          h('span', { class: 'st-tile__value' }, now[key] === null ? 'Chưa đo được' : m.fmt(now[key])),
          chip(rate(now[key], limits)),
          h('small', null, limits ? `${m.soft ? 'Tham khảo' : 'Tốt'}: tới ${m.fmt(limits[0])}` : 'Không có ngưỡng chính thức'),
          diff !== null && h('small', null, m.fmt(Math.abs(diff)) === m.fmt(0) ? 'Như lần đo trước' : `${diff > 0 ? '▲ tăng' : '▼ giảm'} ${m.fmt(Math.abs(diff))} so với lần trước`));
      }));
      renderWeight(now);
    }
    $('trend').replaceChildren(...trend());
    $('compare').replaceChildren(...compare());
    $('pages').replaceChildren(...pagesTable());
  }

  const limitText = (key) => {
    const m = METRICS[key]; if (!m.limits) return null;
    const both = m.limits.mobile && `${m.fmt(m.limits.mobile[0])} trên điện thoại, ${m.fmt(m.limits.desktop[0])} trên máy tính`;
    return `Mức tốt${m.soft ? ' (tham khảo)' : ''}: tới ${both || m.fmt(m.limits[0])}.`;
  };
  // the good / poor limits as reference lines; per-device limits: the chosen device's
  const refs = (key, max) => (limitsOf(key, state.device) || []).map((v, i) => [v, i ? 'Kém từ' : 'Tốt tới']).filter(([v]) => v <= max);

  /** One metric of the chosen page over time, both devices. */
  function trend() {
    const key = state.metric; const m = METRICS[key];
    const runs = speed.runs.filter((r) => Object.keys(DEVICES).some((d) => value(r, state.page, d, key) !== null));
    const head = caption(`${m.name} của ${pageName(state.page)} qua các lần đo`, limitText(key), true);
    if (runs.length < 2) {
      return [head, empty(`Mới có ${runs.length} lần đo. Biểu đồ bắt đầu từ lần thứ hai: sau mỗi lần deploy và mỗi ngày một lần.`)];
    }
    return [head, plot((w) => {
      const H = 260; const L = 58; const R = 12; const T = 14; const B = 28;
      const top = niceMax(Math.max(...runs.flatMap((r) => Object.keys(DEVICES).map((d) => value(r, state.page, d, key) || 0))));
      const x = (i) => L + (w - L - R) * (runs.length === 1 ? 0.5 : i / (runs.length - 1));
      const y = (v) => T + (H - T - B) * (1 - v / top);
      const svg = s('svg', { width: w, height: H, viewBox: `0 0 ${w} ${H}`, role: 'img', tabindex: 0, 'aria-label': `${m.name} qua ${runs.length} lần đo. Dùng phím mũi tên để xem từng lần.` });
      [0, 0.5, 1].forEach((t) => add(svg, [s('line', { class: 'st-grid', x1: L, x2: w - R, y1: y(top * t), y2: y(top * t) }), label(L - 8, y(top * t) + 4, t ? m.fmt(top * t) : '0', 'end')]));
      refs(key, top).forEach(([v, word]) => add(svg, [s('line', { class: 'st-ref', x1: L, x2: w - R, y1: y(v), y2: y(v) }), label(w - R, y(v) - 5, `${word} ${m.fmt(v)}`, 'end')]));
      const step = Math.ceil(runs.length / Math.max(2, Math.floor(w / 90)));
      runs.forEach((r, i) => { if (i % step === 0) add(svg, [label(x(i), H - 8, when(r.at), i ? 'middle' : 'start')]); });
      const cross = s('line', { class: 'st-cross', y1: T, y2: H - B, x1: -9, x2: -9 });
      add(svg, [cross]);
      for (const d of Object.keys(DEVICES)) {
        let path = ''; let pen = 'M';
        runs.forEach((r, i) => { const v = value(r, state.page, d, key); if (v === null) { pen = 'M'; return; } path += `${pen}${x(i)} ${y(v)}`; pen = 'L'; });
        add(svg, [s('path', { class: `st-line is-${d}`, d: path })]);
        runs.forEach((r, i) => { const v = value(r, state.page, d, key); if (v !== null && (runs.length <= 30 || i === runs.length - 1)) add(svg, [s('circle', { class: `st-dot is-${d}`, cx: x(i), cy: y(v), r: 4 })]); });
      }
      let at = runs.length - 1;
      const pick = (i, cx, cy) => {
        at = Math.max(0, Math.min(runs.length - 1, i));
        cross.setAttribute('x1', x(at)); cross.setAttribute('x2', x(at));
        const r = runs[at]; const box = svg.getBoundingClientRect();
        showTip(cx ?? box.left + x(at), cy ?? box.top + H / 2, `${when(r.at, true)}${r.message ? ' · ' + r.message : ''}`,
          Object.entries(DEVICES).map(([d, n]) => { const v = value(r, state.page, d, key); return [n, v === null ? 'chưa đo' : m.fmt(v), d]; }));
      };
      const out = () => { hideTip(); cross.setAttribute('x1', -9); cross.setAttribute('x2', -9); };
      svg.addEventListener('pointermove', (e) => pick(Math.round((e.clientX - svg.getBoundingClientRect().left - L) / (w - L - R) * (runs.length - 1)), e.clientX, e.clientY));
      svg.addEventListener('pointerleave', out);
      svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) pick(at); });
      svg.addEventListener('blur', out);
      svg.addEventListener('keydown', (e) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); pick(at + by); } });
      return svg;
    })];
  }

  /** The chosen metric on every page: phone and computer on one line each. */
  function compare() {
    const key = state.metric; const m = METRICS[key];
    const rows = Object.entries(speed.latest.pages);
    const head = caption(`${m.name}: điện thoại và máy tính`, 'Lần đo gần nhất. Càng về bên trái càng tốt.', true);
    return [head, plot((w) => {
      const L = Math.min(110, w * 0.28); const R = 18; const T = 26; const row = 27; const H = T + rows.length * row + 26;
      const top = niceMax(Math.max(...rows.flatMap(([, d]) => Object.values(d).map((x) => x[key] || 0))));
      const x = (v) => L + (w - L - R) * (v / top);
      const svg = s('svg', { width: w, height: H, viewBox: `0 0 ${w} ${H}` });
      [0, 0.5, 1].forEach((t) => add(svg, [s('line', { class: 'st-grid', x1: x(top * t), x2: x(top * t), y1: T - 6, y2: H - 22 }), label(x(top * t), H - 6, t ? m.fmt(top * t) : '0', t === 1 ? 'end' : t ? 'middle' : 'start')]));
      refs(key, top).slice(0, 1).forEach(([v, word]) => add(svg, [s('line', { class: 'st-ref', x1: x(v), x2: x(v), y1: T - 6, y2: H - 22 }), label(x(v), 12, `${word} ${m.fmt(v)}`, x(v) > w - 90 ? 'end' : x(v) < 90 ? 'start' : 'middle')]));
      rows.forEach(([path, d], i) => {
        const cy = T + row * (i + 0.5);
        const has = Object.keys(DEVICES).filter((k) => d[k] && d[k][key] !== null);
        const g = s('g', { tabindex: 0, class: 'st-row', role: 'img', 'aria-label': `${pageName(path)}: ${has.map((k) => `${DEVICES[k]} ${m.fmt(d[k][key])}`).join(', ')}` },
          s('rect', { x: 0, y: cy - row / 2, width: w, height: row }), label(0, cy + 4, pageName(path)));
        if (has.length === 2) add(g, [s('line', { class: 'st-link', x1: x(d.mobile[key]), x2: x(d.desktop[key]), y1: cy, y2: cy })]);
        has.forEach((k) => add(g, [s('circle', { class: `st-dot is-${k}`, cx: x(d[k][key]), cy, r: 5 })]));
        hover(g, pageName(path), has.map((k) => [DEVICES[k], m.fmt(d[k][key]), k]));
        add(svg, [g]);
      });
      return svg;
    })];
  }

  function pagesTable() {
    const { device } = state;
    const cols = ['shown', 'lcp', 'cls', 'tbt', 'fcp', 'ttfb', 'bytes', 'requests'];
    return [caption(`Mọi trang trên ${DEVICES[device].toLowerCase()}`, 'Bấm tên trang để xem chi tiết ở trên.'),
      h('div', { class: 'st-scroll' }, h('table', null,
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Trang'), h('th', { scope: 'col' }, 'Điểm'), cols.map((k) => h('th', { scope: 'col' }, METRICS[k].name)))),
        h('tbody', null, Object.entries(speed.latest.pages).map(([path, d]) => h('tr', { class: path === state.page && 'is-on' },
          h('th', { scope: 'row' }, h('button', { type: 'button', onclick: () => { state.page = path; renderSpeed(); $('toc-do').scrollIntoView({ block: 'start' }); } }, pageName(path))),
          h('td', null, mark(d[device]?.scores.performance, String, rateScore(d[device]?.scores.performance))),
          cols.map((k) => h('td', null, mark(d[device]?.[k], METRICS[k].fmt, rate(d[device]?.[k], limitsOf(k, device)))))))))) ];
  }
  // a small sign before the number, so a rating never rests on colour alone
  const mark = (v, fmt, r) => (v === null || v === undefined ? '-' : [r && h('span', { class: `st-sign is-${r}`, title: RATES[r], 'aria-label': RATES[r] }, { good: '✓', ok: '!', poor: '✕' }[r]), fmt(v)]);

  const TYPES = { Image: 'Ảnh', Script: 'Code JS', Font: 'Font', Stylesheet: 'CSS', Document: 'HTML', Fetch: 'Dữ liệu', XHR: 'Dữ liệu', Media: 'Video, âm thanh', Other: 'Khác' };
  const fileName = (url) => { try { return decodeURIComponent(url.split('/').pop() || url); } catch (e) { return url; } };
  function renderWeight(now) {
    const rows = Object.entries(now.types).sort((a, b) => b[1].bytes - a[1].bytes);
    $('types').replaceChildren(caption(`${pageName(state.page)} nặng vì đâu`, `${bytes(now.bytes)}, ${now.requests} file ở lần mở đầu tiên, chưa cuộn.`),
      bars(rows.map(([t, v]) => [TYPES[t] || t, v.bytes, bytes(v.bytes), `${v.n} file`])));
    $('heavy').replaceChildren(caption('File nặng nhất'), bars(now.heavy.map((f) => [fileName(f.url), f.bytes, bytes(f.bytes), TYPES[f.type] || f.type])));
  }

  /* ---------- To do: every page's findings, merged ---------- */
  const TODO = {
    'image-delivery-insight': ['Nén và thu nhỏ ảnh', 'Ảnh lớn hơn chỗ hiển thị, hoặc còn ở định dạng nặng như PNG. Xuất lại bằng WebP hoặc AVIF, rộng khoảng 2 lần kích thước hiển thị.'],
    'render-blocking-insight': ['CSS chặn nét vẽ đầu tiên', 'Trình duyệt phải tải xong style.css mới vẽ được gì. Có thể nhúng phần CSS của preloader vào HTML.'],
    'network-dependency-tree-insight': ['File gọi nối đuôi nhau', 'File này tải xong mới biết phải tải file kia, như CSS rồi mới tới font. Khai báo tải trước (preload) các file chính.'],
    'cache-insight': ['Trình duyệt chỉ nhớ file 10 phút', 'GitHub Pages đặt sẵn mức này và không cho đổi. Muốn dài hơn phải bật proxy Cloudflare. Chỉ có lợi cho khách quay lại.'],
    'unused-javascript': ['Có code JS tải về mà chưa dùng', 'Tải phần đó khi cần đến thay vì ngay lúc mở trang.'],
    'unused-css-rules': ['Có CSS tải về mà trang này không dùng', 'Do mọi trang dùng chung một style.css. Lợi rất ít, làm sau cùng.'],
    'unminified-css': ['CSS chưa rút gọn', 'Bỏ khoảng trắng và ghi chú khi build. Lợi rất ít.'],
    'unminified-javascript': ['JS chưa rút gọn', 'Bỏ khoảng trắng và ghi chú khi build. Lợi rất ít.'],
    'font-display-insight': ['Chữ bị ẩn khi chờ font', 'Cho hiện font dự phòng trong lúc tải.'],
    'cls-culprits-insight': ['Có nội dung tự nhảy chỗ', 'Đặt sẵn chiều rộng và cao cho ảnh hoặc khối tải sau.'],
    'lcp-discovery-insight': ['Ảnh chính được tải quá muộn', 'Khai báo ảnh lớn nhất ngay trong HTML và cho ưu tiên cao.'],
    'lcp-breakdown-insight': ['Nội dung lớn nhất hiện chậm', 'Xem phần nào chiếm lâu nhất: máy chủ, tải file hay chờ vẽ.'],
    'document-latency-insight': ['Địa chỉ bị chuyển hướng hoặc máy chủ trả chậm', 'Trên site này thường do GitHub Pages chuyển /works/ten-du-an sang /works/ten-du-an/, tốn thêm một vòng đi về. Cho link trỏ thẳng tới địa chỉ có dấu / ở cuối là hết.'],
    'link-in-text-block': ['Link trong đoạn chữ chỉ khác nhau ở màu', 'Thêm gạch chân để ai cũng nhận ra đó là link.'],
    'meta-description': ['Trang thiếu mô tả cho Google và khi chia sẻ link', 'Thêm thẻ description, có thể lấy câu giới thiệu ngắn của dự án.'],
    'forced-reflow-insight': ['Code bắt trình duyệt tính lại bố cục nhiều lần', 'Đọc kích thước một lượt rồi mới ghi, tránh xen kẽ trong animation.'],
    'dom-size-insight': ['Trang có quá nhiều phần tử', 'Bớt các lớp lồng nhau, nhất là phần chữ bị tách dòng.'],
    'legacy-javascript-insight': ['JS còn chứa phần cho trình duyệt cũ', 'Dùng bản thư viện mới hơn.'],
    'bootup-time': ['JS chạy lâu lúc mở trang', 'Hoãn phần chưa cần tới sau khi trang hiện ra.'],
    'mainthread-work-breakdown': ['Trình duyệt phải làm quá nhiều việc lúc mở', 'Giảm JS và animation chạy cùng lúc với tải trang.'],
    'long-tasks': ['Có đoạn code chạy một mạch quá lâu', 'Chia nhỏ ra để trang vẫn phản hồi khi bấm.'],
    'total-byte-weight': ['Trang tải về quá nặng', 'Giảm ảnh ở màn hình đầu, phần dưới để tải khi cuộn tới.'],
    'unsized-images': ['Ảnh chưa khai báo kích thước', 'Thêm width và height để bố cục không nhảy.'],
    'non-composited-animations': ['Animation làm trình duyệt vẽ lại nhiều', 'Chỉ animate transform và opacity.'],
    'color-contrast': ['Chữ chưa đủ tương phản với nền', 'Tăng độ đậm nhạt để đạt 4,5:1, chữ lớn 3:1.'],
    'heading-order': ['Tiêu đề nhảy cấp', 'Đi lần lượt H1, H2, H3 để trình đọc màn hình hiểu cấu trúc.'],
    'target-size': ['Nút hoặc link quá nhỏ để chạm', 'Vùng chạm tối thiểu 24 × 24 px.'],
    'label-content-name-mismatch': ['Tên đọc lên khác chữ nhìn thấy', 'aria-label nên chứa đúng chữ đang hiện trên nút.'],
    'aria-prohibited-attr': ['Nhãn cho trình đọc màn hình đặt sai chỗ', 'aria-label nằm trên thẻ chữ thường (p, dt, dd), nơi không được dùng. Trên trang About, nhãn này do phần tách dòng chữ (SplitText) tự thêm: tắt aria tự động rồi để một bản chữ ẩn cho trình đọc.'],
    'definition-list': ['Danh sách nhãn và nội dung sai cấu trúc', 'Trong khối dl chỉ được có dt và dd. Trên trang About có thêm thanh kẻ trang trí (span.ab-rule) nằm chung: đổi nó thành ::before của hàng là hết, hình vẫn như cũ.'],
    'errors-in-console': ['Trang báo lỗi trong console', 'Mở DevTools để xem lỗi cụ thể.'],
    'image-aspect-ratio': ['Ảnh hiển thị sai tỉ lệ', 'Tỉ lệ khung khác tỉ lệ ảnh gốc.'],
    'image-size-responsive': ['Ảnh hiện ra bị mờ', 'Ảnh nhỏ hơn mức màn hình nét cao cần.'],
    'canonical': ['Địa chỉ chính thức của trang không khớp', 'Kiểm tra thẻ canonical trong HTML.']
  };
  const LEVELS = [['Nên làm trước', 'poor'], ['Nên làm', 'ok'], ['Lợi ít', 'none']];

  function renderTodo() {
    const found = new Map();
    const put = (id, base) => { if (!found.has(id)) found.set(id, { id, pages: new Set(), files: new Map(), save: 0, ...base }); return found.get(id); };
    for (const [path, devices] of Object.entries(speed.latest.pages)) {
      for (const [, row] of Object.entries(devices)) {
        for (const t of row.todo) {
          const it = put(t.id, { title: t.title });
          it.pages.add(path);
          it.save = Math.max(it.save, t.saves.LCP || 0, t.saves.FCP || 0, t.saves.TBT || 0);
          t.items.forEach((f) => { if (f.wasted) it.files.set(f.url, Math.max(it.files.get(f.url) || 0, f.wasted)); });
        }
        for (const c of row.checks) put(c.id, { title: c.title, check: true }).pages.add(path);
      }
    }
    const list = [...found.values()].map((it) => {
      const waste = [...it.files.values()].reduce((a, b) => a + b, 0);
      const small = it.id === 'cache-insight' || /^(unminified|unused)/.test(it.id);
      return { ...it, waste, level: !small && (it.save >= 500 || waste > 512e3) ? 0 : !small && (it.check || it.save >= 100 || waste > 1e5) ? 1 : 2 };
    });
    // our own finding: the preloader holds the page long after the first paint
    const held = Object.entries(speed.latest.pages).filter(([, d]) => d.mobile?.shown > METRICS.shown.limits[1]);
    if (held.length) {
      const worst = held.sort((a, b) => b[1].mobile.shown - a[1].mobile.shown)[0];
      list.push({
        id: 'preloader', level: 0, save: Infinity, waste: 0, files: new Map(), pages: new Set(held.map(([p]) => p)),
        text: ['Preloader giữ trang quá lâu trên mạng chậm', `Preloader chờ ảnh tải xong (tối đa 6 giây) rồi mới mở, nên ${pageName(worst[0])} phải ${ms(worst[1].mobile.shown)} mới hiện. Giảm giờ chờ tối đa, hoặc chỉ chờ ảnh ở màn hình đầu.`]
      });
    }
    list.sort((a, b) => a.level - b.level || b.save - a.save || b.waste - a.waste);
    const show = (it) => {
      const [name, text] = it.text || TODO[it.id] || [it.title, 'Lighthouse gợi ý, chưa có giải thích tiếng Việt.'];
      const files = it.level === 2 ? [] : [...it.files].sort((a, b) => b[1] - a[1]).slice(0, 4);
      const gain = it.id === 'cache-insight' ? '' : [it.save && Number.isFinite(it.save) && `nhanh hơn khoảng ${ms(it.save)}`, it.waste > 10240 && `nhẹ đi khoảng ${bytes(it.waste)}`].filter(Boolean).join(', ');
      return h('li', null,
        h('span', { class: `st-level is-${LEVELS[it.level][1]}` }, LEVELS[it.level][0]),
        h('div', null, h('h3', null, name), h('p', null, text),
          gain && h('p', null, `Ước tính: ${gain}.`),
          files.length > 0 && h('ul', null, files.map(([url, w]) => h('li', null, fileName(url), h('small', null, `bớt được ${bytes(w)}`)))),
          h('p', { class: 'st-note' }, it.pages.size === Object.keys(speed.latest.pages).length ? 'Ở mọi trang' : `Ở ${[...it.pages].map(pageName).join(', ')}`)));
    };
    const main = list.filter((it) => it.level < 2); const minor = list.filter((it) => it.level === 2);
    $('todo').replaceChildren(
      h('ol', null, main.length ? main.map(show) : h('li', null, 'Lần đo gần nhất không thấy việc nào đáng làm trước.')),
      minor.length ? h('details', null, h('summary', null, `${minor.length} việc lợi ít, làm khi rảnh`), h('ol', null, minor.map(show))) : '');
  }

  function renderLog() {
    const avg = (r, d, key) => { const v = Object.keys(r.pages).map((p) => value(r, p, d, key)).filter((x) => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const runs = [...speed.history].reverse().slice(0, 30);
    const cell = (r, d, key, fmt, rater) => { const v = avg(r, d, key); return h('td', null, v === null ? '-' : mark(v, fmt, rater(v))); };
    const score = (v) => rateScore(Math.round(v)); const shown = (v) => rate(v, METRICS.shown.limits);
    $('log').replaceChildren(caption('', 'Trung bình mọi trang. Tối đa 30 lần gần nhất.'),
      h('div', { class: 'st-scroll' }, h('table', null,
        h('thead', null, h('tr', null, ['Lúc đo', 'Bản', 'Thay đổi', 'Vì sao đo', 'Điểm điện thoại', 'Điểm máy tính', 'Hiện ra (điện thoại)', 'Hiện ra (máy tính)'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', null, runs.map((r) => h('tr', null,
          h('th', { scope: 'row' }, when(r.at, true)), h('td', null, r.sha ? commit(r) : '-'), h('td', { class: 'st-msg' }, r.message || '-'),
          h('td', null, (TRIGGERS[r.trigger] || r.trigger) + (r.env === 'local' ? ', máy của Dylan' : '')),
          cell(r, 'mobile', 'score', int, score), cell(r, 'desktop', 'score', int, score),
          cell(r, 'mobile', 'shown', ms, shown), cell(r, 'desktop', 'shown', ms, shown)))))));
  }

  /* ======================================================================
     Visitors (GoatCounter)
     ====================================================================== */
  const pause = (t) => new Promise((r) => { setTimeout(r, t); });
  async function goat(path, params) {
    const url = `${GOAT}/api/v0${path}?${new URLSearchParams(params)}`;
    for (let tries = 0; ; tries++) {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${storage.get(KEY)}`, 'Content-Type': 'application/json' } })
        .catch(() => { throw new Error('Không kết nối được GoatCounter. Có thể trình chặn quảng cáo đang chặn goatcounter.com: cho phép nó trên trang này rồi thử lại.'); });
      if (res.status === 429 && tries < 3) { await pause(1200); continue; }
      if (res.status === 401) throw new Error('Khoá không đúng hoặc đã bị xoá. Tạo khoá mới rồi dán lại.');
      if (res.status === 403) throw new Error('Khoá này thiếu quyền đọc. Tạo khoá mới và tick "Read statistics".');
      if (!res.ok) throw new Error(`GoatCounter báo lỗi ${res.status}. Thử lại sau ít phút.`);
      await pause(280);   // at most 4 requests a second
      return res.json();
    }
  }

  function renderConnect(message) {
    const saved = storage.get(KEY);
    const mine = h('label', { class: 'st-check' },
      h('input', { type: 'checkbox', checked: !!storage.get(SKIP), onchange: (e) => storage.set(SKIP, e.target.checked ? '1' : null) }),
      'Không đếm máy này khi tôi tự vào site');
    if (saved && !message) {
      $('connect').replaceChildren(h('div', { class: 'st-filters' },
        h('div', { class: 'st-seg', role: 'group', 'aria-label': 'Khoảng thời gian' }, [7, 30, 90].map((d) => h('button', {
          type: 'button', 'aria-pressed': String(d === state.days), onclick: () => { state.days = d; renderConnect(); loadVisits(); }
        }, `${d} ngày`))),
        mine,
        h('a', { href: GOAT, target: '_blank', rel: 'noopener' }, 'Mở GoatCounter ↗'),
        h('button', { type: 'button', class: 'st-text', onclick: () => { storage.set(KEY, null); $('visits').hidden = true; renderConnect(); renderBehavior(null); } }, 'Quên khoá trên máy này')));
      return;
    }
    $('visits').hidden = true;
    const input = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', required: true, 'aria-label': 'Khoá đọc GoatCounter' });
    $('connect').replaceChildren(h('form', {
      class: 'st-connect',
      onsubmit: (e) => {
        e.preventDefault();
        storage.set(KEY, input.value.trim());
        if (storage.get(SKIP) === null) storage.set(SKIP, '1');   // the owner's own visits would drown the few real ones
        renderConnect();
        loadVisits();
      }
    },
    message && h('p', { class: 'st-warn', role: 'alert' }, message),
    h('p', null, 'Số truy cập là riêng tư, nên chỉ hiện sau khi bạn dán khoá đọc của GoatCounter. Khoá nằm trong trình duyệt này, không gửi đi đâu khác và không nằm trong repo.'),
    h('ol', null,
      h('li', null, 'Mở ', h('a', { href: `${GOAT}/user/api`, target: '_blank', rel: 'noopener' }, 'trang API của GoatCounter ↗'), ' (bấm tên tài khoản ở góc trên bên phải, rồi chọn API).'),
      h('li', null, 'Tạo khoá mới, chỉ tick "Read statistics".'),
      h('li', null, 'Chép khoá, dán vào đây.')),
    h('div', { class: 'st-connect__row' }, input, h('button', { type: 'submit', class: 'st-btn' }, 'Hiện số truy cập')),
    mine));
  }

  const eventName = (path) => {
    const [kind, rest] = path.split(/ (.+)/);
    return {
      cv: rest === 'vi' ? 'Mở CV tiếng Việt' : 'Mở CV tiếng Anh', 'lets-talk': 'Mở Let’s talk',
      email: rest === 'copy' ? 'Chép email' : 'Mở app email', lang: rest === 'vi' ? 'Chuyển sang tiếng Việt' : 'Chuyển sang tiếng Anh',
      unlock: `Mở khoá ${titles[rest] || rest}`, link: `Bấm link ${rest}`, rage: `Bấm dồn dập ở ${pageName(rest || '/')}`,
      read: String(rest).replace(/^(.+) (\d+)$/, (m, id, n) => `Đọc ${titles[id] || id} ${n === '100' ? 'tới hết' : `tới ${n}%`}`)
    }[kind] || path;
  };
  const region = (() => { try { return new Intl.DisplayNames('vi', { type: 'region' }); } catch (e) { return null; } })();
  const country = (x) => { try { return (/^[A-Z]{2}$/.test(x.id) && region && region.of(x.id)) || x.name || 'Không rõ'; } catch (e) { return x.name; } };
  const SIZES = { phone: 'Điện thoại', tablet: 'Máy tính bảng', desktop: 'Máy tính', desktophd: 'Máy tính màn hình lớn' };

  /* ---------- Behaviour, all visitors ---------- */
  const STEPS = [['step project', 'Mở một dự án'], ['step read', 'Đọc quá nửa case study'], ['step cv', 'Mở CV'], ['step talk', 'Mở Let’s talk'], ['step email', 'Lấy email']];
  const PARTS = [['home', 'Trang chủ'], ['works', 'Works'], ['others', 'Dự án khác'], ['case', 'Case study'], ['intro', 'About'], ['certs', 'Chứng chỉ'],
    ['skills', 'Kỹ năng'], ['exp', 'Kinh nghiệm'], ['tools', 'Công cụ'], ['console', 'Console'], ['talk', 'Let’s talk']];
  const LEVELS_TIME = [[3, 'Lướt qua, 3 tới 15 giây'], [15, 'Đọc, 15 giây tới 1 phút'], [60, 'Xem kỹ, trên 1 phút']];
  const heading = (text) => h('h3', { class: 'cs__title' }, `[ ${text} ]`);
  const none = (text) => h('p', { class: 'cs__none' }, text);
  function renderBehavior(hits) {
    const box = $('behavior');
    if (!hits) { box.replaceChildren(empty('Hiện sau khi bạn dán khoá GoatCounter ở phần Truy cập.')); return; }
    const by = new Map(hits.map((x) => [x.path, x.count]));
    const n = (path) => by.get(path) || 0;
    const people = n('visit');
    const pct = (part, whole) => (whole ? Math.min(100, Math.round(part / whole * 100)) : 0);
    const later = 'Chưa có số. Mục này chỉ ghi từ khi bản mới lên live.';

    const funnel = people ? h('ul', { class: 'cs-rows cs-funnel' }, [['visit', 'Vào site'], ...STEPS].map(([path, name]) => h('li', null,
      h('span', null, name), h('i', null, h('b', { style: `width:${pct(n(path), people)}%` })), h('em', null, int(n(path))), h('em', null, `${pct(n(path), people)}%`)))) : none(later);

    const opened = Object.entries(titles).map(([id, title]) => [id, title, n(`/works/${id}`)]).filter((x) => x[2]).sort((a, b) => b[2] - a[2]);
    const cell = (v) => h('em', { class: v ? `is-${Math.min(4, Math.floor(v / 25) + 1)}` : '' }, `${v}%`);
    const reading = opened.length ? h('div', { class: 'cs-read' }, ['', 'Mở', '25%', '50%', '75%', 'Hết'].map((t) => h('span', { class: 'is-head' }, t)),
      opened.map(([id, title, all]) => [h('span', { title }, title), h('em', null, int(all)), [25, 50, 75, 100].map((d) => cell(pct(n(`read ${id} ${d}`), all)))])) : none(later);

    const recent = hits.filter((x) => !/^(visit$|vitals |step |time )/.test(x.path)).flatMap((x) => (x.stats || []).flatMap((d) => (d.hourly || []).map((c, hour) => [d.day, hour, x, c]).filter((e) => e[3] > 0)))
      .sort((a, b) => (a[0] === b[0] ? b[1] - a[1] : a[0] < b[0] ? 1 : -1)).slice(0, 18);
    const stream = recent.length ? h('ul', { class: 'cs-rows' }, recent.map(([day, hour, x, c]) => h('li', { class: /^rage /.test(x.path) ? 'is-alert' : '' },
      h('time', null, `${day.slice(8)}/${day.slice(5, 7)} ${String(hour).padStart(2, '0')}:00`), h('i', { 'aria-hidden': 'true' }, '›'), h('span', null, `${x.event ? eventName(x.path) : `Xem ${pageName(x.path)}`}${c > 1 ? ` ×${int(c)}` : ''}`)))) : none('Chưa có sự kiện nào.');

    const parts = PARTS.map(([id, name]) => { const [a, b, c] = LEVELS_TIME.map(([t]) => n(`time ${id} ${t}`)); return [name, a, [Math.max(0, a - b), Math.max(0, b - c), c]]; });
    const top = Math.max(...parts.map((x) => x[1]), 1);
    const columnsOf = parts.map(([name, all, split]) => {
      const li = h('li', { class: all ? '' : 'is-zero', tabindex: 0, 'aria-label': `${name}: ${all} khách. ${LEVELS_TIME.map((l, i) => `${l[1]}: ${split[i]}`).join('. ')}` },
        h('b', null, int(all)), h('i', { class: all ? 'is-split' : '', style: `--v:${(all / top).toFixed(3)}` }, all > 0 && LEVELS_TIME.map(([t], i) => [t, split[i]]).reverse().filter((x) => x[1]).map(([t, v]) => h('u', { class: `cs-l${t}`, style: `flex:${v} 1 0` }))), h('span', null, name));
      hover(li, name, LEVELS_TIME.map((l, i) => [l[1], int(split[i])]));
      return li;
    });

    box.replaceChildren(h('div', { class: 'cs cs--all' },
      h('div', { class: 'cs__bar' }, h('span', null, `Mọi khách, ${state.days} ngày qua`), h('span', null, `${int(people)} khách`)),
      h('div', { class: 'cs__grid' },
        h('div', { class: 'cs__col' },
          h('div', { class: 'cs__panel' }, heading('PHỄU'), h('p', { class: 'cs__note' }, 'Phần trăm tính trên số khách vào site. Khách có thể bỏ bước, ví dụ mở CV mà không xem dự án.'), funnel),
          h('div', { class: 'cs__panel' }, heading('ĐỌC CASE STUDY TỚI ĐÂU'), h('p', { class: 'cs__note' }, 'Phần trăm tính trên số khách đã mở dự án đó.'), reading)),
        h('div', { class: 'cs__col' },
          h('div', { class: 'cs__panel' }, heading('MỚI NHẤT, THEO GIỜ'), h('p', { class: 'cs__note' }, 'GoatCounter gộp theo giờ, không cho xem từng khách.'), stream))),
      h('div', { class: 'cs__panel' }, heading('KHÁCH DỪNG Ở ĐÂU'),
        h('p', { class: 'cs__note' }, 'Số khách dừng từ 3 giây ở mỗi phần. Chỉ tính lúc tab đang mở và khách còn thao tác.'),
        parts.some((x) => x[1]) ? [h('div', { class: 'cs-legend' }, LEVELS_TIME.map(([t, name]) => h('span', null, h('i', { class: `cs-l${t}` }), name))), h('ul', { class: 'cs-cols' }, columnsOf)] : none(later))));
  }

  let loading = 0;
  async function loadVisits() {
    if (!storage.get(KEY)) return;
    const mineNow = ++loading;
    const box = $('visits');
    box.classList.add('is-loading');
    if (!box.childElementCount) { box.hidden = false; box.replaceChildren(empty('Đang đọc số từ GoatCounter…')); }
    const end = new Date(); end.setMinutes(0, 0, 0); end.setHours(end.getHours() + 1);
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - state.days + 1);
    const span = { start: start.toISOString(), end: end.toISOString() };
    try {
      const hits = [];
      for (let more = true, n = 0; more && n < 5; n++) {
        const page = await goat('/stats/hits', { ...span, group: 'day', limit: 100, ...(hits.length ? { exclude_paths: hits.map((x) => x.path_id).join(',') } : {}) });
        hits.push(...(page.hits || []));
        more = page.more;
      }
      const visits = hits.filter((x) => x.event && x.path === 'visit');
      const data = { hits, visits, start, before: null, by: {} };
      if (visits.length) {
        const only = { include_paths: visits.map((x) => x.path_id).join(',') };
        for (const kind of ['toprefs', 'locations', 'sizes', 'browsers', 'systems']) data.by[kind] = (await goat(`/stats/${kind}`, { ...span, ...only, limit: 10 })).stats || [];
        const from = new Date(start); from.setDate(from.getDate() - state.days);
        data.before = (await goat('/stats/total', { start: from.toISOString(), end: start.toISOString(), ...only })).total;
      }
      if (mineNow !== loading) return;   // another range was picked meanwhile
      box.hidden = false;
      box.replaceChildren(...visitParts(data));
      renderBehavior(hits);
    } catch (error) {
      if (mineNow === loading) { renderConnect(error.message); renderBehavior(null); }
    } finally {
      if (mineNow === loading) box.classList.remove('is-loading');
    }
  }

  function visitParts({ hits, visits, start, before, by }) {
    if (!hits.length) return [empty(`Chưa có lượt nào trong ${state.days} ngày qua. Số sẽ hiện khi site bản mới lên mạng và có khách vào.`)];
    const sum = (list) => list.reduce((a, x) => a + x.count, 0);
    const pages = hits.filter((x) => !x.event);
    const events = hits.filter((x) => x.event && !/^(visit$|vitals |step |time |read )/.test(x.path));
    const people = sum(visits);
    const count = (re) => sum(events.filter((x) => re.test(x.path)));
    const share = (n) => (people ? `${nf().format(n / people * 100)}% khách` : null);
    const tile = (name, n, note) => h('div', { class: 'st-tile' }, h('span', { class: 'st-tile__name' }, h('b', null, name)), h('span', { class: 'st-tile__value' }, int(n)), note && h('small', null, note));
    const ranked = (title, note, rows) => h('figure', { class: 'st-fig' }, caption(title, note), rows.length ? bars(rows) : empty('Chưa có dữ liệu.'));
    const top = (list, name, n = 8) => [...list].sort((a, b) => b.count - a.count).slice(0, n).map((x) => [name(x), x.count, int(x.count)]);

    const days = Array.from({ length: state.days }, (_, i) => {
      const d = new Date(start); d.setDate(d.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const on = (list) => list.reduce((a, x) => a + ((x.stats || []).find((y) => y.day === key)?.daily || 0), 0);
      return { d, people: on(visits), views: on(pages) };
    });

    return [
      h('div', { class: 'st-tiles' },
        tile('Khách', people, before === null ? null : `${state.days} ngày trước đó: ${int(before)}`),
        tile('Lượt xem trang', sum(pages), 'Mỗi khách tính một lần cho mỗi trang'),
        tile('Mở CV', count(/^cv /), share(count(/^cv /))),
        tile('Mở Let’s talk', count(/^lets-talk$/), share(count(/^lets-talk$/))),
        tile('Lấy email', count(/^email /), share(count(/^email /)))),
      h('figure', { class: 'st-fig' }, caption('Khách theo ngày'), plot((w) => columns(w, days))),
      h('div', { class: 'st-two' },
        ranked('Dự án được xem nhiều', 'Mỗi lần mở trang dự án.', top(pages.filter((x) => /^\/works\/./.test(x.path)), (x) => pageName(x.path))),
        ranked('Trang được xem nhiều', null, top(pages, (x) => pageName(x.path))),
        ranked('Khách bấm gì', null, top(events, (x) => eventName(x.path), 12)),
        ranked('Khách đến từ đâu', 'Gửi link kèm ?ref=ten-nguon (ví dụ ?ref=cv) để biết khách từ CV.', top(by.toprefs || [], (x) => x.name || 'Vào thẳng hoặc không rõ')),
        ranked('Quốc gia', null, top(by.locations || [], country)),
        ranked('Thiết bị', null, top(by.sizes || [], (x) => SIZES[x.id] || 'Không rõ')),
        ranked('Trình duyệt', null, top(by.browsers || [], (x) => x.name || 'Không rõ')),
        ranked('Hệ điều hành', null, top(by.systems || [], (x) => x.name || 'Không rõ'))),
      fieldSpeed(hits)
    ];
  }

  function columns(w, days) {
    const H = 200; const L = 34; const T = 12; const B = 26;
    const top = Math.max(4, niceMax(Math.max(...days.map((x) => x.people))));
    const slot = (w - L) / days.length; const bw = Math.min(24, Math.max(2, slot - 2));
    const y = (v) => T + (H - T - B) * (1 - v / top);
    const svg = s('svg', { width: w, height: H, viewBox: `0 0 ${w} ${H}` });
    [0, 0.5, 1].forEach((t) => add(svg, [s('line', { class: 'st-grid', x1: L, x2: w, y1: y(top * t), y2: y(top * t) }), label(L - 8, y(top * t) + 4, int(top * t), 'end')]));
    const step = Math.ceil(days.length / Math.max(2, Math.floor(w / 80)));
    days.forEach((x, i) => {
      const cx = L + slot * (i + 0.5); const hgt = y(0) - y(x.people); const r = Math.min(4, bw / 2, hgt);
      const g = s('g', { tabindex: 0, class: 'st-row', role: 'img', 'aria-label': `${when(x.d)}: ${x.people} khách, ${x.views} lượt xem` }, s('rect', { x: cx - slot / 2, y: T, width: slot, height: H - T - B }));
      if (hgt > 0) add(g, [s('path', { class: 'st-col', d: `M${cx - bw / 2} ${y(0)}V${y(x.people) + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${y(0)}z` })]);
      hover(g, when(x.d), [['khách', int(x.people)], ['lượt xem trang', int(x.views)]]);
      add(svg, [g]);
      if (i % step === 0) add(svg, [label(cx, H - 6, when(x.d), 'middle')]);
    });
    return svg;
  }

  /** "vitals <page> lcp-good inp-ok cls-good" events → share of visits rated good. Passing = 75% good, Google's rule. */
  function fieldSpeed(hits) {
    const tally = { lcp: {}, inp: {}, cls: {} };
    hits.filter((x) => /^vitals /.test(x.path)).forEach((x) => (x.path.match(/(lcp|inp|cls)-(good|ok|poor)/g) || []).forEach((m) => {
      const [k, r] = m.split('-');
      tally[k][r] = (tally[k][r] || 0) + x.count;
    }));
    const head = caption('Tốc độ khách thật gặp', 'Đo trong trình duyệt của khách. Google coi là đạt khi từ 75% lượt xem trở lên ở mức tốt.');
    const rows = Object.entries(FIELD).map(([k, name]) => {
      const t = tally[k]; const all = (t.good || 0) + (t.ok || 0) + (t.poor || 0);
      if (!all) return h('div', { class: 'st-field-row' }, h('b', null, name), h('span', { class: 'st-note' }, 'Chưa có dữ liệu'));
      const pct = Math.round((t.good || 0) / all * 100);
      return h('div', { class: 'st-field-row' }, h('b', null, name),
        h('div', { class: 'st-split', role: 'img', 'aria-label': Object.keys(RATES).map((r) => `${RATES[r]} ${t[r] || 0}`).join(', ') },
          Object.keys(RATES).filter((r) => t[r]).map((r) => { const el = h('i', { class: `is-${r}`, style: `flex-grow:${t[r]}`, tabindex: 0 }); hover(el, name, [[`${RATES[r]} (${Math.round(t[r] / all * 100)}%)`, int(t[r])]]); return el; })),
        h('span', null, `${pct}% tốt trong ${int(all)} lượt`),
        all < 20 ? h('span', { class: 'st-note' }, 'Còn ít lượt, chưa kết luận được') : chip(pct >= 75 ? 'good' : 'ok'));
    });
    return h('figure', { class: 'st-fig' }, head, h('div', { class: 'st-legend' }, Object.entries(RATES).map(([r, n]) => h('span', null, h('i', { class: `st-box is-${r}` }), n))), ...rows);
  }

  /* ---------- Help ---------- */
  function renderHelp() {
    const both = (m) => (m.limits.mobile
      ? `Điện thoại: tốt tới ${m.fmt(m.limits.mobile[0])}, kém từ ${m.fmt(m.limits.mobile[1])}. Máy tính: tốt tới ${m.fmt(m.limits.desktop[0])}, kém từ ${m.fmt(m.limits.desktop[1])}.`
      : `${m.soft ? 'Mốc tham khảo' : 'Tốt'}: tới ${m.fmt(m.limits[0])}. Kém: trên ${m.fmt(m.limits[1])}.`);
    const item = (name, text, limits) => [h('dt', null, name), h('dd', null, text, limits && h('small', null, limits))];
    add($('help'), [
      item('Điểm Lighthouse', 'Điểm 0 đến 100 Google tính từ TBT (30%), LCP (25%), CLS (25%), FCP (10%) và Speed Index (10%). Mỗi lần đo có thể lệch vài điểm, nên ở đây đo 3 lần và lấy lần ở giữa.', 'Tốt: từ 90. Kém: dưới 50.'),
      Object.values(METRICS).map((m) => item(m.long ? `${m.name} · ${m.long}` : m.name, m.help, m.limits && both(m))),
      item('INP · Bấm xong bao lâu thì phản hồi', 'Chỉ đo được từ khách thật có bấm, chạm hoặc gõ. Nằm ở phần Truy cập.', 'Tốt: tới 200 ms. Kém: trên 500 ms.')
    ]);
    add($('sources'), [
      h('h3', null, 'Đo bằng gì'),
      h('p', null, 'Tốc độ: Lighthouse chạy trên máy của GitHub sau mỗi lần deploy và lúc khoảng 3 giờ sáng. Bản "điện thoại" giả lập máy tầm trung trên mạng 4G chậm, nên số thường xấu hơn máy bạn. Preloader luôn chạy vì mỗi lần đo là một khách mới.'),
      h('p', null, 'Truy cập: GoatCounter, không cookie, không lưu thông tin cá nhân. Khách dùng trình chặn quảng cáo có thể không được đếm, nên số thật cao hơn một chút.'),
      h('p', null, 'Ngưỡng: ', h('a', { href: 'https://web.dev/articles/vitals', target: '_blank', rel: 'noopener' }, 'web.dev ↗'), ' và ', h('a', { href: 'https://developer.chrome.com/docs/lighthouse/performance/performance-scoring', target: '_blank', rel: 'noopener' }, 'tài liệu Lighthouse ↗'), '.')
    ]);
  }

  renderHelp();
  renderConnect();
  renderBehavior(null);
  loadSpeed();
  loadVisits();
})();
