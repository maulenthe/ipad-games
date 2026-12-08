// Polarnacht with its own face (08.12., SL 1.1 Punkt 7): the main bot BRIDGE_P at wave 12 (fjord north–south, after the thaw), whole board.
// node games/supply-line/tests/shot-polarnacht.mjs [prefix] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { BRIDGE_P } from './bots-polar.js';

const [prefix = 'polarnacht', lang = 'de'] = process.argv.slice(2);
const save = serialize(playBot(BRIDGE_P, { mapId: 'polarnacht', rules: 'campaign', spend: true, untilWave: 12 }));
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.evaluate(() => { const g = window.__game; g.cam.zoom = 0.6; g.cam.x = 20 * 48; g.cam.y = 13 * 48; });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${prefix}-board.png` });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
