// ART S „Die Weiche zeigt sich am Stück“ (Rostfluss, Prüfung S): three boards – (1) HQ selected before the choice: the new
// land of the Leitstelle as a soft shape and the Zeughaus rings, (2) Leitstelle IV + Umschlag II, (3) Zeughaus IV +
// Arsenal II. node …/shot-branch-look.mjs [prefix] [zoom]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CONFIG } from '../src/config.js';

const [prefix = 'branch-look', zoom = '1'] = process.argv.slice(2);

function board(way) {
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  for (const c of CONFIG.maps.rostfluss.campaign.learn ?? []) s.learned[c.id] = true;
  Object.assign(s.tech, { depot2: true, depot3: true, chainB: true });
  s.gold = 9000;
  for (const [b, c, r] of [['sawmill', 10, 12], ['boltshop', 12, 12], ['depot', 12, 16], ['crossbow', 10, 17], ['crossbow', 13, 17], ['mortar', 16, 10]]) {
    const res = applyAction(s, { type: 'build', building: b, col: c, row: r });
    if (!res.ok) throw new Error(`${b} ${c},${r}: ${res.reason}`);
  }
  if (way != null) {
    const hq = s.buildings.find((b) => b.type === 'hq');
    const depot = s.buildings.find((b) => b.type === 'depot');
    for (let i = 0; i < 3; i++) { const r = applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: way }); if (!r.ok) console.log('hq', i, r.reason); }
    for (let i = 0; i < 2; i++) { const r = applyAction(s, { type: 'upgradeDepot', id: depot.id, branch: way }); if (!r.ok) console.log('depot', i, r.reason); }
  }
  s.wave = 2;
  s.countdown = 60;
  return s;
}

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  for (const [name, way] of [['preview', null], ['leitstelle', 0], ['zeughaus', 1]]) {
    const s = board(way);
    const hq = s.buildings.find((b) => b.type === 'hq');
    const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(({ save }) => {
      localStorage.clear();
      localStorage.setItem('supply-line:save', save);
      localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
    }, { save: serialize(s) });
    await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=de`);
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
    await page.waitForTimeout(1200);
    for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
    await page.evaluate(({ id, z, sel }) => { const g = window.__game; const b = g.state.buildings.find((x) => x.id === id); g.cam.x = (b.col + 1) * 48 + 60; g.cam.y = (b.row + 1) * 48 + 60; g.cam.zoom = z; g.select(sel ? id : null); }, { id: hq.id, z: Number(zoom), sel: way == null });
    await page.waitForTimeout(1500);
    const lv = s.buildings.filter((b) => b.type === 'hq' || b.type === 'depot').map((b) => `${b.type} L${b.level} w${b.branch}`).join(', ');
    await page.screenshot({ path: `${prefix}-${name}.png` });
    console.log(name, lv, errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
