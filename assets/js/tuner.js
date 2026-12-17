/* ==========================================================================
   tuner.js — tiny live-tuning panel (lil-gui), press G to show / hide.
   • One panel per page; each module adds its own section via DP.createTuner.
   • Hidden by default; lil-gui is only downloaded the first time G is pressed.
   • Tweaked values are saved in this browser (localStorage) and applied on
     every load, so you can tune → reload → compare.
   • "Copy values" puts a section's JSON on the clipboard: paste it into the
     matching CONFIG object in code to make it permanent for everyone.
   • To ship without the panel: remove the tuner.js <script> tag.
   ========================================================================== */
(() => {
  const DP = window.DP || (window.DP = {});
  const LIB = 'assets/vendor/lil-gui.umd.min.js';

  DP.EASES = [
    'custom-our', 'custom-popup', 'preloader', 'hero2',
    'power1.out', 'power2.out', 'power3.out', 'power4.out', 'expo.out', 'circ.out', 'sine.out', 'back.out(1.4)',
    'power1.inOut', 'power2.inOut', 'power3.inOut', 'sine.inOut',
    'power1.in', 'power2.in', 'power3.in',
    'none'
  ];

  let libPromise = null;
  const loadLib = () => libPromise || (libPromise = new Promise((resolve, reject) => {
    if (window.lil && window.lil.GUI) { resolve(); return; }
    const s = document.createElement('script');
    s.src = LIB; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  }));

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* noop */ } }
  };

  const sections = [];
  let gui = null;
  let opening = false;

  function buildSection(sec) {
    const folder = gui.addFolder(sec.title);
    sec.build(folder, sec.apply);
    if (!sec.config) return;
    folder.onChange(() => store.set(sec.key, sec.config));
    const actions = {
      copy() {
        const txt = JSON.stringify(sec.config, null, 2);
        const done = (label) => { copyCtrl.name(label); setTimeout(() => copyCtrl.name('Copy values (JSON)'), 1400); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(() => done('Copied ✓'), () => { console.log(txt); done('Printed to console'); });
        } else { console.log(txt); done('Printed to console'); }
      },
      reset() {
        Object.assign(sec.config, clone(sec.defaults));
        store.del(sec.key);
        folder.controllersRecursive().forEach((c) => c.updateDisplay());
        sec.apply();
      }
    };
    const f = folder.addFolder('Save');
    const copyCtrl = f.add(actions, 'copy').name('Copy values (JSON)');
    f.add(actions, 'reset').name('Reset to defaults');
    f.close();
  }

  function toggle() {
    if (gui) { gui.show(gui._hidden); return; }
    if (opening || !sections.length) return;
    opening = true;
    loadLib().then(() => {
      gui = new window.lil.GUI({ title: 'Tuning   ·   G to hide', width: 300 });
      gui.domElement.classList.add('dp-tuner');
      gui.domElement.setAttribute('data-lenis-prevent', '');
      sections.forEach(buildSection);
      opening = false;
    }).catch(() => { opening = false; console.warn('[tuner] could not load lil-gui'); });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'g' && e.key !== 'G') return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    toggle();
  }, true);   // capture: lil-gui stops key events from bubbling out of its own buttons

  /**
   * Add a section to the page's panel.
   *   id      storage key suffix (saved values live under dp:tuner:<id>)
   *   title   section title
   *   config  object to tune (mutated in place) — omit for action-only sections
   *   build   (folder, apply) => void — add controllers; call apply() on change
   *   apply   () => void — push the current config into the running page
   *   first   put this section at the top of the panel
   */
  DP.createTuner = function createTuner({ id, title, config = null, build, apply = () => {}, first = false }) {
    const sec = { key: `dp:tuner:${id}`, title, config, build, apply, defaults: config ? clone(config) : null };

    // Saved values win over the defaults in code (until "Reset")
    const saved = config ? store.get(sec.key) : null;
    if (saved && typeof saved === 'object') {
      Object.keys(saved).forEach((k) => { if (k in config) config[k] = saved[k]; });
      apply();
      // eslint-disable-next-line no-console
      console.info(`[tuner] "${id}" is using values saved in this browser — press G › Save › Reset to go back to the defaults.`);
    }

    if (first) sections.unshift(sec); else sections.push(sec);
    if (gui) buildSection(sec);
    return { toggle, config, defaults: sec.defaults };
  };
})();
