// QA 16.12. (POLISH): frame time of the live game at several zooms after the camera rests.
// Eisenkessel W15 (bot BOTH_E), 1180 × 820, DPR 2. Work per frame = rAF callback + raster flush of the game canvas.
// [GESTURE=1] [WAIT=ms] node games/supply-line/tests/zoom-fps-try.mjs [zooms=1,1.6,0.6]
// 16.12. (v0.360.2): the ground bitmap is copied in every frame at every zoom (no rebuild after pan/pinch);
// zoom 1.6 costs ≈ 1–3 ms more than zoom 1 (bigger sprites), zoom 0.6 ≈ 3 ms less.
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';

const zooms = (process.argv[2] ?? '1,1.6,0.6').split(',').map(Number);
let pw;
for (const n of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) { try { pw = await import(n); break; } catch { /* next */ } }
const s = playBot(BOTH_E, { mapId: 'eisenkessel', rules: 'campaign', difficulty: 'normal', spend: true, untilWave: 14, seed: 1 });
const save = serialize(s);
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {} }));
    // work per frame: the rAF callback plus a raster flush of the game canvas (Chromium defers canvas raster)
    const raf = window.requestAnimationFrame.bind(window);
    window.__work = [];
    window.requestAnimationFrame = (cb) => raf((t) => {
      const a = performance.now();
      cb(t);
      const cv = document.querySelector('canvas');
      cv?.getContext('2d')?.getImageData(0, 0, 1, 1);
      window.__work.push(performance.now() - a);
    });
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(500);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Welle \d+ rufen|Call wave/.test(x.textContent))?.click());
  await page.waitForTimeout(Number(process.env.WAIT ?? 15000));
  for (const z of zooms) {
    if (process.env.GESTURE) {
      // a real pan and pinch (two fingers apart) instead of setting the zoom
      const cdp = await page.context().newCDPSession(page);
      const tp = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
      await tp('touchStart', [[500, 400]]);
      for (let i = 1; i <= 10; i++) { await tp('touchMove', [[500 + i * 13, 400 + i * 7]]); await page.waitForTimeout(16); }
      await tp('touchEnd', []);
      await page.waitForTimeout(300);
      const cur = await page.evaluate(() => window.__game.cam.zoom);
      const f = z / cur;
      await tp('touchStart', [[590, 380], [590, 440]]);
      for (let i = 1; i <= 12; i++) { const h = 30 * (1 + (f - 1) * i / 12); await tp('touchMove', [[590, 410 - h], [590, 410 + h]]); await page.waitForTimeout(16); }
      await tp('touchEnd', []);
    } else await page.evaluate((z) => { const c = window.__game.cam; c.zoom = z; }, z);
    const camAt = () => page.evaluate(() => { const c = window.__game.cam; return `${c.x},${c.y},${c.zoom}`; });
    const c0 = await camAt();
    await page.waitForTimeout(3000);
    console.log('  cam settle:', c0, '→', await camAt());
    await page.evaluate(() => { window.__work = []; });
    await page.waitForTimeout(4000);
    const d = await page.evaluate(() => window.__work.slice());
    const cam = await page.evaluate(() => { const c = window.__game.cam; return `${c.x.toFixed(2)},${c.y.toFixed(2)} z${c.zoom.toFixed(3)}`; });
    d.sort((a, b) => a - b);
    const q = (p) => d[Math.min(d.length - 1, Math.floor(p * d.length))].toFixed(1);
    console.log(`zoom ${z}: ${d.length} frames, p50 ${q(0.5)} p95 ${q(0.95)} max ${d.at(-1).toFixed(1)} ms, cam ${cam}, enemies ${await page.evaluate(() => window.__game.state.enemies.length)}`);
  }
  console.log('errors:', errors.length ? errors.join(' | ') : 'none');
} finally { await browser.close(); server.close(); }
