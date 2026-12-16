// Feindlicher Tross on Eisenkessel (16.12.): bot BOTH_E after wave 4, the card „Neu: Feindlicher Tross“ is due, then
// wave 5 runs until the wagon is on the south front. One picture.
// node games/supply-line/tests/shot-convoy.mjs [out.png] [lang] [seconds into wave 5] [fall]
// fall (ART AK3): the wagon falls, the picture is taken `fall` s later between the wagon and the HQ (e.g. 0.5).
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';

const [out = 'convoy.png', lang = 'de', secs = '14', fall] = process.argv.slice(2);
const s = playBot(BOTH_E, { untilWave: 4, mapId: 'eisenkessel', rules: 'campaign', spend: true });
s.mode = 'campaign';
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  const card = await page.evaluate(() => document.querySelector('.card, .modal')?.innerText ?? '');
  console.log('card:', card.replace(/\s+/g, ' ').slice(0, 300));
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.evaluate(() => window.__game.dispatch({ type: 'startWave' }));
  await page.waitForTimeout(Number(secs) * 1000);
  // centre the camera on the wagon (48 px tiles)
  const at = await page.evaluate(() => {
    const g = window.__game;
    const w = g.state.enemies.find((e) => e.type === 'convoy' && e.hp > 0);
    if (w) { g.cam.x = w.x * 48; g.cam.y = w.y * 48; g.cam.zoom = 1.1; }
    return w ? `${w.x.toFixed(1)},${w.y.toFixed(1)} hp ${Math.round(w.hp)}` : 'no wagon';
  });
  console.log('wagon', at);
  if (fall) {
    const where = await page.evaluate(async () => {
      const g = window.__game;
      const { damageEnemy } = await import('./src/sim/combat.js');
      const w = g.state.enemies.find((e) => e.type === 'convoy' && e.hp > 0);
      if (!w) return 'no wagon';
      const hq = g.state.buildings.find((b) => b.type === 'hq');
      g.cam.x = ((w.x + hq.col + 1) / 2) * 48; g.cam.y = ((w.y + hq.row + 1) / 2 - 0.8) * 48; g.cam.zoom = 1;
      damageEnemy(g.state, w, 1e6, null, 99);
      return `fell at ${w.x.toFixed(1)},${w.y.toFixed(1)}, HQ ${hq.col},${hq.row}`;
    });
    console.log(where);
    await page.waitForTimeout(Number(fall) * 1000);
  } else await page.waitForTimeout(400);
  await page.screenshot({ path: out });
  console.log(out, errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
