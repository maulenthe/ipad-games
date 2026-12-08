// QA 08.12. (Hafenfestung W18, Probe „Sturm auf ein Tor“): the folded preview line before a storm wave. Bot ALL_H
// to W15, then no build; reads the folded verdict and the open head over a few seconds.
// node games/supply-line/tests/shot-storm-verdict.mjs [out.png] [wave] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, run } from './helpers.js';
import { ALL_H } from './bots-hafen.js';
import { startWave } from '../src/sim/waves.js';

const [out = 'storm-verdict.png', wave = '18', lang = 'de'] = process.argv.slice(2);
const s = playBot(ALL_H, { mapId: 'hafenfestung', rules: 'campaign', untilWave: 15, spend: true });
while (s.wave < +wave - 1 && s.lives > 0) { startWave(s, false); while (s.phase === 'wave') run(s, 1); }
s.countdown = 60;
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
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(m.text()); });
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
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(1000);
    console.log(i, JSON.stringify(await page.evaluate(() => ({
      mini: document.querySelector('.mwarn')?.textContent ?? null,
      cls: document.querySelector('.mwarn')?.className ?? null,
      head: document.querySelector('.chip.supply:not(.goldplan)')?.textContent ?? null,
    }))));
  }
  await page.screenshot({ path: out });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
