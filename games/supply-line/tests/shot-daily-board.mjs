// Säule 6 check: a shared link opens the check → comparison → board on the telegram (1180 × 820).
// node games/supply-line/tests/shot-daily-board.mjs <compare.png> <board.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { dailyOrder, encodeResult } from '../src/sim/daily.js';
import { CONFIG } from '../src/config.js';
import { scoreFrom } from '../src/sim/score.js';
import { scoreFactor } from '../src/sim/modifiers.js';
import { waveCount } from '../src/sim/waves.js';

const [outCompare, outBoard, lang = 'de'] = process.argv.slice(2);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const order = dailyOrder(new Date());
// Only results a real match of today's order can give (QA 06.12.): win = all waves, loss = 0 ♥.
const W = waveCount({ rules: 'campaign', mapId: order.mapId });
const f = scoreFactor(order.modifiers);
const win = (lives, stars) => ({ date: order.date, mapId: order.mapId, wave: W, lives, points: scoreFrom(W, lives, f), stars });
const loss = (wave) => ({ date: order.date, mapId: order.mapId, wave, lives: 0, points: scoreFrom(wave - 1, 0, f), stars: 0 });
const mine = { ...win(4, 1), series: '●●●●◐●●●' };
const rivals = [{ ...win(7, 2), name: 'Jonas' }, { ...loss(W - 3), name: 'Lea' }];
const code = encodeResult(win(6, 2));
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
