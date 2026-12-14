// D3: reproduce a late Eisenkessel match and measure the whole fifteenth wave.
// Run alone: node games/supply-line/tests/d3-eisenkessel.mjs [seed]
import { performance } from 'node:perf_hooks';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { isOver, step } from '../src/sim/state.js';
import { playBot, DT } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';

const seed = Number(process.argv[2] ?? 1);
if (!Number.isInteger(seed) || seed < 0) throw new Error('seed must be a non-negative integer');
const state = playBot(BOTH_E, { mapId: 'eisenkessel', rules: 'campaign', difficulty: 'normal', spend: true, untilWave: 14, seed });
if (state.phase !== 'build' || state.wave !== 14) throw new Error(`Bot did not reach wave 15: ${state.phase} W${state.wave}`);
const start = applyAction(state, { type: 'startWave' });
if (!start.ok) throw new Error(`Wave 15 did not start: ${start.reason}`);
const samples = [];
let maxEnemies = 0;
let maxCarriers = 0;
let busySnapshot = null;
const started = performance.now();
while (state.wave === 15 && state.phase === 'wave' && !isOver(state) && samples.length < 3600 * CONFIG.sim.tickRate) {
  const before = performance.now();
  step(state, DT);
  samples.push(performance.now() - before);
  if (state.enemies.length > maxEnemies) {
    maxEnemies = state.enemies.length;
    busySnapshot = structuredClone(state);
  }
  maxCarriers = Math.max(maxCarriers, state.carriers.length);
}
if (state.phase === 'wave' || !samples.length) throw new Error('Wave did not finish within the measurement limit');
const sorted = [...samples].sort((a, b) => a - b);
const mean = samples.reduce((sum, n) => sum + n, 0) / samples.length;
console.log(JSON.stringify({ map: 'eisenkessel', wave: 15, difficulty: 'normal', seed,
  dt: DT, ticks: samples.length, buildings: state.buildings.length, maxEnemies, maxCarriers,
  phase: state.phase, lives: state.lives, seconds: Number((samples.length * DT).toFixed(1)),
  meanMs: mean, p95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1], maxMs: sorted.at(-1),
  over2ms: samples.filter(n => n > 2).length, wallMs: performance.now() - started }));

// Optional renderer sample uses the actual canvas renderer and the busiest captured state.
// Supply D3_PLAYWRIGHT and D3_CHROMIUM to already installed tools; no dependency is added.
if (process.env.D3_PLAYWRIGHT) {
  if (!busySnapshot) throw new Error('No active enemies captured');
  const dpr = Number(process.env.D3_DPR ?? 1);
  if (![1, 2].includes(dpr)) throw new Error('D3_DPR must be 1 or 2');
  const { startServer } = await import('../../../scripts/serve.mjs');
  const pw = await import(process.env.D3_PLAYWRIGHT);
  const server = await startServer(0);
  const browser = await pw.chromium.launch(process.env.D3_CHROMIUM ? { executablePath: process.env.D3_CHROMIUM } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: dpr });
    await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/`);
    const result = await page.evaluate(async snapshot => {
      const { createRenderer } = await import('./src/render.js');
      const { createCamera, setViewport } = await import('./src/engine/camera.js');
      const { CONFIG } = await import('./src/config.js');
      const canvas = document.createElement('canvas');
      const renderer = createRenderer(canvas);
      const cam = createCamera({ x: snapshot.world.cols * CONFIG.world.tile / 2, y: snapshot.world.rows * CONFIG.world.tile / 2, zoom: 1 });
      setViewport(cam, 1180, 820);
      renderer.resize(1180, 820);
      const view = { showNet: false, fields: false, time: snapshot.time, now: snapshot.time };
      for (let i = 0; i < 15; i++) renderer.draw(snapshot, cam, view);
      const samples = [];
      for (let i = 0; i < 120; i++) {
        const t = performance.now();
        renderer.draw(snapshot, cam, view);
        samples.push(performance.now() - t);
      }
      samples.sort((a, b) => a - b);
      return { meanMs: samples.reduce((sum, n) => sum + n, 0) / samples.length, medianMs: samples[59], p95Ms: samples[113],
        p99Ms: samples[118], maxMs: samples.at(-1), over16ms: samples.filter(n => n > 16).length,
        samples: samples.length, enemies: snapshot.enemies.length, buildings: snapshot.buildings.length };
    }, busySnapshot);
    console.log(JSON.stringify({ renderer: `Chromium, 1180x820, DPR ${dpr}, zoom 1; isolated synchronous draw, warm cache`, ...result }));
  } finally { await browser.close(); server.close(); }
}
