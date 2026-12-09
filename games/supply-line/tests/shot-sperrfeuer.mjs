// Probe „Sperrfeuer“ (Eisgang): the W12 flyer flock over the river – dodged bolts fly past, flyers hit by the flak
// tumble with smoke, the flak panel counts the bolts it opened. One picture with the flak selected.
// node games/supply-line/tests/shot-sperrfeuer.mjs <out.png> [de|en] [wave=12]   Env BOW=1: select a crossbow instead.
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { BRIDGE_E } from './bots-eis.js';

const [out = 'sperrfeuer.png', lang = 'de', wave = '12'] = process.argv.slice(2);
const s = playBot(BRIDGE_E, { mapId: 'eisgang', rules: 'campaign', spend: true, untilWave: Number(wave) - 1 });
const pick = s.buildings.find((b) => b.type === (process.env.BOW ? 'crossbow' : 'flak'));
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
  await page.evaluate(() => window.__game.dispatch({ type: 'startWave' }));
  const T = CONFIG.world.tile;
  let seen = null;
  for (let t = 0; t < 40000; t += 50) { // wait until a tumbling flyer and a dodged bolt are on the map at once
    seen = await page.evaluate(() => {
      const s = window.__game.state;
      const e = s.enemies.find((x) => x.shakenT > 0.3 && x.hp > 0);
      const miss = s.fx.some((f) => f.kind === 'shot' && f.miss);
      return { wave: s.wave, phase: s.phase, e: e ? [e.x, e.y] : null, miss, dodge: s.stats.dodge };
    });
    if (seen.e) { await page.click('button.pause'); break; } // hold the tumble for the picture
    await page.waitForTimeout(50);
  }
  if (seen.e) await page.evaluate(([x, y]) => { const g = window.__game; g.cam.zoom = 1.5; g.cam.x = x; g.cam.y = y; }, [seen.e[0] * T, seen.e[1] * T]);
  await page.evaluate((id) => window.__game.select(id), pick.id);
  await page.waitForTimeout(300);
  seen.tumbling = await page.evaluate(() => window.__game.state.enemies.filter((e) => e.shakenT > 0 && e.hp > 0).length);
  console.log('seen', JSON.stringify(seen), 'errors', errors.length ? errors : 'none');
  await page.screenshot({ path: out });
  await page.evaluate(() => document.querySelector('button.pmore')?.click()); // the line sits under „Details“
  await page.waitForTimeout(300);
  console.log('panel', await page.evaluate(() => document.querySelector('.pdetails')?.innerText.replace(/\s+/g, ' ').match(/(Sperrfeuer|Barrage|Flieger|Flyers).{0,60}/)?.[0] ?? document.querySelector('.pdetails')?.innerText.slice(0, 200)));
} finally {
  await browser.close();
  server.close();
}
