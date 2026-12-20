// Wellen-Aufträge (Gesellschafter 20.12.): a small defence on the map, wave 1 played fast – the HUD shows the order
// for wave 2 (picture 1, build phase), then its progress in the wave (picture 2).
// node games/supply-line/tests/shot-order.mjs [out-prefix] [lang] [map] [waves]   (waves: finished waves before the pictures)
import { startServer } from '../../../scripts/serve.mjs';

const [out = 'order', lang = 'de', map = 'kohlental', waves = '1'] = process.argv.slice(2);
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
  await page.evaluate((m) => window.__game.start(m, 'normal'), map);
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  /** Plays `n` waves fast (in the page, on the live state). */
  const play = (n, secs = 0) => page.evaluate(async ([k, part]) => {
    const { step } = await import('./src/sim/state.js');
    const { CONFIG } = await import('./src/config.js');
    const g = window.__game;
    const dt = 1 / CONFIG.sim.tickRate;
    const until = g.state.wave + (g.state.phase === 'wave' ? k - 1 : k); // a running wave counts as the first one
    if (part) { g.dispatch({ type: 'startWave' }); for (let i = 0; i < part / dt; i++) step(g.state, dt); return; }
    while (!(g.state.wave === until && g.state.phase !== 'wave')) { if (g.state.phase === 'build') g.dispatch({ type: 'startWave' }); step(g.state, dt); }
  }, [n, secs]);
  await page.evaluate(() => {
    const g = window.__game;
    for (const [building, col, row] of [['sawmill', 11, 7], ['boltshop', 10, 9], ['crossbow', 9, 5], ['crossbow', 8, 10], ['crossbow', 7, 6]]) g.dispatch({ type: 'build', building, col, row });
  });
  await play(Number(waves));
  await page.waitForTimeout(4500); // the held wave, then the report chip
  const line = () => page.evaluate(() => document.querySelector('.order-line:not(.hidden)')?.innerText.replace(/\s+/g, ' ') ?? '-');
  console.log('build phase:', await line(), '| order:', await page.evaluate(() => JSON.stringify(window.__game.state.order)));
  await page.screenshot({ path: `${out}-build.png` });
  await play(0, 14);
  await page.waitForTimeout(600);
  console.log('in the wave:', await line());
  await page.screenshot({ path: `${out}-wave.png` });
  await play(1);
  await page.waitForTimeout(900);
  console.log('after the wave:', await line(), '| toasts:', await page.evaluate(() => [...document.querySelectorAll('.toast')].map((x) => x.innerText).join(' / ') || '-'),
    '| orders met', await page.evaluate(() => window.__game.state.stats.orders ?? 0), '| waiting pay', await page.evaluate(() => JSON.stringify(window.__game.state.orderPay)));
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
