// Art check (ART I, Art 05.12.): screenshot of a bot match at the start of a wave, map zoom 1.
// node games/supply-line/tests/shot-map.mjs <mapId> <botModule> <botName> <wave> <out.png> [zoom] [lang]
// Example: node games/supply-line/tests/shot-map.mjs polarnacht ./bots-polar.js BRIDGE_P 12 /tmp/p12.png 1
// Optional: FOCUS=col,row centres the camera on a tile; CROP=x,y,w,h saves only that part of the screen.
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { CONFIG } from '../src/config.js';

const [mapId, mod, botName, wave, out, zoom = '1', lang = 'de'] = process.argv.slice(2);
const bots = await import(new URL(mod, import.meta.url));
const s = playBot(bots[botName], { mapId, rules: 'campaign', spend: true, untilWave: Number(wave) });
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
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent));
    b?.click();
  });
  await page.waitForTimeout(400);
  const focus = process.env.FOCUS?.split(',').map(Number);
  await page.evaluate(([z, f, T]) => {
    const c = window.__game.cam;
    if (!c) return;
    c.zoom = z;
    if (f) { c.x = (f[0] + 0.5) * T; c.y = (f[1] + 0.5) * T; }
  }, [Number(zoom), focus ?? null, CONFIG.world.tile]);
  await page.waitForTimeout(1500);
  const crop = process.env.CROP?.split(',').map(Number);
  await page.screenshot({ path: out, clip: crop ? { x: crop[0], y: crop[1], width: crop[2], height: crop[3] } : undefined });
  console.log(`wave ${s.wave}, ${s.buildings.length} buildings, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
