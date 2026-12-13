// Probe „Feuer am Osttor“ (SL-Lead 13.12., Polarnacht): bot state after wave 24 without tier 3.
// mode cause: no fire, preview open until the forecast names the brood and both ways. mode fire: the fire chain at the
// east gate (built from W21), zoom on it, the flamer selected. Stufe 2: mode frozen – the chain built after W23 (too
// late), the pump selected („Gefroren · läuft nach Welle 25“, ❄ chip). mode won – the match played to the end with fire
// from W22, the end window with „🔥 12 Brut verbrannt“.
// node games/supply-line/tests/shot-brood-fire.mjs <out.png> [cause|fire|frozen|won] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { BRIDGE_P, FIRE_E, fireAt } from './bots-polar.js';

const [out, mode = 'cause', lang = 'de'] = process.argv.slice(2);
const from = { fire: 21, frozen: 23, won: 22 }[mode];
const s = playBot(BRIDGE_P.filter((o) => o[1] !== 'masterwork'), { mapId: 'polarnacht', rules: 'campaign', spend: true, tierCap: 2,
  ...(mode === 'won' ? {} : { untilWave: 24 }), ...(from ? { each: fireAt(from, FIRE_E) } : {}) });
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
  await page.waitForTimeout(600);
  let text = '';
  if (mode === 'cause') {
    await page.evaluate(() => window.__game.ui?.openPreview?.());
    await page.waitForFunction(() => /verbrennt die Brut|burns the brood/.test(document.body.innerText), null, { timeout: 90000 });
    await page.evaluate(() => window.__game.ui?.openPreview?.());
    await page.waitForTimeout(500);
    text = await page.evaluate(() => document.body.innerText.split('\n').filter((l) => /Brut|brood|Koloss|colossus/.test(l)).join(' | '));
  } else if (mode === 'won') {
    await page.waitForTimeout(1500);
    text = await page.evaluate(() => document.body.innerText.split('\n').filter((l) => /Brut|brood/.test(l)).join(' | '));
  } else {
    const f = s.buildings.find((b) => b.type === (mode === 'frozen' ? 'pump' : 'flamer'));
    const T = CONFIG.world.tile;
    await page.evaluate(([id, x, y]) => { const g = window.__game; g.cam.zoom = 1.5; g.cam.x = x; g.cam.y = y; g.select(id); }, [f.id, (f.col + 0.5) * T, (f.row + 0.5) * T]);
    await page.waitForTimeout(800);
  }
  await page.screenshot({ path: out });
  console.log(`${mode}: wave ${s.wave}, ${s.lives} ♥, gold ${Math.round(s.gold)} | ${text}\nerrors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
