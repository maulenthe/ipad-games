// QA-Spaß 13.12. (Vorposten, „Zeig, was der Brand tut“): Bot-Stand SPLIT_F, wave 20 runs in node until its last enemies,
// the browser holds it: the map label over the flamer and its panel with „Details“ open (Je 100 Gold, Letzte Welle).
// node games/supply-line/tests/shot-fire.mjs [prefix] [de|en] [wave]   → <prefix>-tag.png, <prefix>-panel.png
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { SPLIT_F } from './bots-vor.js';

const [prefix = 'fire', lang = 'de', wave = '19'] = process.argv.slice(2);
const s = playBot(SPLIT_F, { mapId: 'vorposten', rules: 'campaign', spend: 'mixed', untilWave: Number(wave) });
applyAction(s, { type: 'startWave' });
while (s.phase === 'wave' && (s.spawnQueue.length || s.enemies.length > 2)) step(s, 1 / CONFIG.sim.tickRate);
const save = serialize(s);
const peak = Object.entries(s.stats.waveFire).sort((a, b) => b[1] - a[1])[0];
console.log('node: wave', s.wave, s.phase, 'peak', peak);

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
  const id = Number(peak[0]);
  await page.evaluate((id) => { const g = window.__game; const b = g.state.buildings.find((x) => x.id === id); g.cam.x = (b.col + 0.5) * 48; g.cam.y = (b.row + 0.5) * 48; g.state.spawnQueue.length = 0; g.state.enemies.length = 0; }, id);
  await page.evaluate(() => { const b = document.querySelector('.btn.speed.pause'); if (b.classList.contains('active')) b.click(); }); // a loaded wave starts paused
  await page.waitForTimeout(CONFIG.stats.fireTag.at * 1000 + 2500);
  console.log('tag', await page.evaluate(() => window.__game.labels().map((l) => l.text).filter((x) => x.includes('🔥')).join(' | ') || '–'));
  await page.screenshot({ path: `${prefix}-tag.png` });
  await page.evaluate((id) => window.__game.select(id), id);
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector('.info .btn.pmore')?.click());
  await page.waitForTimeout(500);
  // one row each (QA 2026-11-30: panel height at 1180 × 820): rows of the two lines with their height in px
  console.log('panel', await page.evaluate(() => [...document.querySelectorAll('.info .line')].filter((r) => /gold|welle|wave|brand|fire|^burn/i.test(r.textContent))
    .map((r) => `${r.innerText.replace(/\n/g, ' ')} (${Math.round(r.getBoundingClientRect().height)} px)`).join(' | ')));
  await page.screenshot({ path: `${prefix}-panel.png` });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
