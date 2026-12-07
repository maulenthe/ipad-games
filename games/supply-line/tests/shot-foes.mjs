// ART M1 (Art 07.12.): screenshot of a wave with many runners on the map, camera on the biggest group.
// node games/supply-line/tests/shot-foes.mjs <mapId> <botModule> <botName> <wave> <out.png> [zoom] [type] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';

const [mapId, mod, botName, wave, out, zoom = '1', type = 'runner', lang = 'de'] = process.argv.slice(2);
const bots = await import(new URL(mod, import.meta.url));
const s = playBot(bots[botName], { mapId, rules: 'campaign', spend: true, untilWave: Number(wave) - 1 });
const DT = 1 / CONFIG.sim.tickRate;
const live = () => s.enemies.filter((e) => e.hp > 0 && e.type === type);
applyAction(s, { type: 'startWave' });
for (let i = 0; i < 60 * 60 / DT && !isOver(s); i++) {
  if (s.phase === 'build') applyAction(s, { type: 'startWave' });
  step(s, DT);
  if (s.wave >= Number(wave) && live().length >= 8) break;
}
const group = live();
const mid = group.length ? { x: group.reduce((a, e) => a + e.x, 0) / group.length, y: group.reduce((a, e) => a + e.y, 0) / group.length } : { x: 0, y: 0 };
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
  await page.waitForTimeout(500);
  await page.evaluate(([z, x, y]) => { const c = window.__game.cam; if (c) { c.zoom = z; c.x = x; c.y = y; } }, [Number(zoom), mid.x * CONFIG.world.tile, mid.y * CONFIG.world.tile]);
  await page.waitForTimeout(900);
  await page.screenshot({ path: out });
  console.log(`wave ${s.wave} ${s.phase}, ${type} ×${group.length}, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
