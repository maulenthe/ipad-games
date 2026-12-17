// Kohlental air route (QA-Spaß 16.12.): bot LAB_K after wave 9 (card, since 17.12.) or 10 (one/zero/held) (no crossbow at the line, or `air` = LAB_K_AIR with
// its battery), the card „Neu: Flieger“ is due. Prints card, folded line and preview; one picture of the build phase.
// node games/supply-line/tests/shot-kohlen-air.mjs [out.png] [lang] [blind|air|tap|one] (tap: blind, then „Armbrust ›“;
// card: blind with the card „Neu: Flieger“ open (after wave 9); one: a depot and 1 crossbow at the line – „Luftschutz 1 von ≈3“ in the open preview; zero: the depot only – „Luftschutz 0 von ≈3“;
// far (QA-SOFORT 17.12.): after wave 10, no depot at the line – „Luftschutz 0 von ≈3 · Depot + 3 Armbrüste ≈ 190 Gold“, then „Depot ›“ pins the depot;
// poor (QA 17.12.): the depot from the bot's own gold – „Armbrust › · fehlt N Gold“ grey;
// held: a depot and 3 crossbows on the tiles „Armbrust ›“ picks – „✓ hält“ with „✓ Luftschutz 3 · Flieger fallen vor dem Tor“)
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, LAB_K, LAB_K_AIR } from './helpers.js';
import { stepLearn } from '../src/sim/learn.js';
import { applyAction } from '../src/sim/actions.js';
import { airSpot } from '../src/placement.js';

const [out = 'kohlen-air.png', lang = 'de', kind = 'blind'] = process.argv.slice(2);
const s = playBot(kind === 'air' ? LAB_K_AIR : LAB_K, { untilWave: ['one', 'zero', 'held', 'far', 'poor'].includes(kind) ? 10 : 9, mapId: 'kohlental', rules: 'campaign', spend: true });
if (kind === 'far') stepLearn(s);
if (kind === 'one' || kind === 'zero' || kind === 'held' || kind === 'poor') {
  stepLearn(s);
  s.gold += kind === 'held' ? 400 : kind === 'poor' ? 0 : 200;
  for (const [building, col, row] of [['depot', 15, 13], ['crossbow', 17, 13]].slice(0, kind === 'one' ? 2 : 1)) applyAction(s, { type: 'build', building, col, row });
  for (let k = 0; kind === 'held' && k < 3; k++) { const p = airSpot(s, 'crossbow'); applyAction(s, { type: 'build', building: 'crossbow', col: p.col, row: p.row }); }
}
if (!['one', 'zero', 'held', 'far', 'poor'].includes(kind)) delete s.learned.airway; // the card opens in the page
s.mode = 'campaign';
const save = serialize(s);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  const card = await page.evaluate(() => document.querySelector('.unlock-card:not(.hidden), .card, .modal')?.innerText ?? '');
  console.log('card:', card.replace(/\s+/g, ' ').slice(0, 400));
  for (let i = 0; i < 3 && kind !== 'card'; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.waitForTimeout(6000); // the forecast runs
  console.log('mini:', await page.evaluate(() => document.querySelector('.preview-mini')?.innerText.replace(/\s+/g, ' ') ?? '-'));
  console.log('preview:', await page.evaluate(() => document.querySelector('.preview')?.innerText.replace(/\s+/g, ' ').slice(0, 400) ?? '-'));
  if (kind === 'one' || kind === 'held' || kind === 'far' || kind === 'poor') {
    await page.evaluate(() => document.querySelector('.preview-mini')?.click());
    await page.waitForTimeout(400);
    console.log('open:', await page.evaluate(() => document.querySelector('.preview')?.innerText.replace(/\s+/g, ' ').slice(0, 400) ?? '-'));
  }
  if (kind === 'tap' || kind === 'far') {
    if (kind === 'tap') await page.evaluate(() => [...document.querySelectorAll('.preview-mini, .preview button')].find((x) => x.classList.contains('preview-mini'))?.click());
    await page.waitForTimeout(300);
    await page.evaluate(() => [...document.querySelectorAll('.preview button, .preview .go')].find((x) => /Armbrust ›|Crossbow ›|Depot ›/.test(x.textContent))?.click());
    await page.waitForTimeout(1500);
    console.log('ghost:', await page.evaluate(() => JSON.stringify(window.__game.ghost ?? null)?.slice(0, 200)));
  }
  else await page.evaluate(() => { const g = window.__game; g.cam.x = 14 * 48; g.cam.y = 11 * 48; g.cam.zoom = 0.62; });
  await page.waitForTimeout(500);
  await page.screenshot({ path: out });
  console.log(out, errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
