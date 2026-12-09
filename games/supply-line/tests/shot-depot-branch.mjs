// Probe „Depot mit Weiche“ (Rostfluss): a depot with a crossbow at it, „Depot II“ researched – the panel shows both
// ways. The script taps the Arsenal and shoots the board with the crates. node …/shot-depot-branch.mjs [prefix] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CONFIG } from '../src/config.js';

const [prefix = 'depot-branch', lang = 'de'] = process.argv.slice(2);
const s = createState(1, 'rostfluss', 'normal', 'campaign');
for (const c of CONFIG.maps.rostfluss.campaign.learn ?? []) s.learned[c.id] = true;
s.tech.depot2 = true;
s.gold = 900;
for (const [b, c, r] of [['sawmill', 10, 12], ['boltshop', 12, 12], ['depot', 12, 16], ['crossbow', 10, 17], ['crossbow', 13, 17], ['depot', 17, 13]]) {
  const res = applyAction(s, { type: 'build', building: b, col: c, row: r });
  if (!res.ok) throw new Error(`${b} ${c},${r}: ${res.reason}`);
  if (b === 'depot') s.buildings.at(-1).storeOn = true;
}
applyAction(s, { type: 'upgradeDepot', id: s.buildings.at(-1).id, branch: 0 }); // the depot at the bridge: Umschlag
s.wave = 2;
s.countdown = 60;
const id = s.buildings.find((b) => b.type === 'depot' && b.row === 16).id;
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
  await page.evaluate(() => window.__game.select(null)); // the board without the selection frame
  await page.waitForTimeout(1500);
  console.log('after', await page.evaluate((id) => { const b = window.__game.state.buildings.find((x) => x.id === id); return `level ${b.level} branch ${b.branch}`; }, id),
    await page.evaluate(() => document.querySelector('.info .path-head')?.textContent));
  // CEO 09.12.: the call button counts the Arsenal stock („+40 Gold · Arsenal 3/48 · sonst in 0:58“)
  const wave = await page.evaluate(() => { const b = document.querySelector('.wave-btn'); const r = b.getBoundingClientRect(); const sub = b.querySelector('span'); return `${b.textContent} | ${Math.round(r.width)} px, sub ${sub.scrollWidth}/${sub.clientWidth}`; });
  console.log('wave', wave);
  await page.screenshot({ path: `${prefix}-arsenal.png` });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
