// Optik-Probe „helle Platte“ (CEO 08.12.): Kohlental at wave 3 with the same build (bot SOLID), once with the day
// palette (CONFIG.dayPlate) and once without – two pictures of the same scene for the evening report.
// node games/supply-line/tests/shot-day.mjs [out-prefix] [lang] [wave]   → <prefix>-day.png, <prefix>-night.png
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, SOLID } from './helpers.js';

const [prefix = 'kohlental', lang = 'de', wave = '3'] = process.argv.slice(2);
const s = playBot(SOLID, { untilWave: Number(wave), mapId: 'kohlental' });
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
