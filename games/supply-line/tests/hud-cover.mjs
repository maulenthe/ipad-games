// U9 „Karte frei“ (POLISH 2): counts the path tiles that lie under a HUD element in the start view of every map.
// node games/supply-line/tests/hud-cover.mjs [w] [h] [lang]  – prints one line per map; SHOT=dir saves a screenshot each.
// LOAD=1: the match is saved (wave 1 called), the page reloads and „Weiterspielen“ shows it (QA 07.12., Frostsee nach Laden).
import { startServer } from '../../../scripts/serve.mjs';
import { CONFIG } from '../src/config.js';

const [w = '1180', h = '820', lang = 'de'] = process.argv.slice(2);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
let bad = 0;
try {
  for (const mapId of CONFIG.campaign.order) {
    const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('hud-cover')) return; // LOAD: keep the save over the reload
      sessionStorage.setItem('hud-cover', '1');
      localStorage.clear();
      localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {} }));
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate((id) => window.__game.start(id, 'normal'), mapId);
    await page.waitForTimeout(4000); // intro hold + glide
    if (process.env.LOAD) {
      await page.evaluate(() => window.__game.dispatch({ type: 'startWave' }));
      await page.evaluate(() => { window.__game.cam.zoom = 2; window.__game.cam.x = 0; });
      await page.reload();
      await page.waitForFunction(() => !!window.__game);
      await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
      await page.waitForTimeout(3000);
    }
    const r = await page.evaluate(() => window.__game.hudCover());
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/${mapId}.png` });
    if (r.hidden) bad++;
    console.log(`${mapId.padEnd(14)} zoom ${r.zoom.toFixed(2)} path ${r.path} off-screen ${r.off} under HUD ${r.hidden}${r.hidden ? ' ' + r.where : ''}${errors.length ? ' ERR ' + errors.join(' | ') : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
process.exitCode = bad ? 1 : 0;
