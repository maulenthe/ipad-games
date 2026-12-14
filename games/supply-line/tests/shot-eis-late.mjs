// SL-Lead 14.12. (QA-SOFORT Eisgang W23–W26): BRIDGE_E to W21 (spend), then no more builds (a player who saves gold)
// up to <wave>; the preview open, its text and the finale chip printed, one screenshot.
// node games/supply-line/tests/shot-eis-late.mjs <out.png> [wave=23] [lang=de] [details=0]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { BRIDGE_E } from './bots-eis.js';
import { CONFIG } from '../src/config.js';
import { step } from '../src/sim/state.js';
import { startWave } from '../src/sim/waves.js';

const [out, wave = '23', lang = 'de', details = '0'] = process.argv.slice(2);
const s = playBot(BRIDGE_E, { mapId: 'eisgang', rules: 'campaign', spend: true, seed: 1, untilWave: 21 });
while (!(s.wave === Number(wave) && s.phase === 'build')) { if (s.phase === 'build') startWave(s); step(s, 1 / CONFIG.sim.tickRate); }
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
  await page.evaluate(() => window.__game.ui?.openPreview?.());
  console.log(`W${s.wave} ${s.lives}♥ ${Math.round(s.gold)} gold`);
  try { await page.waitForSelector('.chip.finale', { timeout: 60000, state: 'attached' }); } catch { console.log('no finale chip'); }
  await page.waitForTimeout(3000);
  await page.evaluate(() => window.__game.ui?.openPreview?.());
  if (details === '1') await page.evaluate(() => [...document.querySelectorAll('.preview button')].find((b) => /Details/.test(b.textContent))?.click());
  await page.waitForTimeout(400);
  console.log((await page.$eval('.preview', (e) => e.innerText)).replace(/\n+/g, ' | '));
  await page.screenshot({ path: out });
  console.log(`errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
