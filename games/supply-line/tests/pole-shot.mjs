// QA-Spaß 15.12. („Die Stange ist ein Knopf“): Gletscher at the start, one tap on the first pole – the Kettenplan with
// its ghosts on the poles. node games/supply-line/tests/pole-shot.mjs [out.png] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { getMap } from '../src/sim/map.js';

const [out = 'pole.png', lang = 'de'] = process.argv.slice(2);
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
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: {} }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => { window.__game.start('gletscher', 'normal'); window.__game.state.gold = 1200; });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.waitForTimeout(500);
  const [c, r] = getMap('gletscher').trail[0];
  const [x, y] = await page.evaluate(([c, r]) => window.__game.tileAt(c, r), [c, r]);
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(800);
  const plan = await page.evaluate(() => document.querySelector('.tool-plan, [class*=plan]')?.textContent ?? '');
  console.log('plan:', plan.trim().slice(0, 160));
  await page.screenshot({ path: out });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no errors');
} finally {
  await browser.close();
  server.close();
}
