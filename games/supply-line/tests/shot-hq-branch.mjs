// Probe „HQ mit Weiche“ (Rostfluss): „Depot II“ researched, a mortar next to the HQ – the HQ panel shows both ways.
// The script taps the Zeughaus, then opens the mortar (line „Zeughaus +15 %“). node …/shot-hq-branch.mjs [prefix] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CONFIG } from '../src/config.js';

const [prefix = 'hq-branch', lang = 'de'] = process.argv.slice(2);
const s = createState(1, 'rostfluss', 'normal', 'campaign');
for (const c of CONFIG.maps.rostfluss.campaign.learn ?? []) s.learned[c.id] = true;
s.tech.depot2 = !process.env.NOTECH; // NOTECH=1: tier I needs no research (CEO 12.12.)
s.tech.chainB = true;
s.gold = 900;
for (const [b, c, r] of [['sawmill', 10, 12], ['boltshop', 12, 12], ['depot', 12, 16], ['crossbow', 10, 17], ['crossbow', 13, 17], ['mortar', 16, 10]]) {
  const res = applyAction(s, { type: 'build', building: b, col: c, row: r });
  if (!res.ok) throw new Error(`${b} ${c},${r}: ${res.reason}`);
  if (b === 'depot') s.buildings.at(-1).storeOn = true;
}
s.wave = 2;
s.countdown = 60;
const id = s.buildings.find((b) => b.type === 'hq').id;
const mortar = s.buildings.find((b) => b.type === 'mortar').id;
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
  await page.evaluate((id) => { const g = window.__game; const b = g.state.buildings.find((x) => x.id === id); g.cam.x = (b.col + 0.5) * 48; g.cam.y = (b.row + 0.5) * 48; g.select(id); }, id);
  await page.waitForTimeout(600);
  console.log('ways', await page.evaluate(() => [...document.querySelectorAll('.depot-ways .path')].map((p) => p.textContent.replace(/\s+/g, ' ')).join(' || ')));
  await page.screenshot({ path: `${prefix}-ways.png` });
  await page.evaluate(() => document.querySelectorAll('.depot-ways .btn.upgrade')[1]?.click());
  await page.waitForTimeout(700);
  await page.evaluate((id) => window.__game.select(id), mortar); // the mortar names the Zeughaus bonus
  await page.waitForTimeout(1200);
  console.log('mortar', await page.evaluate(() => (document.body.innerText.match(/(Zeughaus|Armoury)[^\n]*\n?[^\n]*/) ?? ['–'])[0]));
  console.log('after', await page.evaluate((id) => { const b = window.__game.state.buildings.find((x) => x.id === id); return `level ${b.level} branch ${b.branch}`; }, id),
    '');
  await page.screenshot({ path: `${prefix}-zeughaus.png` });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
