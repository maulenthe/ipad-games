// POLISH 1.5 (CEO 03.12.): the gesture hint on the first start of map 2 (Messingküste); a drag ends it for good.
// node games/supply-line/tests/shot-pan-hint.mjs <out.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';

const [out = 'pan-hint.png', lang = 'de'] = process.argv.slice(2);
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: { kohlental: { normal: 3 } } }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => window.__game.start('messingkueste', 'normal'));
  await page.waitForTimeout(1000);
  for (let i = 0; i < 4; i++) { await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click()); await page.waitForTimeout(300); }
  await page.waitForTimeout(6000);
  const shown = () => page.evaluate(() => !!document.querySelector('.panhint:not(.hidden)'));
  console.log('shown', await shown(), JSON.stringify(await page.evaluate(() => { const g = window.__game; return { cols: g.state.world.cols, rows: g.state.world.rows, zoom: g.cam.zoom, w: g.cam.viewW, h: g.cam.viewH, phase: g.state.phase, cards: [...document.querySelectorAll('.card:not(.hidden), .modal:not(.hidden)')].map((e) => e.className) }; })));
  // CEO 07.12.: the hint must not cover a button of the build bar (tabs or build buttons)
  console.log('overlap', await page.evaluate(() => {
    const h = document.querySelector('.panhint:not(.hidden)')?.getBoundingClientRect();
    if (!h) return 'no hint';
    const hit = [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.left < h.right && r.right > h.left && r.top < h.bottom && r.bottom > h.top; });
    return hit.length ? hit.map((b) => b.className + ':' + b.textContent.trim().slice(0, 20)).join(' | ') : 'none';
  }));
  await page.screenshot({ path: out });
  // one-finger drag over the map (CDP touch events)
  const cdp = await page.context().newCDPSession(page);
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const cx = await page.evaluate(() => window.__game.cam.x);
  await touch('touchStart', 590, 640);
  for (let i = 1; i <= 8; i++) await touch('touchMove', 590 - i * 15, 640 - i * 10);
  await touch('touchEnd', 470, 560);
  await page.waitForTimeout(400);
  console.log('cam moved', cx !== await page.evaluate(() => window.__game.cam.x), 'after drag', await shown(), 'seen', await page.evaluate(() => JSON.parse(localStorage.getItem('supply-line:meta')).tipsSeen.panZoom ?? false));
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
