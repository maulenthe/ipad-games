// QA SOFORT 09.12. (Kupferschlucht W12): Bot-Stand TESLA_K after W11, depot (18,10) as Arsenal, a fresh build phase.
// After ~10 s the call button counts per ammo and the depot window says why the coils do not fill.
// 'ways': the depot stays plain – the Arsenal card names what one build phase fills there (QA-Spaß 09.12.).
// node tests/shot-arsenal-slow.mjs [prefix] [de|en] [ways]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { TESLA_K } from './bots-kupfer.js';

const [prefix = 'arsenal-slow', lang = 'de', mode] = process.argv.slice(2);
const s = playBot(TESLA_K, { mapId: 'kupferschlucht', rules: 'campaign', untilWave: 11, spend: true });
s.tech.depot2 = true;
s.gold += 500;
const d = s.buildings.find((b) => b.type === 'depot' && b.col === 18 && b.row === 10);
d.storeOn = true;
if (mode !== 'ways') applyAction(s, { type: 'upgradeDepot', id: d.id, branch: 1 });
while (s.phase === 'wave') step(s, 1 / CONFIG.sim.tickRate);
s.countdown = 40;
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
  await page.waitForTimeout(mode === 'ways' ? 500 : 11000);
  await page.evaluate((id) => { const g = window.__game; const b = g.state.buildings.find((x) => x.id === id); g.cam.x = (b.col + 0.5) * 48; g.cam.y = (b.row + 0.5) * 48; g.select(id); }, d.id);
  await page.waitForTimeout(800);
  const wave = await page.evaluate(() => { const b = document.querySelector('.wave-btn'); const r = b.getBoundingClientRect(); const sub = b.querySelector('span'); return `${b.textContent} | ${Math.round(r.width)} px, sub ${sub.scrollWidth}/${sub.clientWidth}`; });
  console.log('wave', wave);
  console.log('trend', await page.evaluate(async (id) => {
    const w = await import('./src/storewatch.js');
    const st = window.__game.state; const b = st.buildings.find((x) => x.id === id);
    return JSON.stringify([w.storeTrend(st, b, 'coils'), st.time, st.phase, st.hold]);
  }, d.id));
  if (mode === 'ways') await page.waitForTimeout(1500);
  console.log('store', await page.evaluate(() => document.querySelector('.info')?.innerText.split('\n').filter((l) => /Lager|Store|Spulen|Coils|Bolzen|Bolts|Bauphase|build phase/.test(l)).join(' | ')));
  await page.screenshot({ path: `${prefix}.png` });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
