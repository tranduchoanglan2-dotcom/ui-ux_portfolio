/* Measure the live site with Lighthouse, for the /stats dashboard.

   GitHub runs this after every deploy and once a day (.github/workflows/measure.yml)
   and stores the result in speed.json on the `metrics` branch. The dashboard reads
   that file; nothing here ends up on the site itself.

   Measure (Lighthouse is not part of the project: install it in any folder and
   point LH_DIR there, or `npm i --no-save lighthouse@13.9.1` in this one):
     LH_DIR=/tmp/lh node tools/measure.mjs measure --out part.json
       --base https://dylantran.me   site to test
       --runs 3                      Lighthouse runs per page and device (the median one is kept)
       --shard 1/4                   only this quarter of the page + device list
       --only /works                 only this page
   Merge parts into the history file:
     node tools/measure.mjs merge --into speed.json part*.json

   Runs are strictly one after another: two at once on one machine skew the numbers. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const KEEP = 500;   // measurements kept in the history
const DEVICES = ['mobile', 'desktop'];

const args = process.argv.slice(3);
const flag = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? fallback : args[i + 1];
};
const readJSON = (file) => JSON.parse(readFileSync(file, 'utf8'));
const list = (audit) => (Array.isArray(audit?.details?.items) ? audit.details.items : []);   // some audits hold a checklist object instead
const round = (n, d = 0) => (Number.isFinite(n) ? +n.toFixed(d) : null);

/** Every page a visitor can open: hidden and locked projects are left out. */
function pages() {
  const { projects } = readJSON(join(ROOT, 'projects.json'));
  const open = projects.filter((p) => (p.access || 'public') === 'public' && (p.home || p.featured));
  return ['/', '/works', '/about', ...open.map((p) => '/works/' + p.id)];
}

/* ---------- Lighthouse report → the few numbers the dashboard shows ---------- */
const short = (url, base) => (url.startsWith(base) ? url.slice(base.length) || '/' : url).split('?')[0];

function summarize(lhr, base) {
  const a = lhr.audits;
  const num = (id, d) => round(a[id]?.numericValue, d);
  const requests = list(a['network-requests']).filter((r) => /^http/.test(r.url));
  const types = {};
  for (const r of requests) {
    const t = types[r.resourceType || 'Other'] ||= { n: 0, bytes: 0 };
    t.n += 1;
    t.bytes += r.transferSize || 0;
  }
  const lcp = list(a['lcp-breakdown-insight']);
  const failing = (category) => lhr.categories[category].auditRefs
    .map((ref) => ({ ref, audit: a[ref.id] }))
    .filter(({ ref, audit }) => ref.group !== 'hidden' && audit && audit.score !== null && audit.score < 0.9
      && !['notApplicable', 'manual', 'informative', 'error'].includes(audit.scoreDisplayMode));

  return {
    scores: Object.fromEntries(['performance', 'accessibility', 'best-practices', 'seo']
      .map((c) => [c, lhr.categories[c] ? round(lhr.categories[c].score * 100) : null])),
    fcp: num('first-contentful-paint'),
    lcp: num('largest-contentful-paint'),
    tbt: num('total-blocking-time'),
    cls: num('cumulative-layout-shift', 3),
    si: num('speed-index'),
    ttfb: round(a.metrics?.details?.items?.[0]?.timeToFirstByte),
    bytes: num('total-byte-weight'),
    requests: requests.length,
    types,
    heavy: [...requests].sort((x, y) => (y.transferSize || 0) - (x.transferSize || 0)).slice(0, 8)
      .map((r) => ({ url: short(r.url, base), type: r.resourceType, bytes: r.transferSize || 0 })),
    lcpElement: lcp.find((x) => x.type === 'node')?.selector || null,
    lcpParts: (lcp.find((x) => x.type === 'table')?.items || []).map((x) => ({ part: x.subpart, ms: round(x.duration) })),
    todo: failing('performance').filter(({ ref }) => ref.group !== 'metrics').map(({ ref, audit }) => ({
      id: ref.id,
      title: audit.title,
      note: audit.displayValue || '',
      score: audit.score,
      saves: audit.metricSavings || {},
      items: list(audit).filter((x) => x.url).slice(0, 5)
        .map((x) => ({ url: short(x.url, base), wasted: round(x.wastedBytes) }))
    })),
    checks: ['accessibility', 'best-practices', 'seo'].flatMap((c) => failing(c).map(({ ref, audit }) => ({
      id: ref.id, category: c, title: audit.title, count: list(audit).length
    })))
  };
}

/* ---------- When does the page itself appear? ----------
   On a first visit the preloader covers the page, and Lighthouse takes the
   preloader's counter for the content. So load the page once more, on the same
   slow network and CPU Lighthouse imitates, and time the moment the preloader
   has lifted and is gone (core.js runPreloader hides it with display: none). */
async function timeShown(browser, url, settings) {
  const page = await browser.newPage();
  const { screenEmulation: s, throttling: t, emulatedUserAgent } = settings;
  await page.setViewport({ width: s.width, height: s.height, deviceScaleFactor: s.deviceScaleFactor, isMobile: s.mobile, hasTouch: s.mobile });
  if (emulatedUserAgent) await page.setUserAgent({ userAgent: emulatedUserAgent });
  const cdp = await page.createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: t.requestLatencyMs || t.rttMs,
    downloadThroughput: (t.downloadThroughputKbps || t.throughputKbps) * 1024 / 8,
    uploadThroughput: (t.uploadThroughputKbps || t.throughputKbps) * 1024 / 8
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: t.cpuSlowdownMultiplier });
  await page.evaluateOnNewDocument(() => {
    const look = () => {
      const pre = document.querySelector('.preloader');
      if (document.documentElement.classList.contains('is-ready')
        && (!pre || getComputedStyle(pre).display === 'none')) window.__shown = performance.now();
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const shown = await page.waitForFunction(() => window.__shown, { timeout: 45000 })
    .then((h) => h.jsonValue(), () => null);
  await page.close();
  return shown;
}

const median = (values) => {
  const v = values.filter(Number.isFinite).sort((x, y) => x - y);
  return v.length ? round(v[Math.floor((v.length - 1) / 2)]) : null;
};

async function measure() {
  const lh = join(resolve(process.env.LH_DIR || ROOT), 'node_modules');
  const load = (path) => import(pathToFileURL(join(lh, path)).href);
  const { default: lighthouse, desktopConfig } = await load('lighthouse/core/index.js');
  const { computeMedianRun } = await load('lighthouse/core/lib/median-run.js');
  const { Launcher } = await load('chrome-launcher/dist/index.js');
  const pkg = readJSON(join(lh, 'puppeteer-core/package.json'));
  const entry = pkg.exports?.['.']?.import || pkg.module || pkg.main;
  const { default: puppeteer } = await load(join('puppeteer-core', typeof entry === 'string' ? entry : entry.default));

  const base = flag('base', 'https://dylantran.me').replace(/\/$/, '');
  const runs = Math.max(1, +flag('runs', 3));
  const only = flag('only');
  const [part, parts] = flag('shard', '1/1').split('/').map(Number);
  const jobs = pages().filter((p) => !only || p === only)
    .flatMap((path) => DEVICES.map((device) => ({ path, device })))
    .filter((_, i) => i % parts === part - 1);
  const executablePath = process.env.CHROME_PATH || Launcher.getFirstInstallation();
  const out = {
    at: new Date().toISOString(),
    env: process.env.GITHUB_ACTIONS ? 'github' : 'local',
    runs,
    lighthouse: null,
    pages: {}
  };

  for (const { path, device } of jobs) {
    const reports = [];
    const shown = [];
    for (let i = 0; i < runs; i++) {
      // a new browser every time: empty cache, and the preloader plays as on a first visit
      const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
      try {
        const page = await browser.newPage();
        const { lhr } = await lighthouse(base + path, {
          logLevel: 'error',
          onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo']
        }, device === 'desktop' ? desktopConfig : undefined, page);
        if (lhr.runtimeError) throw new Error(lhr.runtimeError.message);
        reports.push(lhr);
        shown.push(await timeShown(browser, base + path, lhr.configSettings));
      } catch (error) {
        console.error(`${device} ${path}, run ${i + 1}: ${error.message}`);
      } finally {
        await browser.close().catch(() => {});
      }
    }
    if (!reports.length) continue;   // the dashboard shows this page as not measured
    const best = reports.length > 1 ? computeMedianRun(reports) : reports[0];
    const scores = reports.map((r) => round(r.categories.performance.score * 100));
    const row = { ...summarize(best, base), shown: median(shown), range: [Math.min(...scores), Math.max(...scores)], ok: reports.length };
    out.lighthouse = best.lighthouseVersion;
    (out.pages[path] ||= {})[device] = row;
    writeFileSync(flag('out', 'part.json'), JSON.stringify(out));   // after every page: a later failure loses nothing
    console.log(`${device.padEnd(7)} ${path.padEnd(16)} score ${row.scores.performance} (${row.range.join('-')})  LCP ${row.lcp}  shown ${row.shown}  ${Math.round(row.bytes / 1024)} KB`);
  }
  if (!Object.keys(out.pages).length) throw new Error('No page could be measured.');
}

/* ---------- Parts → speed.json: the last measurement in full + a short history ---------- */
const POINT = ['score', 'fcp', 'lcp', 'tbt', 'cls', 'si', 'ttfb', 'bytes', 'requests', 'shown'];
const point = (row) => POINT.map((k) => (k === 'score' ? row.scores.performance : row[k]));

function merge() {
  const into = flag('into', 'speed.json');
  const parts = args.filter((x) => x.endsWith('.json') && x !== into).map(readJSON);
  if (!parts.length) throw new Error('Nothing to merge.');
  const latest = { ...parts[0], pages: {} };
  latest.at = parts.map((p) => p.at).sort()[0];
  for (const p of parts) {
    for (const [path, devices] of Object.entries(p.pages)) latest.pages[path] = { ...latest.pages[path], ...devices };
  }
  const order = pages();
  latest.pages = Object.fromEntries(Object.entries(latest.pages).sort(([x], [y]) => order.indexOf(x) - order.indexOf(y)));
  latest.sha = (process.env.SITE_SHA || '').slice(0, 7);
  latest.message = (process.env.SITE_MESSAGE || '').split('\n')[0].slice(0, 120);
  latest.trigger = process.env.SITE_TRIGGER || 'manual';

  const old = existsSync(into) ? readJSON(into) : { history: [] };
  const { at, env, sha, message, trigger } = latest;
  const history = [...old.history, {
    at, env, sha, message, trigger,
    pages: Object.fromEntries(Object.entries(latest.pages).map(([path, d]) =>
      [path, Object.fromEntries(Object.entries(d).map(([device, row]) => [device, point(row)]))]))
  }].slice(-KEEP);
  writeFileSync(into, JSON.stringify({ version: 1, fields: POINT, latest, history }));
  console.log(`${into}: ${Object.keys(latest.pages).length} pages, ${history.length} measurements.`);
}

const command = process.argv[2];
if (command === 'measure') await measure();
else if (command === 'merge') merge();
else {
  console.error('Usage: node tools/measure.mjs measure|merge (see the top of the file)');
  process.exitCode = 1;
}
