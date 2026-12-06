// Säule 6 check: a shared link opens the check → comparison → board on the telegram (1180 × 820).
// node games/supply-line/tests/shot-daily-board.mjs <compare.png> <board.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { dailyOrder, encodeResult } from '../src/sim/daily.js';
import { CONFIG } from '../src/config.js';

const [outCompare, outBoard, lang = 'de'] = process.argv.slice(2);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const order = dailyOrder(new Date());
const res = (points, wave, lives, stars) => ({ date: order.date, mapId: order.mapId, wave, lives, points, stars });
const mine = { ...res(1980, 20, 14, 2), series: '●●●●◐●●●' };
const rivals = [{ ...res(2140, 20, 16, 3), name: 'Jonas' }, { ...res(1210, 14, 0, 0), name: 'Lea' }];
const code = encodeResult(res(2060, 20, 15, 3));
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const stars = Object.fromEntries(CONFIG.campaign.order.map((id) => [id, { normal: { win: true, lives: true } }]));
  await page.addInitScript(([meta]) => { localStorage.clear(); localStorage.setItem('supply-line:meta', meta); },
    [JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars, dailyHistory: [mine], dailyRivals: rivals })]);
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}#${CONFIG.daily.hashKey}=${code}`);
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(300);
  console.log(`hash after open: "${await page.evaluate(() => location.hash)}"`);
  await page.locator('.daily-check .btn.primary').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: outCompare });
  await page.locator('.daily-check .btn.primary').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: outBoard });
  console.log(`board rows: ${await page.locator('.tg-row').count()}, target: ${await page.locator('.tg-target').textContent().catch(() => 'none')}`);
  console.log(`errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
