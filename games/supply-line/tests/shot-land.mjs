// The painted landscape („Lebendige Landschaft“, 27.12.) without the HUD: one map with its main bot at a wave.
// node games/supply-line/tests/shot-land.mjs <out.png> [map] [wave] [zoom|min] [net: 1 = network view] [hud: 1]
// env: RUN=8 starts the wave and waits that long, SCREEN=title|campaign|build|menu, VH=660
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, SOLID } from './helpers.js';
import { SOLID_M } from './bots-messing.js';
import { FOOT_P } from './bots-berg.js';
import { ACID_S } from './bots-salz.js';
import { FLAK_F } from './bots-frost.js';
import { BRIDGE_P } from './bots-polar.js';

const BOTS = { kohlental: SOLID, messingkueste: SOLID_M, bergpass: FOOT_P, salzkueste: ACID_S, frostsee: FLAK_F, polarnacht: BRIDGE_P };
const [out, mapId = 'messingkueste', wave = '3', zoom = 'min', net = '0', hud = '0'] = process.argv.slice(2);
const s = playBot(BOTS[mapId], { untilWave: Number(wave), mapId, rules: 'campaign', spend: true });
s.mode = 'campaign';
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: Number(process.env.VH ?? 820) }, deviceScaleFactor: 2, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push(r.url()));
  await page.addInitScript((save) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { pan: 1, 'panhint': 1 }, stars: { kohlental: { normal: 3 }, messingkueste: { normal: 2 } } }));
  }, serialize(s));
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=de`);
  await page.waitForFunction(() => !!window.__game);
  const press = (re) => page.evaluate((src) => [...document.querySelectorAll('button')].find((x) => new RegExp(src).test(x.textContent))?.click(), re);
  const { SCREEN = 'map', RUN = '0' } = process.env;
  if (SCREEN === 'title' || SCREEN === 'campaign') {
    if (SCREEN === 'campaign') await press('^Kampagne');
    await page.waitForTimeout(2500);
    await page.screenshot({ path: out });
    console.log(out, errors.join(' | ') || 'no errors');
  } else {
  await press('Weiterspielen|Continue');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  if (net === '1') await press('Netz-Ansicht');
  if (hud === '0') await page.addStyleTag({ content: '*{visibility:hidden} canvas{visibility:visible!important}' });
  await page.evaluate((z) => {
    const { cam } = window.__game;
    cam.zoom = z === 'min' ? cam.minZoom : Number(z);
  }, zoom);
  if (SCREEN === 'build') await page.evaluate(() => { const g = window.__game; const b = g.state.buildings.find((x) => x.ups); g.select?.(b.id); });
  if (SCREEN === 'menu') await press('☰');
  if (RUN !== '0') { await press('Welle \\d+ rufen'); await page.waitForTimeout(Number(RUN) * 1000); }
  await page.waitForTimeout(2500);
  await page.screenshot({ path: out });
  console.log(out, errors.length ? `errors: ${errors.join(' | ')}` : 'no errors');
  }
} finally {
  await browser.close();
  server.close();
}
