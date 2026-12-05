// Art check E3 (Boss-Auftritt): screenshot of a bot match while the bosses of a wave are on the map, zoom 1.
// node games/supply-line/tests/shot-boss.mjs <mapId> <botModule> <botName> <wave> <out.png> [zoom] [lang] [extraSeconds]
// Example: node games/supply-line/tests/shot-boss.mjs eisenkessel ./bots-eisen.js BOTH_E 15 /tmp/e15.png 1
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';

const [mapId, mod, botName, wave, out, zoom = '1', lang = 'de', extra = '0'] = process.argv.slice(2);
const bots = await import(new URL(mod, import.meta.url));
const s = playBot(bots[botName], { mapId, rules: 'campaign', spend: true, untilWave: Number(wave) - 1 });
const DT = 1 / CONFIG.sim.tickRate;
const bosses = () => s.enemies.filter((e) => e.hp > 0 && CONFIG.enemies[e.type].boss);
applyAction(s, { type: 'startWave' });
for (let i = 0; i < 60 * 60 / DT && !isOver(s); i++) {
  if (s.phase === 'build') applyAction(s, { type: 'startWave' });
  step(s, DT);
  const types = new Set(bosses().map((b) => b.type));
  if (s.wave >= Number(wave) && (types.size >= 2 || bosses().length >= 3) && bosses().every((b) => b.pos > 2)) break;
}
for (let i = 0; i < Number(extra) / DT; i++) step(s, DT);
const save = serialize(s);
const b0 = bosses()[0];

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
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent));
    b?.click();
  });
  await page.waitForTimeout(400);
  await page.evaluate(([z, x, y]) => { const c = window.__game.cam; if (c) { c.zoom = z; c.x = x; c.y = y; } }, [Number(zoom), b0 ? b0.x * CONFIG.world.tile : 0, b0 ? b0.y * CONFIG.world.tile : 0]);
  // SHOT_PLAY=1: the match runs (prints, steam) – the camera follows the first boss before the shot
  if (process.env.SHOT_PLAY) {
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '▶')?.click());
    for (let i = 0; i < 10; i++) {
      await page.waitForTimeout(500);
      await page.evaluate(([z, T]) => { const g = window.__game; const b = g.state.enemies.find((e) => e.hp > 0 && e.type === 'leviathan') ?? g.state.enemies.find((e) => e.hp > 0 && e.maxHp > 1000); if (b) { g.cam.zoom = z; g.cam.x = b.x * T; g.cam.y = b.y * T; } }, [Number(zoom), CONFIG.world.tile]);
    }
  }
  await page.waitForTimeout(5200); // the entrance card shrinks into the bar
  await page.screenshot({ path: out });
  console.log(`wave ${s.wave} ${s.phase}, bosses ${bosses().map((b) => `${b.type}@${b.pos.toFixed(1)}`).join(', ') || 'none'}, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
