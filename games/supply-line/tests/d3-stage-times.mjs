// D3: time per draw stage with a raster flush after each stage (the flush makes Chromium paint now, so the time lands
// on the stage that queued the work). Needs `globalThis.__m?.(ctx, label)` marks in render.js (local only, not
// committed); without marks it gives the whole frame (`total`). Usage: D3_PLAYWRIGHT=…/playwright/index.mjs [D3_ZOOM=1] node games/supply-line/tests/d3-stage-times.mjs [seed]
import { startServer } from '../../../scripts/serve.mjs';
import { CONFIG } from '../src/config.js';
import { step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { playBot, DT } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';

const seed = Number(process.argv[2] ?? 1);
const zoom = Number(process.env.D3_ZOOM ?? 1);
const state = playBot(BOTH_E, { mapId: 'eisenkessel', rules: 'campaign', difficulty: 'normal', spend: true, untilWave: 14, seed });
if (state.phase !== 'build' || !applyAction(state, { type: 'startWave' }).ok) throw new Error('Bot did not start wave 15');
let snapshot = null; let peak = 0;
for (let i = 0; i < 3600 * CONFIG.sim.tickRate && state.phase === 'wave' && !isOver(state); i++) {
  step(state, DT);
  if (state.enemies.length > peak) { peak = state.enemies.length; snapshot = structuredClone(state); }
}
const pw = await import(process.env.D3_PLAYWRIGHT);
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/`);
  const out = await page.evaluate(async ([snapshot, zoom, dx]) => {
    const { createRenderer } = await import('./src/render.js');
    const { createCamera, setViewport } = await import('./src/engine/camera.js');
    const { CONFIG } = await import('./src/config.js');
    const canvas = document.createElement('canvas');
    const renderer = createRenderer(canvas);
    const cam = createCamera({ x: snapshot.world.cols * CONFIG.world.tile / 2 + dx, y: snapshot.world.rows * CONFIG.world.tile / 2, zoom, minZoom: 0.1 });
    setViewport(cam, 1180, 820);
    renderer.resize(1180, 820);
    const sums = {}; let last = 0; let on = false;
    globalThis.__m = (ctx, label) => {
      if (!on) return;
      ctx.getImageData(0, 0, 1, 1);
      const t = performance.now();
      sums[label] = (sums[label] ?? 0) + (t - last);
      last = performance.now();
    };
    const N = 120;
    for (let i = 0; i < N + 15; i++) {
      on = i >= 15;
      last = performance.now();
      const view = { showNet: false, fields: false, time: snapshot.time + i / 60, now: snapshot.time + i / 60 };
      const t0 = performance.now();
      renderer.draw(snapshot, cam, view);
      canvas.getContext('2d').getImageData(0, 0, 1, 1);
      if (on) sums.total = (sums.total ?? 0) + performance.now() - t0;
    }
    return Object.fromEntries(Object.entries(sums).map(([k, v]) => [k, +(v / N).toFixed(2)]));
  }, [snapshot, zoom, Number(process.env.D3_DX ?? 0)]);
  console.log(JSON.stringify({ seed, zoom, buildings: snapshot.buildings.length, enemies: peak, msPerFrame: out }));
} finally { await browser.close(); server.close(); }
