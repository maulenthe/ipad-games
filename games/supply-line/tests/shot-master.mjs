// Art check SLC-017 (Meisterstück): an endless match on a map with one tower at the Meisterstück and one at tier 3
// whose card offers it; the panel of the second is open, zoom 1.6 on the pair.
// node games/supply-line/tests/shot-master.mjs <out.png> [lang]
// SHOT_MILESTONE=1: instead the milestone window of SLC-019 (offer after endless wave 10, one bonus taken before).
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { CONFIG } from '../src/config.js';
import { waveCount } from '../src/sim/waves.js';
import { playBot } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';

const [out = 'master.png', lang = 'de'] = process.argv.slice(2);
const s = playBot(BOTH_E, { mapId: 'eisenkessel', rules: 'campaign', spend: true, endless: true, untilWave: 15 + CONFIG.upgrades.master.afterWave });
const towers = s.buildings.filter((b) => b.ups && b.type === 'crossbow');
towers[0].ups = [2, 4];
towers[1].ups = [2, 3];
s.gold = 2000;
if (process.env.SHOT_MILESTONE) {
  s.milestones = ['fieldHospital'];
  s.milestoneOffer = { wave: 10, ids: ['piecework', 'warBonds', 'bounty'] };
}
const save = serialize(s);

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
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  if (process.env.SHOT_MILESTONE) await page.waitForTimeout(600);
  await page.waitForTimeout(400);
  const T = CONFIG.world.tile;
  await page.evaluate(([id, x, y]) => { const g = window.__game; g.cam.zoom = 1.6; g.cam.x = x; g.cam.y = y; g.select(id); },
    [process.env.SHOT_MILESTONE ? null : towers[1].id, (towers[0].col + towers[1].col + 1) / 2 * T, (towers[0].row + towers[1].row + 1) / 2 * T]);
  await page.waitForTimeout(800);
  await page.screenshot({ path: out });
  console.log(`wave ${s.wave} (endless ${s.wave - waveCount(s)}), ${s.phase}, master @${towers[0].col},${towers[0].row}, open @${towers[1].col},${towers[1].row}, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
