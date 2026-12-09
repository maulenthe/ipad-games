// Probe „Werk mit Weiche“ (Ausgeschöpft): main bot to wave 11, then a workshop is tapped – both ways side by side with
// „Hier: …“; the script buys one way on two works so the hall shapes show (ART S4).
// node …/shot-factory-way.mjs [prefix] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { applyAction } from '../src/sim/actions.js';
import { playBot } from './helpers.js';
import { MAIN_A } from './bots-ausg.js';

const [prefix = 'factory-way', lang = 'de'] = process.argv.slice(2);
const s = playBot(MAIN_A, { mapId: 'ausgeschoepft', rules: 'campaign', spend: 'surplus', retire: true, cap: { sawmill: 4 }, untilWave: 11 });
s.gold = Math.max(s.gold, 600);
const shops = s.buildings.filter((b) => b.type === 'boltshop');
// two works with a way bought (one Tempo II, one Sparwerk III) so the hall shapes show next to plain ones
applyAction(s, { type: 'upgradeFactory', id: shops[1].id, branch: 0 });
applyAction(s, { type: 'upgradeFactory', id: shops[2].id, branch: 1 });
applyAction(s, { type: 'upgradeFactory', id: shops[2].id, branch: 1 });
const id = shops[0].id;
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.evaluate((id) => { const g = window.__game; const b = g.state.buildings.find((x) => x.id === id); g.cam.x = (b.col + 0.5) * 48; g.cam.y = (b.row + 0.5) * 48; g.select(id); }, id);
  await page.waitForTimeout(6000); // the pace is measured over a few seconds
  console.log('ways', await page.evaluate(() => [...document.querySelectorAll('.depot-ways .path')].map((p) => p.textContent.replace(/\s+/g, ' ')).join(' || ')));
  await page.screenshot({ path: `${prefix}-ways.png` });
  await page.evaluate(() => document.querySelectorAll('.depot-ways .btn.upgrade')[1]?.click());
  await page.waitForTimeout(700);
  console.log('after', await page.evaluate((id) => { const b = window.__game.state.buildings.find((x) => x.id === id); return `level ${b.level} branch ${b.branch}`; }, id),
    await page.evaluate(() => document.querySelector('.info')?.innerText.replace(/\s+/g, ' ').slice(0, 300)));
  // ART S4: the halls up close – plain, Tempo II (wider, 4 teeth), Sparwerk III (higher chimney, 2 copper bands)
  await page.evaluate((ids) => {
    const g = window.__game;
    const bs = ids.map((i) => g.state.buildings.find((x) => x.id === i));
    g.select(null);
    g.cam.x = (bs.reduce((a, b) => a + b.col, 0) / bs.length + 0.5) * 48;
    g.cam.y = (bs.reduce((a, b) => a + b.row, 0) / bs.length + 0.5) * 48;
    g.cam.zoom = 2.2;
  }, shops.slice(0, 3).map((b) => b.id));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${prefix}-halls.png`, clip: { x: 290, y: 210, width: 600, height: 400 } });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
