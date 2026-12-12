// Frostsee with its own shape (08.12., SL 1.1 Punkt 7): the main bot FLAK_F, whole board.
// Probe „Wintertag“ (ART W1, 12.12.): the same scene by day (CONFIG.dayPlate) and by night (config served with an
// empty list) – <prefix>-day.png and <prefix>-night.png.
// node games/supply-line/tests/shot-frostsee.mjs [prefix] [lang] [wave] [zoom] [col] [row]   (camera centre in tiles)
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { FLAK_F } from './bots-frost.js';

const [prefix = 'frostsee', lang = 'de', wave = '8', zoom = '0.6', col = '20', row = '12'] = process.argv.slice(2);
const save = serialize(playBot(FLAK_F, { mapId: 'frostsee', rules: 'campaign', spend: true, untilWave: Number(wave) }));
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  for (const day of [true, false]) {
    const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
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
    await page.evaluate(([z, c, r]) => { const g = window.__game; g.cam.zoom = z; g.cam.x = c * 48; g.cam.y = r * 48; }, [zoom, col, row].map(Number));
    await page.waitForTimeout(1500);
    const out = `${prefix}-${day ? 'day' : 'night'}.png`;
    await page.screenshot({ path: out });
    console.log(out, errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
