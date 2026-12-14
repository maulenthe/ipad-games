// QA-Spaß 06.12. (Frostsee): the wave preview asks „Luft-Welle: ★ Flakwerk?“ before wave 8 and gives ★ on a tap.
// node games/supply-line/tests/shot-steer-preview.mjs <out.png> [lang] [w17] [foundry|flakworks]
// 4th argument (QA-Spaß 14.12., „Neu: ★ … hält jetzt besser.“): the ★ stands on that works before the load.
// Probe „★ als Tausch“ (14.12.): `w17` takes the FLAK_F stand after W17 (both ways, the better one gets the tap);
// any `wN` the stand after wave N (QA-SOFORT 14.12.: `w21` – forecast „hält“, call button „jetzt ✗ Niederlage“).
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { FLAK_F, FLAK_F_NOSTEER } from './bots-frost.js';

const [out = 'steer-preview.png', lang = 'de', at = '', prio = ''] = process.argv.slice(2);
// CEO 06.12.: the question shows only when the trial (sim/steertrial.js) finds that ★ saves lives – so the state is
// taken after the bot built its first flak in the build phase before wave 8 (without a flak ★ changes nothing).
let s = /^w\d+$/.test(at) ? playBot(FLAK_F, { mapId: 'frostsee', rules: 'campaign', spend: true, grow: false, untilWave: Number(at.slice(1)) }) : null;
if (!s) playBot(FLAK_F_NOSTEER, { mapId: 'frostsee', rules: 'campaign', spend: true, untilWave: 8, each: (st) => {
  if (!s && st.wave === 7 && st.phase === 'build' && st.countdown < 27) s = JSON.parse(JSON.stringify(st));
} });
s.countdown = 30;
if (prio) for (const b of s.buildings) if (b.type === 'foundry' || b.type === 'flakworks') b.prio = b.type === prio;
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
  await page.waitForTimeout(4000); // forecast, then the ★ trial (two copies, two waves)
  const read = () => page.evaluate(() => ({
    chip: document.querySelector('.chip.steer')?.textContent ?? null,
    supply: document.querySelector('.chip.supply:not(.steer)')?.textContent ?? null,
    open: window.__game?.ui?.previewIsOpen?.() ?? null,
    wave: window.__game.state.wave,
    call: document.querySelector('.wave-btn')?.textContent ?? null,
  }));
  console.log('before', JSON.stringify(await read()));
  await page.screenshot({ path: out });
  const tap = (await page.$('.chip.steer .way.best')) ? '.chip.steer .way.best' : '.chip.steer';
  if (await page.$(tap)) await page.tap(tap);
  await page.waitForTimeout(8000); // the forecast runs again with ★
  console.log('after ', JSON.stringify(await read()), 'prio', await page.evaluate(() => window.__game.state.buildings.filter((b) => b.prio).map((b) => b.type).join()));
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
