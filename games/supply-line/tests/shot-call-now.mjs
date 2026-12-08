// QA 08.12. (Eisenkessel W14): the preview right after the report and after the forecast, plus the wave button.
// node games/supply-line/tests/shot-call-now.mjs [prefix] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { LEAN_E } from './bots-eisen.js';

import { CONFIG } from '../src/config.js';

// weak: keeps only 2 towers, so the forecast of W14 costs lives (the red price on the wave button)
const [prefix = 'call-now', lang = 'de', weak] = process.argv.slice(2);
const st = playBot(LEAN_E, { mapId: 'eisenkessel', rules: 'campaign', spend: true, untilWave: 13 });
if (weak) { let n = 0; st.buildings = st.buildings.filter((b) => !CONFIG.buildings[b.type].tower || n++ < 2); }
const save = serialize(st);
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { buildSpeed: true }, stars: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  const line = () => page.evaluate(() => `${document.querySelector('.preview-mini')?.textContent ?? ''} | ${document.querySelector('.wave-btn')?.textContent ?? ''}`);
  await page.waitForTimeout(150);
  console.log('0 s:', await line());
  await page.waitForTimeout(5000);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  console.log('5 s:', await line());
  await page.screenshot({ path: `${prefix}.png` });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
