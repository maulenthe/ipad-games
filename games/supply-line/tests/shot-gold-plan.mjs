// POLISH 1.1 (CEO 03.12., Kohlental W10): the wave preview shows „Dein Gold hält die Welle“ with idle gold.
// node games/supply-line/tests/shot-gold-plan.mjs <out.png> [lang] [difficulty]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, SOLID } from './helpers.js';

const [out = 'gold-plan.png', lang = 'de', difficulty = 'normal'] = process.argv.slice(2);
const s = playBot(SOLID.slice(0, 16), { rules: 'campaign', difficulty, untilWave: 9 });
s.countdown = 60;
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: { kohlental: { easy: 1 } } }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.waitForTimeout(5000); // forecast, then the gold plan (two copies)
  await page.waitForTimeout(500);
  const read = () => page.evaluate(() => ({
    gold: document.querySelector('.chip.goldplan')?.textContent ?? null,
    supply: document.querySelector('.chip.supply:not(.goldplan)')?.textContent ?? null,
    wave: window.__game.state.wave, 
  }));
  console.log('before', JSON.stringify(await read()));
  await page.screenshot({ path: out });
  if (await page.$('.chip.goldplan')) await page.tap('.chip.goldplan');
  await page.waitForTimeout(800);
  console.log('tower panel after tap:', await page.evaluate(() => /Langer Lauf|Doppelmagazin|Long Barrel|Double/.test(document.body.innerText)));
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
