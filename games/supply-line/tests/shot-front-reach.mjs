// QA-Spaß 08.12. (Eisenkessel): the crossbow ghost pinned in the kettle says „Trifft Nord + Süd“.
// node games/supply-line/tests/shot-front-reach.mjs [prefix] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { createState } from '../src/sim/state.js';
import { placementPreview } from '../src/placement.js';

const [prefix = 'front-reach', lang = 'de'] = process.argv.slice(2);
const s = createState(1, 'eisenkessel');
s.gold = 99999;
const hq = s.buildings.find((b) => b.type === 'hq');
let tile = null;
for (let r = hq.row - 2; r <= hq.row + 3 && !tile; r++) {
  for (let c = hq.col - 3; c <= hq.col + 4 && !tile; c++) if (placementPreview(s, 'crossbow', c, r).fronts?.length === 2) tile = [c, r];
}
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => window.__game.start('eisenkessel', 'normal'));
  await page.waitForTimeout(800);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.evaluate(([c, r]) => { const g = window.__game; g.state.gold = 9999; g.cam.zoom = 0.9; g.cam.x = (c + 0.5) * 48; g.cam.y = (r + 0.5) * 48; g.pick('crossbow'); }, tile);
  await page.waitForTimeout(400);
  const [x, y] = await page.evaluate(([c, r]) => window.__game.tileAt(c, r), tile);
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${prefix}.png` });
  console.log('tile', tile, errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
