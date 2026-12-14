// QA 14.12. (Salzküste W22): the tower panel says „leer in W23“ when the forecast of the next wave sees the tower empty.
// Plays a map's bot to a wave, waits for the forecast, selects the first tower whose word says so and shoots the panel.
// node games/supply-line/tests/shot-ammo-dry.mjs [out.png] [lang] [wave] [map]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { ACID_S } from './bots-salz.js';
import { MAIN_A } from './bots-ausg.js';

const BOTS = { salzkueste: [ACID_S, { grow: true }], ausgeschoepft: [MAIN_A, {}] };
const [out = 'ammo-dry.png', lang = 'de', wave = '22', mapId = 'salzkueste'] = process.argv.slice(2);
const [bot, opts] = BOTS[mapId];
const s = playBot(bot, { untilWave: Number(wave), mapId, rules: 'campaign', spend: true, ...opts });
s.mode = 'campaign';
const save = serialize(s);

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true });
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
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.waitForTimeout(6000); // the forecast plays the next wave on a copy
  const ids = await page.evaluate(() => window.__game.state.buildings.filter((b) => b.type === 'crossbow').map((b) => b.id));
  let found = null;
  const words = {};
  for (const id of ids) {
    await page.evaluate((id) => window.__game.select(id), id);
    await page.waitForTimeout(150);
    const w = await page.evaluate(() => document.querySelector('.line.ammo .aword')?.textContent ?? '');
    words[w] = (words[w] ?? 0) + 1;
    if (!found && /W\d/.test(w)) found = id;
  }
  console.log('crossbow words:', JSON.stringify(words));
  if (found) await page.evaluate((id) => { const g = window.__game; const b = g.state.buildings.find((x) => x.id === id); g.cam.x = (b.col + 0.5) * 48 + 150; g.cam.y = (b.row + 0.5) * 48; g.select(id); }, found);
  await page.waitForTimeout(600);
  const preview = await page.evaluate(() => document.querySelector('.wavebar, .wave-preview, .preview')?.textContent?.slice(0, 160) ?? '');
  console.log('preview:', preview);
  await page.screenshot({ path: out });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
