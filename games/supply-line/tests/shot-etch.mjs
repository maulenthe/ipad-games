// QA check (Probe „Säure frisst Panzer“, 06.12.): screenshot of Salzküste while an etched beetle walks, zoom 2.
// node games/supply-line/tests/shot-etch.mjs <out.png> [wave] [zoom] [lang]
// The camera centres on the first etched beetle: broken acid ring + tag „−3“.
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { ACID_S } from './bots-salz.js';

const [out, wave = '12', zoom = '2', lang = 'de'] = process.argv.slice(2);
const s = playBot(ACID_S, { mapId: 'salzkueste', rules: 'campaign', spend: true, untilWave: Number(wave) - 1 });
const DT = 1 / CONFIG.sim.tickRate;
const etched = () => s.enemies.filter((e) => e.hp > 0 && e.corrosion?.remaining > 0 && CONFIG.enemies[e.type].armor);
applyAction(s, { type: 'startWave' });
for (let i = 0; i < 600 / DT && !isOver(s) && etched().length < 2; i++) step(s, DT);
const e0 = etched()[0];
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
  await page.evaluate(([z, x, y]) => { const c = window.__game.cam; if (c) { c.zoom = z; c.x = x; c.y = y; } },
    [Number(zoom), e0 ? e0.x * CONFIG.world.tile : 0, e0 ? e0.y * CONFIG.world.tile : 0]);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: out });
  console.log(`wave ${s.wave}, etched ${etched().length}, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
