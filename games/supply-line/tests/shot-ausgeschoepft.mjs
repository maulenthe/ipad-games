// Ausgeschöpft with its own shape (08.12., SL 1.1 Punkt 7): the main bot MAIN_A at wave 12, whole board.
// node games/supply-line/tests/shot-ausgeschoepft.mjs [prefix] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { MAIN_A } from './bots-ausg.js';

const [prefix = 'ausgeschoepft', lang = 'de'] = process.argv.slice(2);
const save = serialize(playBot(MAIN_A, { mapId: 'ausgeschoepft', rules: 'campaign', spend: 'surplus', retire: true, cap: { sawmill: 4 }, untilWave: 12 }));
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
  await page.evaluate(() => { const g = window.__game; g.cam.zoom = 0.6; g.cam.x = 20 * 48; g.cam.y = 12 * 48; });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${prefix}-board.png` });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
