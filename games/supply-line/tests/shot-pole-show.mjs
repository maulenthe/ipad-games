// ART AG2 + QA-Spaß 15.12. (Gletscher W17, pocket empty): the preview line „Erz fehlt“ with „Zeigen ›“, then its tap –
// the camera on the next free pole, the pennant waves, the mortar plan as ghosts.
// node games/supply-line/tests/shot-pole-show.mjs [out-prefix] [lang]   → <prefix>-line.png, <prefix>-pole.png
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { STAY_G } from './bots-glacier.js';

const [prefix = 'pole-show', lang = 'de'] = process.argv.slice(2);
const s = playBot(STAY_G, { untilWave: 17, mapId: 'gletscher', rules: 'campaign', spend: true });
s.mode = 'campaign';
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.waitForTimeout(6000); // the forecast runs
  const line = await page.evaluate(() => { const b = document.querySelector('.chip.supply.go'); return b ? `${b.getAttribute('aria-label')} | ${b.textContent}` : 'no button'; });
  console.log('line:', line);
  await page.screenshot({ path: `${prefix}-line.png` });
  await page.evaluate(() => document.querySelector('.chip.supply.go')?.click());
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${prefix}-pole.png` });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no errors');
} finally {
  await browser.close();
  server.close();
}
