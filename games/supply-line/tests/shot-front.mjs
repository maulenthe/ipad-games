// ART M2 „Licht an der Front“ (Prüfung M): Polarnacht, bot state after wave 11, wave 12 called, still frame after 4 s
// at zoom 0.9 on the busiest front. Prints how many muzzle/hit spots burn in the frame (renderer debug count).
// node games/supply-line/tests/shot-front.mjs <out.png> [wave=12] [zoom=0.9]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { BRIDGE_P } from './bots-polar.js';

const [out, wave = '12', zoom = '0.9'] = process.argv.slice(2);
const s = playBot(BRIDGE_P, { mapId: 'polarnacht', rules: 'campaign', spend: true, untilWave: Number(wave) - 1 });
const save = serialize(s);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=de`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__game.dispatch({ type: 'startWave' }));
  // wait for the fight, then put the camera on the mean of the towers that shoot right now
  await page.waitForFunction(() => window.__game.state.fx.filter((f) => f.kind === 'shot' || f.kind === 'flak').length >= 3, null, { timeout: 60000 });
  const T = CONFIG.world.tile;
  await page.evaluate(([z, T]) => {
    const g = window.__game;
    const shots = g.state.fx.filter((f) => f.kind === 'shot' || f.kind === 'flak');
    g.cam.zoom = z; g.cam.x = shots.reduce((a, f) => a + f.x, 0) / shots.length * T; g.cam.y = shots.reduce((a, f) => a + f.y, 0) / shots.length * T;
  }, [Number(zoom), T]);
  // 4 s of frames: how often a spot burns, and the most at once (a still frame is a lottery at 90 ms per spot)
  const seen = await page.evaluate(() => new Promise((done) => {
    const n = []; const t0 = performance.now();
    const step = () => { n.push(window.__game.frontLit()); if (performance.now() - t0 < 4000) requestAnimationFrame(step); else done(n); };
    requestAnimationFrame(step);
  }));
  console.log(`4 s: ${seen.length} frames, ${seen.filter((x) => x > 0).length} with light, max ${Math.max(...seen)} spots`);
  await page.screenshot({ path: out });
  const st = await page.evaluate(() => { const g = window.__game.state; return [g.wave, g.enemies.filter((e) => e.hp > 0).length, g.fx.length, window.__game.frontLit()]; });
  console.log(`wave ${st[0]}, ${st[1]} foes, ${st[2]} fx, ${st[3]} light spots | errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
