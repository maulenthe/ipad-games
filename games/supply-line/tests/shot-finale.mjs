// SL-Lead 12.12. (Ausblick aufs Finale, Probe Nordlager): bot state after wave <wave> (EAST_N, Meisterstufe researched,
// nothing on tier 3), preview open, screenshot when the finale chip is there.
// node games/supply-line/tests/shot-finale.mjs <out.png> [wave] [lang] [difficulty] [nordlager|salzkueste|ausgeschoepft|polarnacht]
// polarnacht (14.12.): BRIDGE_P until W19, then no more builds (a player who saves gold) up to <wave>.
// Env TOWER=crossbow: then open the first crossbow (upgrade cards with „für alle“ and the finale verdict).
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { EAST_N } from './bots-nord.js';
import { ACID_S } from './bots-salz.js';
import { MAIN_A } from './bots-ausg.js';
import { BRIDGE_P } from './bots-polar.js';
import { CONFIG } from '../src/config.js';
import { step } from '../src/sim/state.js';
import { startWave } from '../src/sim/waves.js';

const [out, wave = '22', lang = 'de', difficulty = 'normal', mapId = 'nordlager'] = process.argv.slice(2);
const BOTS = {
  nordlager: [EAST_N, { retire: true, tierCap: 2 }],
  salzkueste: [ACID_S, { grow: true }],
  ausgeschoepft: [MAIN_A, { spend: 'surplus', retire: true }],
  polarnacht: [BRIDGE_P, { tierCap: 2 }],
};
const [bot, extra] = BOTS[mapId];
let snap = null;
const hold = mapId === 'polarnacht' ? 19 : Number(wave);
const end = playBot(bot, { mapId, rules: 'campaign', spend: true, seed: 1, difficulty, untilWave: hold, ...extra,
  onWave: (s) => { if (s.wave === Number(wave) && s.phase === 'build') snap = JSON.parse(JSON.stringify(s)); } });
if (hold < Number(wave)) {
  while (!(end.wave === Number(wave) && end.phase === 'build')) { if (end.phase === 'build') startWave(end, true); step(end, 1 / CONFIG.sim.tickRate); }
  snap = end;
}
const save = serialize(snap);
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
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__game.ui?.openPreview?.());
  const t0 = Date.now();
  const info = await page.evaluate(() => { const s = window.__game.state; return `${s.mapId} w${s.wave} ${s.phase} hold ${s.hold} gold ${Math.round(s.gold)}`; });
  console.log(info);
  await page.waitForSelector('.chip.finale', { timeout: 90000, state: 'attached' });
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  await page.evaluate(() => window.__game.ui?.openPreview?.());
  await page.waitForTimeout(500);
  const text = await page.$eval('.chip.finale', (e) => e.innerText.replace(/\n/g, ' | '));
  // TOWER=crossbow (QA-Spaß 14.12.): open the first tower of that type – the cards and „für alle“ under the finale.
  if (process.env.TOWER) {
    await page.evaluate((type) => window.__game.select(window.__game.state.buildings.find((b) => b.type === type)?.id ?? null), process.env.TOWER);
    await page.waitForTimeout(4000);
    console.log(await page.$$eval('.paths .dbar-top, .upall', (els) => els.map((e) => e.innerText.replace(/\n/g, ' ')).join(' || ')));
  }
  await page.screenshot({ path: out });
  console.log(`wave ${snap.wave}, finale after ${secs} s: ${text}\nerrors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
