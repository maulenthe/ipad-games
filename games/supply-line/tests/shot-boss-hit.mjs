// QA-Spaß 09.12. (Probe Meisterstufe): Polarnacht W17 (bot BRIDGE_P), a crossbow whose next tier is tier 3 – the card
// counts against the colossus. node games/supply-line/tests/shot-boss-hit.mjs <out.png> [lang] [hard|wide|pierce|mortar]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { hasTech } from '../src/sim/tech.js';
import { playBot } from './helpers.js';
import { BRIDGE_P } from './bots-polar.js';

const [out = 'boss-hit.png', lang = 'de', line = 'hard'] = process.argv.slice(2);
const s = playBot(BRIDGE_P, { mapId: 'polarnacht', rules: 'campaign', spend: true, tierCap: 2, untilWave: 17 });
if (!hasTech(s, 'masterwork')) { s.fp = 9999; applyAction(s, { type: 'research', node: 'masterwork' }); }
const tower = s.buildings.find((b) => b.type === (line === 'mortar' ? 'mortar' : 'crossbow'));
// pierce: next is Durchschlag (tier II); mortar (QA-Spaß 12.12.): Granate leads now, Splitter against the boss
tower.ups = line === 'hard' ? [2, 1] : line === 'pierce' ? [1, 0] : line === 'mortar' ? [0, 0] : [1, 2];
s.gold = 2000;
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
  await page.waitForTimeout(400);
  const T = CONFIG.world.tile;
  await page.evaluate(([id, x, y]) => { const g = window.__game; g.cam.zoom = 1.4; g.cam.x = x; g.cam.y = y; g.select(id); },
    [tower.id, (tower.col + 0.5) * T, (tower.row + 0.5) * T]);
  await page.waitForTimeout(800);
  const lines = await page.evaluate(() => [...document.querySelectorAll('.bosshit, .bosscmp')].map((x) => `${x.className}: ${x.textContent}`));
  await page.screenshot({ path: out });
  console.log(`wave ${s.wave}, ${s.phase}, crossbow ${tower.ups} @${tower.col},${tower.row}, boss lines: ${JSON.stringify(lines)}, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
