// Art check N „Detailstufen“: Eisenkessel Endlos W25 (bot BOTH_E) in the start view (Fern) and at zoom 1.4 (Nah),
// with three towers of one group run dry (one triangle + two dots on Fern) and the broken front as edge lines.
// Prints the gold share in the base rectangle (ART N: ≤ 3 %, R > 180, G > 130, B < 110) and the detail level.
// node games/supply-line/tests/shot-lod.mjs <out.png> [lang]
import { writeFileSync } from 'node:fs';
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { waveCount } from '../src/sim/waves.js';
import { towerStats } from '../src/sim/towers.js';
import { def, centerOf } from '../src/sim/network.js';
import { playBot } from './helpers.js';
import * as bots from './bots-eisen.js';

const [out = 'lod.png', lang = 'de'] = process.argv.slice(2);
const s = playBot(bots.BOTH_E, { mapId: 'eisenkessel', rules: 'campaign', spend: true, endless: true, untilWave: 18 });
s.wave = waveCount(s) + 25;
s.phase = 'build';
s.milestoneOffer = null;
// Dry three neighbouring towers (one group) so the overview shows one problem.
const towers = s.buildings.filter((b) => def(b.type).tower);
const first = towers[0];
const c0 = centerOf(first);
const dry = towers.filter((b) => { const c = centerOf(b); return Math.hypot(c.x - c0.x, c.y - c0.y) <= 3; }).slice(0, 3);
for (const b of dry) b.input[towerStats(b).ammo] = 0;
const save = serialize(s);

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
const errors = [];
async function shot(zoom) {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(2500); // the start glide ends first
  const box = await page.evaluate((zoom) => {
    const g = window.__game;
    const T = 48;
    const bs = g.state.buildings;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const b of bs) { x0 = Math.min(x0, b.col); y0 = Math.min(y0, b.row); x1 = Math.max(x1, b.col + 1); y1 = Math.max(y1, b.row + 1); }
    if (zoom) { g.cam.zoom = zoom; g.cam.x = (x0 + x1) / 2 * T; g.cam.y = (y0 + y1) / 2 * T; }
    const c = g.cam;
    const sx = (x) => (x * T - c.x) * c.zoom + c.viewW / 2;
    const sy = (y) => (y * T - c.y) * c.zoom + c.viewH / 2;
    return { x: sx(x0), y: sy(y0), w: (x1 - x0) * T * c.zoom, h: (y1 - y0) * T * c.zoom, p: T * c.zoom };
  }, zoom);
  await page.waitForTimeout(400);
  const buf = await page.screenshot();
  const gold = await page.evaluate(async ({ src, box }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    const g = cv.getContext('2d');
    g.drawImage(img, 0, 0);
    const x = Math.max(0, Math.round(box.x)), y = Math.max(0, Math.round(box.y));
    const w = Math.min(cv.width - x, Math.round(box.w)), h = Math.min(cv.height - y, Math.round(box.h));
    const d = g.getImageData(x, y, w, h).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] > 130 && d[i + 2] < 110) n++;
    return n / (w * h);
  }, { src: `data:image/png;base64,${buf.toString('base64')}`, box });
  await page.close();
  return { buf, box, gold };
}
try {
  const a = await shot(0);
  const b = await shot(1.4);
  const page = await browser.newPage({ viewport: { width: 1180, height: 410 }, deviceScaleFactor: 1 });
  const src = (x) => `data:image/png;base64,${x.buf.toString('base64')}`;
  await page.setContent(`<body style="margin:0;display:flex;background:#000"><img src="${src(a)}" style="width:590px"><img src="${src(b)}" style="width:590px"></body>`);
  await page.waitForTimeout(200);
  writeFileSync(out, await page.screenshot());
  writeFileSync(out.replace(/\.png$/, '-far.png'), a.buf); // the start view in full size
  console.log(`start view: ${a.box.p.toFixed(1)} px/tile, base ${Math.round(a.box.w)}×${Math.round(a.box.h)}, gold ${(a.gold * 100).toFixed(1)} %`);
  console.log(`zoom 1.4: ${b.box.p.toFixed(1)} px/tile, gold ${(b.gold * 100).toFixed(1)} %`);
  console.log(`dry towers: ${dry.length}, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
