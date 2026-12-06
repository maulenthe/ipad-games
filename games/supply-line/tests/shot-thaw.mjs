// Art check Eisgang-Entscheidungskarte: bot ICE_E on map 12 after the thaw (wave 8, build phase); tap on the map line
// „… am anderen Ufer“ opens the card with both ways. Prints the card box and console errors.
// node games/supply-line/tests/shot-thaw.mjs <out.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { ICE_E } from './bots-eis.js';

const [out = 'thaw.png', lang = 'de'] = process.argv.slice(2);
const s = playBot(ICE_E, { mapId: 'eisgang', rules: 'campaign', spend: true, untilWave: 8 });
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
  await page.waitForTimeout(900);
  const line = await page.evaluate(() => document.querySelector('.alert:not(.hidden)')?.textContent ?? null);
  await page.tap('.alert:not(.hidden)');
  await page.waitForTimeout(500);
  const box = await page.evaluate(() => {
    const p = document.querySelector('.panel.thaw');
    if (!p) return null;
    const r = p.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), scroll: p.scrollHeight > p.clientHeight + 1, cards: [...p.querySelectorAll('.thaw-card')].map((c) => c.innerText.replace(/\n+/g, ' | ')) };
  });
  console.log('line', line, JSON.stringify(box, null, 1));
  await page.screenshot({ path: out });
  // The two ways as a player taps them: the first card pins the first ghost depot, the second needs two taps.
  await page.tap('.panel.thaw .thaw-card:first-child');
  await page.waitForTimeout(300);
  const way = await page.evaluate(() => ({ open: !!document.querySelector('.panel.thaw') && !document.querySelector('.panel.thaw').closest('.hidden'), confirm: !!document.querySelector('button.confirm:not(.hidden)') }));
  await page.tap('.alert:not(.hidden)');
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => window.__game.state.buildings.length);
  await page.tap('.panel.thaw .thaw-card:last-child');
  await page.waitForTimeout(200);
  const armed = await page.evaluate(() => document.querySelector('.panel.thaw .thaw-card:last-child .thaw-act')?.textContent);
  await page.tap('.panel.thaw .thaw-card:last-child');
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ n: window.__game.state.buildings.length, line: document.querySelector('.alert:not(.hidden)')?.textContent ?? null }));
  console.log('way', JSON.stringify(way), 'armed', armed, 'buildings', before, '→', after.n, 'line', after.line);
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
