// HUD-Entwurf (CEO 09.12.): Kohlental W3, a crossbow at a workshop is selected – top bar, tower panel with ammo and
// upgrade cards, build bar and wave button in one shot (before/after). node …/shot-hud.mjs [out.png] [lang] [running]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CONFIG } from '../src/config.js';

const [out = 'hud.png', lang = 'de', running = ''] = process.argv.slice(2);
const s = createState(1, 'kohlental', 'normal', 'campaign');
for (const c of CONFIG.maps.kohlental.campaign?.learn ?? []) s.learned[c.id] = true;
s.gold = 600;
const hq = s.buildings.find((b) => b.type === 'hq');
let tower = null;
for (const b of ['sawmill', 'boltshop', 'crossbow', 'crossbow']) {
  let done = false;
  for (let d = 1; d < 8 && !done; d++) {
    for (let r = hq.row - d; r <= hq.row + d && !done; r++) {
      for (let c = hq.col - d; c <= hq.col + d && !done; c++) {
        if (applyAction(s, { type: 'build', building: b, col: c, row: r }).ok) { done = true; if (b === 'crossbow') tower ??= s.buildings.at(-1); }
      }
    }
  }
}
s.gold = 129;
s.wave = 3;
s.countdown = 40;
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  if (running) {
    await page.evaluate(() => document.querySelector('.wave-btn')?.click());
    await page.waitForTimeout(2500);
  }
  await page.evaluate((id) => { const g = window.__game; const b = g.state.buildings.find((x) => x.id === id); g.cam.x = (b.col + 0.5) * 48 + 150; g.cam.y = (b.row + 0.5) * 48; g.select(id); }, tower.id);
  await page.waitForTimeout(800);
  await page.screenshot({ path: out });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
