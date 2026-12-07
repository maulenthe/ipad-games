// Ernte 07.12. (CEO: „Die Vorschau nimmt die Entscheidung ab“): on Normal the gold chip names only what the gold can
// do; each upgrade answers with „+N ♥“ at the tower and in the preview head. Kohlental W10 (bot SOLID, idle gold).
// node games/supply-line/tests/shot-forecast-jump.mjs <out.png> [lang] [difficulty]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, SOLID } from './helpers.js';
import { goldPlanBest } from '../src/sim/trial.js';

const [out = 'forecast-jump.png', lang = 'de', difficulty = 'normal'] = process.argv.slice(2);
const s = playBot(SOLID.slice(0, 16), { rules: 'campaign', difficulty, untilWave: 9 });
s.countdown = 60;
const ups = goldPlanBest(s).plan.ups;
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
  await page.waitForTimeout(5500);
  const read = () => page.evaluate(() => ({
    gold: document.querySelector('.chip.goldplan')?.textContent ?? null,
    supply: document.querySelector('.chip.supply:not(.goldplan)')?.textContent ?? null,
    jump: document.querySelector('.fjump')?.textContent ?? null,
  }));
  console.log('before', JSON.stringify(await read()));
  // Half of the plan: the player chooses, the forecast answers.
  const half = ups.slice(0, Math.max(1, Math.ceil(ups.length / 2)));
  await page.evaluate((list) => { for (const u of list) window.__game.dispatch({ type: 'upgradeTower', id: u.id, path: u.path }); }, half);
  const t0 = Date.now();
  await page.waitForFunction(() => !!document.querySelector('.fjump'), null, { timeout: 8000 }).catch(() => {});
  console.log('answer after', Date.now() - t0, 'ms', JSON.stringify(await read()));
  await page.waitForTimeout(250);
  await page.screenshot({ path: out });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
