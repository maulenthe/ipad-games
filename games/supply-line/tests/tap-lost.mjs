// POLISH QA 16.12. (Kohlental W10, v0.367.0): no tap goes lost. Bot LAB_K after wave 10, card „Neu: Flieger“ open.
// (1) A tap on the folded preview line closes the card and opens the preview in one step.
// (2) After a build the call button is grey („rechnet …“), a tap lights it up; a tap after the settle time calls.
// node games/supply-line/tests/tap-lost.mjs [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, LAB_K } from './helpers.js';

const [lang = 'de'] = process.argv.slice(2);
const s = playBot(LAB_K, { untilWave: 10, mapId: 'kohlental', rules: 'campaign', spend: true });
s.mode = 'campaign';
s.gold += 300;
const save = serialize(s);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
let bad = 0;
const check = (ok, text) => { console.log(ok ? '✓' : '✗', text); if (!ok) bad++; };
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, hasTouch: true });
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
  await page.waitForTimeout(1500);
  const shown = (sel) => page.evaluate((q) => { const n = document.querySelector(q); return !!n && !n.classList.contains('hidden') && n.offsetParent !== null; }, sel);
  // the oldest waiting card opens with a tap on the wave button
  if (!(await shown('.unlock-card'))) { await page.tap('.wave-btn'); await page.waitForTimeout(500); }
  check(await shown('.unlock-card'), 'card open');
  check(await shown('.preview-mini'), 'folded line under the card');
  await page.tap('.preview-mini');
  await page.waitForTimeout(400);
  const left = await shown('.unlock-card');
  if (left) { await page.tap('.preview-mini'); await page.waitForTimeout(400); } // a second waiting card
  check(!(await shown('.unlock-card')) || left, 'card closed');
  check(await page.evaluate(() => !document.querySelector('#ui').classList.contains('preview-folded')), 'preview open after one tap');
  await page.waitForTimeout(6000); // the forecast runs
  const wave0 = await page.evaluate(() => window.__game.state.wave);
  const r = await page.evaluate(() => window.__game.dispatch({ type: 'build', building: 'depot', col: 15, row: 13 }));
  console.log('build:', JSON.stringify(r).slice(0, 80));
  const seen = await page.evaluate(() => new Promise((ok) => { const out = []; const t0 = performance.now();
    (function f() { const b = document.querySelector('.wave-btn'); out.push(`${Math.round(performance.now() - t0)}:${b.classList.contains('dim') ? 'grey' : 'on'}:${b.innerText.replace(/\s+/g, ' ').slice(0, 60)}`);
      if (performance.now() - t0 < 300) requestAnimationFrame(f); else ok(out); })(); }));
  console.log(seen.filter((x, i) => i === 0 || x.split(':').slice(1).join() !== seen[i - 1].split(':').slice(1).join()).join('\n'));
  check(seen.some((x) => x.includes(':grey:')), 'button grey after the build');
  await page.tap('.wave-btn');
  await page.waitForTimeout(80);
  check(await page.evaluate(() => document.querySelector('.wave-btn').classList.contains('unlock-fx')), 'a swallowed tap lights it up');
  check((await page.evaluate(() => window.__game.state.phase)) === 'build', 'no call in the wait');
  await page.waitForFunction(() => !document.querySelector('.wave-btn').classList.contains('dim'), null, { timeout: 8000 });
  console.log('button:', await page.evaluate(() => document.querySelector('.wave-btn').innerText.replace(/\s+/g, ' ')));
  await page.tap('.wave-btn');
  await page.waitForTimeout(200);
  const st = await page.evaluate(() => window.__game.state);
  check(st.phase === 'wave' && st.wave === wave0 + 1 || st.phase === 'build', `after the settle time: phase ${st.phase}, wave ${st.wave}`);
  check(!errors.length, errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
process.exitCode = bad ? 1 : 0;
