// ART P1 „Aufsetzen“ (Prüfung P): Kohlental Normal, zoom 1.4, a sawmill is built; 15 frames at 100 ms around it as one
// strip, and how many frames differ from the final look (goal ≥ 6, before P1: 2–3). Rows 3–4: upgrade (towers,
// ART P2) and demolition.
// node games/supply-line/tests/shot-build.mjs [out.png] [type] [map]
import { writeFileSync } from 'node:fs';
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { createState } from '../src/sim/state.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { getMap } from '../src/sim/map.js';
import { CONFIG } from '../src/config.js';

const [out = 'build-strip.png', type = 'sawmill', map = 'kohlental'] = process.argv.slice(2);
const s = createState(1, map, 'normal', 'campaign');
for (const c of CONFIG.maps[map].campaign?.learn ?? []) s.learned[c.id] = true;
s.gold = 600;
s.wave = 1;
s.countdown = 600;
const m = getMap(map);
const hq = s.buildings.find((b) => b.type === 'hq');
let spot = null;
for (let d = 1; d < 12 && !spot; d++) {
  for (let r = hq.row - d; r <= hq.row + d && !spot; r++) {
    for (let c = hq.col - d; c <= hq.col + d && !spot; c++) {
      if (c >= 0 && r >= 0 && c < m.cols && r < m.rows && checkPlacement(s, type, c, r).ok) spot = { c, r };
    }
  }
}
if (!spot) throw new Error(`no spot for ${type}`);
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
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  const res = await page.evaluate(async ({ spot, type, tile }) => {
    const g = window.__game;
    g.cam.zoom = 1.4;
    g.cam.x = (spot.c + 0.5) * tile;
    g.cam.y = (spot.r + 0.5) * tile;
    await new Promise((ok) => setTimeout(ok, 400));
    const cv = document.querySelector('canvas');
    const k = cv.width / cv.clientWidth;
    const [sx, sy] = g.tileAt(spot.c, spot.r);
    const box = Math.round(tile * 1.4 * 2.6 * k);
    const x0 = Math.round(sx * k - box / 2), y0 = Math.round(sy * k - box / 2);
    const strip = document.createElement('canvas');
    strip.width = box * 8; strip.height = box * 4;
    const sg = strip.getContext('2d');
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const frame = () => new Promise((ok) => requestAnimationFrame(() => ok()));
    // 8 frames per row at 100 ms; returns the pixels of each frame
    async function grab(row0, n) {
      const out = [];
      for (let i = 0; i < n; i++) {
        await frame();
        out.push(cv.getContext('2d').getImageData(x0, y0, box, box).data);
        sg.drawImage(cv, x0, y0, box, box, (i % 8) * box, (row0 + Math.floor(i / 8)) * box, box, box);
        await wait(100);
      }
      return out;
    }
    const r = g.dispatch({ type: 'build', building: type, col: spot.c, row: spot.r });
    const frames = await grab(0, 16);
    await wait(600);
    const end = cv.getContext('2d').getImageData(x0, y0, box, box).data;
    const diff = frames.slice(0, 15).map((f) => {
      let n = 0;
      const m = Math.round(box * 0.22); // only the piece and its rim (ambient light and carriers stay outside)
      for (let y = m; y < box - m; y++) {
        for (let x = m; x < box - m; x++) {
          const i = (y * box + x) * 4;
          if (Math.abs(f[i] - end[i]) + Math.abs(f[i + 1] - end[i + 1]) + Math.abs(f[i + 2] - end[i + 2]) > 40) n++;
        }
      }
      return n / ((box - 2 * m) ** 2);
    });
    const b = g.state.buildings.find((x) => x.col === spot.c && x.row === spot.r);
    let up = null;
    if (b && g.state.buildings && b.ups) {
      g.state.gold += 500;
      up = g.dispatch({ type: 'upgradeTower', id: b.id, path: 0 });
      await grab(2, 8);
      await wait(800);
    }
    const dem = b ? g.dispatch({ type: 'demolish', id: b.id }) : null;
    await grab(3, 8);
    return { ok: r?.ok ?? r, up: up?.ok ?? up, dem: dem?.ok ?? dem, diff, png: strip.toDataURL('image/png') };
  }, { spot, type, tile: CONFIG.world.tile });
  writeFileSync(out, Buffer.from(res.png.split(',')[1], 'base64'));
  const calm = Math.max(...res.diff.slice(12)); // ambient motion (smoke, carriers) in the last frames
  const moving = res.diff.filter((d) => d > calm * 1.5).length;
  console.log('spot', spot, 'build', res.ok, 'upgrade', res.up, 'demolish', res.dem, 'changed share per frame', res.diff.map((d) => d.toFixed(2)).join(' '));
  console.log(`frames that differ from the final look: ${moving}/15 (goal ≥ 6)`);
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
