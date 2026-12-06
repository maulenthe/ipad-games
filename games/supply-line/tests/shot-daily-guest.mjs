// Säule 6 check: a new campaign gets the same daily map as everyone (guest map) – telegram, start, end screen.
// node games/supply-line/tests/shot-daily-guest.mjs <telegram.png> <end.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';

const [outTg, outEnd, lang = 'de'] = process.argv.slice(2);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    if (sessionStorage.getItem('guest-init')) return;
    sessionStorage.setItem('guest-init', '1');
    localStorage.clear();
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {}, best: {} }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.locator('.title-btn', { hasText: lang === 'en' ? 'Daily order' : 'Tagesbefehl' }).first().click();
  await page.waitForTimeout(400);
  if (outTg) await page.screenshot({ path: outTg });
  await page.locator('.telegram ~ * .btn.primary, .modal .btn.primary').first().click();
  await page.waitForTimeout(400);
  const start = await page.evaluate(() => ({ map: window.__game.state.mapId, guest: window.__game.state.daily?.guest }));
  console.log(`start: ${JSON.stringify(start)}`);
  // A scripted victory with all lives: the end screen must not give campaign stars.
  await page.evaluate(() => { const s = window.__game.state; s.phase = 'won'; });
  await page.waitForTimeout(2500);
  if (outEnd) await page.screenshot({ path: outEnd });
  const meta = await page.evaluate(() => JSON.parse(localStorage.getItem('supply-line:meta')));
  console.log(`stars: ${JSON.stringify(meta.stars)} best: ${JSON.stringify(meta.best)} lastMap: ${meta.lastMap}`);
  console.log(`daily: ${JSON.stringify(meta.dailyHistory)}`);
  console.log(`errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
