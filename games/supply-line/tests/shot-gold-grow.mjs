// QA-SOFORT 17.12. (Kohlental W8): 2 crossbows at their last tier, the forecast says „Niederlage“ – the gold chip names
// the plan with new crossbows and their bolt chain. Prints the chips, saves a screenshot.
// node games/supply-line/tests/shot-gold-grow.mjs <out.png> [lang] [difficulty]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { kohlentalW8 } from './qa-w8.js';

const [out = 'gold-grow.png', lang = 'de', difficulty = 'normal'] = process.argv.slice(2);
const s = kohlentalW8();
Object.assign(s, { lives: 12, gold: 878, countdown: 60, difficulty });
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: { kohlental: { easy: 1 } } }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.waitForFunction(() => !!document.querySelector('.chip.goldplan'), null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.querySelector('.preview-mini')?.click());
  await page.waitForTimeout(400);
  console.log('preview:', await page.evaluate(() => document.querySelector('.preview')?.innerText.replace(/\s+/g, ' ').slice(0, 400) ?? '-'));
  await page.screenshot({ path: out });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
