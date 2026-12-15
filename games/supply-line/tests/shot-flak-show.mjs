// QA-Spaß 15.12. (Gletscher W20, „Zeigen ›“ at „baue Flak“ only moved the map): the state of airstarve.test.js after
// „Mine ›“ – the preview line „Flieger brechen durch · baue Flak“ with „Flak ›“, then its tap: the flak pinned under the
// air route beside the flak works, ✓ builds it.
// node games/supply-line/tests/shot-flak-show.mjs [out-prefix] [lang]   → <prefix>-line.png, <prefix>-flak.png
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, DT } from './helpers.js';
import { STAY_G } from './bots-glacier.js';
import { chainPlan } from '../src/sim/chainplan.js';
import { applyAction } from '../src/sim/actions.js';
import { step, isOver } from '../src/sim/state.js';
import { forecastRun } from '../src/sim/forecast.js';

const [prefix = 'flak-show', lang = 'de'] = process.argv.slice(2);
let s = null;
playBot(STAY_G, { mapId: 'gletscher', rules: 'campaign', spend: true, untilWave: 18, onWave: (st) => { if (st.wave === 17) s = JSON.parse(JSON.stringify(st)); } });
for (const st of chainPlan(s, 'mortar').steps) applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row });
while (!isOver(s) && !(s.phase === 'build' && s.wave === 19)) step(s, DT);
const spot = forecastRun(s).starve.spot;
applyAction(s, { type: 'build', building: 'mine', col: spot.col, row: spot.row });
s.mode = 'campaign';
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.waitForTimeout(6000); // the forecast runs
  const line = await page.evaluate(() => { const b = document.querySelector('.chip.supply.go'); return b ? `${b.getAttribute('aria-label')} | ${b.textContent}` : 'no button'; });
  console.log('line:', line);
  await page.screenshot({ path: `${prefix}-line.png` });
  await page.evaluate(() => document.querySelector('.chip.supply.go')?.click());
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${prefix}-flak.png` });
  console.log('after tap:', await page.evaluate(() => document.querySelector('.confirm, .build-confirm, [class*=confirm]')?.textContent ?? 'no confirm'));
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no errors');
} finally {
  await browser.close();
  server.close();
}
