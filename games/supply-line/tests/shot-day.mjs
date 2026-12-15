// Optik-Probe „helle Platte“ (CEO 08.12.): Kohlental at wave 3 with the same build (bot SOLID), once with the day
// palette (CONFIG.dayPlate) and once without – two pictures of the same scene for the evening report.
// ART Y (13.12.): any day map with its main bot – the 4th argument names the map.
// node games/supply-line/tests/shot-day.mjs [out-prefix] [lang] [wave] [map] [zoom]   → <prefix>-day.png, <prefix>-night.png
// ART AF (15.12.): zoom 'min' (or a number) shows the whole map – the test „Berg bei kleinstem Zoom“.
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, SOLID } from './helpers.js';
import { SOLID_M } from './bots-messing.js';
import { TESLA_K } from './bots-kupfer.js';
import { BRIDGE_R } from './bots-rost.js';
import { BOTH_E } from './bots-eisen.js';
import { FOOT_P } from './bots-berg.js';
import { MAIN_A } from './bots-ausg.js';
import { ACID_S } from './bots-salz.js';
import { SPLIT_V } from './bots-vor.js';
import { ALL_H } from './bots-hafen.js';
import { BRIDGE_E } from './bots-eis.js';
import { CORNER_G } from './bots-glacier.js';
import { EAST_N } from './bots-nord.js';
import { FLAK_F } from './bots-frost.js';

const BOTS = { kohlental: SOLID, messingkueste: SOLID_M, kupferschlucht: TESLA_K, rostfluss: BRIDGE_R, eisenkessel: BOTH_E,
  bergpass: FOOT_P, ausgeschoepft: MAIN_A, salzkueste: ACID_S, vorposten: SPLIT_V, hafenfestung: ALL_H,
  frostsee: FLAK_F, eisgang: BRIDGE_E, gletscher: CORNER_G, nordlager: EAST_N };
const [prefix = 'kohlental', lang = 'de', wave = '3', mapId = 'kohlental', zoom] = process.argv.slice(2);
const s = playBot(BOTS[mapId], { untilWave: Number(wave), mapId, rules: 'campaign', spend: true });
s.mode = 'campaign';
const save = serialize(s);

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  for (const day of [true, false]) {
    const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // The switch lives in config.js: the night picture serves config.js with an empty list.
    if (!day) {
      await page.route('**/src/config.js', async (route) => {
        const res = await route.fetch();
        const body = (await res.text()).replace(/dayPlate: \[[^\]]*\]/, 'dayPlate: []');
        await route.fulfill({ response: res, body });
      });
    }
    await page.addInitScript(({ save }) => {
      localStorage.clear();
      localStorage.setItem('supply-line:save', save);
      localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
    }, { save });
    await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
    await page.waitForTimeout(1200);
    for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
    if (zoom) {
      await page.evaluate((z) => {
        const { cam } = window.__game;
        cam.zoom = z === 'min' ? cam.minZoom : Number(z);
        cam.x = 20 * 48; cam.y = 13 * 48; // centre of a 40 × 26 map (48 px tiles); the frame clamps the camera
      }, zoom);
    }
    await page.waitForTimeout(2500); // lamps grow, windows light up
    const out = `${prefix}-${day ? 'day' : 'night'}.png`;
    await page.screenshot({ path: out });
    console.log(out, errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
