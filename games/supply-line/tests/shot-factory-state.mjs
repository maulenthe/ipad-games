// ART K1/K2 (Werk-Vorrang and Frost at the building): Frostsee at wave 7, bot without Vorrang; ★ to the flak works via
// the panel, then the map at zoom 1 without panel. The flak works shows badge and frame, the smelter rime and icicles.
// node games/supply-line/tests/shot-factory-state.mjs <out.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { FLAK_F_NOSTEER } from './bots-frost.js';

const [out = 'factory-state.png', lang = 'de'] = process.argv.slice(2);
const s = playBot(FLAK_F_NOSTEER, { mapId: 'frostsee', rules: 'campaign', spend: true, untilWave: 7 });
const works = s.buildings.find((b) => b.type === 'flakworks');
const smelter = s.buildings.find((b) => b.type === 'smelter');
const save = serialize(s);

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true } }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(700);
  await page.evaluate((id) => window.__game.select(id), works.id);
  await page.waitForTimeout(300);
  await page.tap('.prio-row .btn.prio');
  await page.evaluate(() => window.__game.select(null));
  const cx = ((works.col + smelter.col) / 2 + 0.5) * 48;
  const cy = ((works.row + smelter.row) / 2 + 0.5) * 48;
  await page.evaluate(([x, y]) => { const g = window.__game; g.cam.zoom = 1; g.cam.x = x; g.cam.y = y; }, [cx, cy]);
  await page.waitForTimeout(1200);
  console.log('prio', await page.evaluate((id) => window.__game.state.buildings.find((b) => b.id === id).prio, works.id),
    'works', works.col, works.row, 'smelter', smelter.col, smelter.row);
  await page.screenshot({ path: out });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
