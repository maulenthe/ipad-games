// Tool (SL-Lead 06.12.): finds clipped texts in the tower panel (CEO 06.12. „Höchste S…“, POLISH). Endless match on
// Eisenkessel like shot-master.mjs; opens the panel of every tower type (tier 3 / Meisterstück) and prints every
// element whose text runs out of its box (scrollWidth > clientWidth) or out of the panel.
// node games/supply-line/tests/clip-check.mjs [lang] [details]   (SHOT=<png> SHOTI=<index>: picture of that panel)
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';

const [lang = 'de', details = ''] = process.argv.slice(2);
const s = playBot(BOTH_E, { mapId: 'eisenkessel', rules: 'campaign', spend: true, endless: true, untilWave: 15 + CONFIG.upgrades.master.afterWave });
// UPS='[[4,1],[1,4]]': the tier pairs to check (one tower each, crossbows first, then mortars).
const UPS = JSON.parse(process.env.UPS ?? '[[3,1],[2,4],[4,2],[1,4],[4,0],[0,4]]');
const picks = s.buildings.filter((x) => x.ups).slice(0, UPS.length);
picks.forEach((b, i) => { b.ups = UPS[i]; });
s.gold = 2000;
const save = serialize(s);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(600);
  for (const b of picks) {
    await page.evaluate((id) => window.__game.select(id), b.id);
    await page.waitForTimeout(300);
    if (details) await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /^Details|^Details/.test(x.textContent.trim()))?.click());
    await page.waitForTimeout(200);
    const clipped = await page.evaluate(() => {
      const p = document.querySelector('.info:not(.hidden)');
      if (!p) return ['no panel'];
      const pr = p.getBoundingClientRect();
      const out = [];
      for (const e of p.querySelectorAll('*')) {
        if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const r = e.getBoundingClientRect();
        if (!r.width) continue;
        if (e.scrollWidth > e.clientWidth + 1 || r.right > pr.right + 1) out.push(`${e.className}: „${e.textContent.trim().slice(0, 70)}“ ${e.scrollWidth}>${e.clientWidth}`);
      }
      return out;
    });
    if (process.env.SHOT && picks.indexOf(b) === Number(process.env.SHOTI ?? 0)) await page.locator('.info:not(.hidden)').screenshot({ path: process.env.SHOT });
    console.log(`${b.type} ups ${b.ups}:`, clipped.length ? '\n  ' + clipped.join('\n  ') : 'ok');
  }
} finally {
  await browser.close();
  server.close();
}
