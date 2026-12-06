// QA-Spaß 06.12. (Frostsee): the wave preview asks „Luft-Welle: ★ Flakwerk?“ before wave 8 and gives ★ on a tap.
// node games/supply-line/tests/shot-steer-preview.mjs <out.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { FLAK_F_NOSTEER } from './bots-frost.js';

const [out = 'steer-preview.png', lang = 'de'] = process.argv.slice(2);
const s = playBot(FLAK_F_NOSTEER, { mapId: 'frostsee', rules: 'campaign', spend: true, untilWave: 7 });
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  // Close cards that may stand on top (learn card, waiting card).
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.waitForTimeout(600);
  const read = () => page.evaluate(() => ({
    chip: document.querySelector('.chip.steer')?.textContent ?? null,
    supply: document.querySelector('.chip.supply:not(.steer)')?.textContent ?? null,
    open: window.__game?.ui?.previewIsOpen?.() ?? null,
    wave: window.__game.state.wave,
  }));
  console.log('before', JSON.stringify(await read()));
  await page.screenshot({ path: out });
  if (await page.$('.chip.steer')) await page.tap('.chip.steer');
  await page.waitForTimeout(8000); // the forecast runs again with ★
  console.log('after ', JSON.stringify(await read()), 'prio', await page.evaluate(() => window.__game.state.buildings.filter((b) => b.prio).map((b) => b.type).join()));
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
