// LILY.exe — automated QA in a headless browser (Microsoft Edge / Chrome via puppeteer-core).
//
//   npm run build && npm run qa            -> full test run, report in qa-output/report.json
//   node tools/qa.mjs shots 390x844 4 9 16 -> screenshots of the bloom at given seconds
//   node tools/qa.mjs social               -> renders public/og-image.png + apple-touch-icon.png
//
// Nothing here touches anything outside this project folder.

import { preview } from 'vite';
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'qa-output');
mkdirSync(OUT, { recursive: true });

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];
const executablePath = process.env.BROWSER || BROWSERS.find((p) => existsSync(p));
if (!executablePath) throw new Error('No Chromium-based browser found. Set BROWSER=path');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function startServer() {
  const server = await preview({ root: ROOT, preview: { port: 4179, strictPort: false, host: '127.0.0.1' }, logLevel: 'silent' });
  const url = server.resolvedUrls.local[0];
  return { server, url };
}

async function launch(extraArgs = []) {
  return puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=user-gesture-required', ...extraArgs],
  });
}

async function openPage(browser, url, { w, h, dpr = 2, mobile = true, ua, reduced = false } = {}) {
  const page = await browser.newPage();
  const logs = [];
  page.on('console', (m) => logs.push({ type: m.type(), text: m.text() }));
  page.on('pageerror', (e) => logs.push({ type: 'pageerror', text: String(e) }));
  page.on('requestfailed', (r) => logs.push({ type: 'requestfailed', text: r.url() }));
  if (ua) await page.setUserAgent(ua);
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile });
  // explicit either way: the host OS may have animations switched off
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }]);
  await page.goto(url, { waitUntil: 'load' });
  return { page, logs };
}

const errorsOf = (logs) => logs.filter((l) => l.type === 'error' || l.type === 'pageerror' || l.type === 'requestfailed');

// ------------------------------------------------------------------------------- shots
async function shots(args) {
  const [vp = '390x844', ...times] = args;
  const [w, h] = vp.split('x').map(Number);
  const { server, url } = await startServer();
  const browser = await launch();
  const { page, logs } = await openPage(browser, `${url}?t=0&fresh`, { w, h });
  await page.waitForFunction(() => window.__LILY?.started, { timeout: 20000 });
  const info = await page.evaluate(() => ({ renderer: window.__LILY.stage.kind, tier: window.__LILY.perf.tier }));
  console.log('renderer', info);
  for (const t of times.length ? times.map(Number) : [3, 6.5, 9.5, 12, 14, 20]) {
    await page.evaluate((tt) => window.__LILY.anim.seek(tt), t);
    await sleep(900);
    const file = join(OUT, `shot-${w}x${h}-t${String(t).replace('.', '_')}.png`);
    await page.screenshot({ path: file });
    console.log('saved', file);
  }
  console.log('errors', JSON.stringify(errorsOf(logs), null, 1));
  await browser.close();
  await server.close();
}

// ------------------------------------------------------------------------------- every species
// node tools/qa.mjs species [390x844] [bestie,tiger,...]  -> qa-output/species-<id>.png (+ sheet)
async function species([vp = '390x844', list] = []) {
  const [w, h] = vp.split('x').map(Number);
  const { server, url } = await startServer();
  const browser = await launch();
  const { page, logs } = await openPage(browser, `${url}?t=0&fresh`, { w, h });
  await page.waitForFunction(() => window.__LILY?.started, { timeout: 20000 });
  await page.evaluate(() => window.__LILY.anim.seek(21));
  const ids = list ? list.split(',') : await page.evaluate(() => [...document.querySelectorAll('.chip[data-id]')].map((c) => c.dataset.id).filter((id) => !['night', 'dawn', 'moon', 'mist'].includes(id)));
  const files = [];
  for (const id of ids) {
    await page.evaluate((s) => window.__LILY.look.setSpecies(s), id);
    await sleep(2600);
    const f = `species-${id}.png`;
    await page.screenshot({ path: join(OUT, f) });
    files.push(f);
  }
  console.log('errors', JSON.stringify(errorsOf(logs), null, 1));
  await browser.close();
  await server.close();
  for (let i = 0; i < files.length; i += 4) await sheet([`species-sheet-${i / 4 + 1}.png`, ...files.slice(i, i + 4)]);
}

// ------------------------------------------------------------------------------- social images
async function social() {
  const { server, url } = await startServer();
  const browser = await launch();
  const out = [];
  for (const [mode, w, h, file] of [
    ['og', 1200, 630, 'og-image.png'],
    ['icon', 180, 180, 'apple-touch-icon.png'],
  ]) {
    const { page, logs } = await openPage(browser, `${url}?shot=${mode}`, { w, h, dpr: 1, mobile: false });
    await page.waitForFunction(() => window.__LILY_READY === true, { timeout: 20000 });
    await sleep(1500);
    const path = join(ROOT, 'public', file);
    await page.screenshot({ path });
    out.push({ path, errors: errorsOf(logs) });
    await page.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
  await server.close();
}

// ------------------------------------------------------------------------------- full run
const VIEWPORTS = [
  [320, 568],
  [360, 800],
  [375, 812],
  [390, 844],
  [412, 915],
  [430, 932],
  [1440, 900],
];
const UA = {
  iphoneSnap:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Snapchat/13.40.0.40 (like Safari/604.1)',
  androidSnap:
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Snapchat/13.40.0.40',
};

async function full() {
  const { server, url } = await startServer();
  const report = { browser: executablePath, startedAt: new Date().toISOString(), checks: [] };
  const check = (name, ok, detail) => {
    report.checks.push({ name, ok: !!ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== undefined ? '  ' + JSON.stringify(detail) : ''}`);
  };

  const browser = await launch();

  // 1) layout on every viewport: intro, start button, no horizontal scroll, controls reachable
  for (const [w, h] of VIEWPORTS) {
    const mobile = w < 1000;
    const { page, logs } = await openPage(browser, url, { w, h, dpr: mobile ? 2 : 1, mobile });
    await page.waitForSelector('#start:not([hidden])', { timeout: 20000 });
    await sleep(1700);
    const lay = await page.evaluate(() => {
      const b = document.querySelector('#start').getBoundingClientRect();
      return {
        scrollW: document.documentElement.scrollWidth,
        innerW: innerWidth,
        btn: { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom },
        opacity: getComputedStyle(document.querySelector('#start')).opacity,
      };
    });
    await page.screenshot({ path: join(OUT, `intro-${w}x${h}.png`) });
    check(`intro ${w}x${h}: no horizontal scroll`, lay.scrollW <= lay.innerW, lay.scrollW);
    check(
      `intro ${w}x${h}: start button visible & ≥44px`,
      lay.btn.x >= 0 && lay.btn.r <= w && lay.btn.b <= h && lay.btn.h >= 44 && Number(lay.opacity) > 0.9,
      lay.btn,
    );
    // start via a real tap/click
    if (mobile) await page.tap('#start');
    else await page.click('#start');
    await page.waitForFunction(() => window.__LILY?.started, { timeout: 5000 });
    await sleep(3200);
    const fab = await page.evaluate(() => {
      const r = document.querySelector('#btn-settings').getBoundingClientRect();
      return { x: r.x, r: r.right, b: r.bottom, h: r.height, w: r.width, n: document.querySelectorAll('#app button:not(#start):not(.sheet button)').length };
    });
    check(`hud ${w}x${h}: only the SETTINGS button, inside viewport, ≥44px`, fab.n === 1 && fab.x >= 0 && fab.r <= w && fab.b <= h && fab.h >= 44, fab);
    await page.evaluate(() => window.__LILY.anim.seek(19));
    await sleep(1200);
    await page.screenshot({ path: join(OUT, `bloom-${w}x${h}.png`) });
    // the settings sheet fits and scrolls
    await (mobile ? page.tap('#btn-settings') : page.click('#btn-settings'));
    await sleep(900);
    const sh = await page.evaluate(() => {
      const r = document.querySelector('#settings').getBoundingClientRect();
      return { top: r.top, bottom: Math.round(r.bottom), left: r.left, right: r.right, scrollW: document.documentElement.scrollWidth };
    });
    check(`settings ${w}x${h}: sheet inside viewport, no horizontal scroll`, sh.left >= 0 && sh.right <= w + 0.5 && sh.bottom <= h + 1 && sh.top > h * 0.3 && sh.scrollW <= w, sh);
    await page.screenshot({ path: join(OUT, `settings-${w}x${h}.png`) });
    check(`console ${w}x${h}: no errors`, errorsOf(logs).length === 0, errorsOf(logs));
    await page.close();
  }

  // 2) full real-time run on a phone: phases, touch, wind, sound, pause, reset
  {
    const { page, logs } = await openPage(browser, url, { w: 390, h: 844 });
    await page.waitForSelector('#start:not([hidden])', { timeout: 20000 });
    await sleep(1600);
    const r = await page.evaluate(() => ({ kind: window.__LILY.stage.kind, tier: window.__LILY.perf.tier, gpu: window.__LILY.device.gpu }));
    check('renderer is WebGL', r.kind === 'webgl', r);
    await page.tap('#start');
    const phases = [];
    const t0 = Date.now();
    while (Date.now() - t0 < 23000) {
      const p = await page.evaluate(() => window.__LILY.anim.phase);
      if (phases[phases.length - 1] !== p) phases.push(p);
      await sleep(250);
    }
    check('all six phases play in order (real time)', phases.join(',') === '0,1,2,3,4,5,6' || phases.join(',') === '1,2,3,4,5,6', phases);
    const st = await page.evaluate(() => {
      const s = window.__LILY.state;
      return { stem: s.stem, bud: s.bud, petals: s.petals.map((p) => +p.o.toFixed(3)), stamens: s.stamens, phaseText: document.querySelector('#live').textContent, hint: !document.querySelector('#hint').hidden };
    });
    check('bloom completed (stem, bud, petals, stamens = 1)', st.stem === 1 && st.bud === 1 && st.stamens === 1 && st.petals.every((p) => p === 1), st);
    check('screen readers hear phase 6 (no phase text on screen)', st.phaseText.startsWith('Phase 6'), st.phaseText);
    check('default lily is "Bestie"', await page.evaluate(() => window.__LILY.look.species === 'bestie'));
    check('touch hint appeared', st.hint);
    await page.screenshot({ path: join(OUT, 'realtime-final-390x844.png') });

    // touch the flower: tap a projected petal point
    const tgt = await page.evaluate(() => {
      const L = window.__LILY;
      const p = L.flower.model.petalPoint(0, 0.6, [0, 0, 0]);
      const s = L.cam.project(p[0], p[1], p[2], [0, 0, 0]);
      return { x: s[0], y: s[1], flex0: L.flower.sim.petals[0].v, births: [...L.particles.birth].filter((b) => b > -999).length };
    });
    await page.touchscreen.tap(tgt.x, tgt.y);
    await sleep(120);
    const after = await page.evaluate(() => ({
      flexV: window.__LILY.flower.sim.petals.map((s) => +s.v.toFixed(3)),
      flexX: window.__LILY.flower.sim.petals.map((s) => +s.x.toFixed(3)),
      births: [...window.__LILY.particles.birth].filter((b) => b > -999).length,
      hintHidden: document.querySelector('#hint').hidden || getComputedStyle(document.querySelector('#hint')).opacity < 1,
    }));
    check('touching a petal moves it (spring impulse)', Math.abs(after.flexV[0]) + Math.abs(after.flexX[0]) > 0.05, after);
    check('touching spawns light particles', after.births > tgt.births, { before: tgt.births, after: after.births });
    await sleep(250);
    await page.screenshot({ path: join(OUT, 'touch-390x844.png') });

    // tap empty space -> small sparkle, no petal hit
    const before2 = await page.evaluate(() => [...window.__LILY.particles.birth].filter((b) => b > -999).length);
    await page.touchscreen.tap(30, 420);
    await sleep(100);
    const after2 = await page.evaluate(() => [...window.__LILY.particles.birth].filter((b) => b > -999).length);
    check('tapping empty space sprinkles light', after2 > before2, { before2, after2 });

    // drag -> the flower turns (with inertia)
    const y0 = await page.evaluate(() => window.__LILY.cam.yaw);
    await page.touchscreen.touchStart(80, 600);
    for (let i = 1; i <= 8; i++) {
      await page.touchscreen.touchMove(80 + i * 30, 600);
      await sleep(16);
    }
    await page.touchscreen.touchEnd();
    await sleep(200);
    const y1 = await page.evaluate(() => window.__LILY.cam.yaw);
    check('dragging turns the flower', Math.abs(y1 - y0) > 0.2, { y0, y1 });

    // settings: open
    const tl0 = await page.evaluate(() => window.__LILY.anim.tl.getChildren(true, true, false).length);
    await page.tap('#btn-settings');
    await sleep(900);
    const op = await page.evaluate(() => ({ open: !document.querySelector('#settings').hidden, expanded: document.querySelector('#btn-settings').getAttribute('aria-expanded'), panel: window.__LILY.cam.panelOpen }));
    check('SETTINGS opens the sheet (flower moves up)', op.open && op.expanded === 'true' && op.panel, op);

    // species chip
    await page.tap('.chip[data-id="tiger"]');
    await sleep(2400);
    const sp = await page.evaluate(() => ({ species: window.__LILY.look.species, nod: +window.__LILY.look.cur.nod.toFixed(2), petal: window.__LILY.look.target.petal, checked: document.querySelector('.chip[data-id="tiger"]').getAttribute('aria-checked') }));
    check('choosing "Tiger Lily" morphs the flower', sp.species === 'tiger' && sp.nod > 0.7 && sp.checked === 'true', sp);
    await page.screenshot({ path: join(OUT, 'settings-tiger-390x844.png') });

    // sliders + colour pickers drive the look
    const sl = await page.evaluate(() => {
      const set = (sel, v) => {
        const i = document.querySelector(sel);
        i.value = String(v);
        i.dispatchEvent(new Event('input', { bubbles: true }));
      };
      set('#in-open', 0.3);
      set('#in-leaves', 6);
      set('#in-col-petal', '#3366cc');
      const L = window.__LILY.look;
      return { open: L.target.open, leaves: L.target.leaves, petal: L.target.petal, custom: L.custom };
    });
    check('sliders and colour pickers change the lily (custom)', sl.open === 0.3 && sl.leaves === 6 && sl.petal === '#3366cc' && sl.custom, sl);

    // mood
    await page.tap('.chip[data-id="moon"]');
    await sleep(300);
    check('mood chip switches the scene', await page.evaluate(() => window.__LILY.look.target.mood === 'moon'));

    // wind slider (also: the bloom timeline must stay intact)
    await page.evaluate(() => {
      const i = document.querySelector('#in-wind');
      i.value = '1';
      i.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await sleep(2000);
    const wind = await page.evaluate(() => window.__LILY.flower.windAmount);
    check('WIND slider raises the wind', wind > 1.2, wind);
    const tl1 = await page.evaluate(() => window.__LILY.anim.tl.getChildren(true, true, false).length);
    check('settings never touch the bloom timeline', tl0 === tl1, { tl0, tl1 });

    // sound switch (user gesture)
    await page.evaluate(() => document.querySelector('.switch').scrollIntoView());
    await page.tap('.switch');
    await sleep(400);
    const snd = await page.evaluate(() => ({ checked: document.querySelector('.switch').getAttribute('aria-checked'), state: window.__LILY.audio.ctx?.state }));
    check('SOUND switch starts audio only after the tap', snd.checked === 'true' && snd.state === 'running', snd);
    await page.tap('.switch');
    await sleep(1200);
    const snd2 = await page.evaluate(() => ({ checked: document.querySelector('.switch').getAttribute('aria-checked'), state: window.__LILY.audio.ctx?.state }));
    check('SOUND switch off suspends audio', snd2.checked === 'false' && snd2.state !== 'running', snd2);

    // regrow (closes the sheet and grows again)
    await page.evaluate(() => document.querySelector('.set-action').scrollIntoView());
    await page.tap('.set-action');
    await sleep(1400);
    const rs = await page.evaluate(() => ({ t: window.__LILY.anim.time, bud: window.__LILY.state.bud, petal: window.__LILY.state.petals[0].o, playing: window.__LILY.anim.tl.isActive(), sheetOpen: window.__LILY.ui.sheetOpen }));
    check('REGROW restarts the bloom and closes the sheet', rs.t < 1.5 && rs.bud === 0 && rs.petal === 0 && rs.playing && !rs.sheetOpen, rs);
    await sleep(2500);
    const rs2 = await page.evaluate(() => ({ stem: window.__LILY.state.stem, phase: window.__LILY.anim.phase }));
    check('after REGROW the stem grows again', rs2.stem > 0.22 && rs2.phase >= 1, rs2);

    // settings persist (reload)
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__LILY?.look, { timeout: 20000 });
    const per = await page.evaluate(() => ({ species: window.__LILY.look.species, petal: window.__LILY.look.target.petal, mood: window.__LILY.look.target.mood, wind: window.__LILY.look.scene.wind }));
    check('settings are remembered after reload', per.species === 'tiger' && per.petal === '#3366cc' && per.mood === 'moon' && per.wind === 1, per);
    await page.evaluate(() => localStorage.clear());
    await page.waitForSelector('#start:not([hidden])', { timeout: 20000 });
    await sleep(1600);
    await page.tap('#start');
    await sleep(1500);

    // resource stability: regrow many times, heap should not keep growing
    const heap0 = await page.evaluate(() => performance.memory?.usedJSHeapSize || 0);
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => window.__LILY.regrow());
      await sleep(1600);
    }
    await page.evaluate(() => window.gc?.());
    const heap1 = await page.evaluate(() => performance.memory?.usedJSHeapSize || 0);
    const info = await page.evaluate(() => window.__LILY.stage.renderer?.info?.memory);
    check('repeated REGROW keeps memory stable', heap1 < heap0 * 1.5 + 4e6, { heap0, heap1, gpu: info });

    // frame time sample
    const perf = await page.evaluate(() => ({ fps: Math.round(window.__LILY.perf.fps), tier: window.__LILY.perf.tier, dpr: window.__LILY.perf.dpr }));
    check('frame rate sample (headless, informational)', true, perf);
    check('console (real-time run): no errors', errorsOf(logs).length === 0, errorsOf(logs));
    await page.close();
  }

  // 3) reduced motion
  {
    const { page, logs } = await openPage(browser, url, { w: 390, h: 844, reduced: true });
    await page.waitForSelector('#start:not([hidden])', { timeout: 20000 });
    await sleep(1700);
    await page.tap('#start');
    await sleep(3000);
    const a = await page.evaluate(() => ({ pos: [...window.__LILY.cam.pos], phase: window.__LILY.anim.phase, stem: window.__LILY.state.stem }));
    await sleep(2500);
    const b = await page.evaluate(() => ({ pos: [...window.__LILY.cam.pos], phase: window.__LILY.anim.phase, stem: window.__LILY.state.stem, reduced: window.__LILY.reduced }));
    const still = a.pos.every((v, i) => Math.abs(v - b.pos[i]) < 1e-6);
    check('prefers-reduced-motion: camera holds still, the lily still grows', b.reduced && still && b.stem > a.stem, { a, b });
    await page.evaluate(() => window.__LILY.anim.seek(19));
    await sleep(800);
    const w = await page.evaluate(() => window.__LILY.flower.windAmount);
    check('prefers-reduced-motion: calm wind', w < 0.2, w);
    await page.screenshot({ path: join(OUT, 'reduced-motion-390x844.png') });
    check('console (reduced motion): no errors', errorsOf(logs).length === 0, errorsOf(logs));
    await page.close();
  }

  // 4) Snapchat in-app user agents (iOS + Android)
  for (const [name, ua] of Object.entries(UA)) {
    const { page, logs } = await openPage(browser, url, { w: 390, h: 760, ua });
    await page.waitForSelector('#start:not([hidden])', { timeout: 20000 });
    await sleep(1700);
    await page.tap('#start');
    await sleep(2000);
    const s = await page.evaluate(() => ({ inApp: window.__LILY.device.inApp, started: window.__LILY.started, kind: window.__LILY.stage.kind }));
    check(`${name}: detected as in-app browser and starts`, s.inApp && s.started, s);
    check(`console (${name}): no errors`, errorsOf(logs).length === 0, errorsOf(logs));
    await page.close();
  }

  // 5) forced 2D renderer
  {
    const { page, logs } = await openPage(browser, `${url}?renderer=2d`, { w: 390, h: 844 });
    await page.waitForSelector('#start:not([hidden])', { timeout: 20000 });
    await sleep(1700);
    await page.tap('#start');
    await page.evaluate(() => window.__LILY.anim.seek(19));
    await sleep(1500);
    const s = await page.evaluate(() => ({ kind: window.__LILY.stage.kind }));
    check('2D renderer works (?renderer=2d)', s.kind === '2d', s);
    await page.screenshot({ path: join(OUT, 'fallback2d-390x844.png') });
    check('console (2D): no errors', errorsOf(logs).length === 0, errorsOf(logs));
    await page.close();
  }
  await browser.close();

  // 6) browser with WebGL disabled entirely -> automatic fallback
  {
    const b2 = await launch(['--disable-webgl', '--disable-webgl2', '--disable-3d-apis']);
    const { page, logs } = await openPage(b2, url, { w: 390, h: 844 });
    await page.waitForSelector('#start:not([hidden])', { timeout: 20000 });
    await sleep(1700);
    await page.tap('#start');
    await sleep(1000);
    await page.evaluate(() => window.__LILY.anim.seek(19));
    await sleep(1200);
    const s = await page.evaluate(() => ({ kind: window.__LILY.stage.kind, webgl2: window.__LILY.device.webgl2 }));
    check('no WebGL at all -> automatic 2D fallback', s.kind === '2d' && !s.webgl2, s);
    await page.screenshot({ path: join(OUT, 'nowebgl-390x844.png') });
    check('console (no WebGL): no errors', errorsOf(logs).filter((l) => !/WebGL/i.test(l.text)).length === 0, errorsOf(logs));
    await page.close();
    await b2.close();
  }

  // 7) assets referenced by the page exist
  {
    const res = await Promise.all(
      ['', 'favicon.svg', 'apple-touch-icon.png', 'og-image.png'].map(async (p) => {
        const r = await fetch(url + p);
        return [p || 'index.html', r.status];
      }),
    );
    check('all public assets are served', res.every(([, s]) => s === 200), res);
  }

  report.finishedAt = new Date().toISOString();
  report.passed = report.checks.filter((c) => c.ok).length;
  report.failed = report.checks.filter((c) => !c.ok).length;
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`\n${report.passed} passed, ${report.failed} failed  ->  qa-output/report.json`);
  await server.close();
  process.exitCode = report.failed ? 1 : 0;
}

// ------------------------------------------------------------------------------- contact sheet
// node tools/qa.mjs sheet out.png a.png b.png ...  -> one image with all screenshots side by side
async function sheet([outName, ...files]) {
  const { readFileSync } = await import('node:fs');
  const imgs = files.map((f) => `data:image/png;base64,${readFileSync(join(OUT, f)).toString('base64')}`);
  const cols = Math.min(files.length, 4);
  const html = `<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;padding:6px">${imgs
    .map((s, i) => `<figure style="margin:0;color:#aaa;font:12px monospace"><img src="${s}" style="width:100%;display:block">${files[i]}</figure>`)
    .join('')}</body>`;
  const browser = await launch();
  const page = await browser.newPage();
  await page.setViewport({ width: cols * 300, height: 800, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: join(OUT, outName), fullPage: true });
  await browser.close();
  console.log('saved', join(OUT, outName));
}

const [cmd = 'full', ...rest] = process.argv.slice(2);
const run = { shots, social, full, sheet, species }[cmd];
if (!run) throw new Error(`unknown command ${cmd}`);
await run(rest);
