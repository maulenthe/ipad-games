// Check POLISH 4 (QA 06.12., Eisgang W7): the way back pins its depots one after another. Bot ICE_E on map 12 after the
// thaw (wave 8); tap the map line, the card „Brücken-Weg“, then ✓ – after each depot the next mark is the preview.
// node games/supply-line/tests/shot-thaw-chain.mjs <out.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { ICE_E } from './bots-eis.js';

const [out = 'thaw-chain.png', lang = 'de'] = process.argv.slice(2);
const s = playBot(ICE_E, { mapId: 'eisgang', rules: 'campaign', spend: true, untilWave: 8 });
s.gold = 999; // enough for the whole way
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
  await page.tap('.alert:not(.hidden)');
  await page.waitForTimeout(400);
  await page.tap('.panel.thaw .thaw-card:first-child');
  await page.waitForTimeout(600);
  const steps = [];
  for (let i = 0; i < 9; i++) {
    const confirm = page.locator('button.confirm:not(.hidden)');
    if (!(await confirm.count())) break;
    const n = await page.evaluate(() => window.__game.state.buildings.filter((b) => b.type === 'depot').length);
    await confirm.first().tap();
    await page.waitForTimeout(700);
    const after = await page.evaluate(() => window.__game.state.buildings.filter((b) => b.type === 'depot').length);
    steps.push(`${n}→${after}`);
  }
  await page.screenshot({ path: out });
  const line = await page.evaluate(() => document.querySelector('.alert:not(.hidden)')?.textContent ?? null);
  console.log(`depots per ✓: ${steps.join(', ')} · line after: ${line} · ${errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors'}`);
} finally {
  await browser.close();
  server.close();
}
