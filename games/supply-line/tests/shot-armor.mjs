// Art check ART T „Panzer spricht“: Kohlental, the first beetle wave (W8) with crossbows (no Durchschlag) – the bolts
// bounce (grey ricochets, ping rings, the bounce mark at the tower). Takes the picture `wait` ms after the wave call.
// node games/supply-line/tests/shot-armor.mjs <out.png> [de|en] [wait=9000]   Env PIERCE=1: every crossbow on Durchschlag.
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { CONFIG } from '../src/config.js';
import { playBot, LAB_K } from './helpers.js';

const [out = 'armor.png', lang = 'de', wait = '9000'] = process.argv.slice(2);
const s = playBot(LAB_K, { mapId: 'kohlental', rules: 'campaign', spend: true, untilWave: Number(process.env.WAVE ?? 7) });
const bows = s.buildings.filter((b) => b.type === 'crossbow');
for (const b of bows) b.ups = process.env.PIERCE ? [2, 0] : [0, 0];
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
  let shot = null;
  for (let t = 0; t < Number(wait); t += 250) { // follow the first beetle that is under fire
    shot = await page.evaluate(() => {
      const g = window.__game;
      const s = g.state;
      const hit = s.fx.find((f) => f.kind === 'shot' && f.grade);
      if (!hit) return { wave: s.wave, phase: s.phase, beetles: s.enemies.filter((e) => e.type === 'beetle').length };
      return { x: hit.x2, y: hit.y2, grade: hit.grade };
    });
    if (shot?.grade && t > 1500) break;
    await page.waitForTimeout(250);
  }
  if (shot?.grade) await page.evaluate(([x, y]) => { const g = window.__game; g.cam.zoom = 1.6; g.cam.x = x; g.cam.y = y; }, [shot.x * T, shot.y * T]);
  for (let i = 0; i < 80; i++) { // wait for a fresh graded hit (the pictures live 160–400 ms)
    const fresh = await page.evaluate(() => window.__game.state.fx.some((f) => f.kind === 'shot' && f.grade && f.max - f.ttl < 0.06));
    if (fresh) break;
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(60);
  console.log('graded shot', JSON.stringify(shot), 'errors', errors.length ? errors : 'none');
  await page.screenshot({ path: out });
  await page.evaluate((id) => window.__game.select(id), bows[0].id); // T2 pair: the panel names the bounce
  await page.waitForTimeout(400);
  console.log('panel', await page.evaluate(() => [...document.querySelectorAll('.info')].map((x) => (/prallen ab|bounce off/.test(x.textContent) ? 'names the bounce' : 'no bounce line') + (x.offsetParent ? ' (visible)' : ' (hidden)')).join(' / ')));
} finally {
  await browser.close();
  server.close();
}
